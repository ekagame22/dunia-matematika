// ============================================================
// DUNIA MATEMATIKA — Nilai siswa + Log Reset (tab Nilai Siswa)
// Port route lama: GET/POST/DELETE /api/guru/nilai.
// Nilai siswa (koleksi attempts) hanya bisa dibaca guru —
// ditegakkan Firestore rules, bukan lagi middleware server.
// ============================================================

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  Timestamp,
  writeBatch,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { cached } from './cache';
import { authSudahMuat, db } from '../firebase';
import { cloudMode, cloudReady, isContentSeeded, probeCloud } from './cloud';
import { invalidate } from './cache';
import { queryByLatihan, CLOUD_OFFLINE_ERROR } from './guru-data';
import { readQueue } from './queue';
import { sortLatihanRows } from './convert';
import { deviceStateId, getLatihanRowsFromCloud, getKkmMap, nameStateId } from './data';
import {
  normalizeStudentKelas,
  normalizeStudentName,
  parseLatihanKind,
  type AttemptAnswer,
  type LatihanWithAttempts,
  type QuizItem,
  type ResetLogView,
} from '@/lib/content/types';

// ---------------- baris nilai siswa ----------------

export interface AttemptRowLike {
  id: string;
  latihanId: string;
  studentName: string;
  studentKelas: string;
  deviceId: string | null;
  score: number;
  correct: number;
  total: number;
  durationMin: number | null;
  answers: string;
  finishedAt: Date;
}

function attemptRowOf(d: QueryDocumentSnapshot): AttemptRowLike {
  const v = d.data();
  return {
    id: d.id,
    latihanId: (v.latihanId as string) ?? '',
    studentName: (v.studentName as string) ?? '',
    studentKelas: (v.studentKelas as string) ?? '',
    deviceId: (v.deviceId as string | null) ?? null,
    score: (v.score as number) ?? 0,
    correct: (v.correct as number) ?? 0,
    total: (v.total as number) ?? 0,
    durationMin: (v.durationMin as number | null) ?? null,
    answers: (v.answers as string) ?? '[]',
    finishedAt: v.finishedAt ? (v.finishedAt as Timestamp).toDate() : new Date(0),
  };
}

/** Semua baris nilai dari cloud (urut terbaru dulu).
 *  v3.17: tercache SWR — pindah tab Nilai/Analisa/Statistik tidak
 *  mengunduh ulang seluruh koleksi attempts (isi jawaban tiap siswa). */
export async function getAttemptRowsFromCloud(): Promise<AttemptRowLike[]> {
  return cached(
    'attempts:rows',
    30_000,
    async () => {
      const snap = await getDocs(collection(db, 'attempts'));
      const rows = snap.docs.map(attemptRowOf);
      return rows.sort((a, b) => b.finishedAt.getTime() - a.finishedAt.getTime());
    },
    { swr: true },
  );
}

/** Log Atur Ulang (tercache) — dibaca bersama tab Nilai. */
async function getResetLogRows(): Promise<ResetLogView[]> {
  return cached(
    'resetlog:rows',
    30_000,
    async () => {
      const snap = await getDocs(collection(db, 'resetLog'));
      return snap.docs
        .map((d) => {
          const v = d.data();
          return {
            id: d.id,
            studentName: (v.studentName as string) ?? '',
            studentKelas: (v.studentKelas as string) ?? '',
            materi: (v.materi as string) ?? '',
            deletedCount: (v.deletedCount as number) ?? 0,
            action: (v.action === 'hapus'
              ? 'hapus'
              : v.action === 'kelas'
                ? 'kelas'
                : v.action === 'ulang'
                  ? 'ulang'
                  : 'reset') as 'reset' | 'hapus' | 'kelas' | 'ulang',
            guruEmail: (v.guruEmail as string) ?? undefined,
            keterangan: (v.keterangan as string) ?? undefined,
            resetAt: v.resetAt ? (v.resetAt as Timestamp).toDate().toISOString() : new Date().toISOString(),
          };
        })
        .sort((a, b) => b.resetAt.localeCompare(a.resetAt))
        .slice(0, 200);
    },
    { swr: true },
  );
}

// ============================================================
// GET /api/guru/nilai — seluruh latihan + nilai + Log Reset
// ============================================================

export interface NilaiResult {
  ok: boolean;
  data?: LatihanWithAttempts[];
  resetLogs?: ResetLogView[];
  error?: string;
}

export async function getNilai(): Promise<NilaiResult> {
  try {
    await probeCloud();
    if (!cloudReady() || !isContentSeeded()) {
      // cloud belum aktif — tidak ada data nilai (banner menjelaskan)
      return { ok: true, data: [], resetLogs: [] };
    }
    const [latihanRows, attemptRows, resetLogs] = await Promise.all([
      sortLatihanRows(await getLatihanRowsFromCloud()),
      getAttemptRowsFromCloud(),
      getResetLogRows(),
    ]);
    const attemptsByLatihan = new Map<string, AttemptRowLike[]>();
    for (const a of attemptRows) {
      const cur = attemptsByLatihan.get(a.latihanId) ?? [];
      cur.push(a);
      attemptsByLatihan.set(a.latihanId, cur);
    }
    const data: LatihanWithAttempts[] = [];
    const kkmMap = await getKkmMap();
    for (const row of latihanRows) {
      let items: QuizItem[] = [];
      try {
        items = JSON.parse(row.items);
      } catch {
        items = [];
      }
      if (items.length === 0) continue;
      const kelas = row.kelas === 7 || row.kelas === 8 || row.kelas === 9 ? row.kelas : 7;
      data.push({
        id: row.id,
        kelas,
        title: row.title,
        target: row.target as LatihanWithAttempts['target'],
        published: row.published,
        kind: parseLatihanKind(row.kind ?? 'latihan'),
        kkm: kkmMap[kelas],
        prompts: items.map((it) => it.prompt),
        attempts: (attemptsByLatihan.get(row.id) ?? []).map((a) => {
          let answers: AttemptAnswer[] = [];
          try {
            answers = JSON.parse(a.answers);
          } catch {
            answers = [];
          }
          return {
            id: a.id,
            latihanId: a.latihanId,
            studentName: a.studentName,
            studentKelas: a.studentKelas,
            deviceId: a.deviceId,
            score: a.score,
            correct: a.correct,
            total: a.total,
            durationMin: a.durationMin ?? null,
            answers,
            finishedAt: a.finishedAt.toISOString(),
          };
        }),
      });
    }
    return { ok: true, data, resetLogs };
  } catch {
    return { ok: false, error: 'Gangguan server' };
  }
}

// ============================================================
// Bangun ulang penghitung attemptState satu latihan
// (setelah hapus nilai / atur ulang kesempatan — tetap akurat)
// ============================================================

export async function rebuildAttemptState(latihanId: string): Promise<void> {
  const [attemptSnap, stateSnap] = await Promise.all([
    getDocs(queryByLatihan('attempts', latihanId)),
    getDocs(queryByLatihan('attemptState', latihanId)),
  ]);
  const rows = attemptSnap.docs.map(attemptRowOf);
  const devices = new Map<string, { count: number; best: number }>();
  const names = new Map<string, { count: number; best: number; name: string; kelas: string }>();
  for (const r of rows) {
    const pct = r.total > 0 ? (r.correct / r.total) * 100 : 0;
    if (r.deviceId) {
      const cur = devices.get(r.deviceId) ?? { count: 0, best: 0 };
      cur.count += 1;
      cur.best = Math.max(cur.best, pct);
      devices.set(r.deviceId, cur);
    }
    const nk = `${normalizeStudentName(r.studentName)}__${normalizeStudentKelas(r.studentKelas)}`;
    const cur = names.get(nk) ?? {
      count: 0,
      best: 0,
      name: normalizeStudentName(r.studentName),
      kelas: normalizeStudentKelas(r.studentKelas),
    };
    cur.count += 1;
    cur.best = Math.max(cur.best, pct);
    names.set(nk, cur);
  }
  const desired = new Map<string, Record<string, unknown>>();
  for (const [dev, v] of devices) {
    // v3.15.0: ID dokumen kini memakai helper yang SAMA dengan sistem
    // penulisan (sanitasi "/" & "\") — dulu dirakit manual di sini, nama
    // siswa ber-"/" membuat doc() melempar & penghitung tak dibangun ulang.
    desired.set(deviceStateId(latihanId, dev), {
      latihanId,
      scope: 'device',
      count: v.count,
      best: v.best,
      updatedAt: serverTimestamp(),
    });
  }
  for (const [nk, v] of names) {
    desired.set(nameStateId(latihanId, { name: v.name, kelas: v.kelas }), {
      latihanId,
      scope: 'name',
      name: v.name,
      kelas: v.kelas,
      count: v.count,
      best: v.best,
      updatedAt: serverTimestamp(),
    });
  }
  const batch = writeBatch(db);
  for (const d of stateSnap.docs) {
    if (!desired.has(d.id)) batch.delete(d.ref);
  }
  for (const [id, fields] of desired) {
    batch.set(doc(db, 'attemptState', id), fields, { merge: true });
  }
  await batch.commit();
  // v3.17: penghitung baru saja ditulis ulang — buang cache state
  // (gerbang & chip pengerjaan siswa langsung akurat)
  invalidate([`state:${latihanId}__`, 'attempts:']);
}

/** email akun guru yang sedang login (jejak audit log) */
function currentGuruEmail(): string | null {
  // v7.0.1 — modul auth dimuat malas; tulis nilai hanya terjadi setelah
  // guru login (modul sudah pasti termuat), null bila belum.
  return authSudahMuat()?.currentUser?.email ?? null;
}

// ============================================================
// DELETE /api/guru/nilai?id= — hapus satu nilai
// ============================================================

export interface DeleteAttemptResult {
  ok: boolean;
  error?: string;
}

export async function deleteAttempt(id: string): Promise<DeleteAttemptResult> {
  if (!id) return { ok: false, error: 'id wajib' };
  await probeCloud();
  if (!cloudReady()) return { ok: false, error: CLOUD_OFFLINE_ERROR };
  try {
    const ref = doc(db, 'attempts', id);
    const snap = await getDoc(ref);
    if (!snap.exists()) return { ok: false, error: 'Hasil tidak ditemukan' };
    const data = snap.data();
    const latihanId = (data.latihanId as string) ?? '';
    // identitas latihan untuk jejak log (judul + jenis latihan/ulangan)
    const latihanSnap = latihanId ? await getDoc(doc(db, 'latihan', latihanId)) : null;
    const ldata = latihanSnap?.data();
    const kindLabel =
      ((ldata?.kind as string) ?? 'latihan') === 'ulangan' ? 'Ulangan' : 'Latihan';
    const title = ((ldata?.title as string) ?? '').trim() || 'Latihan tanpa judul';
    await deleteDoc(ref);
    // penghapusan satu nilai PUN dicatat — siapa dan di latihan mana
    await setDoc(doc(collection(db, 'resetLog')), {
      studentName: (data.studentName as string) ?? '',
      studentKelas: (data.studentKelas as string) ?? '',
      materi: `${kindLabel}: ${title}`,
      deletedCount: 1,
      action: 'hapus',
      guruEmail: currentGuruEmail(),
      resetAt: serverTimestamp(),
    });
    invalidate(['resetlog:']);
    if (latihanId) await rebuildAttemptState(latihanId);
    return { ok: true };
  } catch {
    return { ok: false, error: 'Gangguan server' };
  }
}

// ============================================================
// Ubah kelas siswa pada satu latihan/ulangan — koreksi salah
// ketik kelas saat siswa mengisi gerbang (mis. 7V → 7B).
// Semua percobaan milik siswa tsb dipindah, penghitung
// attemptState dibangun ulang, jejak dicatat di Log Atur Ulang.
// ============================================================

export interface UbahKelasResult {
  ok: boolean;
  jumlah?: number;
  error?: string;
}

export async function updateAttemptKelas(
  latihanId: string,
  namaNorm: string,
  kelasLama: string,
  kelasBaru: string,
): Promise<UbahKelasResult> {
  if (!latihanId) return { ok: false, error: 'id wajib' };
  const baru = normalizeStudentKelas(kelasBaru).trim().slice(0, 12);
  if (!baru) return { ok: false, error: 'Kelas baru wajib diisi' };
  if (baru === normalizeStudentKelas(kelasLama)) {
    return { ok: false, error: 'Kelas baru sama dengan kelas saat ini' };
  }
  await probeCloud();
  if (!cloudReady()) return { ok: false, error: CLOUD_OFFLINE_ERROR };
  try {
    // ambil seluruh percobaan latihan ini, saring milik siswa+kelas lama
    // (pencocokan memakai bentuk NORMAL — sama seperti pengelompokan rekap)
    const snap = await getDocs(queryByLatihan('attempts', latihanId));
    const targets = snap.docs.filter((d) => {
      const v = d.data();
      return (
        normalizeStudentName((v.studentName as string) ?? '') === namaNorm &&
        normalizeStudentKelas((v.studentKelas as string) ?? '') === normalizeStudentKelas(kelasLama)
      );
    });
    if (targets.length === 0) return { ok: false, error: 'Percobaan siswa ini tidak ditemukan' };

    const batch = writeBatch(db);
    for (const d of targets) {
      batch.update(d.ref, { studentKelas: baru });
    }
    await batch.commit();

    // identitas latihan untuk jejak log
    const latihanSnap = await getDoc(doc(db, 'latihan', latihanId));
    const ldata = latihanSnap.data();
    const kindLabel = ((ldata?.kind as string) ?? 'latihan') === 'ulangan' ? 'Ulangan' : 'Latihan';
    const title = ((ldata?.title as string) ?? '').trim() || 'Latihan tanpa judul';
    await setDoc(doc(collection(db, 'resetLog')), {
      studentName: (targets[0].data().studentName as string) ?? '',
      studentKelas: baru,
      materi: `${kindLabel}: ${title}`,
      deletedCount: 0,
      action: 'kelas',
      guruEmail: currentGuruEmail(),
      keterangan: `Kelas diperbaiki: ${normalizeStudentKelas(kelasLama)} → ${baru} (${targets.length} percobaan)`,
      resetAt: serverTimestamp(),
    });
    invalidate(['resetlog:']);

    // penghitung nama+kelas berubah kunci — bangun ulang dari percobaan tersisa
    await rebuildAttemptState(latihanId);
    return { ok: true, jumlah: targets.length };
  } catch {
    return { ok: false, error: 'Gangguan server' };
  }
}

