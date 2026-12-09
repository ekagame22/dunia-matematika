// ============================================================
// DUNIA MATEMATIKA — Bantuan klien untuk latihan & kunci materi
// (dipakai sisi siswa). Data kini dilayani Firestore langsung
// dari browser (src/lib/fb/*) — identitas siswa diingat lokal,
// batas pengerjaan dihitung dari penghitung attemptState +
// antrian lokal sehingga tetap sinkron antar perangkat.
// v7.0.1 — LAPISAN FIRESTORE DIMUAT MALAS: fungsi lokal di berkas ini
// (identitas siswa, ID perangkat, batas pengerjaan) dipakai langsung
// oleh layar awal (hub kelas, gerbang siswa) tanpa menarik pustaka
// Firebase (±185 KB gzip) ke bundel halaman pertama; modul jaringan
// baru diambil saat sebuah fungsi baca/tulis benar-benar dipanggil.
// ============================================================

import { attemptsMax, MAX_LATIHAN_ATTEMPTS, MAX_ULANGAN_ATTEMPTS, type AttemptAnswer, type KelasId, type Latihan, type LatihanSummary } from '@/lib/content/types';
import type * as DataMod from '@/lib/fb/data';

const SISWA_KEY = 'materi-mtk-siswa-v1';
const DEVICE_KEY = 'materi-mtk-device-v1';

let modulData: Promise<typeof DataMod> | null = null;
/** Ambil modul Firestore (sekali per halaman; hasilnya diingat) */
const data = () => (modulData ??= import('@/lib/fb/data'));

export interface StudentInfo {
  name: string;
  kelas: string;
}

/** Identitas tersimpan di perangkat — `locked` = sudah pernah mengirim hasil */
export interface StoredStudent extends StudentInfo {
  /** true bila perangkat ini sudah pernah mengirim pengerjaan atas nama ini —
   *  nama lalu dikunci supaya siswa tidak bisa memakai nama orang lain */
  locked?: boolean;
}

export { attemptsMax, MAX_LATIHAN_ATTEMPTS, MAX_ULANGAN_ATTEMPTS };

// ---------------- Kode akses & meta latihan ----------------

/** Normalisasi input kode akses: huruf besar tanpa spasi */
export function normalizeAccessCodeInput(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

/** Ringkasan latihan sebelum dikerjakan (gerbang): tanpa isi soal.
 *  Dipakai untuk menampilkan form nama + kelas + KODE AKSES. */
export interface LatihanMeta {
  id: string;
  title: string;
  kind: 'latihan' | 'ulangan';
  count: number;
  /** true bila latihan meminta kode akses 4 karakter */
  requiresCode: boolean;
  /** batas waktu pengerjaan (menit) — null = tanpa timer */
  timeLimit: number | null;
  kkm: number;
  openAt: string | null;
  closeAt: string | null;
  attemptsUsed?: number;
}

/** Ambil meta latihan (TANPA isi soal) — tidak butuh kode akses.
 *  v3.15.0: identitas tersimpan dikirim supaya `attemptsUsed` ikut —
 *  siswa yang sudah habis kesempatan ditolak dini tanpa isi nama/kode. */
export async function fetchLatihanMeta(id: string, student?: StudentInfo | null): Promise<LatihanMeta | null> {
  try {
    const { getLatihanMeta } = await data();
    return await getLatihanMeta(
      id,
      student ?? null,
      studentInfoOk(student) ? getDeviceId() : null,
    );
  } catch {
    return null;
  }
}

/** Buat ID perangkat sekali dan simpan selamanya (UUID acak) */
function createDeviceId(): string {
  const id =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `dev-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  try {
    localStorage.setItem(DEVICE_KEY, id);
  } catch {
    // penyimpanan tidak tersedia — ID hanya berlaku sesi ini
  }
  return id;
}

/**
 * ID perangkat untuk penegakan batas pengerjaan: latihan yang
 * sudah dikerjakan 2x dari perangkat ini tetap terhitung meski
 * siswa mengganti nama. Dibuat otomatis saat pertama kali dipanggil.
 */
export function getDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_KEY);
    if (existing && existing.length >= 6) return existing;
    return createDeviceId();
  } catch {
    return `sesi-${Math.random().toString(36).slice(2, 12)}`;
  }
}

/** Ingat nama & kelas terakhir yang ditulis siswa (prefill berikutnya) */
export function getStoredStudent(): StoredStudent | null {
  try {
    const raw = localStorage.getItem(SISWA_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredStudent>;
    if (typeof parsed.name !== 'string' || typeof parsed.kelas !== 'string') return null;
    return { name: parsed.name, kelas: parsed.kelas, locked: parsed.locked === true };
  } catch {
    return null;
  }
}

/**
 * Simpan identitas siswa. `lockName=true` dipanggil setelah hasil pengerjaan
 * BERHASIL dikirim — sejak itu nama dikunci di perangkat ini agar siswa
 * tidak bisa mengulang latihan dengan memakai nama orang lain.
 */
export function storeStudent(info: StudentInfo, lockName = false): void {
  try {
    const prev = getStoredStudent();
    const locked = lockName || prev?.locked === true;
    localStorage.setItem(SISWA_KEY, JSON.stringify({ ...info, locked }));
  } catch {
    // abaikan — penyimpanan tidak tersedia
  }
}

// ---------------- Daftar & isi latihan ----------------

function studentInfoOk(student?: StudentInfo | null): student is StudentInfo {
  return !!student && student.name.trim().length >= 2 && student.kelas.trim().length > 0;
}

/** Daftar latihan yang terpasang pada satu materi (status pengerjaan siswa opsional) */
export async function fetchLatihanList(target: string, student?: StudentInfo | null): Promise<LatihanSummary[]> {
  try {
    const { getLatihanList } = await data();
    return await getLatihanList(target, student ?? undefined, studentInfoOk(student) ? getDeviceId() : null);
  } catch {
    return [];
  }
}

/** Semua latihan pada satu kelas — untuk bagian "Latihan" di hub kelas */
export interface LatihanKelasItem extends LatihanSummary {
  target: string;
}

export async function fetchLatihanByKelas(kelas: KelasId, student?: StudentInfo | null): Promise<LatihanKelasItem[]> {
  try {
    const { getLatihanByKelas } = await data();
    return await getLatihanByKelas(
      kelas,
      student ?? undefined,
      studentInfoOk(student) ? getDeviceId() : null,
    );
  } catch {
    return [];
  }
}

/** Isi lengkap satu latihan (untuk dikerjakan siswa) — attemptsUsed bila identitas diberikan.
 *  `code` wajib bila latihan memasang kode akses 4 karakter. */
export interface LatihanFull extends Latihan {
  attemptsUsed?: number;
  /** nilai terbaik siswa pada latihan ini (0–100) — ikut terlampir
   *  saat identitas dikirim (dipakai pratinjau optimistik layar hasil) */
  bestAccuracy?: number | null;
  /** KKM kelas latihan ini — status Tuntas/Belum Tuntas di layar hasil */
  kkm?: number;
}

/** Hasil pengambilan isi latihan: `latihan` null bila gagal + pesan penyebab */
export interface LatihanFetchResult {
  latihan: LatihanFull | null;
  /** pesan error (kode akses salah / jadwal / muat gagal) */
  error?: string;
}

export async function fetchLatihan(id: string, student?: StudentInfo | null, accessCode?: string): Promise<LatihanFetchResult> {
  try {
    const code = accessCode ? normalizeAccessCodeInput(accessCode) : '';
    const { getLatihanFull } = await data();
    const outcome = await getLatihanFull(
      id,
      code,
      student ?? undefined,
      studentInfoOk(student) ? getDeviceId() : null,
    );
    if (outcome.latihan) return { latihan: outcome.latihan };
    return { latihan: null, error: outcome.error ?? 'Latihan tidak dapat dimuat. Periksa koneksi lalu coba lagi.' };
  } catch {
    return { latihan: null, error: 'Latihan tidak dapat dimuat. Periksa koneksi lalu coba lagi.' };
  }
}

/** Cek jumlah pengerjaan satu siswa pada satu latihan (sinkron antar perangkat) */
export async function checkLatihanAttempts(id: string, student: StudentInfo): Promise<number> {
  try {
    const { checkAttemptsUsed } = await data();
    return await checkAttemptsUsed(id, student, getDeviceId());
  } catch {
    // gagal jaringan — biarkan coba (batas ditegakkan lagi saat pengiriman)
    return 0;
  }
}

/** ISI PENUH latihan untuk PRATINJAU GURU — tanpa kode akses & tanpa gerbang.
 *  Dipakai mode guru: lihat soal, pilihan, kunci jawaban & pembahasan. */
export async function fetchLatihanGuru(id: string): Promise<LatihanFetchResult> {
  try {
    const { getLatihanGuruPreview } = await data();
    const outcome = await getLatihanGuruPreview(id);
    if (outcome.latihan) return { latihan: outcome.latihan };
    return { latihan: null, error: outcome.error ?? 'Latihan tidak dapat dimuat. Periksa koneksi lalu coba lagi.' };
  } catch {
    return { latihan: null, error: 'Latihan tidak dapat dimuat. Periksa koneksi lalu coba lagi.' };
  }
}

/** Hasil pengiriman pengerjaan ke guru */
export interface AttemptSubmitResult {
  ok: boolean;
  /** true bila ditolak karena sudah mencapai batas pengerjaan */
  limit?: boolean;
  /** total pengerjaan siswa ini setelah sukses dikirim */
  attemptsUsed?: number;
  /** batas pengerjaan latihan ini (latihan 2x / ulangan 1x) */
  maxAttempts?: number;
  /** nilai terbaik siswa pada latihan ini (0–100) setelah attempt baru */
  bestScore?: number;
  error?: string;
}

/** Kirim hasil pengerjaan ke guru (batas 2x / 1x ditegakkan penghitung cloud) */
export async function submitLatihanAttempt(payload: {
  latihanId: string;
  studentName: string;
  studentKelas: string;
  score: number;
  correct: number;
  total: number;
  /** durasi pengerjaan (menit) — otomatis dari timer; opsional */
  durationMin?: number | null;
  answers: AttemptAnswer[];
}): Promise<AttemptSubmitResult> {
  try {
    const { submitAttempt } = await data();
    return await submitAttempt({ ...payload, deviceId: getDeviceId() });
  } catch {
    return { ok: false, error: 'Koneksi terputus' };
  }
}
