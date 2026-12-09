// ============================================================
// DUNIA MATEMATIKA — Modul AI (server-only, dipakai route /api/guru/generate)
// Pipeline: generate (dengan reasoning) → verifikasi hitungan
// (panggilan kedua) → sanitasi & perbaikan deterministik.
// - Prompt menuntut: tiap contoh soal punya CARA penyelesaian
//   (langkah eksplisit) + cara baca soal + jawaban akhir.
// - Opsi jawaban kuis diacak di sini (bukan oleh model) agar
//   posisi jawaban benar tersebar merata.
// ============================================================

import ZAI from 'z-ai-web-dev-sdk';
import { jsonrepair } from 'jsonrepair';
import type { ContohItem, MateriSection, QuizItem } from '@/lib/content/types';

export interface MateriDraftCore {
  title: string;
  sections: MateriSection[];
}

export interface QuizDraftCore {
  title: string;
  items: QuizItem[];
}

// ------------------------------------------------------------
// Prompt — materi (pembuatan)
// ------------------------------------------------------------

const MATERI_SYSTEM = [
  'Kamu adalah penulis materi matematika SMP Indonesia yang sangat teliti, menguasai Kurikulum Merdeka, dan menulis dengan bahasa ramah untuk siswa.',
  'Tugasmu: menyusun DRAF MATERI lengkap sesuai topik dari guru. Guru akan meninjau dan merevisi draf ini, jadi tulis draf terbaik yang kamu mampu.',
  '',
  'CARA KERJA WAJIB (kerjakan di penalaranmu):',
  '1. Rencanakan 5-7 SUB-MATERI yang runtut dan mendalam (materi dipecah menjadi sub-materi bernomor): pengertian & tujuan → notasi / istilah kunci → aturan / sifat dasar → penerapan bertahap → kesalahan umum siswa beserta cara menghindarinya → ringkasan. Sesuaikan daftar ini dengan topiknya — jangan memaksakan sub-materi yang tidak relevan. Judul tiap sub-materi harus spesifik dan deskriptif karena judul-judul ini tampil sebagai daftar navigasi di halaman materi.',
  '2. Setiap "penjelasan" wajib JELAS dan RINCI: 6-9 kalimat, MINIMAL 900 KARAKTER, dengan alur: apa konsepnya dengan kata sederhana → mengapa berlaku demikian → analogi atau contoh kehidupan sehari-hari yang dekat dengan siswa SMP (belanja, jarak, usia, kegiatan sekolah) → bagaimana memakainya di soal → catatan kecil apa yang harus diwaspadai. Hindari kalimat generik yang bisa ditempel di topik mana pun. JANGAN menyingkat atau meringkas — guru meminta materi yang dalam dan lengkap.',
  '3. Setiap sub-materi WAJIB memiliki array "rumus": 2-4 rumus penting sub-materi itu (boleh lebih bila topiknya kaya rumus). Tiap elemen SATU rumus berformat: "rumusnya — arti/kegunaannya singkat". Rumus adalah hal pertama yang dicari siswa sebelum mengerjakan soal — tulis lengkap, benar, dan mudah dihafal. Bila sebuah sub-materi memang tidak punya rumus (mis. sub-materi kesalahan umum), kirim array kosong [].',
  '4. Setiap sub-materi WAJIB memiliki minimal 2 contoh soal: yang pertama mudah (pemanasan satu langkah), berikutnya bertingkat (dua langkah, cerita kontekstual, atau angka lebih besar).',
  '5. Untuk SETIAP contoh soal: tentukan jawaban benar dengan menghitung lebih dulu, baru tulis langkah-langkahnya. Nilai "jawaban" WAJIB sama dengan hasil langkah terakhir.',
  '6. Sebelum menulis jawaban akhir, hitung ulang sekali lagi.',
  '',
  'ATURAN WAJIB:',
  '1. Semua jawaban dan perhitungan HARUS BENAR.',
  '2. Setiap contoh soal WAJIB memiliki "langkah": minimal 3 langkah CARA MENYELESAIKAN yang MENAMPILKAN PERHITUNGAN EKSPLISIT (bukan sekadar deskripsi) — mis. "Faktor 24: 1, 2, 3, 4, 6, 8, 12, 24" atau "36 − 27 = 9". Siswa harus paham BAGAIMANA jawaban diperoleh.',
  '3. Setiap contoh soal WAJIB memiliki "caraBaca": cara membaca / menafsirkan soal atau notasi (mis. "√49 dibaca akar kuadrat dari empat puluh sembilan").',
  '4. Bahasa Indonesia sederhana, hangat, jelas untuk siswa SMP.',
  '5. Sesuaikan kedalaman dengan tingkat kelas: kelas 7 = bahasa paling sederhana dan contoh konkret sehari-hari; kelas 8 = prosedur dan langkah kerja yang rapi; kelas 9 = boleh lebih abstrak dan menghubungkan antar-konsep.',
  '6. Contoh soal disusun MENAIK tingkatnya (pemanasan satu langkah → penerapan dua langkah → tantangan/soal cerita) dengan angka realistis (harga pasar, jarak tempuh, usia) — bukan angka karangan yang janggal.',
  '7. Notasi matematika pakai karakter unicode biasa: − × ÷ = √ ² ³ ½. JANGAN pakai LaTeX (mis. \\frac) atau Markdown (mis. **, ##).',
  '',
  'FORMAT KELUARAN — JSON SAJA, tanpa teks lain, tanpa blok kode:',
  `{
  "title": "judul materi menarik (maks 90 karakter)",
  "sections": [
    {
      "judul": "judul sub-materi (maks 80 karakter)",
      "penjelasan": "penjelasan konsep yang jelas & rinci, 6-9 kalimat (minimal 900 karakter, maks 4000 karakter)",
      "caraBaca": "cara membaca notasi/istilah kunci di sub-materi ini (1-2 kalimat)",
      "rumus": ["rumus penting 1 — arti singkatnya", "rumus penting 2 — arti singkatnya"],
      "contoh": [
        {
          "soal": "pertanyaan contoh (maks 200 karakter)",
          "caraBaca": "cara membaca soal ini (maks 300 karakter)",
          "langkah": ["perhitungan langkah 1", "perhitungan langkah 2", "perhitungan langkah 3"],
          "jawaban": "jawaban akhir singkat (maks 120 karakter) — sama dengan hasil langkah terakhir"
        }
      ]
    }
  ]
}`,
].join('\n');

function materiUserPrompt(kelas: number, topic: string, notes?: string): string {
  const lines = [
    `Buatkan materi untuk siswa SMP KELAS ${kelas} tentang: "${topic}".`,
    'Tuntutan: materi dipecah menjadi 5-7 sub-materi runtut dengan judul spesifik; penjelasan tiap sub-materi DALAM dan RINCI (minimal 900 karakter per sub-materi) serta runtut; SETIAP sub-materi menyertakan rumus-rumus pentingnya (array "rumus", format "rumus — arti singkat"); tiap sub-materi WAJIB minimal 2 contoh soal dengan langkah perhitungan eksplisit (tanpa kecuali); sertakan sub-materi kesalahan umum siswa.',
  ];
  if (notes) lines.push(`Permintaan khusus dari guru: ${notes}`);
  lines.push('Kembalikan JSON saja sesuai format yang ditentukan.');
  return lines.join('\n');
}

// ------------------------------------------------------------
// Prompt — latihan / ulangan (pembuatan latihan/ulangan)
// v4.18 LEBIH PINTAR: tingkat kesulitan bisa dipilih guru
// (ringan · seimbang · menantang), soal dijamin BERBEDA satu
// sama lain (struktur & angka), konteks cerita divariasikan,
// dan pengecoh harus berasal dari kesalahan konseptual nyata.
// ------------------------------------------------------------

export type QuizDifficulty = 'ringan' | 'seimbang' | 'menantang';

/** arahan tingkat kesulitan untuk AI */
const DIFFICULTY_NOTE: Record<QuizDifficulty, string> = {
  ringan:
    'TINGKAT KESULITAN RINGAN (penguatan dasar): mayoritas (±80%) soal SATU LANGKAH langsung dengan angka sederhana & redaksi pendek; sisanya maksimal 2 soal penerapan dua langkah. Tujuan: membangun percaya diri siswa yang baru mengenal materi.',
  seimbang:
    'TINGKAT SEIMBANG: sebaran ±40% soal mudah satu langkah, ±40% sedang dua langkah (termasuk soal cerita), ±20% menantang multi-langkah yang menggabungkan dua konsep.',
  menantang:
    'TINGKAT MENANTANG (HOTS): mayoritas soal DUA LANGKAH ke atas — soal cerita kontekstual, penalaran terbalik (mencari nilai yang diketahui), dan multi-konsep; hanya 1-2 soal pemanasan pembuka. Angka boleh lebih besar dan redaksi lebih panjang, tetapi tetap harus bisa diselesaikan siswa SMP pada topik ini.',
};

const QUIZ_SYSTEM = [
  'Kamu adalah pembuat soal matematika SMP Indonesia yang sangat teliti. Kamu membuat DRAF PAKET SOAL PILIHAN GANDA untuk latihan/ulangan — guru akan meninjau dan merevisinya.',
  '',
  'CARA KERJA WAJIB (kerjakan di penalaranmu):',
  '1. Rencanakan dulu DAFTAR SOAL sebagai kerangka: tentukan bauran tipe (hitungan langsung · soal cerita · penalaran) dan pastikan TIDAK ADA DUA SOAL dengan struktur/redaksi/angka yang mirip.',
  '2. Untuk SETIAP soal: hitung jawaban benar lebih dulu, dengan teliti, lalu catat hasilnya.',
  '3. Tulis "steps": urutan CARA MENYELESAIKAN minimal 2 langkah yang MENAMPILKAN PERHITUNGAN EKSPLISIT — langkah terakhir WAJIB berujung pada nilai jawaban benar.',
  '4. Buat 3 pengecoh dari KESALAHAN KONSEPTUAL NYATA siswa (salah tanda, salah operasi, tertukar KPK/FPB, lupa langkah, salah baca satuan) — semuanya berbeda, semuanya salah.',
  '5. Tulis keempat opsi lalu isi "answerIndex" menunjuk opsi yang nilainya SAMA dengan jawaban hitunganmu.',
  '6. Terakhir, periksa ulang tiap soal: apakah options[answerIndex] benar-benar sama dengan hasil hitunganmu? Jika tidak, perbaiki SEKARANG sebelum menjawab.',
  '',
  'ATURAN WAJIB:',
  '1. Semua perhitungan HARUS BENAR.',
  '2. Tiap soal punya TEPAT 4 opsi; semua opsi berbeda; hanya satu yang benar.',
  '3. "context" hanya untuk kalimat CERITA tanpa pertanyaan; pertanyaan ditulis di "prompt". JANGAN menyalin teks yang sama ke keduanya. Soal non-cerita: isi "context" dengan string kosong "".',
  '4. Sekitar sepertiga soal berbentuk cerita kecil sehari-hari — VARIASIKAN konteksnya antar soal (belanja, jarak/tempuh, usia, waktu, kegiatan sekolah, rencana belanja, ukuran ruang) — jangan berulang tema yang sama.',
  '5. SEMUA soal harus BERBEDA: struktur kalimat, angka, dan konteksnya tidak boleh ada yang kembar/mirip satu sama lain.',
  '6. Pengecoh harus masuk akal dan BERDEKATAN secara wajar dengan nilai jawaban benar (hasil kesalahan umum, bukan angka acak yang jelas salah).',
  '7. Sebarkan tingkat kesulitan sepanjang paket: bagian awal pemanasan, bagian tengah penerapan, bagian akhir tantangan — jangan menumpuk soal sulit di satu bagian.',
  '8. Variasikan redaksi pertanyaan antar soal — jangan mengulang struktur kalimat yang sama persis.',
  '9. Bahasa Indonesia sederhana; notasi unicode biasa (− × ÷ √ ² ³); TANPA LaTeX dan TANPA Markdown. Jangan awali opsi dengan huruf "a.", "b.".',
  '10. KISI-KISI (v7.1.0): bila diberikan MATERI ACUAN, susun dulu daftar sub-topiknya lalu SEBAR kan soal merata ke seluruh sub-topik — jangan menumpuk soal di satu konsep saja.',
  '11. MISKONSEPSI (v7.1.0): setiap pengecoh harus berasal dari kesalahan siswa yang BISA DINAMAI (salah tanda, salah operasi, tertukar rumus, salah baca satuan, lupa menyederhanakan) — pengecoh acak dilarang.',
  '12. JANGAN membuat opsi "Semua jawaban benar", "Tidak ada jawaban", atau opsi yang merujuk opsi lain.',
  '',
  'FORMAT KELUARAN — JSON SAJA, tanpa teks lain, tanpa blok kode:',
  `{
  "title": "judul latihan (maks 90 karakter, mis. Latihan — Topik)",
  "items": [
    {
      "prompt": "pertanyaan (maks 300 karakter)",
      "context": "kalimat cerita tanpa pertanyaan, atau string kosong",
      "options": ["opsi 1", "opsi 2", "opsi 3", "opsi 4"],
      "answerIndex": 0,
      "steps": ["perhitungan langkah 1", "perhitungan langkah 2"]
    }
  ]
}`,
].join('\n');

function quizUserPrompt(kelas: number, topic: string, count: number, notes?: string, difficulty?: QuizDifficulty, materiHint?: string): string {
  const lines = [
    `Buatkan TEPAT ${count} soal untuk siswa SMP KELAS ${kelas} tentang: "${topic}".`,
    DIFFICULTY_NOTE[difficulty ?? 'seimbang'],
  ];
  // v7.1.0 — materi acuan: bila guru memilih materi tujuan, soal WAJIB
  // selaras dengan sub-materi & rumus yang benar-benar diajarkan
  if (materiHint) lines.push(`MATERI ACUAN (soal harus mencakup dan selaras dengan isi berikut):\n${materiHint}`);
  if (notes) lines.push(`Permintaan khusus dari guru: ${notes}`);
  lines.push('Kembalikan JSON saja sesuai format yang ditentukan.');
  return lines.join('\n');
}

// ------------------------------------------------------------
// Prompt — TAMBAHAN SOAL (v4.18): melengkapi paket bila hasil
// generate kurang dari jumlah yang diminta guru. Soal lama
// dikirim sebagai daftar agar tidak ada kembar.
// ------------------------------------------------------------

const QUIZ_TOPUP_SYSTEM = [
  'Kamu adalah pembuat soal matematika SMP Indonesia yang sangat teliti.',
  'Guru sudah punya SEBAGIAN paket soal — tugasmu hanya MENAMBAHKAN soal baru yang belum ada, dengan ATURAN yang sama seperti membuat paket penuh: hitung jawaban lebih dulu, langkah eksplisit, 4 opsi dengan 3 pengecoh dari kesalahan umum, dan SEMUA soal baru harus BERBEDA dari soal lama maupun antar sesama soal baru (struktur, angka, konteks).',
  'Bahasa Indonesia sederhana; notasi unicode biasa; TANPA LaTeX/Markdown.',
  'FORMAT KELUARAN — JSON SAJA: { "items": [ { "prompt", "context", "options", "answerIndex", "steps" } ] } dengan makna field yang sama seperti paket penuh.',
].join('\n');

function quizTopupUserPrompt(
  kelas: number,
  topic: string,
  count: number,
  existingPrompts: string[],
  difficulty?: QuizDifficulty,
  materiHint?: string,
): string {
  const lines = [
    `Materi: "${topic}" untuk siswa SMP KELAS ${kelas}.`,
    DIFFICULTY_NOTE[difficulty ?? 'seimbang'],
  ];
  if (materiHint) lines.push(`MATERI ACUAN (soal baru harus selaras dengan isi berikut):\n${materiHint}`);
  if (existingPrompts.length > 0)
    lines.push(
      `Soal yang SUDAH ADA (jangan dibuat mirip/berulang):\n${existingPrompts.map((p, i) => `${i + 1}. ${p}`).join('\n')}`,
    );
  else lines.push('Paket masih kosong.');
  lines.push(
    `Tambahkan TEPAT ${count} soal BARU yang melengkapi paket itu (perhatikan juga kesulitan & posisinya dalam paket).`,
  );
  lines.push('Kembalikan JSON saja sesuai format yang ditentukan.');
  return lines.join('\n');
}

// ------------------------------------------------------------
// Prompt — generate SELEKTIF (tambahan saat guru mengedit materi)
// ------------------------------------------------------------

const SUBMATERI_SYSTEM = [
  'Kamu adalah penulis materi matematika SMP Indonesia yang sangat teliti. Guru sedang MENGEDIT materi yang sudah ada dan hanya meminta SATU SUB-MATERI BARU untuk ditambahkan — jangan menulis ulang materi lain.',
  '',
  'ATURAN WAJIB:',
  '1. Tulis SATU sub-materi baru yang BELUM ada di daftar sub-materi yang diberikan guru — jangan menduplikasi atau menulis ulang topik yang sama.',
  '2. "judul" sub-materi harus spesifik dan deskriptif (tampil di daftar navigasi halaman materi).',
  '3. "penjelasan" 5-8 kalimat, jelas dan runtut: konsep dengan kata sederhana → mengapa berlaku → analogi kehidupan sehari-hari siswa SMP → cara memakainya di soal.',
  '4. Sertakan array "rumus" 2-4 rumus penting sub-materi ini (format "rumus — arti singkat"); kirim array kosong [] bila memang tidak ada rumus.',
  '5. Sertakan minimal 2 "contoh" soal: pertama mudah (satu langkah), berikutnya bertingkat. Tiap contoh WAJIB punya "langkah" perhitungan eksplisit minimal 3 langkah, "caraBaca", dan "jawaban" yang sama dengan hasil langkah terakhir.',
  '6. Hitung ulang semua jawaban sebelum menulis jawaban akhir.',
  '7. Bahasa Indonesia sederhana; notasi unicode biasa (− × ÷ = √ ² ³); TANPA LaTeX dan TANPA Markdown.',
  '',
  'FORMAT KELUARAN — JSON SAJA, tanpa teks lain, tanpa blok kode:',
  `{
  "judul": "judul sub-materi baru (maks 80 karakter)",
  "penjelasan": "penjelasan konsep yang jelas & rinci, 5-8 kalimat (maks 4000 karakter)",
  "caraBaca": "cara membaca notasi/istilah kunci (1-2 kalimat)",
  "rumus": ["rumus — arti singkatnya"],
  "contoh": [
    {
      "soal": "pertanyaan contoh (maks 200 karakter)",
      "caraBaca": "cara membaca soal ini (maks 300 karakter)",
      "langkah": ["perhitungan langkah 1", "perhitungan langkah 2", "perhitungan langkah 3"],
      "jawaban": "jawaban akhir singkat (maks 120 karakter)"
    }
  ]
}`,
].join('\n');

function submateriUserPrompt(
  kelas: number,
  topic: string,
  existingTitles: string[],
  notes?: string,
): string {
  const lines = [
    `Materi: "${topic}" untuk siswa SMP KELAS ${kelas}.`,
    existingTitles.length > 0
      ? `Sub-materi yang SUDAH ada (jangan diulang): ${existingTitles.map((t) => `"${t}"`).join(', ')}.`
      : 'Materi ini belum punya sub-materi.',
    'Tuliskan SATU sub-materi baru yang melanjutkan alur materi tersebut.',
  ];
  if (notes) lines.push(`Arah/fokus dari guru: ${notes}`);
  lines.push('Kembalikan JSON saja sesuai format yang ditentukan.');
  return lines.join('\n');
}

const CONTOH_SYSTEM = [
  'Kamu adalah pembuat contoh soal matematika SMP Indonesia yang sangat teliti. Guru sedang MENGEDIT satu sub-materi dan hanya meminta CONTOH SOAL TAMBAHAN untuk sub-materi itu — jangan menulis ulang penjelasan/sub-materi lain.',
  '',
  'ATURAN WAJIB:',
  '1. Soal harus MENCAKUP konsep pada sub-materi yang diberikan guru — jangan keluar dari topiknya.',
  '2. Mulai dari level mudah lalu naik bertingkat (dua langkah, cerita kontekstual, angka lebih besar).',
  '3. Jangan menduplikasi soal yang sudah ada (daftar diberikan guru).',
  '4. Tiap contoh WAJIB punya "langkah" perhitungan eksplisit minimal 3 langkah, "caraBaca", dan "jawaban" yang sama dengan hasil langkah terakhir.',
  '5. Hitung ulang semua jawaban sebelum menulis jawaban akhir.',
  '6. Bahasa Indonesia sederhana; notasi unicode biasa (− × ÷ = √ ² ³); TANPA LaTeX dan TANPA Markdown.',
  '',
  'FORMAT KELUARAN — JSON SAJA, tanpa teks lain, tanpa blok kode:',
  `{
  "contoh": [
    {
      "soal": "pertanyaan contoh (maks 200 karakter)",
      "caraBaca": "cara membaca soal ini (maks 300 karakter)",
      "langkah": ["perhitungan langkah 1", "perhitungan langkah 2", "perhitungan langkah 3"],
      "jawaban": "jawaban akhir singkat (maks 120 karakter)"
    }
  ]
}`,
].join('\n');

function contohUserPrompt(
  kelas: number,
  topic: string,
  sectionJudul: string,
  sectionPenjelasan: string | undefined,
  existingSoal: string[],
  count: number,
  notes?: string,
): string {
  const lines = [
    `Materi: "${topic}" untuk siswa SMP KELAS ${kelas}.`,
    `Sub-materi tujuan: "${sectionJudul}".`,
  ];
  if (sectionPenjelasan) {
    lines.push(`Isi sub-materi: ${sectionPenjelasan.slice(0, 2000)}`);
  }
  if (existingSoal.length > 0) {
    lines.push(`Contoh soal yang SUDAH ada (jangan diulang): ${existingSoal.map((s) => `"${s}"`).join(' · ')}`);
  }
  lines.push(`Buatkan ${count} contoh soal baru untuk sub-materi ini.`);
  if (notes) lines.push(`Arah/fokus dari guru: ${notes}`);
  lines.push('Kembalikan JSON saja sesuai format yang ditentukan.');
  return lines.join('\n');
}

// ------------------------------------------------------------
// Prompt — verifikasi (panggilan kedua)
// ------------------------------------------------------------

const MATERI_VERIFY_SYSTEM = [
  'Kamu adalah PEMERIKSA materi matematika SMP yang sangat teliti dan tidak kompromi terhadap kesalahan hitungan.',
  'Kamu akan menerima sebuah materi dalam bentuk JSON. Periksa SETIAP contoh soal:',
  '1. Hitung ulang jawabannya secara independen (jangan percaya langkah yang tertulis).',
  '2. Jika "jawaban" atau "langkah" salah, PERBAIKI: tulis ulang langkah dengan perhitungan yang benar dan eksplisit, dan pastikan "jawaban" sama dengan hasil langkah terakhir.',
  '3. Jika soalnya sendiri tidak masuk akal / tidak bisa dijawab, ganti soalnya dengan soal setara yang benar pada topik yang sama.',
  '4. Periksa juga array "rumus" tiap sub-materi: pastikan setiap rumus BENAR secara matematis dan notasi unicode-nya sahih (− × ÷ √ ² ³). Perbaiki rumus yang salah atau kurang lengkap; bila sub-materi itu punya rumus kunci yang belum tercantum, tambahkan.',
  '5. Jangan mengubah struktur JSON, jumlah sub-materi, atau teks penjelasan yang sudah benar. Jangan menambah atau menghapus contoh.',
  '6. Kembalikan SELURUH JSON yang sudah diperbaiki, format sama persis, JSON saja tanpa teks lain.',
].join('\n');

const QUIZ_VERIFY_SYSTEM = [
  'Kamu adalah PEMERIKSA soal matematika SMP yang sangat teliti dan tidak kompromi terhadap jawaban yang salah.',
  'Kamu akan menerima sebuah kumpulan soal pilihan ganda dalam bentuk JSON. Periksa SETIAP soal:',
  '1. Hitung ulang jawaban benar secara independen dari soal (jangan percaya "steps" atau "answerIndex" yang tertulis).',
  '2. Jika options[answerIndex] TIDAK sama dengan hasil hitunganmu: jika jawaban benar sudah ada di opsi lain, ubah "answerIndex"; jika belum ada, GANTI salah satu opsi salah menjadi jawaban benar.',
  '3. Jika "steps" salah atau tidak eksplisit menampilkan perhitungan, tulis ulang: minimal 2 langkah, langkah terakhir berujung pada jawaban benar.',
  '4. Pastikan tetap ada TEPAT 4 opsi yang semuanya berbeda, dan hanya satu yang benar.',
  '5. Jangan mengubah struktur JSON, jumlah soal, prompt, atau context yang sudah benar. Jangan menambah atau menghapus soal.',
  '6. Kembalikan SELURUH JSON yang sudah diperbaiki, format sama persis, JSON saja tanpa teks lain.',
].join('\n');

// ------------------------------------------------------------
// Panggilan model
// ------------------------------------------------------------

export interface ZaiMessage {
  role: 'assistant' | 'user';
  content: string;
}

export function materiMessages(kelas: number, topic: string, notes?: string): ZaiMessage[] {
  return [
    { role: 'assistant', content: MATERI_SYSTEM },
    { role: 'user', content: materiUserPrompt(kelas, topic, notes) },
  ];
}

export function quizMessages(
  kelas: number,
  topic: string,
  count: number,
  notes?: string,
  difficulty?: QuizDifficulty,
  materiHint?: string,
): ZaiMessage[] {
  return [
    { role: 'assistant', content: QUIZ_SYSTEM },
    { role: 'user', content: quizUserPrompt(kelas, topic, count, notes, difficulty, materiHint) },
  ];
}

/** v4.18 — TAMBAHAN SOAL: lengkapi paket yang kurang (daftar soal
 *  lama dikirim agar soal baru tidak kembar) */
export function quizTopupMessages(
  kelas: number,
  topic: string,
  count: number,
  existingPrompts: string[],
  difficulty?: QuizDifficulty,
  materiHint?: string,
): ZaiMessage[] {
  return [
    { role: 'assistant', content: QUIZ_TOPUP_SYSTEM },
    { role: 'user', content: quizTopupUserPrompt(kelas, topic, count, existingPrompts, difficulty, materiHint) },
  ];
}

/** Generate SELEKTIF: satu sub-materi baru (saat guru mengedit materi) */
export function submateriMessages(
  kelas: number,
  topic: string,
  existingTitles: string[],
  notes?: string,
): ZaiMessage[] {
  return [
    { role: 'assistant', content: SUBMATERI_SYSTEM },
    { role: 'user', content: submateriUserPrompt(kelas, topic, existingTitles, notes) },
  ];
}

/** Generate SELEKTIF: contoh soal tambahan untuk satu sub-materi */
export function contohMessages(
  kelas: number,
  topic: string,
  sectionJudul: string,
  sectionPenjelasan: string | undefined,
  existingSoal: string[],
  count: number,
  notes?: string,
): ZaiMessage[] {
  return [
    { role: 'assistant', content: CONTOH_SYSTEM },
    {
      role: 'user',
      content: contohUserPrompt(kelas, topic, sectionJudul, sectionPenjelasan, existingSoal, count, notes),
    },
  ];
}

export function materiVerifyMessages(draft: MateriDraftCore): ZaiMessage[] {
  return [
    { role: 'assistant', content: MATERI_VERIFY_SYSTEM },
    { role: 'user', content: `Periksa dan perbaiki materi JSON berikut:\n\n${JSON.stringify(draft, null, 1)}` },
  ];
}

/** Verifikasi khusus contoh soal hasil generate selektif */
const CONTOH_VERIFY_SYSTEM = [
  'Kamu adalah PEMERIKSA soal matematika SMP yang sangat teliti dan tidak kompromi terhadap jawaban yang salah.',
  'Kamu akan menerima daftar contoh soal dalam bentuk JSON { "contoh": [...] }. Periksa SETIAP contoh:',
  '1. Hitung ulang jawabannya secara independen (jangan percaya "langkah" yang tertulis).',
  '2. Jika "jawaban" atau "langkah" salah, PERBAIKI: tulis ulang langkah dengan perhitungan yang benar dan eksplisit, dan pastikan "jawaban" sama dengan hasil langkah terakhir.',
  '3. Jika soalnya tidak masuk akal, ganti dengan soal setara yang benar.',
  '4. Jangan mengubah jumlah contoh atau struktur JSON. Kembalikan SELURUH JSON format sama, JSON saja tanpa teks lain.',
].join('\n');

export function contohVerifyMessages(contoh: { soal: string; langkah: string[]; jawaban: string }[]): ZaiMessage[] {
  return [
    { role: 'assistant', content: CONTOH_VERIFY_SYSTEM },
    { role: 'user', content: `Periksa dan perbaiki daftar contoh JSON berikut:\n\n${JSON.stringify({ contoh }, null, 1)}` },
  ];
}

export function quizVerifyMessages(draft: QuizDraftCore): ZaiMessage[] {
  return [
    { role: 'assistant', content: QUIZ_VERIFY_SYSTEM },
    { role: 'user', content: `Periksa dan perbaiki soal JSON berikut:\n\n${JSON.stringify(draft, null, 1)}` },
  ];
}

const CALL_TIMEOUT_MS = 150_000;

/** Kirim percakapan ke model, kembalikan teks jawaban mentah.
 *  `thinking` default AKTIF — dipakai tahap VERIFIKASI hitungan
 *  (akurasi). Tahap penyusunan draf mematikan reasoning agar
 *  generate jauh lebih cepat (verifikasi tetap menjaga kualitas). */
export async function callZai(
  messages: ZaiMessage[],
  opts?: { thinking?: boolean },
): Promise<string> {
  const zai = await ZAI.create();
  // v3.15.0: timer dibersihkan setelah race selesai — dulu setiap panggilan
  // meninggalkan setTimeout 150 dtk hidup (hingga ±6 timer per pekerjaan).
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const completion = await Promise.race([
      zai.chat.completions.create({
        messages,
        thinking: { type: opts?.thinking === false ? 'disabled' : 'enabled' },
      }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('AI_TIMEOUT')), CALL_TIMEOUT_MS);
      }),
    ]);
    return completion.choices[0]?.message?.content ?? '';
  } finally {
    clearTimeout(timer);
  }
}

// ------------------------------------------------------------
// Ekstraksi & sanitasi
// ------------------------------------------------------------

// kunci skema yang dikenal — dipakai untuk perbaikan TERARAH JSON rusak
const KNOWN_KEYS =
  'title|sections|items|judul|penjelasan|caraBaca|rumus|contoh|soal|langkah|jawaban|prompt|context|options|answerIndex|steps';

/**
 * Perbaikan deterministik untuk salah ketik JSON yang umum dari model,
 * HANYA pada kunci yang dikenal skema (aman — tidak menyentuh nilai):
 *  1. "penjelasan "Isi…"  →  "penjelasan": "Isi…"   (kutip penutup kunci & titik dua hilang)
 *  2. "judul" "Isi"       →  "judul": "Isi"          (titik dua hilang)
 *  3. "answerIndex 0      →  "answerIndex": 0        (kutip + titik dua hilang, nilai angka)
 *  4. koma buntut sebelum } / ]
 */
function preFixJson(t: string): string {
  let s = t;
  // hanya boleh di posisi kunci: setelah '{' atau ',' (menghindari nilai string)
  s = s.replace(new RegExp(`(?<=[{,]\\s*)"(${KNOWN_KEYS})\\s+(?=")`, 'g'), '"$1": ');
  s = s.replace(new RegExp(`(?<=[{,]\\s*)"(${KNOWN_KEYS})"\\s+(?=")`, 'g'), '"$1": ');
  s = s.replace(new RegExp(`(?<=[{,]\\s*)"(${KNOWN_KEYS})"?\\s*(?=[-\\d\\[{])`, 'g'), '"$1": ');
  s = s.replace(/,\s*([}\]])/g, '$1');
  return s;
}

/** Ambil objek JSON dari teks model (toleran blok kode / teks pembuka / salah ketik) */
export function extractJson(text: string): unknown {
  let t = text.trim();
  t = t.replace(/^```[a-zA-Z]*\s*/g, '').replace(/```\s*$/g, '');
  const start = t.search(/[{[]/);
  if (start === -1) return null;
  const open = t[start];
  const close = open === '{' ? '}' : ']';
  const end = t.lastIndexOf(close);
  if (end <= start) return null;
  let slice = t.slice(start, end + 1);

  // tahap 1: parse langsung
  try {
    return JSON.parse(slice);
  } catch {
    // lanjut ke perbaikan
  }

  // tahap 2: perbaikan terarah kunci dikenal
  const fixed = preFixJson(slice);
  if (fixed !== slice) {
    try {
      return JSON.parse(fixed);
    } catch {
      // lanjut ke perbaikan penuh
    }
    slice = fixed;
  }

  // tahap 3: perbaikan penuh jsonrepair (kutip tak berpasangan, koma hilang, dsb.)
  try {
    return JSON.parse(jsonrepair(slice));
  } catch {
    return null;
  }
}

function clampStr(v: unknown, max: number): string {
  return typeof v === 'string' ? v.trim().slice(0, max) : '';
}

function clampStrArr(v: unknown, maxLen: number, maxItems: number): string[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
    .map((x) => x.trim().slice(0, maxLen))
    .slice(0, maxItems);
}

/** Konform-kan draf materi dari model ke batasan skema (null jika tidak layak) */
export function sanitizeMateri(raw: unknown): MateriDraftCore | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const title = clampStr(obj.title, 90);
  const sectionsRaw = Array.isArray(obj.sections) ? obj.sections : [];
  const sections: MateriSection[] = [];
  for (const s of sectionsRaw.slice(0, 12)) {
    if (!s || typeof s !== 'object') continue;
    const so = s as Record<string, unknown>;
    const judul = clampStr(so.judul, 80);
    const penjelasan = clampStr(so.penjelasan, 4000);
    if (!judul || !penjelasan) continue;
    const contohRaw = Array.isArray(so.contoh) ? so.contoh : [];
    const contoh = contohRaw
      .slice(0, 8)
      .map((c) => {
        const co = (c && typeof c === 'object' ? c : {}) as Record<string, unknown>;
        return {
          soal: clampStr(co.soal, 200),
          caraBaca: clampStr(co.caraBaca, 300) || undefined,
          langkah: clampStrArr(co.langkah, 300, 10),
          jawaban: clampStr(co.jawaban, 120),
        };
      })
      .filter((c) => c.soal.length > 0 && c.langkah.length > 0 && c.jawaban.length > 0);
    const rumus = clampStrArr(so.rumus, 200, 10);
    sections.push({
      judul,
      penjelasan,
      caraBaca: clampStr(so.caraBaca, 2000) || undefined,
      rumus: rumus.length > 0 ? rumus : undefined,
      contoh,
    });
  }
  if (!title || sections.length === 0) return null;
  return { title, sections };
}

/** Konform-kan SATU sub-materi hasil generate selektif (null jika tidak layak).
 *  Menerima { judul, penjelasan, … } langsung ATAU { section: {…} } dari model. */
export function sanitizeSection(raw: unknown): MateriSection | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  let obj = raw as Record<string, unknown>;
  // model kadang membungkus: { "section": { … } } atau { "sections": [ { … } ] }
  if (obj.section && typeof obj.section === 'object' && !Array.isArray(obj.section)) {
    obj = obj.section as Record<string, unknown>;
  } else if (Array.isArray(obj.sections) && obj.sections.length > 0 && typeof obj.sections[0] === 'object') {
    obj = obj.sections[0] as Record<string, unknown>;
  }
  const judul = clampStr(obj.judul, 80);
  const penjelasan = clampStr(obj.penjelasan, 4000);
  if (!judul || !penjelasan) return null;
  const contohRaw = Array.isArray(obj.contoh) ? obj.contoh : [];
  const contoh = contohRaw
    .slice(0, 8)
    .map((c) => {
      const co = (c && typeof c === 'object' ? c : {}) as Record<string, unknown>;
      return {
        soal: clampStr(co.soal, 200),
        caraBaca: clampStr(co.caraBaca, 300) || undefined,
        langkah: clampStrArr(co.langkah, 300, 10),
        jawaban: clampStr(co.jawaban, 120),
      };
    })
    .filter((c) => c.soal.length > 0 && c.langkah.length > 0 && c.jawaban.length > 0);
  const rumus = clampStrArr(obj.rumus, 200, 10);
  return {
    judul,
    penjelasan,
    caraBaca: clampStr(obj.caraBaca, 2000) || undefined,
    rumus: rumus.length > 0 ? rumus : undefined,
    contoh,
  };
}

/** Konform-kan daftar contoh soal hasil generate selektif (kosong jika tidak layak).
 *  Menerima { contoh: [...] } ATAU array langsung. */
export function sanitizeContoh(raw: unknown): ContohItem[] {
  if (!raw) return [];
  const arr = Array.isArray(raw)
    ? raw
    : typeof raw === 'object' && Array.isArray((raw as Record<string, unknown>).contoh)
      ? ((raw as Record<string, unknown>).contoh as unknown[])
      : [];
  return arr
    .slice(0, 4)
    .map((c) => {
      const co = (c && typeof c === 'object' ? c : {}) as Record<string, unknown>;
      return {
        soal: clampStr(co.soal, 200),
        caraBaca: clampStr(co.caraBaca, 300) || undefined,
        langkah: clampStrArr(co.langkah, 300, 10),
        jawaban: clampStr(co.jawaban, 120),
      };
    })
    .filter((c) => c.soal.length > 0 && c.langkah.length > 0 && c.jawaban.length > 0);
}

/** Konform-kan draf latihan / ulangan dari model ke batasan skema (null jika tidak layak) */
export function sanitizeQuiz(raw: unknown): QuizDraftCore | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const title = clampStr(obj.title, 90);
  const itemsRaw = Array.isArray(obj.items) ? obj.items : [];
  const items: QuizItem[] = [];
  for (const it of itemsRaw.slice(0, 25)) {
    if (!it || typeof it !== 'object') continue;
    const io = it as Record<string, unknown>;
    const prompt = clampStr(io.prompt, 300);
    let context = clampStr(io.context, 400);
    // model kadang menyalin prompt ke context — buang duplikatnya
    if (context === prompt) context = '';
    const options = Array.isArray(io.options)
      ? io.options.map((o) => clampStr(o, 120)).filter(Boolean)
      : [];
    const answerIndex = typeof io.answerIndex === 'number' ? io.answerIndex : -1;
    const steps = clampStrArr(io.steps, 300, 8);
    if (!prompt || steps.length === 0) continue;
    if (options.length !== 4 || new Set(options).size !== 4) continue;
    if (!Number.isInteger(answerIndex) || answerIndex < 0 || answerIndex > 3) continue;
    items.push({ prompt, context: context || undefined, options, answerIndex, steps });
  }
  if (!title || items.length === 0) return null;
  return { title, items };
}

/** Acak urutan 4 opsi tiap soal (deterministik di sini, bukan oleh model)
 *  dan peta ulang answerIndex — posisi jawaban benar jadi tersebar merata. */
export function shuffleQuizOptions(quiz: QuizDraftCore): void {
  for (const it of quiz.items) {
    const order = [...it.options.keys()];
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    it.options = order.map((k) => it.options[k]);
    it.answerIndex = order.indexOf(it.answerIndex);
  }
}

/** v4.18 — BUANG SOAL KEMBAR: normalisasi prompt (kecil, buang
 *  spasi/tanda baca) lalu simpan hanya kemunculan pertama.
 *  AI kadang mengulang soal serupa — paket guru selalu unik. */
export function dedupeQuizItems(quiz: QuizDraftCore): void {
  const seen = new Set<string>();
  quiz.items = quiz.items.filter((it) => {
    const key = it.prompt
      .toLowerCase()
      .replace(/[\s\p{P}]+/gu, '')
      .replace(/\d+/g, '#'); // angka diabaikan: soal sama walau angkanya beda tetap kembar struktural
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
