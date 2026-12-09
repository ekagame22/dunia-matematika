// ============================================================
// DUNIA MATEMATIKA — uji util cn() (v6.0)
// Memastikan tailwind-merge mengenali ukuran huruf kustom tema
// (text-13, text-15) sebagai UKURAN, bukan warna — sehingga kelas warna
// teks dari varian tombol (mis. text-white) tidak terbuang.
// Pemakaian: node scripts/redesign-v600/uji-cn.mjs
// ============================================================
import { twMerge as bawaan, extendTailwindMerge } from 'tailwind-merge';
import { clsx } from 'clsx';

const kasus = [
  // [label, kelasA, kelasB, kelas yang HARUS tetap ada, kelas yang HARUS hilang]
  ['varian default + text-15', 'bg-gradient-brand text-white shadow-brand text-sm h-11', 'h-12 rounded-xl px-6 text-15 font-bold', ['text-white', 'text-15', 'bg-gradient-brand'], ['text-sm']],
  ['varian outline + text-13', 'border bg-surface text-slate-700 text-sm', 'text-13 font-semibold', ['text-slate-700', 'text-13'], ['text-sm']],
  ['ukuran: text-13 → text-15', 'text-13', 'text-15', ['text-15'], ['text-13']],
  ['warna: putih → slate-900', 'text-white', 'text-slate-900', ['text-slate-900'], ['text-white']],
  ['destructive + text-15', 'bg-destructive text-white text-sm', 'text-15', ['text-white', 'text-15'], ['text-sm']],
  ['xs + text-13', 'h-7 px-2.5 text-xs', 'text-13', ['text-13', 'h-7'], ['text-xs']],
  ['success + text-15 (gelap)', 'bg-emerald-600 text-white text-sm', 'text-15 dark:text-white', ['text-white', 'text-15', 'dark:text-white'], ['text-sm']],
];

const cek = (nama, cn) => {
  let gagal = 0;
  for (const [label, a, b, tetap, hilang] of kasus) {
    const hasil = cn(clsx(a, b));
    const daftar = hasil.split(/\s+/);
    const ok = tetap.every((k) => daftar.includes(k)) && hilang.every((k) => !daftar.includes(k));
    if (!ok) gagal++;
    console.log(`${ok ? 'OK  ' : 'GAGAL'}  [${nama}] ${label} → ${hasil}`);
  }
  return gagal;
};

console.log('— cn() bawaan (tanpa ekstensi tema)');
const g1 = cek('bawaan', (...i) => bawaan(clsx(i)));
console.log('\n— cn() dengan ekstensi tema text 13/15');
const diperluas = extendTailwindMerge({ extend: { theme: { text: ['13', '15'] } } });
const g2 = cek('diperluas', (...i) => diperluas(clsx(i)));
console.log(`\nbawaan: ${kasus.length - g1}/${kasus.length} · diperluas: ${kasus.length - g2}/${kasus.length}`);
process.exit(g2 ? 1 : 0);
