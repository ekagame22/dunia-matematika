// Kompilasi globals.css dengan pipeline Tailwind (postcss) yang sama
// dipakai Next, untuk memeriksa apakah suatu aturan ikut dihasilkan.
// Pemakaian: node scripts/redesign-v600/diag-tailwind.mjs [kata yang dicari]
import postcss from 'postcss';
import tailwind from '@tailwindcss/postcss';
import fs from 'node:fs';

const cari = process.argv[2] ?? 'aria-disabled';
const dari = 'src/app/globals.css';
const css = fs.readFileSync(dari, 'utf8');
const hasil = await postcss([tailwind()]).process(css, { from: dari, to: 'x.out.css' });
const keluar = hasil.css;
console.log('panjang keluaran:', keluar.length, '| dicari:', cari, '→', (keluar.match(new RegExp(cari.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) ?? []).length, 'kali');
const i = keluar.indexOf('touch-action: manipulation');
if (i >= 0) console.log(keluar.slice(i, i + 900));
