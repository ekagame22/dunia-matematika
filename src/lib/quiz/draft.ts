// ============================================================
// DUNIA MATEMATIKA — Draf pengerjaan soal (autosave lokal)
// Siswa yang keluar dari web di tengah pengerjaan bisa masuk
// lagi dan LANGSUNG LANJUT: jawaban yang sudah dikunci, nomor
// soal terakhir, durasi, dan sisa waktu timer tersimpan di
// perangkat (localStorage) — otomatis tersimpan tiap jawaban
// berubah, otomatis terhapus setelah hasil dikirim.
//
// Kunci: satu draf per latihan (latihanId). Nama siswa ikut
// disimpan — draf hanya dipulihkan bila nama yang sama yang
// masuk kembali (perangkat bersama tetap aman).
// ============================================================

const DRAFT_PREFIX = 'materi-mtk-draft-v1:';

/** draf lebih tua dari ini dianggap basi & dibuang */
const DRAFT_MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000; // 14 hari

/** Jawaban tersimpan per nomor soal (bentuk ringkas & tahan
 *  perubahan struktur — dipulihkan sesuai soal saat itu) */
export interface DraftAnswer {
  /** teks opsi yang dipilih siswa — null seharusnya tidak tersimpan */
  chosen: string;
  outcome: 'correct' | 'wrong';
  points: number;
}

export interface QuizDraft {
  latihanId: string;
  /** nama siswa pemilik draf — dicocokkan saat dipulihkan */
  studentName: string;
  /** jawaban per nomor (null = belum dijawab) */
  answers: (DraftAnswer | null)[];
  /** nomor soal terakhir dibuka (indeks 0) */
  qi: number;
  /** momen mulai (epoch ms) — untuk durasi pengerjaan */
  startedAt: number;
  /** tenggat timer (epoch ms) — null bila tanpa timer.
   *  Waktu TETAP BERJALAN saat siswa keluar dari web. */
  deadline: number | null;
  /** momen draf terakhir disimpan (epoch ms) */
  savedAt: number;
}

function key(latihanId: string): string {
  return DRAFT_PREFIX + latihanId;
}

/** Simpan draf (abaikan bila localStorage tidak tersedia) */
export function saveQuizDraft(d: QuizDraft): void {
  try {
    localStorage.setItem(key(d.latihanId), JSON.stringify(d));
  } catch {
    // penyimpanan penuh / tidak tersedia — draf tidak kritikal
  }
}

/** Ambil draf satu latihan — null bila tidak ada / basi / rusak */
export function loadQuizDraft(latihanId: string): QuizDraft | null {
  try {
    const raw = localStorage.getItem(key(latihanId));
    if (!raw) return null;
    const d = JSON.parse(raw) as Partial<QuizDraft>;
    if (
      typeof d.latihanId !== 'string' ||
      typeof d.studentName !== 'string' ||
      !Array.isArray(d.answers) ||
      typeof d.qi !== 'number' ||
      typeof d.startedAt !== 'number' ||
      typeof d.savedAt !== 'number'
    ) {
      return null;
    }
    // draf basi (lebih dari 14 hari) → buang
    if (Date.now() - d.savedAt > DRAFT_MAX_AGE_MS) {
      clearQuizDraft(latihanId);
      return null;
    }
    return {
      latihanId: d.latihanId,
      studentName: d.studentName,
      answers: d.answers.map((a) =>
        a && typeof a.chosen === 'string' && (a.outcome === 'correct' || a.outcome === 'wrong')
          ? { chosen: a.chosen, outcome: a.outcome, points: typeof a.points === 'number' ? a.points : 0 }
          : null,
      ),
      qi: Math.max(0, Math.floor(d.qi)),
      startedAt: d.startedAt,
      deadline: typeof d.deadline === 'number' ? d.deadline : null,
      savedAt: d.savedAt,
    };
  } catch {
    return null;
  }
}

/** Hapus draf — dipanggil setelah hasil BERHASIL dikirim,
 *  atau saat siswa memilih "mulai dari awal". */
export function clearQuizDraft(latihanId: string): void {
  try {
    localStorage.removeItem(key(latihanId));
  } catch {
    // abaikan
  }
}
