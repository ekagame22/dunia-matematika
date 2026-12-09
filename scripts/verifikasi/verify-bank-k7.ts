// ============================================================
// Verifikasi struktur BANK_KELAS_7 (dijalankan dengan npx tsx)
// Topik kelas 7: Bilangan Bulat, Bilangan Rasional, Bentuk
// Aljabar, Rasio, Kesebangunan, Data dan Diagram.
// Pengecekan: total 72, 12 soal/topik, 4/4/4 kesulitan, id
// unik & sesuai pola k7-<slug>-01..12, answerIndex 0-3,
// options.length 4, semua opsi unik, steps >= 1.
// ============================================================

import { BANK_KELAS_7 } from '../../src/lib/content/bank/kelas7';

const EXPECTED_TOPICS: { topik: string; slug: string }[] = [
  { topik: 'Bilangan Bulat', slug: 'bulat' },
  { topik: 'Bilangan Rasional', slug: 'rasional' },
  { topik: 'Bentuk Aljabar', slug: 'aljabar' },
  { topik: 'Rasio', slug: 'rasio' },
  { topik: 'Kesebangunan', slug: 'kesebangunan' },
  { topik: 'Data dan Diagram', slug: 'data' },
];

let pass = 0;
let fail = 0;
const check = (name: string, ok: boolean, detail?: string) => {
  if (ok) {
    pass += 1;
    console.log(`PASS  ${name}`);
  } else {
    fail += 1;
    console.log(`FAIL  ${name}${detail ? ' — ' + detail : ''}`);
  }
};

check('Total soal = 72', BANK_KELAS_7.length === 72, `aktual ${BANK_KELAS_7.length}`);

// id unik
const ids = new Set<string>();
const dupIds: string[] = [];
for (const s of BANK_KELAS_7) {
  if (ids.has(s.id)) dupIds.push(s.id);
  ids.add(s.id);
}
check('Semua id unik', dupIds.length === 0, dupIds.join(', '));

// struktur tiap soal
let badOpt = '';
let badIdx = '';
let badDupOpt = '';
let badSteps = '';
let badKelas = '';
let badTopik = '';
for (const s of BANK_KELAS_7) {
  if (s.options.length !== 4) badOpt += `${s.id}(${s.options.length}) `;
  if (!Number.isInteger(s.answerIndex) || s.answerIndex < 0 || s.answerIndex > 3) badIdx += `${s.id} `;
  if (new Set(s.options).size !== s.options.length) badDupOpt += `${s.id} `;
  if (!Array.isArray(s.steps) || s.steps.length < 1) badSteps += `${s.id} `;
  if (s.kelas !== 7) badKelas += `${s.id} `;
  if (!EXPECTED_TOPICS.some((t) => t.topik === s.topik)) badTopik += `${s.id}(${s.topik}) `;
}
check('Semua options.length === 4', badOpt === '', badOpt);
check('Semua answerIndex 0-3', badIdx === '', badIdx);
check('Semua opsi unik (tidak ada jawaban benar ganda)', badDupOpt === '', badDupOpt);
check('Semua steps minimal 1 langkah', badSteps === '', badSteps);
check('Semua soal kelas = 7', badKelas === '', badKelas);
check('Semua topik dikenal', badTopik === '', badTopik);

// per topik: jumlah, distribusi, pola id, urutan kesulitan
const detail: string[] = [];
let allTopikOk = true;
for (const { topik, slug } of EXPECTED_TOPICS) {
  const soal = BANK_KELAS_7.filter((s) => s.topik === topik);
  const mudah = soal.filter((s) => s.difficulty === 'mudah').length;
  const sedang = soal.filter((s) => s.difficulty === 'sedang').length;
  const sulit = soal.filter((s) => s.difficulty === 'sulit').length;
  const ok = soal.length === 12 && mudah === 4 && sedang === 4 && sulit === 4;
  if (!ok) allTopikOk = false;
  detail.push(`${topik}: ${soal.length} soal (mudah ${mudah}/sedang ${sedang}/sulit ${sulit})${ok ? ' ✓' : ' ✗'}`);

  const expectedIds = Array.from({ length: 12 }, (_, i) => `k7-${slug}-${String(i + 1).padStart(2, '0')}`);
  const actualIds = soal.map((s) => s.id).sort();
  const idOk =
    expectedIds.length === actualIds.length &&
    expectedIds.slice().sort().every((e, i) => e === actualIds[i]);
  check(`[${slug}] id k7-${slug}-01…12 lengkap`, idOk, actualIds.join(','));

  const urut = soal.every((s, i) => {
    const expected = i < 4 ? 'mudah' : i < 8 ? 'sedang' : 'sulit';
    return s.difficulty === expected;
  });
  check(`[${slug}] urutan 01-04 mudah, 05-08 sedang, 09-12 sulit`, urut);
}
check('6 topik × 12 soal dengan distribusi 4/4/4', allTopikOk);

// urutan topik di file harus sesuai daftar di atas (urutan tampil di UI)
const urutanTopik = [...new Set(BANK_KELAS_7.map((s) => s.topik))];
check(
  'Urutan topik sesuai daftar (Bulat → Rasional → Aljabar → Rasio → Kesebangunan → Data)',
  urutanTopik.length === EXPECTED_TOPICS.length && urutanTopik.every((t, i) => t === EXPECTED_TOPICS[i].topik),
  urutanTopik.join(' | '),
);

// jumlah soal sulit/prompt berbeda satu sama lain (soal duplikat persis)
const prompts = new Set<string>();
const dupPrompt: string[] = [];
for (const s of BANK_KELAS_7) {
  const key = `${s.topik}|${s.prompt}`;
  if (prompts.has(key)) dupPrompt.push(s.id);
  prompts.add(key);
}
check('Tidak ada prompt duplikat dalam topik yang sama', dupPrompt.length === 0, dupPrompt.join(', '));

console.log('\n--- Rincian per topik ---');
for (const d of detail) console.log(d);
console.log(`\nTotal soal: ${BANK_KELAS_7.length}`);
console.log(`\nHASIL AKHIR: ${pass} PASS / ${fail} FAIL`);
process.exit(fail === 0 ? 0 : 1);
