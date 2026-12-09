// ============================================================
// DUNIA MATEMATIKA — Konversi pengerjaan latihan web menjadi
// masukan ANALISA BUTIR. Jawaban per soal tersimpan lengkap di
// tiap attempt (outcome + teks opsi yang dipilih), sehingga
// seluruh parameter analisa dapat dihitung dari data asli.
//
// Catatan penting: satu siswa boleh mengerjakan latihan 2x —
// untuk analisa dipakai attempt TERBAIK tiap siswa (nama+kelas
// sama = orang yang sama) supaya jumlah peserta tidak menggelembung.
// ============================================================

import type { AttemptAnswer, LatihanWithAttempts, QuizItem } from '@/lib/content/types';
import { normalizeStudentKelas, normalizeStudentName } from '@/lib/content/types';
import type { AnalisaInput, SiswaJawaban, SoalDef } from './butir';

export interface KonversiAttempt {
  input: AnalisaInput;
  /** total baris attempt sebelum digabung per siswa */
  totalPengerjaan: number;
  /** jumlah siswa unik setelah penggabungan */
  siswaUnik: number;
  /** v3.15.0: pengerjaan dari versi soal LAMA (jumlah soal berbeda) —
   *  jawaban di luar/kekurangan item diperlakukan "tidak dijawab",
   *  guru perlu tahu agar membaca persentase dengan sadar */
  pengerjaanBedaSoal: number;
}

function parseAnswers(raw: string | AttemptAnswer[]): AttemptAnswer[] {
  try {
    const arr = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

/** teks opsi → huruf indeksnya ('A' dst); -1 bila tidak ketemu (soal diedit) */
function hurufOpsi(items: QuizItem[], idxSoal: number, teks: string | null): string | null {
  if (teks === null || teks === undefined) return null;
  const q = items[idxSoal];
  if (!q) return null;
  const pos = q.options.indexOf(teks);
  return pos >= 0 && pos < 8 ? String.fromCharCode(65 + pos) : null;
}

function hurufKunci(q: QuizItem): string {
  return String.fromCharCode(65 + q.answerIndex);
}

/**
 * Bangun masukan analisa dari satu latihan + isi soal lengkapnya.
 * `items` = daftar soal (dari pratinjau guru) — wajib agar pengecoh
 * dapat dipetakan ke huruf opsi.
 */
export function buatInputDariAttempt(
  latihan: LatihanWithAttempts,
  items: QuizItem[],
): KonversiAttempt {
  const jumlahSoal = items.length;

  const soal: SoalDef[] = items.map((q, i) => ({
    no: i + 1,
    jenis: 'pg' as const,
    kunci: hurufKunci(q),
    jumlahOpsi: q.options.length,
    skorMaks: 1,
    teks: (latihan.prompts?.[i] ?? q.prompt ?? '').slice(0, 90),
  }));

  // gabungkan attempt per siswa — ambil skor TERBAIK
  const terbaik = new Map<string, { skor: number; row: LatihanWithAttempts['attempts'][number]; answers: AttemptAnswer[] }>();
  let pengerjaanBedaSoal = 0;
  for (const a of latihan.attempts) {
    // v3.15.0: attempt lama dengan jumlah soal berbeda (soal diedit guru
    // setelah dikerjakan) tetap dipakai sebisa mungkin — jawaban di luar
    // jangkauan jadi "tidak dijawab"; dihitung agar guru diberi catatan.
    if (jumlahSoal > 0 && (a.total ?? 0) > 0 && jumlahSoal !== a.total) pengerjaanBedaSoal++;
    // v3.14.1: kunci gabung memakai normalisasi yang SAMA dengan sistem
    // batas pengerjaan (normalizeStudentName/Kelas) — sebelumnya "7 A" dan
    // "7A" dihitung 2 siswa berbeda di analisa padahal 1 orang, sehingga
    // jumlah peserta menggelembung dan parameter P/distorsi kelompok 27%.
    const kunciNama = `${normalizeStudentName(a.studentName)}|${normalizeStudentKelas(a.studentKelas ?? '')}`;
    const answers = parseAnswers(a.answers);
    const skor = a.score ?? 0;
    const ada = terbaik.get(kunciNama);
    if (!ada || skor > ada.skor) {
      terbaik.set(kunciNama, { skor, row: a, answers });
    }
  }

  const siswa: SiswaJawaban[] = [...terbaik.values()].map(({ row, answers }) => ({
    nama: row.studentName,
    kelas: row.studentKelas,
    jawaban: soal.map((_, i) => {
      const ans = answers[i];
      if (!ans) return null;
      if (ans.outcome === 'timeout') return null; // tidak sempat dijawab
      if (ans.outcome === 'correct') return soal[i].kunci; // pasti memilih kunci
      return hurufOpsi(items, i, ans.chosen ?? null); // salah → huruf opsi yang dipilih
    }),
  }));

  const input: AnalisaInput = {
    judul: latihan.title,
    kelas: `Kelas ${latihan.kelas}`,
    soal,
    siswa,
  };
  return { input, totalPengerjaan: latihan.attempts.length, siswaUnik: siswa.length, pengerjaanBedaSoal };
}
