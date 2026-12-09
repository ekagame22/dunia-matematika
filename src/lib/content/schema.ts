// ============================================================
// DUNIA MATEMATIKA — Skema validasi ZOD (API & tulis-data)
// v4: dipisah dari content/types.ts — zod (±12-15 KB gzip) kini
// HANYA dimuat oleh jalur yang benar-benar memvalidasi (API route,
// simpan materi/latihan, kirim nilai). Chunk awal siswa — yang
// hanya butuh fungsi murni (hitungNilai, isTuntas, dsb.) — tidak
// lagi membawa pustaka validasi.
// ============================================================

import { z } from 'zod';
import { HTML_MAX_CHARS, sanitizeMateriHtml } from '@/lib/sanitize-html';
import { IMAGE_MAX_CHARS, KKM_MAX, KKM_MIN, normalizeAccessCode, parseYouTubeId } from './types';

const kelasSchema = z.union([z.literal(7), z.literal(8), z.literal(9)]);

const contohSchema = z.object({
  soal: z.string().trim().min(1, 'Soal contoh wajib diisi').max(300, 'Soal contoh maksimal 300 karakter'),
  caraBaca: z.string().trim().max(300).optional(),
  langkah: z.array(z.string().trim().min(1).max(300)).min(1, 'Minimal 1 langkah pembahasan').max(10),
  jawaban: z.string().trim().min(1, 'Jawaban contoh wajib diisi').max(120),
});

/** Validasi tautan video YouTube (opsional — kosong boleh) */
const videoUrlSchema = z
  .string()
  .trim()
  .max(300, 'Tautan video maksimal 300 karakter')
  .refine((v) => !v || parseYouTubeId(v) !== null, 'Gunakan tautan video YouTube (youtube.com/watch?v=… atau youtu.be/…)');

/** HTML sub-materi (mode tempel dari AI lain) — disanitasi otomatis */
const htmlSchema = z
  .string()
  .min(1, 'HTML tidak boleh kosong bila mode HTML dipakai')
  .max(HTML_MAX_CHARS, `HTML maksimal ${HTML_MAX_CHARS} karakter`)
  .transform(sanitizeMateriHtml);

/** Validasi data URL gambar (hasil kompresi klien: JPEG ≤ ~160 KB) */
const imageDataUrlSchema = z
  .string()
  .startsWith('data:image/', 'Gambar tidak valid')
  .max(IMAGE_MAX_CHARS, 'Gambar terlalu besar — maksimal ±160 KB setelah dikompres');

export const materiSectionSchema = z
  .object({
    judul: z.string().trim().min(1, 'Judul bagian wajib diisi').max(80),
    penjelasan: z.string().trim().max(4000).default(''),
    html: htmlSchema.optional(),
    caraBaca: z.string().trim().max(2000).optional(),
    rumus: z.array(z.string().trim().min(1).max(200)).max(10).optional(),
    image: imageDataUrlSchema.optional(),
    videoUrl: videoUrlSchema.optional(),
    contoh: z.array(contohSchema).max(8).default([]),
  })
  .refine((s) => (s.html && s.html.length > 0) || s.penjelasan.length > 0, {
    message: 'Isi penjelasan atau tempel HTML untuk sub-materi ini',
    path: ['penjelasan'],
  });

export const customMateriSchema = z
  .object({
    kelas: kelasSchema,
    title: z.string().trim().min(1, 'Judul materi wajib diisi').max(90),
    published: z.boolean().default(true),
    /** mode materi HTML penuh — satu dokumen HTML utuh (opsional) */
    htmlFull: htmlSchema.optional(),
    /** boleh kosong saat htmlFull terisi (mode HTML penuh) */
    sections: z.array(materiSectionSchema).max(12).default([]),
  })
  .refine(
    (m) => (m.htmlFull && m.htmlFull.trim().length > 0) || m.sections.length > 0,
    { message: 'Isi materi minimal satu bagian atau tempel HTML penuh' },
  );

const quizItemSchema = z.object({
  prompt: z.string().trim().min(1, 'Pertanyaan wajib diisi').max(HTML_MAX_CHARS),
  context: z.string().trim().max(2000, 'Kalimat cerita maksimal 2000 karakter').optional(),
  /** true = prompt berisi HTML kaya (tersanitasi) */
  promptHtml: z.boolean().optional(),
  image: imageDataUrlSchema.optional(),
  /** gambar per opsi A–D — maks 4; string kosong ('') = slot tanpa
   *  gambar (sejajar index opsi; opsi lain tetap teks biasa) */
  optionImages: z
    .array(z.union([imageDataUrlSchema, z.literal('')]))
    .max(4, 'Maksimal 4 gambar opsi')
    .optional(),
  options: z
    .array(z.string().trim().min(1, 'Opsi wajib diisi').max(300, 'Opsi maksimal 300 karakter'))
    .length(4, 'Tepat 4 opsi jawaban'),
  answerIndex: z.number().int().min(0).max(3),
  steps: z.array(z.string().trim().min(1).max(300)).max(8, 'Maksimal 8 langkah pembahasan').default([]),
});

/** Body pengaturan KKM dari panel guru */
export const kkmSchema = z.object({
  kelas: kelasSchema,
  value: z
    .number({ message: 'KKM harus berupa angka' })
    .int('KKM harus bilangan bulat')
    .min(KKM_MIN, `KKM minimal ${KKM_MIN}`)
    .max(KKM_MAX, `KKM maksimal ${KKM_MAX}`),
});

const targetSchema = z
  .string()
  .trim()
  .regex(
    /^(umum|custom:[a-zA-Z0-9_-]{4,40})$/,
    'Target latihan tidak valid',
  );

/** Kode akses latihan / ulangan: kosong = bebas; bila diisi 4 karakter */
const accessCodeSchema = z
  .string()
  .trim()
  .transform(normalizeAccessCode)
  .refine((c) => c === '' || /^[A-Z0-9]{4}$/.test(c), 'Kode akses harus 4 huruf/angka');

/** Batas waktu pengerjaan (menit): null = tanpa timer */
const timeLimitSchema = z
  .number({ message: 'Timer harus menit (angka)' })
  .int('Timer harus menit (bilangan bulat)')
  .min(1, 'Timer minimal 1 menit')
  .max(300, 'Timer maksimal 300 menit (5 jam)')
  .nullable();

/** ISO datetime jadwal (null = kosong) */
const isoDateSchema = z
  .string()
  .trim()
  .nullable()
  .transform((v) => (v === '' ? null : v))
  .refine(
    (v) => v === null || !Number.isNaN(new Date(v).getTime()),
    'Format tanggal tidak valid',
  );

export const latihanSchema = z
  .object({
    kelas: kelasSchema,
    title: z.string().trim().min(1, 'Judul latihan wajib diisi').max(90),
    target: targetSchema,
    published: z.boolean().default(true),
    kind: z.enum(['latihan', 'ulangan']).default('latihan'),
    /** kode akses 4 karakter — kosong = latihan terbuka */
    accessCode: accessCodeSchema.default(''),
    /** timer pengerjaan dalam menit — null = tanpa timer */
    timeLimit: timeLimitSchema.default(null),
    openAt: isoDateSchema.default(null),
    closeAt: isoDateSchema.default(null),
    /** petunjuk & peraturan khusus dari guru — tampil di layar
     *  briefing sebelum siswa mulai (kosong = hanya teks bawaan) */
    briefing: z.string().trim().max(600, 'Petunjuk maksimal 600 karakter').default(''),
    items: z.array(quizItemSchema).min(1, 'Minimal 1 soal').max(25, 'Maksimal 25 soal'),
  })
  .refine((l) => !l.openAt || !l.closeAt || new Date(l.openAt) <= new Date(l.closeAt), {
    message: 'Waktu tutup harus setelah waktu buka',
  });

export const attemptSchema = z.object({
  latihanId: z.string().trim().min(1, 'Latihan tidak valid'),
  studentName: z.string().trim().min(2, 'Nama minimal 2 karakter').max(60),
  studentKelas: z.string().trim().min(1, 'Kelas wajib diisi').max(20),
  /** ID perangkat (opsional, dari klien) — batas pengerjaan juga per perangkat */
  deviceId: z.string().trim().min(6).max(64).optional(),
  /** nilai ternormalisasi 0–100 (bobot 100/jumlah soal) */
  score: z.number().min(0, 'Nilai maksimal 100').max(100, 'Nilai maksimal 100'),
  correct: z.number().int().min(0).max(25),
  total: z.number().int().min(1).max(25),
  /** durasi pengerjaan (menit) — otomatis dari timer; opsional */
  durationMin: z.number().min(0).max(600).nullable().optional(),
  answers: z
    .array(
      z.object({
        outcome: z.enum(['correct', 'wrong', 'timeout']),
        chosen: z.string().max(120).nullable(),
        correct: z.string().max(120),
        /** poin soal ini (maks 100 — bobot 100/jumlah soal) */
        points: z.number().min(0).max(100),
      }),
    )
    .max(25),
});

/** Permintaan generate draf via AI (tab Generate AI) */
export const generateRequestSchema = z.object({
  kind: z.enum(['materi', 'latihan', 'ulangan']),
  kelas: kelasSchema,
  topic: z.string().trim().min(3, 'Topik minimal 3 karakter').max(120, 'Topik maksimal 120 karakter'),
  /** hanya untuk kind='latihan'/'ulangan': jumlah soal (5–25) */
  count: z.number().int().min(5, 'Minimal 5 soal').max(25, 'Maksimal 25 soal').optional(),
  /** hanya untuk kind='latihan'/'ulangan': materi tujuan — OPSIONAL; kosong = latihan umum tanpa materi */
  target: targetSchema.optional(),
  /** v4.18 — tingkat kesulitan paket soal (default: seimbang) */
  difficulty: z.enum(['ringan', 'seimbang', 'menantang']).optional(),
  /** v7.1.0 — ringkasan materi acuan (judul + sub-materi + rumus) agar
   *  soal selaras dengan materi guru; dikirim klien dari materi tujuan */
  materiHint: z.string().trim().max(2000).optional(),
  notes: z.string().trim().max(400).optional(),
});

/** Permintaan generate SELEKTIF (saat guru mengedit materi):
 *  submateri = satu sub-materi baru · contoh = contoh soal tambahan
 *  untuk satu sub-materi yang sudah ada. Tidak meregenerasi seluruh materi. */
export const generateExtraSchema = z.object({
  kind: z.enum(['submateri', 'contoh']),
  kelas: kelasSchema,
  /** judul materi (konteks AI) */
  topic: z.string().trim().min(3, 'Judul materi minimal 3 karakter').max(120),
  /** khusus kind='contoh': sub-materi tujuan */
  sectionJudul: z.string().trim().max(80).optional(),
  /** khusus kind='contoh': penjelasan sub-materi (konteks soal) */
  sectionPenjelasan: z.string().trim().max(4000).optional(),
  /** daftar judul sub-materi yang sudah ada — supaya AI tidak menduplikasi */
  existingTitles: z.array(z.string().trim().max(80)).max(24).optional(),
  /** daftar soal contoh yang sudah ada pada sub-materi tsb */
  existingSoal: z.array(z.string().trim().max(300)).max(16).optional(),
  /** khusus kind='contoh': jumlah contoh baru (1–4) */
  count: z.number().int().min(1, 'Minimal 1 contoh').max(4, 'Maksimal 4 contoh').optional(),
  notes: z.string().trim().max(400).optional(),
});

/** Pesan error validasi pertama (untuk ditampilkan di UI) */
export function firstZodError(err: z.ZodError): string {
  const issue = err.issues[0];
  return issue ? `${issue.path.join('.') || 'input'}: ${issue.message}` : 'Data tidak valid';
}
