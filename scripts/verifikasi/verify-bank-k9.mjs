#!/usr/bin/env node
// ============================================================
// Verifikasi bank soal KELAS 9 — file baru + rename topik
// (src/lib/content/bank/kelas9{,-spldv,-bangun,-transformasi,
// -peluang}.ts). Parsing memakai regex sederhana (tanpa
// import TS). Cek:
//  1. Jumlah soal per file: spldv 36 · bangun 36 ·
//     transformasi (baru) 24 · peluang 36 · kelas9.ts 108
//  2. Jumlah per topik = 36 (Transformasi Geometri = 12 lama
//     + 24 baru); 8 topik lain kelas9.ts tetap 12
//  3. Distribusi kesulitan 12 mudah / 12 sedang / 12 sulit
//  4. Semua id unik + sesuai pola & nomor id cocok label
//     kesulitan
//  5. options tepat 4 & unik, answerIndex 0–3, kelas = 9,
//     prompt & steps terisi
//  6. Distribusi answerIndex per topik merata (selisih maks 3)
//  7. Topik 'Transformasi' (lama) sudah tidak ada di kelas9.ts
// Jalankan: node scripts/verify-bank-k9.mjs
// ============================================================

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BANK = join(ROOT, 'src/lib/content/bank');

const FILES = {
  'kelas9.ts': 'lama',
  'kelas9-spldv.ts': 'spldv',
  'kelas9-bangun.ts': 'bangun',
  'kelas9-transformasi.ts': 'transformasi',
  'kelas9-peluang.ts': 'peluang',
};

/** Ambil semua soal dari satu file (regex sederhana). */
function parseFile(name) {
  const text = readFileSync(join(BANK, name), 'utf8');
  const items = [];
  const chunks = text.split(/\{\s*id:/).slice(1); // per satu soal
  for (const chunk of chunks) {
    const g = (re) => {
      const m = chunk.match(re);
      return m ? m[1] : undefined;
    };
    const id = g(/'([^']+)'/); // pertama = id
    const kelas = Number(g(/kelas:\s*(\d+)/));
    const topik = g(/topik:\s*'([^']+)'/);
    const difficulty = g(/difficulty:\s*'(mudah|sedang|sulit)'/);
    const answerIndex = Number(g(/answerIndex:\s*(\d+)/));
    const optMatch = chunk.match(/options:\s*\[([^\]]*)\]/s);
    const options = optMatch ? [...optMatch[1].matchAll(/'([^']*)'/g)].map((m) => m[1]) : [];
    const stepsMatch = chunk.match(/steps:\s*\[([^\]]*)\]/s);
    const steps = stepsMatch ? [...stepsMatch[1].matchAll(/'([^']*)'/g)].map((m) => m[1]) : [];
    const prompt = g(/prompt:\s*'([^']+)'/);
    items.push({ file: name, id, kelas, topik, difficulty, answerIndex, options, steps, prompt });
  }
  return items;
}

const semua = [];
for (const [file] of Object.entries(FILES)) semua.push(...parseFile(file));

const gagal = [];
const cek = (nama, ok, detail = '') => {
  if (!ok) gagal.push(`${nama}${detail ? ` → ${detail}` : ''}`);
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${nama}${ok ? '' : ` → ${detail}`}`);
};

console.log('=== VERIFIKASI BANK SOAL KELAS 9 (4 TOPIK BARU) ===\n');

// ---- 1. Jumlah per file ----
const perFile = {};
for (const s of semua) perFile[s.file] = (perFile[s.file] ?? 0) + 1;
for (const [file, n] of Object.entries({ 'kelas9-spldv.ts': 36, 'kelas9-bangun.ts': 36, 'kelas9-transformasi.ts': 24, 'kelas9-peluang.ts': 36, 'kelas9.ts': 108 })) {
  cek(`${file} berisi ${n} soal`, perFile[file] === n, `aktual: ${perFile[file] ?? 0}`);
}

// ---- 2. Jumlah per topik ----
const perTopik = {};
for (const s of semua) perTopik[s.topik] = (perTopik[s.topik] ?? 0) + 1;
const TOPIK36 = [
  'Sistem Persamaan Linear Dua Variabel',
  'Bangun Ruang',
  'Transformasi Geometri',
  'Peluang dan Pemilihan Sampel',
];
for (const t of TOPIK36) {
  cek(`Topik "${t}" = 36 soal`, perTopik[t] === 36, `aktual: ${perTopik[t] ?? 0}`);
}
const tg = semua.filter((s) => s.topik === 'Transformasi Geometri');
const tgLama = tg.filter((s) => s.file === 'kelas9.ts').length;
const tgBaru = tg.filter((s) => s.file === 'kelas9-transformasi.ts').length;
cek('Transformasi Geometri = 12 lama + 24 baru', tgLama === 12 && tgBaru === 24, `lama: ${tgLama}, baru: ${tgBaru}`);
// 8 topik lama lain tetap 12
const topikLama = [...new Set(semua.filter((s) => s.file === 'kelas9.ts').map((s) => s.topik))]
  .filter((t) => t !== 'Transformasi Geometri');
for (const t of topikLama) {
  cek(`Topik lama "${t}" tetap 12`, perTopik[t] === 12, `aktual: ${perTopik[t] ?? 0}`);
}

// ---- 3. Distribusi kesulitan per topik target ----
console.log('');
for (const t of TOPIK36) {
  const items = semua.filter((s) => s.topik === t);
  const n = (d) => items.filter((s) => s.difficulty === d).length;
  cek(`Kesulitan "${t}": 12/12/12`, n('mudah') === 12 && n('sedang') === 12 && n('sulit') === 12, `mudah=${n('mudah')} sedang=${n('sedang')} sulit=${n('sulit')}`);
}

// ---- 4. Id unik + pola + nomor id cocok kesulitan ----
console.log('');
const ids = semua.map((s) => s.id);
const ganda = ids.filter((id, i, arr) => arr.indexOf(id) !== i);
cek('Semua id unik (5 file kelas 9)', ganda.length === 0, `ganda: ${[...new Set(ganda)].join(', ')}`);

const rentangKesulitan = (no, file) => {
  if (file === 'kelas9-transformasi.ts') {
    if (no >= 13 && no <= 20) return 'mudah';
    if (no >= 21 && no <= 28) return 'sedang';
    if (no >= 29 && no <= 36) return 'sulit';
    return null;
  }
  if (file === 'kelas9.ts') {
    if (no >= 1 && no <= 4) return 'mudah';
    if (no >= 5 && no <= 8) return 'sedang';
    if (no >= 9 && no <= 12) return 'sulit';
    return null;
  }
  if (no >= 1 && no <= 12) return 'mudah';
  if (no >= 13 && no <= 24) return 'sedang';
  if (no >= 25 && no <= 36) return 'sulit';
  return null;
};
const idSalah = [];
const nomorSalah = [];
for (const s of semua) {
  const slug = { 'kelas9-spldv.ts': 'spldv', 'kelas9-bangun.ts': 'bangun', 'kelas9-transformasi.ts': 'transformasi', 'kelas9-peluang.ts': 'peluang' }[s.file];
  if (slug) {
    const re = new RegExp(`^k9-${slug}-(\\d{2})$`);
    const m = s.id.match(re);
    if (!m) { idSalah.push(`${s.file}: ${s.id}`); continue; }
    const no = Number(m[1]);
    if (rentangKesulitan(no, s.file) !== s.difficulty) nomorSalah.push(`${s.id} berlabel ${s.difficulty}`);
  } else if (s.id.startsWith('k9-transformasi-')) {
    const no = Number(s.id.slice(-2));
    if (rentangKesulitan(no, s.file) !== s.difficulty) nomorSalah.push(`${s.id} berlabel ${s.difficulty}`);
  }
}
cek('Id file baru sesuai pola k9-<slug>-NN', idSalah.length === 0, idSalah.join('; '));
cek('Nomor id cocok label kesulitan', nomorSalah.length === 0, nomorSalah.join('; '));

// ---- 5. Struktur tiap soal ----
const optLen = semua.filter((s) => s.options.length !== 4);
cek('Semua options tepat 4', optLen.length === 0, optLen.map((s) => s.id).join(', '));
const optDup = semua.filter((s) => new Set(s.options).size !== s.options.length);
cek('Semua opsi unik (tanpa kembar)', optDup.length === 0, optDup.map((s) => s.id).join(', '));
const idxSalah = semua.filter((s) => !Number.isInteger(s.answerIndex) || s.answerIndex < 0 || s.answerIndex > 3);
cek('Semua answerIndex 0–3', idxSalah.length === 0, idxSalah.map((s) => s.id).join(', '));
const isiSalah = semua.filter((s) => s.kelas !== 9 || !s.prompt?.trim() || s.steps.length < 1);
cek('kelas = 9, prompt & steps terisi', isiSalah.length === 0, isiSalah.map((s) => s.id).join(', '));

// ---- 6. Distribusi answerIndex per topik (maks selisih 3) ----
console.log('');
for (const t of TOPIK36) {
  const hitung = [0, 0, 0, 0];
  for (const s of semua.filter((x) => x.topik === t)) hitung[s.answerIndex] += 1;
  const selisih = Math.max(...hitung) - Math.min(...hitung);
  cek(`Sebaran answerIndex "${t}" (A/B/C/D = ${hitung.join('/')})`, selisih <= 3, `selisih maks ${selisih}`);
}

// ---- 7. Rename topik di kelas9.ts ----
const teksLama = readFileSync(join(BANK, 'kelas9.ts'), 'utf8');
cek("Tidak ada lagi topik: 'Transformasi' di kelas9.ts", !/topik:\s*'Transformasi'/.test(teksLama));
cek("Topik: 'Transformasi Geometri' ada 12× di kelas9.ts", (teksLama.match(/topik:\s*'Transformasi Geometri'/g) ?? []).length === 12);

// ---- Ringkasan ----
console.log('\n--- RINGKASAN PER TOPIK ---');
for (const t of TOPIK36) {
  const items = semua.filter((s) => s.topik === t);
  const n = (d) => items.filter((s) => s.difficulty === d).length;
  const hitung = [0, 0, 0, 0];
  for (const s of items) hitung[s.answerIndex] += 1;
  console.log(`  ${t.padEnd(42)} total=${String(items.length).padStart(2)}  (mudah=${n('mudah')} sedang=${n('sedang')} sulit=${n('sulit')})  A/B/C/D=${hitung.join('/')}`);
}
const totalBaru = ['kelas9-spldv.ts', 'kelas9-bangun.ts', 'kelas9-transformasi.ts', 'kelas9-peluang.ts'].reduce((a, f) => a + (perFile[f] ?? 0), 0);
console.log(`\nSoal baru: ${totalBaru} · Total kelas 9: ${semua.length} (108 lama + ${totalBaru} baru)`);
console.log(`\n${gagal.length === 0 ? 'SEMUA PENGECEKAN LULUS ✓' : `${gagal.length} pengecekan GAGAL ✗`}`);
process.exit(gagal.length === 0 ? 0 : 1);
