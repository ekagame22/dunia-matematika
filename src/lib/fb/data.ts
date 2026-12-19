// ============================================================
// DUNIA MATEMATIKA — Lapisan data siswa & publik (Firestore)
// Port 1:1 dari route API lama (SQLite) → Firestore langsung
// dari browser. Bentuk hasil SAMA persis dengan respons API
// lama sehingga tampilan tidak perlu berubah logika.
//
// Mode LOKAL (rules belum diterapkan / offline):
//   baca → seed terbundel (materi tetap tampil untuk siswa),
//   tulis → antrian lokal (hasil latihan tidak hilang),
//   antrian terkirim otomatis via flushPendingWrites().
// ============================================================

import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  type DocumentData,
  type DocumentReference,
  type DocumentSnapshot,
} from 'firebase/firestore';
import { db } from '../firebase';
import { cloudMode, cloudReady, isContentSeeded, probeCloud } from './cloud';
import { cached, invalidate } from './cache';
import {
  dequeueAt,
  enqueue,
  purgeLegacyVisits,
  queuedAttemptBest,
  queuedAttemptCount,
  readQueue,
  type AttemptQueuePayload,
} from './queue';
import {
  latihanRowToParsed,
  latihanRowToSummary,
  materiRowToView,
  seedBundle,
  sortLatihanRows,
  sortMateriRows,
  toDate,
  toKelas,
  type LatihanRowLike,
  type MateriRowLike,
} from './convert';
import { htmlToPlainText } from '@/lib/sanitize-html';
import {
  ACCESS_CODE_LENGTH,
  DEFAULT_KKM,
  normalizeStudentKelas,
  normalizeStudentName,
  parseLatihanKind,
  windowStatus,
  type AttemptAnswer,
  type CustomMateri,
  type KelasContent,
  type KelasId,
  type LatihanSummary,
  type MateriBerandaItem,
  type MateriSection,
} from '@/lib/content/types';
// v4: validasi kirim-nilai siswa kini TANPA pustaka (validasiAttempt
// lokal, aturan identik attemptSchema) — zod murni jalur guru/server.
import type {
  AttemptSubmitResult,
  LatihanFull,
  LatihanMeta,
  StudentInfo,
} from '@/lib/latihan';

// ============================================================
// Helper mode baca
// ============================================================

/** Pastikan sonda cloud sudah selesai lalu tentukan sumber baca:
 *  cloud aktif + konten sudah di-seed → Firestore; selain itu seed. */
async function seedFallbackActive(): Promise<boolean> {
  await probeCloud();
  return cloudMode() !== 'cloud' || !isContentSeeded();
}

// ============================================================
// v3.17 — PERCEPATAN MUAT DATA
// 1) Cache SWR (lihat ./cache.ts): layar yang berkunjung ulang
//    menimbang data yang sudah ada — pindah halaman terasa instan.
// 2) Kueri terfilter per kelas/status terbit: hub kelas & beranda
//    hanya mengunduh dokumen yang benar-benar diperlukan, bukan
//    seluruh koleksi tiga kelas sekaligus.
// 3) Jumlah soal, ringkasan & penghitung dihitung SEKALI lalu
//    dipakai ulang dari cache — bukan dibaca ulang tiap layar.
// ============================================================

/** masa segar cache koleksi (SWR: basi tetap dipakai sambil digarap ulang) */
const TTL_ROWS = 60_000;
/** KKM sangat jarang berubah */
const TTL_KKM = 120_000;
/** penghitung pengerjaan — singkat & TANPA SWR supaya gerbang batas
 *  pengerjaan tetap akurat; jalur kirim hasil selalu baca FRESH */
const TTL_STATE = 20_000;

// ---------------- baris materi ----------------

function seedMateriRows(): MateriRowLike[] {
  return seedBundle.materi.map((m) => ({
    ...m,
    createdAt: new Date(m.createdAt),
    updatedAt: new Date(m.updatedAt),
  }));
}

/** Materi TERBIT milik satu kelas (hub kelas) — kueri terfilter:
 *  hanya dokumen kelas itu yang ikut diunduh, bukan seluruh koleksi. */
async function getMateriRowsByKelas(kelas: number): Promise<MateriRowLike[]> {
  return cached(
    `materi:kelas:${kelas}`,
    TTL_ROWS,
    async () => {
      const snap = await getDocs(
        query(collection(db, 'materi'), where('kelas', '==', kelas), where('published', '==', true)),
      );
      return snap.docs.map((d) => materiRowOf(d));
    },
    { swr: true },
  );
}

/** Semua materi TERBIT (beranda) — dulu mengunduh seluruh koleksi
 *  termasuk draf yang tidak pernah ditampilkan. */
async function getPublishedMateriRows(): Promise<MateriRowLike[]> {
  return cached(
    'materi:pub',
    TTL_ROWS,
    async () => {
      const snap = await getDocs(query(collection(db, 'materi'), where('published', '==', true)));
      return snap.docs.map((d) => materiRowOf(d));
    },
    { swr: true },
  );
}

/** Semua baris materi dari cloud (penyaringan publik per pemanggil) —
 *  jalur GURU (perlu isi lengkap + draf). */
export async function getMateriRowsFromCloud(): Promise<MateriRowLike[]> {
  return cached(
    'materi:full',
    TTL_ROWS,
    async () => {
      const snap = await getDocs(collection(db, 'materi'));
      return snap.docs.map((d) => materiRowOf(d));
    },
    { swr: true },
  );
}

function materiRowOf(d: DocumentSnapshot<DocumentData>): MateriRowLike {
  const v = d.data() ?? {};
  return {
    id: d.id,
    kelas: (v.kelas as number) ?? 7,
    title: (v.title as string) ?? '',
    order: (v.order as number) ?? 0,
    published: (v.published as boolean) ?? true,
    sections: (v.sections as string) ?? '[]',
    htmlFull: (v.htmlFull as string | null) ?? null,
    createdAt: toDate(v.createdAt as Timestamp | undefined),
    updatedAt: toDate(v.updatedAt as Timestamp | undefined),
  };
}

function latihanRowOf(d: DocumentSnapshot<DocumentData>): LatihanRowLike {
  const v = d.data() ?? {};
  return {
    id: d.id,
    kelas: (v.kelas as number) ?? 7,
    title: (v.title as string) ?? '',
    target: (v.target as string) ?? 'umum',
    order: (v.order as number) ?? 0,
    published: (v.published as boolean) ?? true,
    kind: (v.kind as string | null) ?? 'latihan',
    accessCode: (v.accessCode as string | null) ?? null,
    timeLimit: (v.timeLimit as number | null) ?? null,
    openAt: v.openAt ? toDate(v.openAt as Timestamp) : null,
    closeAt: v.closeAt ? toDate(v.closeAt as Timestamp) : null,
    briefing: (v.briefing as string | null) ?? null,
    items: (v.items as string) ?? '[]',
    createdAt: toDate(v.createdAt as Timestamp | undefined),
    updatedAt: toDate(v.updatedAt as Timestamp | undefined),
  };
}

// (v3.17) getMateriRows & getLatihanRows dihapus — semua pemanggil
// kini lewat getMateriLiteRows / getLatihanLiteRows (daftar) atau
// getMateriRowsFromCloud / getLatihanRowsFromCloud (isi penuh).

// ---------------- baris latihan ----------------

function seedLatihanRows(): LatihanRowLike[] {
  return seedBundle.latihan.map((l) => ({
    ...l,
    openAt: l.openAt ? new Date(l.openAt) : null,
    closeAt: l.closeAt ? new Date(l.closeAt) : null,
    createdAt: new Date(l.createdAt),
    updatedAt: new Date(l.updatedAt),
  }));
}

export async function getLatihanRowsFromCloud(): Promise<LatihanRowLike[]> {
  return cached(
    'latihan:full',
    TTL_ROWS,
    async () => {
      const snap = await getDocs(collection(db, 'latihan'));
      return snap.docs.map((d) => latihanRowOf(d));
    },
    { swr: true },
  );
}

/** Latihan TERBIT milik satu kelas (hub kelas) — kueri terfilter:
 *  hanya dokumen kelas itu yang ikut diunduh, bukan seluruh koleksi. */
export async function getLatihanRowsByKelas(kelas: number): Promise<LatihanRowLike[]> {
  return cached(
    `latihan:kelas:${kelas}`,
    TTL_ROWS,
    async () => {
      const snap = await getDocs(
        query(collection(db, 'latihan'), where('kelas', '==', kelas), where('published', '==', true)),
      );
      return snap.docs.map((d) => latihanRowOf(d));
    },
    { swr: true },
  );
}

/** Latihan TERBIT pada satu materi (bagian latihan di halaman materi) */
export async function getLatihanRowsByTarget(target: string): Promise<LatihanRowLike[]> {
  return cached(
    `latihan:target:${target}`,
    TTL_ROWS,
    async () => {
      const snap = await getDocs(
        query(collection(db, 'latihan'), where('target', '==', target), where('published', '==', true)),
      );
      return snap.docs.map((d) => latihanRowOf(d));
    },
    { swr: true },
  );
}

// (v3.17) getLatihanRows dihapus — lihat catatan di atas.

async function getLatihanRowById(id: string): Promise<LatihanRowLike | null> {
  if (await seedFallbackActive()) {
    return seedLatihanRows().find((l) => l.id === id) ?? null;
  }
  return cached(
    `latihan:doc:${id}`,
    TTL_ROWS,
    async () => {
      const snap = await getDoc(doc(db, 'latihan', id));
      return snap.exists() ? latihanRowOf(snap) : null;
    },
    { swr: true },
  );
}

// ---------------- KKM ----------------

/** KKM satu kelas (default 70) — publik, dibaca siswa untuk status Tuntas.
 *  v3.17: lewat getKkmMap yang tercache — gerbang & daftar latihan
 *  tidak lagi menunggu round-trip KKM tersendiri. */
export async function getKkm(kelas: KelasId | number): Promise<number> {
  const map = await getKkmMap();
  return map[kelas] ?? DEFAULT_KKM;
}

/** KKM ketiga kelas sekaligus (tercache) */
export async function getKkmMap(): Promise<Record<number, number>> {
  const map: Record<number, number> = { 7: DEFAULT_KKM, 8: DEFAULT_KKM, 9: DEFAULT_KKM };
  for (const k of seedBundle.kkm) map[k.kelas] = k.value;
  if (await seedFallbackActive()) return map;
  const cloud = await cached(
    'kkm:map',
    TTL_KKM,
    async () => {
      const hasil: Record<number, number> = {};
      const snap = await getDocs(collection(db, 'kkm'));
      for (const d of snap.docs) {
        const k = Number(d.id);
        const v = d.data()?.value as number | undefined;
        if (Number.isFinite(k) && v && Number.isFinite(v)) hasil[k] = v;
      }
      return hasil;
    },
    { swr: true },
  );
  return { ...map, ...cloud };
}

// ============================================================
// GET /api/materi — daftar materi beranda
// ============================================================

function ringkasanOf(sections: MateriSection[]): string {
  const first = sections.find((s) => (s.html ?? '').trim().length > 0 || s.penjelasan.trim().length > 0);
  if (!first) return 'Materi dari gurumu.';
  const raw = first.html ? htmlToPlainText(first.html) : first.penjelasan;
  const clean = raw
    .replace(/[#*_>`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return clean.length > 160 ? `${clean.slice(0, 157)}…` : clean;
}

/** v7.4 — ringkasan DARI htmlFull dipangkas ke 1–2 baris pratinjau.
 *  Dulu teks PENUH materi diteruskan apa adanya: baris materi beranda
 *  (dengan line-clamp) tetap tampak benar, tetapi seluruh isi materi
 *  ikut terbawa di DOM & payload daftar — pemborosan besar untuk
 *  puluhan materi. Satu batas 160 karakter, sama dengan ringkasanOf. */
function ringkasanFullOf(htmlFull: string): string {
  const clean = htmlToPlainText(htmlFull).replace(/\s+/g, ' ').trim();
  return clean.length > 160 ? `${clean.slice(0, 157)}…` : clean;
}

export async function getBerandaMateri(): Promise<MateriBerandaItem[]> {
  try {
    // mode LOKAL (rules belum terpasang / offline): materi seed tetap tampil
    if (await seedFallbackActive()) {
      const rows = sortMateriRows(seedMateriRows().filter((r) => r.published));
      const data: MateriBerandaItem[] = [];
      for (const row of rows) {
        let sections: MateriSection[] = [];
        try {
          sections = JSON.parse(row.sections);
        } catch {
          sections = [];
        }
        const htmlFull = (row.htmlFull ?? '').trim();
        if (sections.length === 0 && htmlFull.length === 0) continue;
        data.push({
          target: `custom:${row.id}`,
          kelas: toKelas(row.kelas),
          title: row.title,
          ringkasan: htmlFull.length > 0 ? ringkasanFullOf(htmlFull) : ringkasanOf(sections),
          sectionCount: sections.length,
          createdAt: row.createdAt.toISOString(),
        });
      }
      return data;
    }
    // v3.17: hanya materi TERBIT yang diunduh (draf tidak ikut),
    // dan hasil kueri tercache — beranda berkunjung ulang instan
    const rows = sortMateriRows(await getPublishedMateriRows());
    const data: MateriBerandaItem[] = [];
    for (const row of rows) {
      let sections: MateriSection[] = [];
      try {
        sections = JSON.parse(row.sections);
      } catch {
        sections = [];
      }
      const htmlFull = (row.htmlFull ?? '').trim();
      if (sections.length === 0 && htmlFull.length === 0) continue;
      data.push({
        target: `custom:${row.id}`,
        kelas: toKelas(row.kelas),
        title: row.title,
        ringkasan: htmlFull.length > 0 ? ringkasanFullOf(htmlFull) : ringkasanOf(sections),
        sectionCount: sections.length,
        createdAt: row.createdAt.toISOString(),
      });
    }
    return data;
  } catch {
    return [];
  }
}

// ============================================================
// GET /api/kelas/content — daftar materi satu kelas
// ============================================================

export async function getKelasContent(kelas: KelasId): Promise<KelasContent> {
  try {
    // mode LOKAL: daftar isi dari seed terbundel
    if (await seedFallbackActive()) {
      const rows = sortMateriRows(seedMateriRows().filter((r) => r.published && r.kelas === kelas));
      return { materi: rows.map((m) => ({ id: m.id, title: m.title })) };
    }
    // v3.17: kueri terfilter per kelas — dokumen kelas lain tidak ikut
    const rows = sortMateriRows(await getMateriRowsByKelas(kelas));
    return { materi: rows.map((m) => ({ id: m.id, title: m.title })) };
  } catch {
    return { materi: [] };
  }
}

// ============================================================
// GET /api/kelas/materi?id= — isi lengkap satu materi
// (guru boleh melihat yang belum tayang — pratinjau draf)
// ============================================================

export interface MateriFetchResult {
  data: CustomMateri | null;
  error?: string;
}

export async function getMateriById(id: string, allowUnpublished = false): Promise<MateriFetchResult> {
  if (!id) return { data: null, error: 'Parameter id wajib' };
  try {
    let row: MateriRowLike | null = null;
    if (await seedFallbackActive()) {
      row = seedMateriRows().find((m) => m.id === id) ?? null;
    } else {
      // v3.17: dokumen tercache — membuka ulang materi yang sama instan
      row = await cached(
        `materi:doc:${id}`,
        TTL_ROWS,
        async () => {
          const snap = await getDoc(doc(db, 'materi', id));
          return snap.exists() ? materiRowOf(snap) : null;
        },
        { swr: true },
      );
    }
    if (!row || (!row.published && !allowUnpublished)) {
      return { data: null, error: 'Materi tidak ditemukan' };
    }
    return { data: materiRowToView(row) };
  } catch {
    return { data: null, error: 'Materi tidak dapat dimuat. Periksa koneksi lalu coba lagi.' };
  }
}

// ============================================================
// Penghitung pengerjaan (koleksi attemptState — publik).
// Tabel attempts kini hanya bisa dibaca guru (privasi nilai),
// jadi batas pengerjaan untuk siswa dilayani dua dokumen
// penghitung per (latihan, identitas):
//   attemptState/{latihanId}__d_{deviceId}  → hitungan per perangkat
//   attemptState/{latihanId}__n_{nama}__{kelas} → hitungan + nilai terbaik
// ============================================================

/** ID penghitung per perangkat — dibagi ke guru-nilai (rebuild) agar
 *  penulisan & pembangunan ulang menghasilkan ID yang persis sama. */
export function deviceStateId(latihanId: string, deviceId: string): string {
  // v3.14.1: ID dokumen Firestore TIDAK BOLEH memuat "/" — nama
  // perangkat/nama siswa dibersihkan supaya doc() tidak melempar
  // (ID lama tanpa "/" tidak berubah → data lama tetap cocok).
  return `${latihanId}__d_${deviceId}`.replace(/[/\\]/g, '');
}

export function nameStateId(latihanId: string, student: StudentInfo): string {
  return `${latihanId}__n_${normalizeStudentName(student.name)}__${normalizeStudentKelas(student.kelas)}`.replace(
    /[/\\]/g,
    '',
  );
}

interface AttemptStateView {
  count: number;
  best: number | null;
  /** kesempatan tambahan yang diberikan guru ("Beri Kesempatan Ulang") —
   *  riwayat nilai TIDAK dihapus, hanya batas pengerjaan yang dinaikkan */
  chances: number;
}

function studentOk(student: StudentInfo | null | undefined): student is StudentInfo {
  return !!student && student.name.trim().length >= 2 && student.kelas.trim().length > 0;
}

async function readAttemptState(
  latihanId: string,
  student: StudentInfo | null | undefined,
  deviceId: string | null,
  opts: { fresh?: boolean } = {},
): Promise<AttemptStateView> {
  if (cloudMode() !== 'cloud') return { count: 0, best: null, chances: 0 };
  const reads: string[] = [];
  if (deviceId) reads.push(deviceStateId(latihanId, deviceId));
  if (studentOk(student)) reads.push(nameStateId(latihanId, student));
  if (reads.length === 0) return { count: 0, best: null, chances: 0 };
  // v3.17: penghitung tercache per (latihan, perangkat, nama) — hub
  // kelas yang menampilkan N latihan tidak lagi mengirim 2N permintaan
  // tiap kali dibuka. TTL singkat + TANPA SWR supaya gerbang batas
  // pengerjaan tetap akurat; jalur kirim hasil memakai fresh:true.
  const key = `state:${reads.sort().join('|')}`;
  return cached(
    key,
    TTL_STATE,
    async () => {
      try {
        const snaps = await Promise.all(reads.map((id) => getDoc(doc(db, 'attemptState', id))));
        let count = 0;
        let best = -1;
        let chances = 0;
        for (const snap of snaps) {
          if (!snap.exists()) continue;
          const v = snap.data();
          count = Math.max(count, (v.count as number) ?? 0);
          best = Math.max(best, (v.best as number) ?? -1);
          chances = Math.max(chances, (v.chances as number) ?? 0);
        }
        return { count, best: best >= 0 ? Math.round(best * 100) / 100 : null, chances };
      } catch {
        return { count: 0, best: null, chances: 0 };
      }
    },
    { fresh: opts.fresh },
  );
}

function studentStatsExtras(
  latihanId: string,
  student: StudentInfo,
  deviceId: string | null,
  state: AttemptStateView,
): { attemptsUsed: number; bestAccuracy: number | null; extraChances: number } {
  const queued = queuedAttemptCount(
    latihanId,
    student.name,
    student.kelas,
    deviceId,
    normalizeStudentName,
    normalizeStudentKelas,
  );
  const attemptsUsed = state.count + queued;
  if (attemptsUsed === 0) return { attemptsUsed: 0, bestAccuracy: null, extraChances: state.chances };
  const queuedBest = queuedAttemptBest(
    latihanId,
    student.name,
    student.kelas,
    deviceId,
    normalizeStudentName,
    normalizeStudentKelas,
  );
  const best = Math.max(state.best ?? 0, queuedBest);
  return {
    attemptsUsed,
    bestAccuracy: Math.round(best * 100) / 100,
    extraChances: state.chances,
  };
}

async function attachStudentStats<T extends object>(
  entry: T,
  latihanId: string,
  student: StudentInfo | null,
  deviceId: string | null,
): Promise<T & { attemptsUsed?: number; bestAccuracy?: number | null }> {
  if (!studentOk(student)) return entry;
  const state = await readAttemptState(latihanId, student, deviceId);
  return { ...entry, ...studentStatsExtras(latihanId, student, deviceId, state) };
}

// ============================================================
// GET /api/kelas/latihan — empat mode (meta / isi / target / kelas)
// ============================================================

function itemCountOf(row: { items: string }): number {
  try {
    const items = JSON.parse(row.items) as unknown[];
    return Array.isArray(items) ? items.length : 0;
  } catch {
    return 0;
  }
}

/** ?id=…&meta=1 — ringkasan gerbang (tanpa isi soal & tanpa kode).
 *  v3.17: dokumen latihan & KKM tercache — membuka ulang gerbang
 *  latihan yang sama (atau dari hub yang sudah termuat) instan. */
export async function getLatihanMeta(
  id: string,
  student?: StudentInfo | null,
  deviceId?: string | null,
): Promise<LatihanMeta | null> {
  try {
    const row = await getLatihanRowById(id);
    if (!row || !row.published) return null;
    const status = windowStatus(
      row.openAt ? row.openAt.toISOString() : null,
      row.closeAt ? row.closeAt.toISOString() : null,
    );
    if (status !== 'open') return null;
    const count = itemCountOf(row);
    if (count === 0) return null;
    const kkm = await getKkm(toKelas(row.kelas));
    // v3.15.0: attemptsUsed dilampirkan saat identitas tersimpan dikirim —
    // gerbang "Batas Pengerjaan Tercapai" (tolak-dini) hidup kembali;
    // dulu dialog itu tak pernah muncul karena meta selalu tanpa statistik.
    const meta: LatihanMeta = {
      id: row.id,
      title: row.title,
      kind: (row.kind ?? 'latihan') === 'ulangan' ? 'ulangan' : 'latihan',
      count,
      requiresCode: !!row.accessCode && row.accessCode.length === ACCESS_CODE_LENGTH,
      timeLimit: row.timeLimit ?? null,
      kkm,
      openAt: row.openAt ? row.openAt.toISOString() : null,
      closeAt: row.closeAt ? row.closeAt.toISOString() : null,
    };
    return await attachStudentStats(meta, id, student ?? null, deviceId ?? null);
  } catch {
    return null;
  }
}

export interface LatihanFetchOutcome {
  latihan: LatihanFull | null;
  error?: string;
  code?: string;
}

/** ?id=… — ISI PENUH untuk PRATINJAU GURU (tanpa kode akses & tanpa
 *  gerbang jadwal — guru bebas mengecek soal, kunci & pembahasan).
 *  Hanya dipanggil dari panel guru (bukan alur siswa). */
export async function getLatihanGuruPreview(id: string): Promise<LatihanFetchOutcome> {
  try {
    const row = await getLatihanRowById(id);
    if (!row) return { latihan: null, error: 'Latihan tidak ditemukan.' };
    const parsed = latihanRowToParsed(row);
    if (!parsed) return { latihan: null, error: 'Latihan tidak dapat dimuat.' };
    const kkm = await getKkm(toKelas(row.kelas));
    return { latihan: { ...parsed, kkm } };
  } catch {
    return { latihan: null, error: 'Latihan tidak dapat dimuat. Periksa koneksi lalu coba lagi.' };
  }
}

/** ?id=…&code=XXXX — isi lengkap untuk dikerjakan (kode divalidasi) */
export async function getLatihanFull(
  id: string,
  code: string,
  student?: StudentInfo | null,
  deviceId?: string | null,
): Promise<LatihanFetchOutcome> {
  try {
    const row = await getLatihanRowById(id);
    if (!row || !row.published) {
      return { latihan: null, error: 'Latihan tidak ditemukan atau tidak aktif.' };
    }
    const openAt = row.openAt ? row.openAt.toISOString() : null;
    const closeAt = row.closeAt ? row.closeAt.toISOString() : null;
    const status = windowStatus(openAt, closeAt);
    if (status === 'scheduled') {
      return { latihan: null, code: 'scheduled', error: `Latihan ini baru dibuka ${openAt}.` };
    }
    if (status === 'closed') {
      return { latihan: null, code: 'closed', error: 'Masa pengerjaan latihan ini sudah ditutup.' };
    }
    const parsed = latihanRowToParsed(row);
    if (!parsed) return { latihan: null, error: 'Latihan tidak dapat dimuat.' };
    if (row.accessCode && row.accessCode.length === ACCESS_CODE_LENGTH && code !== row.accessCode) {
      return { latihan: null, code: 'wrong-code', error: 'Kode akses salah. Mintalah kode yang benar kepada gurumu.' };
    }
    // KKM + statistik pengerjaan diambil BERSAMAAN (dulu bergiliran → lambat)
    const [kkm, state] = await Promise.all([
      getKkm(toKelas(row.kelas)),
      studentOk(student) ? readAttemptState(id, student, deviceId ?? null) : Promise.resolve(null),
    ]);
    let data: LatihanFull = { ...parsed, kkm };
    if (state && studentOk(student)) {
      data = { ...data, ...studentStatsExtras(id, student, deviceId ?? null, state) };
    }
    return { latihan: data };
  } catch {
    return { latihan: null, error: 'Latihan tidak dapat dimuat. Periksa koneksi lalu coba lagi.' };
  }
}

/** ?target=custom:<id> — daftar latihan pada satu materi */
export async function getLatihanList(
  target: string,
  student?: StudentInfo | null,
  deviceId?: string | null,
): Promise<LatihanSummary[]> {
  try {
    if (await seedFallbackActive()) {
      const rows = sortLatihanRows(
        seedLatihanRows().filter((r) => r.published && r.target === target),
      ).filter((r) => itemCountOf(r) !== 0);
      if (rows.length === 0) return [];
      const kkmMap = await getKkmMap();
      return await Promise.all(
        rows.map((row) =>
          attachStudentStats(
            latihanRowToSummary(row, kkmMap[toKelas(row.kelas)] ?? DEFAULT_KKM, false),
            row.id,
            student ?? null,
            deviceId ?? null,
          ),
        ),
      );
    }
    // v3.17: kueri terfilter target+terbit, tercache SWR — bagian
    // latihan di halaman materi berkunjung ulang tanpa unduhan ulang
    const rows = sortLatihanRows(await getLatihanRowsByTarget(target)).filter(
      (r) => itemCountOf(r) !== 0,
    );
    if (rows.length === 0) return [];
    // KKM dibaca SEKALI untuk semua baris; statistik tiap latihan
    // diambil BERSAMAAN (dulu menunggu bergiliran → daftar terasa lambat)
    const kkmMap = await getKkmMap();
    return await Promise.all(
      rows.map((row) =>
        attachStudentStats(
          latihanRowToSummary(row, kkmMap[toKelas(row.kelas)] ?? DEFAULT_KKM, false),
          row.id,
          student ?? null,
          deviceId ?? null,
        ),
      ),
    );
  } catch {
    return [];
  }
}

/** ?kelas=7 — semua latihan satu kelas (hub kelas) */
export async function getLatihanByKelas(
  kelas: KelasId,
  student?: StudentInfo | null,
  deviceId?: string | null,
): Promise<(LatihanSummary & { target: string })[]> {
  try {
    if (await seedFallbackActive()) {
      const rows = sortLatihanRows(
        seedLatihanRows().filter((r) => r.published && r.kelas === kelas),
      ).filter((r) => itemCountOf(r) !== 0);
      if (rows.length === 0) return [];
      const kkm = await getKkm(kelas);
      return await Promise.all(
        rows.map((row) =>
          attachStudentStats(
            latihanRowToSummary(row, kkm, true) as LatihanSummary & { target: string },
            row.id,
            student ?? null,
            deviceId ?? null,
          ),
        ),
      );
    }
    // v3.17: kueri terfilter kelas+terbit — latihan kelas lain tidak
    // ikut diunduh; hasil tercache SWR sehingga buka-tutup hub cepat
    const rows = sortLatihanRows(await getLatihanRowsByKelas(kelas)).filter(
      (r) => itemCountOf(r) !== 0,
    );
    if (rows.length === 0) return [];
    const kkm = await getKkm(kelas);
    // statistik tiap latihan diambil BERSAMAAN (bukan bergiliran)
    return await Promise.all(
      rows.map((row) =>
        attachStudentStats(
          latihanRowToSummary(row, kkm, true) as LatihanSummary & { target: string },
          row.id,
          student ?? null,
          deviceId ?? null,
        ),
      ),
    );
  } catch {
    return [];
  }
}

/** Cek jumlah pengerjaan satu siswa pada satu latihan */
export async function checkAttemptsUsed(
  id: string,
  student: StudentInfo,
  deviceId?: string | null,
): Promise<number> {
  try {
    const state = await readAttemptState(id, student, deviceId ?? null);
    return studentStatsExtras(id, student, deviceId ?? null, state).attemptsUsed;
  } catch {
    return 0;
  }
}

// ============================================================
// POST /api/latihan/attempt — kirim hasil pengerjaan siswa
// Batas (latihan 2x / ulangan 1x) kini ditegakkan dari penghitung
// attemptState + antrian lokal — semantik sama dengan server lama.
// ============================================================

export interface AttemptSubmitInput {
  latihanId: string;
  studentName: string;
  studentKelas: string;
  deviceId?: string | null;
  score: number;
  correct: number;
  total: number;
  durationMin?: number | null;
  answers: AttemptAnswer[];
}

/**
 * Validasi pengiriman hasil pengerjaan (v4) — TANPA pustaka:
 * aturan sama persis dengan attemptSchema (content/schema.ts, dipakai
 * server & jalur guru), tapi ditulis tangan di sini supaya jalur
 * SISWA tidak menarik pustaka validasi zod (±65 KB gzip) sama sekali
 * — statis maupun lenyap. Pesan galat Indonesia tetap sama.
 */
function validasiAttempt(input: AttemptSubmitInput): string | null {
  if (!(input.latihanId ?? '').trim()) return 'latihanId: Latihan tidak valid';
  const nama = (input.studentName ?? '').trim();
  if (nama.length < 2 || nama.length > 60) return 'studentName: Nama minimal 2 karakter';
  if (!(input.studentKelas ?? '').trim()) return 'studentKelas: Kelas wajib diisi';
  if (input.deviceId != null && input.deviceId !== '') {
    const d = String(input.deviceId).trim();
    if (d.length < 6 || d.length > 64) return 'deviceId: Perangkat tidak valid';
  }
  if (typeof input.score !== 'number' || !Number.isFinite(input.score) || input.score < 0 || input.score > 100) {
    return 'score: Nilai maksimal 100';
  }
  if (!Number.isInteger(input.correct) || input.correct < 0 || input.correct > 25) {
    return 'correct: Jumlah jawaban benar tidak valid';
  }
  if (!Number.isInteger(input.total) || input.total < 1 || input.total > 25) {
    return 'total: Jumlah soal tidak valid';
  }
  if (input.durationMin != null) {
    if (typeof input.durationMin !== 'number' || input.durationMin < 0 || input.durationMin > 600) {
      return 'durationMin: Durasi pengerjaan tidak valid';
    }
  }
  if (!Array.isArray(input.answers) || input.answers.length > 25) return 'answers: Jawaban tidak valid';
  for (const a of input.answers) {
    if (a.outcome !== 'correct' && a.outcome !== 'wrong' && a.outcome !== 'timeout') {
      return 'answers.outcome: Hasil jawaban tidak valid';
    }
    if (a.chosen != null && String(a.chosen).length > 120) return 'answers.chosen: Jawaban siswa tidak valid';
    if (String(a.correct ?? '').length > 120) return 'answers.correct: Kunci jawaban tidak valid';
    if (typeof a.points !== 'number' || a.points < 0 || a.points > 100) {
      return 'answers.points: Poin soal tidak valid (maks 100)';
    }
  }
  return null;
}

/** ID dokumen attempt DETERMINISTIK dari isi payload (v3.14.1):
 *  pengiriman ulang entri antrian yang sama (mis. addDoc sukses lalu
 *  penghitung gagal) MENIMPA dokumen yang sama alih-alih menduplikasi
 *  baris nilai di buku guru. Dua pengerjaan berbeda selalu punya
 *  finishedAt berbeda → ID berbeda. */
function attemptDocId(p: AttemptQueuePayload): string {
  const src = `${p.latihanId}|${normalizeStudentName(p.studentName)}|${normalizeStudentKelas(p.studentKelas)}|${p.finishedAt}`;
  // FNV-1a 32-bit dua arah → 16 digit hex (bentrokan ~2^-64 — aman)
  let h = 0x811c9dc5;
  for (let i = 0; i < src.length; i++) {
    h ^= src.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  const a = h.toString(16).padStart(8, '0');
  h = 0x811c9dc5;
  for (let i = src.length - 1; i >= 0; i--) {
    h ^= src.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  const b = h.toString(16).padStart(8, '0');
  return `at_${a}${b}`;
}

/** Tulis DOKUMEN NILAI (koleksi `attempts` — hanya guru yang boleh
 *  membaca). setDoc ID deterministik → idempoten terhadap kirim ulang.
 *  Bila setDoc gagal, ada dua kemungkinan: (a) KEGAGALAN JARINGAN —
 *  penghitung di bawah ikut gagal dan error diteruskan supaya antrian
 *  mencoba lagi; (b) KIRIM ULANG — dokumen ID sama SUDAH tertulis dan
 *  rules publik menolak update → data nilai sudah aman, LANJUT ke
 *  penghitung lalu dequeue. */
async function tulisDokumenNilai(payload: AttemptQueuePayload): Promise<void> {
  const attemptId = attemptDocId(payload);
  try {
    await setDoc(doc(db, 'attempts', attemptId), {
      latihanId: payload.latihanId,
      studentName: payload.studentName,
      studentKelas: payload.studentKelas,
      deviceId: payload.deviceId ?? null,
      score: payload.score,
      correct: payload.correct,
      total: payload.total,
      durationMin: payload.durationMin ?? null,
      answers: JSON.stringify(payload.answers ?? []),
      finishedAt: Timestamp.fromDate(new Date(payload.finishedAt)),
    });
  } catch (e) {
    // Hanya PERMISSION-DENIED yang ditoleransi: dokumen ID deterministik
    // yang sama sudah tertulis sebelumnya (kirim ulang antrian — rules
    // publik mengizinkan create saja) → data nilai SUDAH aman.
    // Kegagalan lain (jaringan putus dsb.) DITERUSKAN supaya antrian
    // mencoba lagi — tidak ada data hilang.
    const kode = (e as { code?: string })?.code ?? '';
    if (kode !== 'permission-denied') throw e;
  }
}

/** Naikkan KEDUA penghitung publik (batas pengerjaan + nilai terbaik)
 *  dalam SATU transaksi Firestore (v4.14 — dulu dua transaksi
 *  bergiliran = 2× round-trip). `lastAttemptId` membuat penghitung
 *  IKUT idempoten; bila rules Firebase yang terpasang masih versi
 *  lama (belum mengizinkan field lastAttemptId), tulis ulang TANPA
 *  field itu — batas & nilai terbaik tetap berfungsi.
 *  Transaksi baca-saja (semua sudah terhitung) diselesaikan tanpa
 *  tulisan apa pun. */
async function naikkanPenghitung(payload: AttemptQueuePayload): Promise<void> {
  const attemptId = attemptDocId(payload);
  const student: StudentInfo = { name: payload.studentName, kelas: payload.studentKelas };
  const pct = payload.total > 0 ? (payload.correct / payload.total) * 100 : 0;
  const target: Array<{ ref: DocumentReference<DocumentData>; extra: Record<string, unknown> }> = [
    {
      ref: doc(db, 'attemptState', nameStateId(payload.latihanId, student)),
      extra: {
        scope: 'name',
        name: normalizeStudentName(payload.studentName),
        kelas: normalizeStudentKelas(payload.studentKelas),
      },
    },
  ];
  if (payload.deviceId) {
    target.push({
      ref: doc(db, 'attemptState', deviceStateId(payload.latihanId, payload.deviceId)),
      extra: { scope: 'device' },
    });
  }
  const jalankan = async (denganTanda: boolean) => {
    await runTransaction(db, async (tx) => {
      // SEMUA baca dulu (wajib sebelum tulis di transaksi Firestore)
      const snaps = await Promise.all(target.map((t) => tx.get(t.ref)));
      let adaTulisan = false;
      target.forEach((t, i) => {
        const prev = snaps[i].data();
        if (denganTanda && prev && (prev.lastAttemptId as string | undefined) === attemptId) return; // sudah dihitung
        tx.set(t.ref, {
          latihanId: payload.latihanId,
          count: ((prev?.count as number) ?? 0) + 1,
          best: Math.max((prev?.best as number) ?? 0, pct),
          updatedAt: serverTimestamp(),
          ...(denganTanda ? { lastAttemptId: attemptId } : {}),
          ...t.extra,
        });
        adaTulisan = true;
      });
      if (!adaTulisan) return; // keduanya sudah terhitung → tanpa tulisan
    });
  };
  try {
    await jalankan(true);
  } catch {
    await jalankan(false); // rules lama / transient — versi kompatibel
  }
}

export async function submitAttempt(input: AttemptSubmitInput): Promise<AttemptSubmitResult> {
  // v4: validasi TANPA pustaka (lihat validasiAttempt) — pustaka zod
  // hanya untuk jalur guru/server; chunk siswa jadi benar-benar ramping.
  const galat = validasiAttempt(input);
  if (galat !== null) {
    return { ok: false, error: galat };
  }
  const payload: AttemptQueuePayload = {
    latihanId: input.latihanId,
    studentName: input.studentName,
    studentKelas: input.studentKelas,
    deviceId: input.deviceId ?? null,
    score: input.score,
    correct: input.correct,
    total: input.total,
    durationMin: input.durationMin ?? null,
    answers: input.answers,
    finishedAt: new Date().toISOString(),
  };

  // ---------- MODE LOKAL: simpan ke antrian, kirim saat tersambung ----------
  if (cloudMode() !== 'cloud') {
    const student: StudentInfo = { name: input.studentName, kelas: input.studentKelas };
    const row = await getLatihanRowById(input.latihanId);
    const kind = (row?.kind ?? 'latihan') === 'ulangan' ? 'ulangan' : 'latihan';
    const maxAttempts = kind === 'ulangan' ? 1 : 2;
    const used = studentStatsExtras(
      input.latihanId,
      student,
      input.deviceId ?? null,
      { count: 0, best: null, chances: 0 },
    );
    if (used.attemptsUsed >= maxAttempts) {
      return {
        ok: false,
        limit: true,
        attemptsUsed: used.attemptsUsed,
        maxAttempts,
        error:
          `Batas pengerjaan tercapai: ${kind === 'ulangan' ? 'ulangan' : 'latihan'} ini sudah dikerjakan ` +
          `${maxAttempts}x dari nama atau perangkat yang sama. ` +
          'Kesempatan tidak bisa ditambah dengan memakai nama lain — hubungi gurumu bila kamu siswa yang berbeda.',
      };
    }
    enqueue({ kind: 'attempt', payload, queuedAt: new Date().toISOString() });
    const best = used.bestAccuracy ?? 0;
    const bestWithNew = Math.max(best, input.total > 0 ? (input.correct / input.total) * 100 : 0);
    return {
      ok: true,
      attemptsUsed: used.attemptsUsed + 1,
      maxAttempts,
      bestScore: Math.round(bestWithNew * 100) / 100,
    };
  }

  // ---------- MODE CLOUD ----------
  try {
    const student: StudentInfo = { name: input.studentName, kelas: input.studentKelas };
    // v4.14: baris latihan + penghitung dibaca BERSAMAAN (dulu bergiliran
    // → +1 round-trip tiap kirim hasil). Baris umumnya sudah tercache
    // dari saat soal dimuat, penghitung selalu fresh untuk batas.
    const [row, state] = await Promise.all([
      getLatihanRowById(input.latihanId),
      readAttemptState(input.latihanId, student, input.deviceId ?? null, {
        fresh: true,
      }),
    ]);
    if (!row || !row.published) {
      return { ok: false, error: 'Latihan tidak ditemukan atau tidak aktif.' };
    }
    const kind = (row.kind ?? 'latihan') === 'ulangan' ? 'ulangan' : 'latihan';
    const maxAttempts = kind === 'ulangan' ? 1 : 2;
    const status = windowStatus(
      row.openAt ? row.openAt.toISOString() : null,
      row.closeAt ? row.closeAt.toISOString() : null,
    );
    if (status === 'scheduled') {
      return { ok: false, error: `Latihan ini baru dibuka ${row.openAt?.toISOString() ?? ''}.` };
    }
    if (status === 'closed') {
      return { ok: false, error: 'Masa pengerjaan latihan ini sudah ditutup.' };
    }
    const used = state.count;
    // kesempatan tambahan dari guru ("Beri Kesempatan Ulang") — riwayat
    // nilai lama tetap tersimpan, hanya batas yang naik
    const maxWithChances = maxAttempts + state.chances;
    if (used >= maxWithChances) {
      return {
        ok: false,
        limit: true,
        attemptsUsed: used,
        maxAttempts,
        error:
          `Batas pengerjaan tercapai: ${kind === 'ulangan' ? 'ulangan' : 'latihan'} ini sudah dikerjakan ` +
          `${maxAttempts}x dari nama atau perangkat yang sama. ` +
          'Minta guru memberi kesempatan ulang bila kamu perlu mencoba lagi.',
      };
    }
    // v4.14 — KIRIM TERASA SEKEJAP: dokumen NILAI (yang dibaca guru)
    // ditulis dulu, lalu status "terkirim" langsung dikembalikan ke
    // siswa. Kenaikan penghitung (batas 2x/1x + nilai terbaik) berjalan
    // DI LATAR BELAKANG dalam satu transaksi gabungan; bila gagal
    // (jaringan putus dsb.) payload masuk antrian & dikirim ulang saat
    // flush — sama idempoten seperti sebelumnya (deterministik ID +
    // penanda lastAttemptId). Jadi: nilai aman dulu, penghitung menyusul.
    let nilaiTersimpan = false;
    try {
      await tulisDokumenNilai(payload);
      nilaiTersimpan = true;
    } catch {
      // rules belum aktif / jaringan putus — masuk antrian (tidak hilang)
      enqueue({ kind: 'attempt', payload, queuedAt: new Date().toISOString() });
    }
    if (nilaiTersimpan) {
      void naikkanPenghitung(payload)
        .then(() => {
          // penghitung berubah → buang cache state latihan ini
          // supaya chip pengerjaan & gerbang langsung akurat
          invalidate([`state:${input.latihanId}__`]);
        })
        .catch(() => {
          // penghitung gagal naik → antrekan (flush menulis ulang dokumen
          // nilai yang sudah ada [ditoleransi] + menaikkan penghitung)
          enqueue({ kind: 'attempt', payload, queuedAt: new Date().toISOString() });
        });
    }
    const best = state.best ?? 0;
    const bestWithNew = Math.max(best, input.total > 0 ? (input.correct / input.total) * 100 : 0);
    return {
      ok: true,
      attemptsUsed: used + 1,
      maxAttempts,
      bestScore: Math.round(bestWithNew * 100) / 100,
    };
  } catch {
    return { ok: false, error: 'Gangguan server' };
  }
}

// ============================================================
// (v3.2) Pelacakan kunjungan DIHAPUS — /api/visit dan penulisan
// koleksi "visits" tidak dipakai lagi. Entri kunjungan lama yang
// masih tersimpan di antrian lokal browser dibuang saat sinkron.
// ============================================================

// ============================================================
// Kirim ulang antrian tertunda (dipanggil saat cloud aktif)
// ============================================================

let flushing: Promise<void> | null = null;

export function flushPendingWrites(): Promise<void> {
  // v3.14.1: `flushing` DI-RESET di finally — versi lama memasang promise
  // SEKALI SELAMANYA, sehingga flush pertama yang gagal (cloud belum siap /
  // rules menolak) membuat semua pemanggilan berikutnya no-op dan antrian
  // tertahan sampai halaman dimuat ulang.
  flushing ??= (async () => {
    try {
      await probeCloud();
      if (!cloudReady()) return;
      // buang entri kunjungan lama (v3.2: tidak dikirim lagi) supaya
      // antrian lokal browser bersih dan hanya berisi hasil latihan
      purgeLegacyVisits();
      for (;;) {
        const items = readQueue();
        if (items.length === 0) return;
        const head = items[0];
        try {
          if (head.kind === 'attempt') {
            // v3.14.1: tegakkan batas pengerjaan SAAT FLUSH — pengerjaan
            // yang dilakukan offline bisa melebihi batas karena cek lokal
            // tidak melihat penghitung cloud (mis. 1x online + 1x offline
            // untuk ulangan yang seharusnya 1x). Entri melebihi batas
            // dibuang; entri sah tetap dikirim (cek dibaca ulang tiap
            // iterasi sehingga 2 entri sah utk latihan 2x lolos keduanya).
            const row = await getLatihanRowById(head.payload.latihanId);
            const kind = (row?.kind ?? 'latihan') === 'ulangan' ? 'ulangan' : 'latihan';
            const maxAttempts = kind === 'ulangan' ? 1 : 2;
            const state = await readAttemptState(
              head.payload.latihanId,
              { name: head.payload.studentName, kelas: head.payload.studentKelas },
              head.payload.deviceId,
              { fresh: true },
            );
            if (state.count >= maxAttempts + state.chances) {
              dequeueAt(0); // melebihi batas — jangan tulis, jangan coba lagi
              continue;
            }
            // v4.14: tulisDokumenNilai + naikkanPenghitung (satu transaksi
            // gabungan — dulu dua transaksi bergiliran); keduanya DI TUNGGU
            // sebelum dequeue supaya tab ditutup di tengah flush tidak
            // kehilangan kenaikan penghitung.
            await tulisDokumenNilai(head.payload);
            await naikkanPenghitung(head.payload);
            invalidate([`state:${head.payload.latihanId}__`]);
          }
          dequeueAt(0);
        } catch {
          // masih ditolak (mis. rules) — coba lagi nanti
          return;
        }
      }
    } finally {
      flushing = null;
    }
  })();
  return flushing;
}

