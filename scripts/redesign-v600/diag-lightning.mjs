// Menguji apakah Lightning CSS/Tailwind membuang aturan kursor baru.
// Pemakaian: node scripts/redesign-v600/diag-lightning.mjs
import { transform } from 'lightningcss';
import fs from 'node:fs';

const css = fs.readFileSync('src/app/globals.css', 'utf8');
// potong hanya blok @layer base
const awal = css.indexOf('@layer base {');
const akhir = css.indexOf('\n}\n', awal) + 3;
const potongan = css.slice(awal, akhir);
console.log('panjang potongan:', potongan.length);
const hasil = transform({ filename: 'x.css', code: Buffer.from(potongan), minify: false });
const keluar = Buffer.from(hasil.code).toString();
console.log('LightningCSS: aria-disabled muncul', (keluar.match(/aria-disabled/g) ?? []).length, 'kali | cursor: pointer', (keluar.match(/cursor: pointer/g) ?? []).length, 'kali');
// variasi selektor
const uji = (nama, sel) => {
  const r = transform({ filename: 'y.css', code: Buffer.from(`@layer base { ${sel} { cursor: pointer; } }`), minify: false });
  console.log(`${nama}: ${Buffer.from(r.code).toString().replace(/\s+/g, ' ').slice(0, 200)}`);
};
uji('A :not(:disabled, [aria-disabled=\'true\'])', "button:not(:disabled, [aria-disabled='true'])");
uji('B :not(:disabled, [aria-disabled="true"])', 'button:not(:disabled, [aria-disabled="true"])');
uji('C :not(:disabled):not([aria-disabled="true"])', 'button:not(:disabled):not([aria-disabled="true"])');
uji('D button saja', 'button');
