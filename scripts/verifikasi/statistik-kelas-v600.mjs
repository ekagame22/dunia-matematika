// Statistik pemakaian kelas Tailwind di src/**/*.tsx — dasar objektif untuk
// kodemod tipografi & warna v6.0. Menghitung: ukuran teks (termasuk arbitrer),
// bobot font, dan pasangan warna teks/latar/border per langkah skala, dengan
// atau tanpa awalan dark:.
// Pemakaian: node scripts/verifikasi/statistik-kelas-v600.mjs [awalanFilter]
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(new URL('../../', import.meta.url).pathname);
const SRC = path.join(ROOT, 'src');
const filter = process.argv[2] ?? '';
const file = [];
(function jalan(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) jalan(p);
    else if (/\.(tsx|ts)$/.test(e.name)) file.push(p);
  }
})(SRC);

const ukuran = new Map();
const bobot = new Map();
const warna = new Map();
const tambah = (m, k, n = 1) => m.set(k, (m.get(k) ?? 0) + n);
const kelasDalam = (s) => s.split(/\s+/).filter(Boolean);

for (const f of file) {
  const src = fs.readFileSync(f, 'utf8');
  // setiap string literal/templat: kelas Tailwind hidup di dalam tanda kutip
  for (const m of src.matchAll(/(["'`])((?:\\.|(?!\1)[^\\])*)\1/g)) {
    for (const k of kelasDalam(m[2])) {
      if (!/^[a-z0-9-:\[\]\/.%(),]+$/.test(k) || k.length > 60) continue;
      const dark = k.startsWith('dark:') ? 'dark:' : '';
      const b = dark ? k.slice(5) : k;
      let x;
      if ((x = /^text-\[(\d+(?:\.\d+)?)px\]$/.exec(b))) tambah(ukuran, `${x[1]}px`);
      else if ((x = /^text-(xs|sm|base|lg|xl|2xl|3xl|4xl|5xl)$/.exec(b))) tambah(ukuran, x[1]);
      else if ((x = /^(font-(?:thin|light|normal|medium|semibold|bold|extrabold|black))$/.exec(b))) tambah(bobot, b);
      else if ((x = /^(text|bg|border|ring|from|to|via|fill|stroke|outline|decoration|shadow|divide|accent|caret)-(slate|emerald|amber|rose|sky|violet|teal|indigo|orange|blue|red|green|yellow|zinc|neutral|gray|stone)-(\d{2,3})(\/\d{1,3})?$/.exec(b))) {
        tambah(warna, `${dark}${x[1]}-${x[2]}-${x[3]}`);
      }
    }
  }
}

const cetak = (judul, m, batas = 400) => {
  const arr = [...m.entries()].sort((a, b) => b[1] - a[1]).filter(([k]) => !filter || k.includes(filter));
  console.log(`\n== ${judul} (${arr.length} variasi, ${arr.reduce((s, [, n]) => s + n, 0)} pemakaian}) ==`);
  for (const [k, n] of arr.slice(0, batas)) console.log(`  ${String(n).padStart(4)}  ${k}`);
};
cetak('UKURAN TEKS', ukuran);
cetak('BOBOT FONT', bobot);
cetak('WARNA per kelas', warna);

// ringkasan per langkah skala: proporsi teks vs latar vs border
console.log('\n== WARNA per hue·langkah (teks / latar / border) ==');
const skala = new Map();
for (const [k, n] of warna) {
  const m = /^(dark:)?(text|bg|border|ring|from|to|via|fill|stroke|outline|decoration|shadow|divide|accent|caret)-([a-z]+)-(\d{2,3})$/.exec(k);
  if (!m) continue;
  const key = `${m[2]}-${m[3]}-${m[4]}`;
  const d = skala.get(key) ?? { dark: '', text: 0, bg: 0, border: 0, lain: 0 };
  d.dark = m[1] ?? '';
  if (m[2] === 'text') d.text += n;
  else if (m[2] === 'bg') d.bg += n;
  else if (m[2] === 'border') d.border += n;
  else d.lain += n;
  skala.set(key, d);
}
for (const [k, d] of [...skala.entries()].sort((a, b) => b[1].text - a[1].text)) {
  if (d.text) console.log(`  ${k.padEnd(18)} teks=${String(d.text).padStart(4)} latar=${String(d.bg).padStart(4)} border=${String(d.border).padStart(3)} lain=${d.lain}`);
}
