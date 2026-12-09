// ============================================================
// Verifikasi bank soal kelas 8 — struktur & konsistensi
// Jalankan: npx tsx scripts/verify-bank-k8.ts
// ============================================================

import { BANK_KELAS_8 } from '../../src/lib/content/bank/kelas8';

type Diff = 'mudah' | 'sedang' | 'sulit';
type Hasil = { nama: string; ok: boolean; detail: string };

const TOPIK_EKSPETASI = [
  'Bilangan Berpangkat',
  'Teorema Pythagoras',
  'Persamaan dan Pertidaksamaan Linear Satu Variabel',
  'Relasi dan Fungsi',
  'Persamaan Garis Lurus',
  'Statistika',
];

const results: Hasil[] = [];
function check(nama: string, ok: boolean, detail = '') {
  results.push({ nama, ok, detail });
}

// 1) Total soal
check('Total soal = 72', BANK_KELAS_8.length === 72, ` aktual: ${BANK_KELAS_8.length}`);

// 2) 12 soal per topik (6 topik persis sesuai permintaan)
const perTopik = new Map<string, number>();
for (const s of BANK_KELAS_8) perTopik.set(s.topik, (perTopik.get(s.topik) ?? 0) + 1);
const topikSalah = TOPIK_EKSPETASI.filter((t) => perTopik.get(t) !== 12);
const topikAneh = [...perTopik.keys()].filter((t) => !TOPIK_EKSPETASI.includes(t));
check(
  '12 soal per topik (6 topik persis)',
  topikSalah.length === 0 && topikAneh.length === 0,
  topikSalah.length || topikAneh.length
    ? ` | salah: ${topikSalah.map((t) => `${t}=${perTopik.get(t)}`).join(', ') || '-'} | tak dikenal: ${topikAneh.join(', ') || '-'}`
    : ` (${TOPIK_EKSPETASI.map((t) => `${t}=12`).join('; ')})`,
);

// 3) Distribusi 4 mudah / 4 sedang / 4 sulit per topik
const distSalah: string[] = [];
for (const t of TOPIK_EKSPETASI) {
  const c: Record<Diff, number> = { mudah: 0, sedang: 0, sulit: 0 };
  for (const s of BANK_KELAS_8) if (s.topik === t) c[s.difficulty as Diff] += 1;
  if (c.mudah !== 4 || c.sedang !== 4 || c.sulit !== 4) distSalah.push(`${t}: ${c.mudah}/${c.sedang}/${c.sulit}`);
}
check('4 mudah / 4 sedang / 4 sulit tiap topik', distSalah.length === 0, distSalah.length ? ` | ${distSalah.join('; ')}` : '');

// 4) Semua id unik
const ids = BANK_KELAS_8.map((s) => s.id);
const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
check('Semua id unik', dup.length === 0, dup.length ? ` | duplikat: ${[...new Set(dup)].join(', ')}` : ` (${ids.length} id)`);

// 5) answerIndex 0-3
const idxSalah = BANK_KELAS_8.filter((s) => !Number.isInteger(s.answerIndex) || s.answerIndex < 0 || s.answerIndex > 3);
check('Semua answerIndex 0–3', idxSalah.length === 0, idxSalah.length ? ` | ${idxSalah.map((s) => s.id).join(', ')}` : '');

// 6) options.length === 4
const optLen = BANK_KELAS_8.filter((s) => s.options.length !== 4);
check('Semua options.length === 4', optLen.length === 0, optLen.length ? ` | ${optLen.map((s) => s.id).join(', ')}` : '');

// 7) Semua options unik (tidak ada jawaban kembar dalam satu soal)
const optDup = BANK_KELAS_8.filter((s) => new Set(s.options).size !== s.options.length);
check('Semua options unik', optDup.length === 0, optDup.length ? ` | ${optDup.map((s) => s.id).join(', ')}` : '');

// 8) Format id k8-<slug>-01..12 & nomor cocok dengan kesulitan (mudah 01-04, sedang 05-08, sulit 09-12)
const SLUG: Record<string, string> = {
  'Bilangan Berpangkat': 'pangkat',
  'Teorema Pythagoras': 'pythagoras',
  'Persamaan dan Pertidaksamaan Linear Satu Variabel': 'plsv',
  'Relasi dan Fungsi': 'relasi-fungsi',
  'Persamaan Garis Lurus': 'garis',
  Statistika: 'statistika',
};
const rentang: Record<Diff, [number, number]> = { mudah: [1, 4], sedang: [5, 8], sulit: [9, 12] };
const idSalah = BANK_KELAS_8.filter((s) => {
  const m = /^k8-([a-z]+(?:-[a-z]+)*)-(\d{2})$/.exec(s.id);
  if (!m) return true;
  const [, slug, noStr] = m;
  const no = parseInt(noStr, 10);
  const [lo, hi] = rentang[s.difficulty as Diff];
  return slug !== SLUG[s.topik] || no < lo || no > hi;
});
check('Format id k8-<slug>-NN sesuai urutan kesulitan', idSalah.length === 0, idSalah.length ? ` | ${idSalah.map((s) => s.id).join(', ')}` : '');

// 9) Setiap soal punya pembahasan minimal 1 langkah
const stepsKosong = BANK_KELAS_8.filter((s) => !Array.isArray(s.steps) || s.steps.length < 1 || s.steps.some((st) => !st.trim()));
check('Semua soal punya steps ≥ 1', stepsKosong.length === 0, stepsKosong.length ? ` | ${stepsKosong.map((s) => s.id).join(', ')}` : '');

// 10) Semua soal milik kelas 8
const kelasSalah = BANK_KELAS_8.filter((s) => s.kelas !== 8);
check('Semua soal berkelas 8', kelasSalah.length === 0, kelasSalah.length ? ` | ${kelasSalah.map((s) => s.id).join(', ')}` : '');

// 11) Tidak ada prompt kembar (soal duplikat)
const promptDup = BANK_KELAS_8.filter((s, i, arr) => arr.findIndex((o) => o.prompt.trim() === s.prompt.trim()) !== i);
check('Tidak ada prompt duplikat', promptDup.length === 0, promptDup.length ? ` | ${promptDup.map((s) => s.id).join(', ')}` : '');

// Ringkasan
console.log('=== VERIFIKASI BANK SOAL KELAS 8 ===');
for (const r of results) {
  console.log(`${r.ok ? 'PASS' : 'FAIL'} — ${r.nama}${r.detail}`);
}
const gagal = results.filter((r) => !r.ok).length;
console.log('---');
console.log(`Topik: ${TOPIK_EKSPETASI.length} × 12 soal · Total: ${BANK_KELAS_8.length} soal`);
if (gagal > 0) {
  console.log(`HASIL: FAIL (${gagal} pengecekan gagal)`);
  process.exit(1);
} else {
  console.log('HASIL: PASS (semua pengecekan lolos)');
}
