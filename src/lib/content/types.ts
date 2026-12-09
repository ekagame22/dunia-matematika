// ============================================================
// DUNIA MATEMATIKA — Tipe & util konten dari guru (materi & soal)
// Dipakai bersama oleh API (validasi) dan klien (form & render).
// v4: seluruh skema ZOD dipindah ke ./schema.ts — klien siswa
// hanya butuh tipe & fungsi murni, pustaka validasi tidak lagi
// ikut dimuat bersama berkas ini.
// ============================================================

export type KelasId = 7 | 8 | 9;
export const KELAS_LIST: KelasId[] = [7, 8, 9];

/** Satu contoh soal di dalam materi guru */
export interface ContohItem {
  soal: string;
  /** cara membaca soal, mis. "empat ditambah negatif enam" */
  caraBaca?: string;
  langkah: string[];
  jawaban: string;
}

/** Batas ukuran gambar semat (data URL base64) — ~220 ribu karakter ≈ 160 KB */
export const IMAGE_MAX_CHARS = 220_000;

/** ID video YouTube selalu 11 karakter dari alfabet ini */
const YT_ID_RE = /^[A-Za-z0-9_-]{11}$/;

/**
 * Ambil ID video YouTube dari bentuk tautan apa pun yang biasa dibagikan guru:
 * youtube.com/watch?v=… · youtu.be/… · /shorts/… · /embed/… · /live/… · m.youtube.com
 * — mengembalikan null bila bukan tautan YouTube yang sah. Dipakai untuk
 * validasi (form guru & API) dan untuk membangun pemutar (siswa).
 */
export function parseYouTubeId(raw: string): string | null {
  const s = raw.trim();
  if (!s) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    const host = u.hostname.replace(/^(www|m|music)\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = u.pathname.split('/').filter(Boolean)[0] ?? '';
      return YT_ID_RE.test(id) ? id : null;
    }
    if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      const v = u.searchParams.get('v');
      if (v && YT_ID_RE.test(v)) return v;
      const parts = u.pathname.split('/').filter(Boolean);
      if (['shorts', 'embed', 'live', 'v'].includes(parts[0] ?? '')) {
        const id = parts[1] ?? '';
        return YT_ID_RE.test(id) ? id : null;
      }
    }
    return null;
  } catch {
    return null;
  }
}

/** Satu bagian (sub-materi) materi guru — dua mode isi:
 *  TERSTRUKTUR (penjelasan + rumus + contoh soal) atau HTML
 *  (tempelan dari AI lain, gaya blogspot). Bila `html` terisi,
 *  isi HTML itulah yang dirender untuk sub-materi tsb. */
export interface MateriSection {
  judul: string;
  penjelasan: string;
  /** konten HTML utuh (mode tempel dari AI lain) — opsional */
  html?: string;
  caraBaca?: string;
  /** rumus penting bagian ini — tiap string SATU rumus (notasi unicode) */
  rumus?: string[];
  /** gambar pendukung (data URL) — ditampilkan setelah penjelasan */
  image?: string;
  /** tautan video YouTube (opsional) — diputar siswa lewat pemutar ringan */
  videoUrl?: string;
  contoh: ContohItem[];
}

export interface CustomMateri {
  id: string;
  kelas: KelasId;
  title: string;
  published: boolean;
  /** Mode MATERI HTML PENUH: satu dokumen HTML utuh untuk seluruh
   *  materi — menggantikan sections saat terisi (tersanitasi). */
  htmlFull?: string;
  sections: MateriSection[];
}

/** Satu soal pada latihan / ulangan dari guru */
export interface QuizItem {
  prompt: string;
  context?: string;
  /** true bila prompt berisi HTML (tempelan kaya — pecahan, tabel,
   *  gambar) — dirender tersanitasi; false = teks polos */
  promptHtml?: boolean;
  /** gambar pendukung soal (data URL) — tampil di bawah pertanyaan */
  image?: string;
  /** gambar per OPSI jawaban A–D (data URL) — sejajar dengan `options`;
   * dipakai untuk soal pilihan gambar (bentuk, grafik, bangun datar).
   * Elemen kosong ('' / undefined) = opsi teks biasa. */
  optionImages?: string[];
  options: string[];
  answerIndex: number;
  /** langkah pembahasan — TIDAK dipakai lagi di latihan/ulangan
   *  (dihapus dari editor & tampilan; dibiarkan opsional demi data lama) */
  steps?: string[];
}

/** Target tempat latihan terpasang: materi guru (`custom:<id>`) atau
 *  TARGET_UMUM = latihan mandiri tanpa materi (tampil langsung di hub kelas). */
export type LatihanTarget = `custom:${string}` | 'umum';

/** Latihan soal TANPA materi tujuan — tampil mandiri di hub kelas (seksi
 *  Latihan / Ulangan). Soal tidak harus dipasang pada sebuah materi. */
export const TARGET_UMUM = 'umum';

/** Jenis penilaian: latihan biasa (2x) atau ulangan/evaluasi (1x) */
export type LatihanKind = 'latihan' | 'ulangan';

export const LATIHAN_KIND_LIST: LatihanKind[] = ['latihan', 'ulangan'];

export function parseLatihanKind(raw: string): LatihanKind {
  return raw === 'ulangan' ? 'ulangan' : 'latihan';
}

/** Batas pengerjaan latihan biasa per siswa (nama + kelas sama) — sinkron di server */
export const MAX_LATIHAN_ATTEMPTS = 2;

/** Batas pengerjaan ULANGAN (evaluasi formal) — sekali jalan */
export const MAX_ULANGAN_ATTEMPTS = 1;

/** Batas pengerjaan menurut jenis latihan */
export function attemptsMax(kind: LatihanKind): number {
  return kind === 'ulangan' ? MAX_ULANGAN_ATTEMPTS : MAX_LATIHAN_ATTEMPTS;
}

/**
 * Format nilai 0–100 ala Indonesia: koma desimal, maks 2 angka di
 * belakang koma, nol berlebih dipangkas (86.67 → "86,67", 90 → "90").
 */
export function formatNilai(n: number): string {
  if (!Number.isFinite(n)) return '0';
  const v = Math.max(0, Math.min(100, n));
  const s = v % 1 === 0 ? String(Math.round(v)) : v.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
  return s.replace('.', ',');
}

/** Nilai ternormalisasi 0–100: bobot otomatis 100 / jumlah soal (dibulatkan 2 desimal) */
export function hitungNilai(correct: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((correct * 100) / total * 100) / 100;
}

/**
 * Normalisasi nama siswa untuk perbandingan adil: huruf kecil + spasi tunggal.
 * Mencegah siswa mengulang latihan hanya dengan mengganti kapitalisasi
 * (mis. "Budi Santoso" vs "budi santoso" dihitung sama).
 */
export function normalizeStudentName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

/** Normalisasi kelas paralel: huruf besar TANPA spasi — "7a", "7 a",
 *  "7A " semua dihitung "7A" (di sistem & di rekap tampil seragam). */
export function normalizeStudentKelas(kelas: string): string {
  return kelas.replace(/\s+/g, '').toUpperCase();
}

/**
 * Nama tampilan siswa: Huruf Awal Kapital tiap kata — dipakai di
 * SELURUH tampilan (nilai, monitoring, ekspor, hasil) supaya
 * konsisten rapi. Data tersimpan TIDAK diubah (kompatibel),
 * hanya tampilan yang diformat.
 * "andi" → "Andi" · "aNdI" → "Andi" · "andi saputra" → "Andi Saputra"
 */
export function titleCaseStudent(name: string): string {
  return name
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .map((w) => (w.length > 0 ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w))
    .join(' ');
}

/**
 * Judul tampilan latihan (latihan/ulangan) dalam KONTEKS materi:
 * buang prefiks "{materi} · " yang redundan — kartu memang sudah
 * berada di dalam kelompok materi itu / halaman materi itu —
 * supaya judul tidak panjang dan terpotong di layar sempit.
 * Judul karya guru yang bukan pola ini tidak diubah.
 */
export function paketTitleInMateri(title: string, materiLabel?: string): string {
  if (materiLabel && title.startsWith(`${materiLabel} · `)) {
    return title.slice(materiLabel.length + 3);
  }
  // pola bawaan "{materi} · Latihan …" / "{materi} · Ulangan …" tanpa label konteks
  const cut = title.indexOf(' · ');
  if (cut > 0) {
    const rest = title.slice(cut + 3);
    if (/^(Latihan|Ulangan)\s/i.test(rest)) return rest;
  }
  return title;
}

/** Soal latihan penilaian yang terpasang pada satu materi guru.
 *  KODE AKSES 4 karakter dipasang per latihan — siswa memasukkannya
 *  sebelum mengerjakan (kelas sendiri terbuka untuk umum). */
export interface Latihan {
  id: string;
  kelas: KelasId;
  title: string;
  target: LatihanTarget;
  published: boolean;
  kind: LatihanKind;
  /** kode akses 4 karakter (huruf besar saat disimpan); kosong = bebas */
  accessCode?: string;
  /** batas waktu pengerjaan (menit) — null = tanpa timer */
  timeLimit?: number | null;
  /** dibuka mulai waktu ini — null = langsung */
  openAt?: string | null;
  /** ditutup sejak waktu ini — null = tanpa batas */
  closeAt?: string | null;
  /** petunjuk & peraturan khusus dari guru (baris per poin) —
   *  tampil di layar briefing sebelum siswa mulai mengerjakan */
  briefing?: string | null;
  /** status jadwal saat data diambil (server); dihitung ulang klien bila perlu */
  window?: WindowStatus;
  items: QuizItem[];
}

/** Draf latihan hasil generate AI / formulir (belum tersimpan) */
export type LatihanDraft = Omit<Latihan, 'id'>;

/** Ringkasan latihan untuk daftar di halaman materi & hub kelas */
export interface LatihanSummary {
  id: string;
  title: string;
  count: number;
  kind: LatihanKind;
  /** true bila latihan ini meminta kode akses 4 karakter */
  requiresCode?: boolean;
  /** batas waktu pengerjaan (menit) — null = tanpa timer */
  timeLimit?: number | null;
  /** jadwal buka (ISO) — null = langsung bisa dikerjakan */
  openAt?: string | null;
  /** jadwal tutup (ISO) — null = tanpa batas waktu */
  closeAt?: string | null;
  /** KKM kelas latihan ini — dipakai untuk status Tuntas/Belum Tuntas */
  kkm?: number;
  /** berapa kali siswa (nama+kelas tersimpan) sudah mengerjakan — null bila tanpa identitas */
  attemptsUsed?: number;
  /** nilai terbaik siswa pada latihan ini (0–100) — null bila belum pernah */
  bestAccuracy?: number | null;
}
/** Satu jawaban siswa pada attempt (diserialisasi ke JSON) */
export interface AttemptAnswer {
  outcome: 'correct' | 'wrong' | 'timeout';
  chosen: string | null;
  correct: string;
  points: number;
}

/** Satu pengerjaan latihan oleh siswa — lengkap untuk guru menilai */
export interface LatihanAttemptView {
  id: string;
  latihanId: string;
  studentName: string;
  studentKelas: string;
  /** ID perangkat tempat pengerjaan dilakukan (null bila klien lama) */
  deviceId?: string | null;
  score: number;
  correct: number;
  total: number;
  /** durasi pengerjaan (menit) — null bila tidak tercatat */
  durationMin?: number | null;
  answers: AttemptAnswer[];
  finishedAt: string;
}

/** Latihan + seluruh attempt-nya (untuk tab Nilai Siswa) */
export interface LatihanWithAttempts {
  id: string;
  kelas: KelasId;
  title: string;
  target: LatihanTarget;
  published: boolean;
  kind: LatihanKind;
  /** KKM kelas latihan ini — status Tuntas/Belum Tuntas dihitung dari sini */
  kkm?: number;
  prompts: string[];
  attempts: LatihanAttemptView[];
}

/** Draf hasil generate AI (belum tersimpan, tanpa id) — siap diedit guru */
export type MateriDraft = Omit<CustomMateri, 'id'>;

/** Ringkasan untuk daftar di hub kelas (tanpa isi lengkap) */
export interface CustomMateriSummary {
  id: string;
  title: string;
}

export interface KelasContent {
  materi: CustomMateriSummary[];
}

// ---------------- Kode akses & jadwal pengerjaan ----------------

/** Alfabet kode akses 4 karakter — tanpa huruf/angka yang mudah
 *  tertukar (I, O, 0, 1) supaya siswa tidak salah baca dari papan */
export const ACCESS_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Panjang kode akses latihan / ulangan (4 karakter — ringkas ditulis guru di papan) */
export const ACCESS_CODE_LENGTH = 4;

/** Normalisasi kode akses: huruf besar tanpa spasi */
export function normalizeAccessCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

/** Bentuk kode akses acak 4 karakter (untuk latihan baru / regenerasi) */
export function generateAccessCode(): string {
  let out = '';
  const rnd = new Uint32Array(ACCESS_CODE_LENGTH);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(rnd);
  } else {
    for (let i = 0; i < ACCESS_CODE_LENGTH; i++) rnd[i] = Math.floor(Math.random() * 2 ** 32);
  }
  for (let i = 0; i < ACCESS_CODE_LENGTH; i++) {
    out += ACCESS_CODE_CHARS[rnd[i] % ACCESS_CODE_CHARS.length];
  }
  return out;
}

/** Status jadwal pengerjaan satu latihan (ala Google Form) */
export type WindowStatus = 'open' | 'scheduled' | 'closed';

/** Cek jadwal buka/tutup — dipakai API (server, waktu nyata) dan UI */
export function windowStatus(
  openAt: string | null | undefined,
  closeAt: string | null | undefined,
  now: Date = new Date(),
): WindowStatus {
  if (openAt) {
    const o = new Date(openAt);
    if (!Number.isNaN(o.getTime()) && now < o) return 'scheduled';
  }
  if (closeAt) {
    const c = new Date(closeAt);
    if (!Number.isNaN(c.getTime()) && now > c) return 'closed';
  }
  return 'open';
}

/** Batas ambang "segera ditutup" — latihan tutup dalam batas ini
 *  mendapat PERINGATAN KELAP-KELIP MERAH di hub kelas (menit). */
export const CLOSING_SOON_MINUTES = 60;

/** Menit tersisa sebelum jendela tutup (pembulatan ke bawah).
 *  null = tanpa closeAt / sudah lewat / tanggal tidak valid. */
export function minutesUntilClose(
  closeAt: string | null | undefined,
  now: Date = new Date(),
): number | null {
  if (!closeAt) return null;
  const c = new Date(closeAt);
  if (Number.isNaN(c.getTime())) return null;
  const ms = c.getTime() - now.getTime();
  if (ms <= 0) return null;
  return Math.floor(ms / 60000);
}

/** true bila latihan TERBUKA tapi akan ditutup dalam ≤ CLOSING_SOON_MINUTES */
export function isClosingSoon(
  openAt: string | null | undefined,
  closeAt: string | null | undefined,
  now: Date = new Date(),
): boolean {
  if (windowStatus(openAt, closeAt, now) !== 'open') return false;
  const m = minutesUntilClose(closeAt, now);
  return m !== null && m <= CLOSING_SOON_MINUTES;
}

/** Label ringkas menit: "45 mnt" · "kurang dari 1 mnt" */
export function formatMenit(m: number): string {
  return m < 1 ? 'kurang dari 1 mnt' : `${m} mnt`;
}

/** Item materi untuk seksi beranda (buatan guru, dengan ringkasan) */
export interface MateriBerandaItem {
  /** "custom:<id>" — dipakai untuk navigasi */
  target: string;
  kelas: KelasId;
  title: string;
  /** ringkasan isi materi (maks ~160 karakter) */
  ringkasan: string;
  /** jumlah bagian materi */
  sectionCount?: number;
  /** tanggal ditambahkan — terbaru lebih dulu */
  createdAt?: string;
}

/** Satu baris riwayat atur-ulang kesempatan siswa (Log Reset) */
export interface ResetLogView {
  id: string;
  studentName: string;
  studentKelas: string;
  /** label materi yang di-reset, mis. "Latihan: A, B · Ulangan: C" */
  materi: string;
  deletedCount: number;
  resetAt: string;
  /** jenis aksi: beri kesempatan ulang (ulang), banyak siswa (reset lama), satu nilai (hapus), atau koreksi kelas (kelas) */
  action?: 'ulang' | 'reset' | 'hapus' | 'kelas';
  /** email guru yang melakukan aksi (jejak audit) */
  guruEmail?: string;
  /** jumlah kesempatan tambahan yang diberikan (aksi 'ulang') */
  extraChances?: number;
  /** catatan tambahan (mis. "Kelas diperbaiki: 7V → 7B") */
  keterangan?: string;
}

/** KKM default bila guru belum mengatur apa pun untuk kelasnya */
export const DEFAULT_KKM = 70;

/** Batas KKM yang boleh diatur guru (0–100, kelipatan bebas) */
export const KKM_MIN = 40;
export const KKM_MAX = 100;

/** Status ketuntasan berdasarkan KKM — dipakai layar hasil & panel nilai */
export function isTuntas(score: number, kkm: number | undefined): boolean {
  return score >= (kkm ?? DEFAULT_KKM);
}
