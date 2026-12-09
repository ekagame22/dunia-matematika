// ============================================================
// DUNIA MATEMATIKA — Monitoring pengerjaan (real-time)
// Statistik tiap latihan/ulangan:
//   • sudah mengerjakan (siswa unik dari attempts)
//   • selesai / tuntas / belum tuntas (KKM)
// (v3.11: acuan "jumlah siswa kelas" (kelasSettings) dihapus —
//  statistik sepenuhnya dihitung dari pengerjaan nyata; satu
//  langganan Firestore pun hemat)
// Daftar diperbarui LANGSUNG saat siswa mengirim hasil
// (onSnapshot attempts) — guru melihat progres tanpa refresh.
// ============================================================

import { collection, onSnapshot, type QueryDocumentSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { cloudMode } from './cloud';
import { sortLatihanRows } from './convert';
import { getLatihanRowsFromCloud, getKkmMap } from './data';
import {
  normalizeStudentKelas,
  normalizeStudentName,
  parseLatihanKind,
  titleCaseStudent,
  type LatihanKind,
} from '@/lib/content/types';
// ---------------- tipe monitoring ----------------

/** jawaban satu soal pada attempt (bentuk ringkas dari AttemptAnswer) */
interface JawabanButir {
  outcome: 'correct' | 'wrong' | 'timeout' | string;
  chosen: string | null;
  correct: string;
}

/** ANALISIS BUTIR (v3.0): statistik satu soal dari semua percobaan */
export interface ButirStat {
  /** nomor soal (1-based) */
  no: number;
  /** berapa percobaan yang MENJAWAB soal ini */
  dijawab: number;
  /** jumlah jawaban benar */
  benar: number;
  /** persen benar (0–100, 1 desimal) */
  persen: number;
  /** teks jawaban BENAR (kunci) */
  kunci: string;
  /** jawaban SALAH yang paling sering dipilih (null bila tak ada) */
  salahTerbanyak: string | null;
  /** berapa kali jawaban salah terbanyak dipilih */
  salahCount: number;
}

export interface SiswaProgress {
  /** key normalisasi nama+kelas */
  key: string;
  /** nama tampilan Title Case */
  name: string;
  kelas: string;
  /** jumlah percobaan yang sudah selesai */
  attempts: number;
  /** nilai percobaan TERAKHIR */
  lastScore: number;
  /** nilai TERTINGGI dari semua percobaan */
  bestScore: number;
  /** waktu percobaan terakhir (ISO) */
  lastAt: string;
}

export interface MonitorItem {
  latihanId: string;
  title: string;
  kind: LatihanKind;
  kelas: 7 | 8 | 9;
  kkm: number;
  published: boolean;
  /** kelas paralel yang dikelompokkan dari attempts (mis. 7A, 7B) */
  rombels: string[];
  /** per kelas paralel: statistik pengerjaan */
  perRombel: RombelStat[];
  /** total percobaan masuk */
  totalAttempts: number;
  /** ANALISIS BUTIR (v3.0): persen benar tiap soal + jawaban salah terbanyak */
  butir: ButirStat[];
  /** potongan teks tiap soal (untuk label analisis) */
  prompts: string[];
}

export interface RombelStat {
  rombel: string;
  /** siswa unik yang sudah mulai mengerjakan */
  sudahMulai: number;
  tuntas: number;
  belumTuntas: number;
  siswa: SiswaProgress[];
}

interface LatihanRowLite {
  id: string;
  title: string;
  kind: string;
  kelas: number;
  order: number;
  published: boolean;
  createdAt: Date;
  /** JSON string items — dipakai untuk potongan teks soal (analisis butir) */
  items: string;
}

/** teks jawaban dipotong supaya chip tetap ringkas */
function potongJawaban(s: string | null | undefined): string {
  const t = String(s ?? '').trim();
  if (!t) return '(kosong)';
  return t.length > 24 ? `${t.slice(0, 23)}…` : t;
}

/** potongan teks soal dari JSON items (untuk label analisis butir) */
function promptsOf(itemsJson: string): string[] {
  try {
    const items = JSON.parse(itemsJson || '[]') as { prompt?: string }[];
    if (!Array.isArray(items)) return [];
    return items.map((it) => {
      const t = String(it?.prompt ?? '').replace(/\s+/g, ' ').trim();
      return t.length > 90 ? `${t.slice(0, 88)}…` : t;
    });
  } catch {
    return [];
  }
}

function attemptOf(d: QueryDocumentSnapshot) {
  const v = d.data();
  let answers: JawabanButir[] = [];
  try {
    const parsed = JSON.parse((v.answers as string) ?? '[]') as JawabanButir[];
    if (Array.isArray(parsed)) answers = parsed;
  } catch {
    answers = [];
  }
  return {
    latihanId: (v.latihanId as string) ?? '',
    studentName: (v.studentName as string) ?? '',
    studentKelas: (v.studentKelas as string) ?? '',
    score: (v.score as number) ?? 0,
    finishedAt: v.finishedAt ? (v.finishedAt as { toDate(): Date }).toDate() : new Date(0),
    answers,
  };
}

/** hitung analisis butir dari semua percobaan satu latihan */
function hitungButir(attempts: { answers: JawabanButir[] }[]): ButirStat[] {
  const jumlahSoal = attempts.reduce((n, a) => Math.max(n, a.answers.length), 0);
  if (jumlahSoal === 0) return [];
  const hasil: ButirStat[] = [];
  for (let i = 0; i < jumlahSoal; i++) {
    let dijawab = 0;
    let benar = 0;
    let kunci = '';
    const salahMap = new Map<string, number>();
    for (const a of attempts) {
      const j = a.answers[i];
      if (!j) continue; // attempt lama dengan soal lebih sedikit
      dijawab += 1;
      if (!kunci) kunci = String(j.correct ?? '');
      if (j.outcome === 'correct') {
        benar += 1;
      } else if (j.chosen != null && j.chosen !== '') {
        const kunciStr = potongJawaban(j.chosen);
        salahMap.set(kunciStr, (salahMap.get(kunciStr) ?? 0) + 1);
      } else {
        salahMap.set('(tidak dijawab)', (salahMap.get('(tidak dijawab)') ?? 0) + 1);
      }
    }
    let salahTerbanyak: string | null = null;
    let salahCount = 0;
    for (const [teks, n] of salahMap) {
      if (n > salahCount) {
        salahTerbanyak = teks;
        salahCount = n;
      }
    }
    hasil.push({
      no: i + 1,
      dijawab,
      benar,
      persen: dijawab > 0 ? Math.round((benar / dijawab) * 1000) / 10 : 0,
      kunci: potongJawaban(kunci),
      salahTerbanyak,
      salahCount,
    });
  }
  return hasil;
}

/**
 * Berlangganan statistik monitoring.
 * cb dipanggil ulang otomatis saat: (1) attempt baru masuk, (2) pengaturan
 * jumlah siswa berubah. Return: fungsi berhenti berlangganan.
 */
export function subscribeMonitoring(cb: (items: MonitorItem[]) => void): () => void {
  if (cloudMode() !== 'cloud') {
    cb([]);
    return () => {};
  }

  let latihanRows: LatihanRowLite[] | null = null;
  let kkmMap: Record<number, number> | null = null;
  let attemptList: {
    latihanId: string;
    studentName: string;
    studentKelas: string;
    score: number;
    finishedAt: Date;
    answers: JawabanButir[];
  }[] = [];

  const recompute = () => {
    if (!latihanRows || !kkmMap) return;
    const byLatihan = new Map<string, typeof attemptList>();
    for (const a of attemptList) {
      const cur = byLatihan.get(a.latihanId) ?? [];
      cur.push(a);
      byLatihan.set(a.latihanId, cur);
    }
    const items: MonitorItem[] = [];
    for (const row of sortLatihanRows(latihanRows)) {
      const attempts = byLatihan.get(row.id) ?? [];
      // kelompokkan per kelas paralel dari attempts
      const perRombelMap = new Map<string, SiswaProgress[]>();
      for (const a of attempts) {
        const nk = normalizeStudentKelas(a.studentKelas);
        const key = `${normalizeStudentName(a.studentName)}__${nk}`;
        const list = perRombelMap.get(nk) ?? [];
        const existing = list.find((s) => s.key === key);
        if (existing) {
          existing.attempts += 1;
          if (a.finishedAt >= new Date(existing.lastAt)) {
            existing.lastScore = a.score;
            existing.lastAt = a.finishedAt.toISOString();
          }
          existing.bestScore = Math.max(existing.bestScore, a.score);
        } else {
          list.push({
            key,
            name: titleCaseStudent(a.studentName),
            kelas: nk,
            attempts: 1,
            lastScore: a.score,
            bestScore: a.score,
            lastAt: a.finishedAt.toISOString(),
          });
        }
        perRombelMap.set(nk, list);
      }
      const kelas = row.kelas === 7 || row.kelas === 8 || row.kelas === 9 ? row.kelas : 7;
      const kkm = kkmMap[kelas] ?? 70;
      // rombel diambil MURNI dari pengerjaan nyata siswa (v3.11 —
      // acuan jumlah siswa dari kelasSettings tidak lagi dipakai)
      const rombels = new Set<string>([...perRombelMap.keys()]);
      const perRombel: RombelStat[] = [...rombels].sort().map((rombel) => {
        const siswa = (perRombelMap.get(rombel) ?? []).sort((a, b) => b.bestScore - a.bestScore);
        const sudahMulai = siswa.length;
        const tuntas = siswa.filter((s) => s.bestScore >= kkm).length;
        return {
          rombel,
          sudahMulai,
          tuntas,
          belumTuntas: sudahMulai - tuntas,
          siswa,
        };
      })
      // (v3.4) KELAS YANG TIDAK ADA HILANG: rombel tanpa pengerjaan
      // disembunyikan — mis. rombel salah ketik siswa yang sudah
      // dikoreksi gurunya lewat tab Nilai (ubah kelas). Data attempt
      // yang dikoreksi memicu recompute real-time, jadi rombel lama
      // langsung lenyap dari statistik.
      .filter((r) => r.sudahMulai > 0);
      items.push({
        latihanId: row.id,
        title: row.title,
        kind: parseLatihanKind(row.kind ?? 'latihan'),
        kelas,
        kkm,
        published: row.published,
        rombels: perRombel.map((r) => r.rombel),
        perRombel,
        totalAttempts: attempts.length,
        butir: hitungButir(attempts),
        prompts: promptsOf(row.items),
      });
    }
    cb(items);
  };

  const stopFns: (() => void)[] = [];

  // 1) daftar latihan + KKM (sekali; latihan jarang berubah — guru bisa muat ulang)
  void (async () => {
    try {
      const [rows, kkm] = await Promise.all([getLatihanRowsFromCloud(), getKkmMap()]);
      latihanRows = rows.map((r) => ({
        id: r.id,
        title: r.title,
        kind: r.kind ?? 'latihan',
        kelas: r.kelas,
        order: r.order,
        published: r.published,
        createdAt: r.createdAt,
        items: r.items,
      }));
      kkmMap = kkm as Record<number, number>;
      recompute();
    } catch {
      /* cloud belum siap — cb([]) via snapshot error path */
    }
  })();

  // 2) attempts masuk → recompute (real-time)
  try {
    stopFns.push(
      onSnapshot(
        collection(db, 'attempts'),
        (snap) => {
          attemptList = snap.docs.map(attemptOf);
          recompute();
        },
        () => {
          attemptList = [];
          recompute();
        },
      ),
    );
  } catch {
    /* diabaikan */
  }

  return () => {
    for (const stop of stopFns) stop();
  };
}