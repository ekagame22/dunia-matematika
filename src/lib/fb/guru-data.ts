// ============================================================
// DUNIA MATEMATIKA — Lapisan data GURU (Firestore)
// Port CRUD route lama: /api/guru/data · /api/guru/materi ·
// /api/guru/latihan · /api/guru/kkm(PUT). Tulisan hanya lolos
// bila login sebagai guru (Firebase Auth) DAN rules Firestore
// sudah diterapkan — keamanan ditegakkan server Firestore.
// ============================================================

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase';
import { cloudMode, cloudReady, isContentSeeded, probeCloud, refreshCloud } from './cloud';
import { invalidate } from './cache';
import { flushPendingWrites } from './data';
import {
  getLatihanRowsFromCloud,
  getMateriRowsFromCloud,
} from './data';
import {
  latihanRowToParsed,
  materiRowToView,
  seedBundle,
  sortLatihanRows,
  sortMateriRows,
  toDate,
  toKelas,
  type LatihanRowLike,
  type MateriRowLike,
} from './convert';
import {
  ACCESS_CODE_LENGTH,
  generateAccessCode,
  normalizeAccessCode,
  windowStatus,
  type CustomMateri,
  type Latihan,
  type LatihanDraft,
  type MateriDraft,
} from '@/lib/content/types';
// v4: skema zod kini tinggal di content/schema (terpisah dari
// chunk klien siswa) — hanya jalur tulis-data guru yang memuatnya
import { customMateriSchema, firstZodError, kkmSchema, latihanSchema } from '@/lib/content/schema';

const MAX_ORDER = 1000;

// v4: CLOUD_OFFLINE_ERROR pindah ke cloud-errors.ts (modul kecil
// tanpa dependensi) supaya jalur siswa tidak menarik modul guru.
import { CLOUD_OFFLINE_ERROR } from './cloud-errors';
export { CLOUD_OFFLINE_ERROR };

/** Pastikan tulisan guru memungkinkan (login + rules aktif) */
export async function ensureCloudWritable(): Promise<boolean> {
  await probeCloud();
  return cloudReady();
}

// ============================================================
// GET /api/guru/data — latihan lengkap untuk panel guru
// ============================================================

async function guruMateriRows(): Promise<MateriRowLike[]> {
  if (await seedFallbackForGuru()) {
    return seedBundle.materi.map((m) => ({
      ...m,
      createdAt: new Date(m.createdAt),
      updatedAt: new Date(m.updatedAt),
    }));
  }
  return sortMateriRows(await getMateriRowsFromCloud());
}

async function guruLatihanRows(): Promise<LatihanRowLike[]> {
  if (await seedFallbackForGuru()) {
    return seedBundle.latihan.map((l) => ({
      ...l,
      openAt: l.openAt ? new Date(l.openAt) : null,
      closeAt: l.closeAt ? new Date(l.closeAt) : null,
      createdAt: new Date(l.createdAt),
      updatedAt: new Date(l.updatedAt),
    }));
  }
  return sortLatihanRows(await getLatihanRowsFromCloud());
}

/** Panel guru: tampilkan data seed bila cloud belum aktif (read-only) */
async function seedFallbackForGuru(): Promise<boolean> {
  await probeCloud();
  return cloudMode() !== 'cloud' || !isContentSeeded();
}

export interface GuruDataResult {
  ok: boolean;
  materi?: CustomMateri[];
  latihan?: Latihan[];
  error?: string;
}

export async function getGuruData(): Promise<GuruDataResult> {
  try {
    const [materiRows, latihanRows] = await Promise.all([guruMateriRows(), guruLatihanRows()]);
    const materi = materiRows.map(materiRowToView);
    const latihan: Latihan[] = [];
    for (const row of latihanRows) {
      const parsed = latihanRowToParsed(row);
      if (!parsed) continue;
      const openAt = row.openAt ? row.openAt.toISOString() : null;
      const closeAt = row.closeAt ? row.closeAt.toISOString() : null;
      const { itemsRaw: _itemsRaw, ...rest } = parsed;
      void _itemsRaw;
      latihan.push({ ...rest, window: windowStatus(openAt, closeAt) });
    }
    return { ok: true, materi, latihan };
  } catch {
    return { ok: false, error: 'Gangguan server' };
  }
}

// ============================================================
// CRUD /api/guru/materi
// ============================================================

export interface GuruWriteResult {
  ok: boolean;
  id?: string;
  error?: string;
}

/** Urutan terakhir satu kelas — v3.17: dari baris koleksi TERCACHE
 *  (dulu mengunduh seluruh koleksi dari server hanya untuk mencari
 *  angka urut — kini gratis bila data sudah termuat di sesi ini) */
async function nextOrder(collectionName: 'materi' | 'latihan', kelas: number): Promise<number> {
  const rows = collectionName === 'materi' ? await getMateriRowsFromCloud() : await getLatihanRowsFromCloud();
  let max = 0;
  for (const r of rows) {
    if (r.kelas === kelas) max = Math.max(max, (r.order as number) ?? 0);
  }
  return Math.min(max + 1, MAX_ORDER);
}

/** POST — materi baru (order otomatis paling bawah di kelompok kelasnya) */
export async function saveMateri(input: MateriDraft): Promise<GuruWriteResult> {
  const body = customMateriSchema.safeParse(input);
  if (!body.success) return { ok: false, error: firstZodError(body.error) };
  if (!(await ensureCloudWritable())) return { ok: false, error: CLOUD_OFFLINE_ERROR };
  try {
    const { kelas, title, published, htmlFull, sections } = body.data;
    const order = await nextOrder('materi', kelas);
    const ref = await addDoc(collection(db, 'materi'), {
      kelas,
      title,
      published,
      htmlFull: htmlFull && htmlFull.trim().length > 0 ? htmlFull : null,
      sections: JSON.stringify(sections ?? []),
      order,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    invalidate(['materi:']);
    return { ok: true, id: ref.id };
  } catch (err) {
    return { ok: false, error: writeError(err) };
  }
}

/** PUT — ubah materi */
export async function updateMateri(id: string, input: MateriDraft): Promise<GuruWriteResult> {
  if (!id) return { ok: false, error: 'id wajib' };
  const body = customMateriSchema.safeParse(input);
  if (!body.success) return { ok: false, error: firstZodError(body.error) };
  if (!(await ensureCloudWritable())) return { ok: false, error: CLOUD_OFFLINE_ERROR };
  try {
    const ref = doc(db, 'materi', id);
    const snap = await getDoc(ref);
    if (!snap.exists()) return { ok: false, error: 'Materi tidak ditemukan' };
    const { kelas, title, published, htmlFull, sections } = body.data;
    await setDoc(
      ref,
      {
        kelas,
        title,
        published,
        htmlFull: htmlFull && htmlFull.trim().length > 0 ? htmlFull : null,
        sections: JSON.stringify(sections ?? []),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
    invalidate(['materi:']);
    return { ok: true, id };
  } catch (err) {
    return { ok: false, error: writeError(err) };
  }
}

/** DELETE — hapus materi */
export async function deleteMateri(id: string): Promise<GuruWriteResult> {
  if (!id) return { ok: false, error: 'id wajib' };
  if (!(await ensureCloudWritable())) return { ok: false, error: CLOUD_OFFLINE_ERROR };
  try {
    const ref = doc(db, 'materi', id);
    const snap = await getDoc(ref);
    if (!snap.exists()) return { ok: false, error: 'Materi tidak ditemukan' };
    await deleteDoc(ref);
    invalidate(['materi:']);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: writeError(err) };
  }
}

export interface SwapResult {
  ok: boolean;
  swapped?: boolean;
  error?: string;
}

/** PATCH — tukar urutan materi dengan tetangganya (naik/turun) */
export async function swapMateriOrder(id: string, dir: 'up' | 'down'): Promise<SwapResult> {
  if (!id || !dir) return { ok: false, error: 'id dan arah (up/down) wajib' };
  if (!(await ensureCloudWritable())) return { ok: false, error: CLOUD_OFFLINE_ERROR };
  try {
    const rows = sortMateriRows(await getMateriRowsFromCloud());
    const item = rows.find((r) => r.id === id);
    if (!item) return { ok: false, error: 'Materi tidak ditemukan' };
    const sameKelas = rows.filter((r) => r.kelas === item.kelas && r.id !== item.id);
    const neighbor =
      dir === 'up'
        ? [...sameKelas].filter((r) => r.order < item.order).sort((a, b) => b.order - a.order)[0]
        : sameKelas.filter((r) => r.order > item.order).sort((a, b) => a.order - b.order)[0];
    if (!neighbor) return { ok: true, swapped: false };
    // Firestore tidak punya keunikan `order` — tukar langsung aman
    const batch = writeBatch(db);
    batch.set(doc(db, 'materi', item.id), { order: neighbor.order }, { merge: true });
    batch.set(doc(db, 'materi', neighbor.id), { order: item.order }, { merge: true });
    await batch.commit();
    invalidate(['materi:']);
    return { ok: true, swapped: true };
  } catch (err) {
    return { ok: false, error: writeError(err) };
  }
}

// ============================================================
// CRUD /api/guru/latihan
// ============================================================

export interface LatihanWriteResult {
  ok: boolean;
  id?: string;
  accessCode?: string;
  error?: string;
}

/** Target valid & memang milik kelas terpilih ('umum' selalu sah) */
async function validateTarget(kelas: number, target: string): Promise<string | null> {
  if (target === 'umum') return null;
  const materiId = target.slice(7);
  const snap = await getDoc(doc(db, 'materi', materiId));
  if (!snap.exists()) return 'Materi guru ini tidak ditemukan di kelas terpilih.';
  const rowKelas = (snap.data()?.kelas as number) ?? 7;
  if (rowKelas !== kelas) return 'Materi guru ini tidak ditemukan di kelas terpilih.';
  return null;
}

function latihanDocFields(input: {
  kelas: number;
  title: string;
  target: string;
  published: boolean;
  kind: string;
  timeLimit: number | null;
  openAt: string | null;
  closeAt: string | null;
  briefing: string | null;
  items: string;
}): Record<string, unknown> {
  return {
    kelas: input.kelas,
    title: input.title,
    target: input.target,
    published: input.published,
    kind: input.kind,
    timeLimit: input.timeLimit,
    openAt: input.openAt ? Timestamp.fromDate(new Date(input.openAt)) : null,
    closeAt: input.closeAt ? Timestamp.fromDate(new Date(input.closeAt)) : null,
    briefing: input.briefing && input.briefing.length > 0 ? input.briefing : null,
    items: input.items,
  };
}

/** POST — latihan/ulangan baru (kode akses otomatis bila kosong) */
export async function saveLatihan(input: LatihanDraft & { accessCode?: string }): Promise<LatihanWriteResult> {
  const body = latihanSchema.safeParse(input);
  if (!body.success) return { ok: false, error: firstZodError(body.error) };
  if (!(await ensureCloudWritable())) return { ok: false, error: CLOUD_OFFLINE_ERROR };
  try {
    const d = body.data;
    const targetErr = await validateTarget(d.kelas, d.target);
    if (targetErr) return { ok: false, error: targetErr };
    const code =
      d.accessCode && d.accessCode.length === ACCESS_CODE_LENGTH
        ? normalizeAccessCode(d.accessCode)
        : generateAccessCode();
    const order = await nextOrder('latihan', d.kelas);
    const ref = await addDoc(
      collection(db, 'latihan'),
      {
        ...latihanDocFields({
          kelas: d.kelas,
          title: d.title,
          target: d.target,
          published: d.published,
          kind: d.kind,
          timeLimit: d.timeLimit ?? null,
          openAt: d.openAt ?? null,
          closeAt: d.closeAt ?? null,
          briefing: d.briefing || null,
          items: JSON.stringify(d.items),
        }),
        accessCode: code,
        order,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    );
    invalidate(['latihan:']);
    return { ok: true, id: ref.id, accessCode: code };
  } catch (err) {
    return { ok: false, error: writeError(err) };
  }
}

/** PUT — ubah latihan (kode akses lama dipakai bila tidak diisi) */
export async function updateLatihan(
  id: string,
  input: LatihanDraft & { accessCode?: string },
): Promise<LatihanWriteResult> {
  if (!id) return { ok: false, error: 'id wajib' };
  const body = latihanSchema.safeParse(input);
  if (!body.success) return { ok: false, error: firstZodError(body.error) };
  if (!(await ensureCloudWritable())) return { ok: false, error: CLOUD_OFFLINE_ERROR };
  try {
    const d = body.data;
    const ref = doc(db, 'latihan', id);
    const snap = await getDoc(ref);
    if (!snap.exists()) return { ok: false, error: 'Latihan tidak ditemukan' };
    const targetErr = await validateTarget(d.kelas, d.target);
    if (targetErr) return { ok: false, error: targetErr };
    const prevCode = (snap.data()?.accessCode as string | null) ?? '';
    const code =
      d.accessCode && d.accessCode.length === ACCESS_CODE_LENGTH
        ? normalizeAccessCode(d.accessCode)
        : prevCode;
    await setDoc(
      ref,
      {
        ...latihanDocFields({
          kelas: d.kelas,
          title: d.title,
          target: d.target,
          published: d.published,
          kind: d.kind,
          timeLimit: d.timeLimit ?? null,
          openAt: d.openAt ?? null,
          closeAt: d.closeAt ?? null,
          briefing: d.briefing || null,
          items: JSON.stringify(d.items),
        }),
        accessCode: code,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
    invalidate(['latihan:']);
    return { ok: true, id, accessCode: code ?? '' };
  } catch (err) {
    return { ok: false, error: writeError(err) };
  }
}

/** DELETE — hapus latihan + nilai siswa + penghitungnya (cascade) */
export async function deleteLatihan(id: string): Promise<GuruWriteResult> {
  if (!id) return { ok: false, error: 'id wajib' };
  if (!(await ensureCloudWritable())) return { ok: false, error: CLOUD_OFFLINE_ERROR };
  try {
    const ref = doc(db, 'latihan', id);
    const snap = await getDoc(ref);
    if (!snap.exists()) return { ok: false, error: 'Latihan tidak ditemukan' };
    // hapus attempts & attemptState milik latihan ini
    const [attemptSnap, stateSnap] = await Promise.all([
      getDocs(queryByLatihan('attempts', id)),
      getDocs(queryByLatihan('attemptState', id)),
    ]);
    // v3.15.0: writeBatch Firestore maksimal 500 operasi — latihan dengan
    // ratusan siswa (2x pengerjaan + penghitung) mudah melewatinya, sehingga
    // hapus gagal permanen. Semua dokumen kini dihapus BERTAHAP per ≤400.
    const semua = [ref, ...attemptSnap.docs.map((d) => d.ref), ...stateSnap.docs.map((d) => d.ref)];
    for (let i = 0; i < semua.length; i += 400) {
      const batch = writeBatch(db);
      for (const r of semua.slice(i, i + 400)) batch.delete(r);
      await batch.commit();
    }
    invalidate(['latihan:', 'state:', 'attempts:']);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: writeError(err) };
  }
}

/** query koleksi berdasar latihanId (indeks tunggal — tanpa composite) */
export function queryByLatihan(collectionName: 'attempts' | 'attemptState', latihanId: string) {
  return query(collection(db, collectionName), where('latihanId', '==', latihanId));
}

export interface PatchLatihanResult {
  ok: boolean;
  published?: boolean;
  accessCode?: string;
  error?: string;
}

/** PATCH — aksi cepat: toggle tampil / ganti kode akses */
export async function patchLatihan(
  id: string,
  action: { published?: boolean; regenerateCode?: boolean },
): Promise<PatchLatihanResult> {
  if (!id) return { ok: false, error: 'id wajib' };
  if (!(await ensureCloudWritable())) return { ok: false, error: CLOUD_OFFLINE_ERROR };
  try {
    const ref = doc(db, 'latihan', id);
    const snap = await getDoc(ref);
    if (!snap.exists()) return { ok: false, error: 'Latihan tidak ditemukan' };
    if (action.regenerateCode) {
      const existing = (snap.data()?.accessCode as string | null) ?? '';
      let code = generateAccessCode();
      for (let i = 0; code === existing && i < 8; i++) code = generateAccessCode();
      await setDoc(ref, { accessCode: code, updatedAt: serverTimestamp() }, { merge: true });
      invalidate(['latihan:']);
      return { ok: true, accessCode: code };
    }
    if (typeof action.published === 'boolean') {
      await setDoc(ref, { published: action.published, updatedAt: serverTimestamp() }, { merge: true });
      invalidate(['latihan:']);
      return { ok: true, published: action.published };
    }
    return { ok: false, error: 'Tidak ada perubahan' };
  } catch (err) {
    return { ok: false, error: writeError(err) };
  }
}

// ============================================================
// PUT /api/guru/kkm — ubah KKM satu kelas
// ============================================================

export interface KkmWriteResult {
  ok: boolean;
  kelas?: number;
  value?: number;
  error?: string;
}

export async function setKkmValue(kelas: number, value: number): Promise<KkmWriteResult> {
  const body = kkmSchema.safeParse({ kelas, value });
  if (!body.success) return { ok: false, error: firstZodError(body.error) };
  if (!(await ensureCloudWritable())) return { ok: false, error: CLOUD_OFFLINE_ERROR };
  try {
    await setDoc(
      doc(db, 'kkm', String(body.data.kelas)),
      { kelas: body.data.kelas, value: body.data.value, updatedAt: serverTimestamp() },
      { merge: true },
    );
    invalidate(['kkm:']);
    return { ok: true, kelas: body.data.kelas, value: body.data.value };
  } catch (err) {
    return { ok: false, error: writeError(err) };
  }
}

// ============================================================
// AUTO-SEED — bangun struktur database di Firestore saat pertama
// kali tersambung (login guru + rules aktif). Idempoten lewat
// marker appMeta/seed. Data siswa tidak pernah tertimpa.
// ============================================================

export interface SeedResult {
  ok: boolean;
  seeded?: boolean;
  error?: string;
}

// ---------- pengaman konkurensi auto-seed ----------
// autoSeedIfEmpty bisa dipicu bersamaan dari dua sumber (login guru
// di watchGuruAuth DAN banner CloudStatus saat mode berubah cloud) —
// tanpa pengaman ini, dua batch seed jalan serentak dan data seed
// TERTULIS GANDA. Janji in-flight memastikan hanya satu batch jalan.
let seedSucceeded = false;
let seedInFlight: Promise<SeedResult> | null = null;

export function autoSeedIfEmpty(): Promise<SeedResult> {
  if (seedSucceeded) return Promise.resolve({ ok: true, seeded: false });
  if (seedInFlight) return seedInFlight;
  seedInFlight = runAutoSeed().then((result) => {
    if (result.ok) seedSucceeded = true;
    return result;
  });
  // bebaskan janji setelah selesai supaya kegagalan bisa dicoba ulang
  // (berhasil → panggilan berikut langsung no-op lewat seedSucceeded)
  void seedInFlight.finally(() => {
    seedInFlight = null;
  });
  return seedInFlight;
}

async function runAutoSeed(): Promise<SeedResult> {
  await probeCloud();
  if (!cloudReady()) return { ok: false, error: CLOUD_OFFLINE_ERROR };
  try {
    const flag = await getDoc(doc(db, 'appMeta', 'seed'));
    if (flag.exists()) return { ok: true, seeded: false };
    const batch = writeBatch(db);
    for (const m of seedBundle.materi) {
      batch.set(doc(db, 'materi', m.id), {
        kelas: m.kelas,
        title: m.title,
        order: m.order,
        published: m.published,
        sections: m.sections,
        htmlFull: m.htmlFull,
        createdAt: m.createdAt ? Timestamp.fromDate(new Date(m.createdAt)) : serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const l of seedBundle.latihan) {
      batch.set(doc(db, 'latihan', l.id), {
        kelas: l.kelas,
        title: l.title,
        target: l.target,
        order: l.order,
        published: l.published,
        kind: l.kind,
        accessCode: l.accessCode,
        timeLimit: l.timeLimit,
        openAt: l.openAt ? Timestamp.fromDate(new Date(l.openAt)) : null,
        closeAt: l.closeAt ? Timestamp.fromDate(new Date(l.closeAt)) : null,
        briefing: l.briefing,
        items: l.items,
        createdAt: l.createdAt ? Timestamp.fromDate(new Date(l.createdAt)) : serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const k of seedBundle.kkm) {
      batch.set(doc(db, 'kkm', String(k.kelas)), {
        kelas: k.kelas,
        value: k.value,
        updatedAt: serverTimestamp(),
      });
    }
    // (v3.2) kunjungan TIDAK lagi di-seed — pelacakan akses dihapus
    batch.set(doc(db, 'appMeta', 'seed'), {
      version: seedBundle.version,
      source: 'migrasi-sqlite',
      seededAt: serverTimestamp(),
    });
    await batch.commit();
    // segarkan sonda supaya marker appMeta/seed terbaca — mode cloud
    // penuh (baca data langsung dari Firestore) aktif seketika
    await refreshCloud();
    // struktur baru saja dibuat → pastikan cache membaca data segar
    invalidate(['materi:', 'latihan:', 'kkm:']);
    // setelah struktur siap — kirim antrian tertunda siswa
    await flushPendingWrites();
    return { ok: true, seeded: true };
  } catch (err) {
    return { ok: false, error: writeError(err) };
  }
}

// ---------------- helper ----------------

function writeError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  if (code === 'permission-denied') {
    return 'Firestore menolak tulisan — pastikan rules terbaru sudah diterapkan (FIREBASE-SETUP.md).';
  }
  return 'Gangguan server';
}
