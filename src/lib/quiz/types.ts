// ============================================================
// DUNIA MATEMATIKA — Tipe data inti latihan (penilaian)
// Mesin soal latihan/ulangan: pilihan ganda, jawaban dikunci,
// nilai 0–100, hasil dikirim ke guru.
// ============================================================

export type Outcome = 'correct' | 'wrong' | 'timeout';

/**
 * Satu soal latihan/ulangan.
 * Opsi berupa string agar mendukung bentuk seperti "2√3", "1/8", "2⁷".
 */
export interface QuizQuestion {
  id: string;
  /** kalimat cerita di atas pertanyaan (opsional) */
  context?: string;
  /** pertanyaan utama, mis. "2⁴ × 2² = ?" atau "Nilai y = ?" */
  prompt: string;
  /** true bila prompt berisi HTML kaya (tersanitasi) — dirender sebagai HTML */
  promptHtml?: boolean;
  /** gambar pendukung soal (data URL dari guru — opsional) */
  image?: string;
  /** gambar per OPSI jawaban A–D (data URL) — sejajar dengan `options`;
   * opsi bergambar tampil sebagai kartu gambar + teks */
  optionImages?: string[];
  /** 4 opsi jawaban string (sudah diacak) */
  options: string[];
  /** indeks opsi yang benar */
  answerIndex: number;
  /** langkah-langkah pembahasan (untuk koreksi guru) */
  steps: string[];
}

export interface AnswerRecord {
  outcome: Outcome;
  chosen: (number | string) | null;
  correct: number | string;
  points: number;
}

export interface LevelResult {
  /** selalu 'custom' — run latihan pada materi guru */
  topic: 'custom';
  /** judul tampilan latihan */
  customTitle?: string;
  mode: 'latihan';
  /** nilai ternormalisasi 0–100 (bobot otomatis 100/jumlah soal) */
  score: number;
  correct: number;
  total: number;
  /** durasi pengerjaan dalam menit (timer) — null bila tanpa timer */
  durationMin?: number | null;
  bestStreak: number;
  gameOver: boolean;
  records: AnswerRecord[];
  /** v7.1.0 — daftar soal asli pengerjaan (untuk layar pembahasan:
   *  soal + jawaban siswa + status benar/salah; kunci TIDAK ditampilkan) */
  questions?: QuizQuestion[];
  /** Hanya untuk run latihan/ulangan: identitas & status pengiriman */
  latihanInfo?: {
    latihanId: string;
    title: string;
    studentName: string;
    studentKelas: string;
    /** pending = sedang dikirim, yes = terkirim, no = gagal, limit = ditolak batas pengerjaan */
    submitted: 'pending' | 'yes' | 'no' | 'limit';
    /** total pengerjaan siswa ini setelah terkirim */
    attemptsUsed?: number;
    /** sisa pengerjaan setelah attempt ini — 0 = sudah habis */
    attemptsLeft?: number;
    /** batas pengerjaan latihan ini (latihan 2x / ulangan 1x) */
    maxAttempts?: number;
    /** jenis latihan: latihan biasa atau ulangan (evaluasi) */
    kind?: 'latihan' | 'ulangan';
    /** KKM kelas latihan ini — nilai minimum agar Tuntas */
    kkm?: number;
    /** nilai terbaik siswa pada latihan ini setelah attempt baru terkirim (0–100) */
    bestScore?: number;
    /** label tombol kembali sesuai asal latihan (materi / kelas) */
    backLabel?: string;
  };
}

/** Konfigurasi tampilan satu latihan (dipakai HUD & splash) */
export interface LevelConfig {
  name: string;
  ops: string;
  tip: string;
}
