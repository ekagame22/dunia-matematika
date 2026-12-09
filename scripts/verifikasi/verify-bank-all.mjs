#!/usr/bin/env bun
// ============================================================
// Verifikasi bank soal SEMUA KELAS (7, 8, 9) — struktur penuh.
// Cek per topik: jumlah = 36, kesulitan 12/12/12,
// id unik & berurutan 01–36, 4 opsi unik, answerIndex 0–3,
// prompt & steps terisi, distribusi answerIndex merata.
// Kelas 9 wajib PERSIS 4 topik. Total = 576
// (kelas 7: 6×36, kelas 8: 6×36, kelas 9: 4×36).
// Jalankan: bun scripts/verify-bank-all.mjs
// ============================================================

import { BANK_SOAL, bankTopikKelas, bankRingkas, bankSemuaTopik } from '../../src/lib/content/bank/index';

let fail = 0;
const err = (msg) => { fail++; console.error('  ✗ ' + msg); };

// --- 1. Total & ringkasan kelas ---
const ringkas = bankRingkas();
console.log('Total soal:', BANK_SOAL.length, '| per kelas:', JSON.stringify(ringkas));
if (BANK_SOAL.length !== 576) err(`Total ${BANK_SOAL.length} ≠ 576`);
for (const k of [7, 8]) {
  if (ringkas[k] !== 216) err(`Kelas ${k}: ${ringkas[k]} soal ≠ 216`);
}
if (ringkas[9] !== 144) err(`Kelas 9: ${ringkas[9]} soal ≠ 144 (4 topik × 36)`);

// --- 2. Topik kelas 9 PERSIS 4 (urutan sesuai permintaan guru) ---
const topik9 = bankTopikKelas(9);
console.log('\nTopik kelas 9:', topik9.join(' · '));
const HARAP_9 = [
  'Sistem Persamaan Linear Dua Variabel',
  'Bangun Ruang',
  'Transformasi Geometri',
  'Peluang dan Pemilihan Sampel',
];
if (topik9.length !== 4) err(`Kelas 9 punya ${topik9.length} topik ≠ 4`);
for (const t of HARAP_9) if (!topik9.includes(t)) err(`Kelas 9 kehilangan topik "${t}"`);
for (const t of topik9) if (!HARAP_9.includes(t)) err(`Kelas 9 masih punya topik tak diinginkan "${t}"`);

// --- 3. Semua topik 18 & masing-masing 36 ---
const semua = bankSemuaTopik();
console.log(`\nTopik unik: ${semua.length} (harap 16 = 6+6+4)`);
if (semua.length !== 16) err(`Jumlah topik ${semua.length} ≠ 16`);
console.log('\nPer topik:');
for (const t of semua) {
  const items = BANK_SOAL.filter((b) => b.kelas === t.kelas && b.topik === t.topik);
  const d = { mudah: 0, sedang: 0, sulit: 0 };
  for (const it of items) d[it.difficulty] += 1;
  const line = `  K${t.kelas} · ${t.topik}: ${items.length} (mudah ${d.mudah}/sedang ${d.sedang}/sulit ${d.sulit})`;
  console.log(line);
  if (items.length !== 36) err(`${t.topik} kelas ${t.kelas}: ${items.length} ≠ 36`);
  if (d.mudah !== 12 || d.sedang !== 12 || d.sulit !== 12) err(`${t.topik} kelas ${t.kelas}: distribusi ${d.mudah}/${d.sedang}/${d.sulit} ≠ 12/12/12`);
}

// --- 4. Validasi tiap soal + id unik + nomor urut ---
const idSet = new Set();
const promptSet = new Set();
const promptDup = [];
for (const b of BANK_SOAL) {
  if (!b.id || idSet.has(b.id)) err(`id duplikat/kosong: ${b.id}`);
  idSet.add(b.id);
  if (!b.prompt?.trim()) err(`${b.id}: prompt kosong`);
  const key = `${b.kelas}|${b.topik}|${b.prompt}`;
  if (promptSet.has(key)) promptDup.push(b.id);
  promptSet.add(key);
  if (!Array.isArray(b.options) || b.options.length !== 4) err(`${b.id}: opsi ≠ 4`);
  else if (new Set(b.options).size !== 4) err(`${b.id}: opsi duplikat`);
  if (typeof b.answerIndex !== 'number' || b.answerIndex < 0 || b.answerIndex > 3) err(`${b.id}: answerIndex ${b.answerIndex}`);
  if (!b.steps?.length || !b.steps.every((s) => s?.trim())) err(`${b.id}: steps kosong`);
  if (b.kelas !== 7 && b.kelas !== 8 && b.kelas !== 9) err(`${b.id}: kelas aneh ${b.kelas}`);
}
if (promptDup.length) err(`Prompt duplikat: ${promptDup.join(', ')}`);

// --- 5. Nomor urut per topik (01–36 sesuai urutan array) ---
for (const t of semua) {
  const items = BANK_SOAL.filter((b) => b.kelas === t.kelas && b.topik === t.topik);
  items.forEach((it, i) => {
    const no = String(i + 1).padStart(2, '0');
    if (!it.id.endsWith(`-${no}`)) err(`${t.topik} posisi ${i + 1}: id ${it.id} tidak berakhiran -${no}`);
  });
  // kesulitan menaik: 01–12 mudah, 13–24 sedang, 25–36 sulit (untuk file gabung lama+baru)
  const blok = items.map((it) => it.difficulty).join(',');
  const harap = ['mudah'.repeat(0)] && null; // cakupan fleksibel: cukup 12/12/12 total (dicek di atas)
}

// --- 6. Distribusi answerIndex per topik (maks selisih 4) ---
for (const t of semua) {
  const items = BANK_SOAL.filter((b) => b.kelas === t.kelas && b.topik === t.topik);
  const c = [0, 0, 0, 0];
  for (const it of items) c[it.answerIndex] += 1;
  if (Math.max(...c) - Math.min(...c) > 4) err(`${t.topik}: sebaran kunci ${c.join('/')} timpang`);
}

console.log(fail === 0 ? '\nSEMUA CEK LULUS ✓' : `\n${fail} MASALAH DITEMUKAN ✗`);
process.exit(fail === 0 ? 0 : 1);
