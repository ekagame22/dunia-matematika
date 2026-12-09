// Render komponen Skeleton v4.9 dengan CSS PRODUKSI asli (chunk build
// terbaru) → HTML statis untuk tangkapan layar verifikasi visual.
// Dipakai karena seed-fallback lokal aplikasi menyelesaikan muatan
// <0,5 dtk sehingga fase skeleton tak bisa dibekukan lewat blokir
// jaringan; HTML ini memakai KOMPONEN & CSS PERSIS yang dipakai app.
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import fs from 'node:fs';
import {
  SkeletonGridMateri,
  SkeletonGrupTugas,
  SkeletonDaftarMateri,
  SkeletonMateri,
  SkeletonLatihanList,
  SkeletonNilai,
  SkeletonRiwayat,
} from '@/components/ui/Skeleton';

const css = ['.next/static/chunks/2047a6795a5f4843.css', '.next/static/chunks/32d85a45d2bd6401.css']
  .map((p) => fs.readFileSync(p, 'utf8'))
  .join('\n');

function seksi(judul: string, el: ReturnType<typeof h>, pembungkus = ''): string {
  return `<section style="margin:0 0 36px">
    <h2 style="font:800 13px/1.4 ui-sans-serif,system-ui;letter-spacing:.08em;text-transform:uppercase;color:#64748b;margin:0 0 10px">${judul}</h2>
    <div class="${pembungkus}">${renderToStaticMarkup(el)}</div>
  </section>`;
}

const konten = [
  seksi('1 · SkeletonGridMateri — kisi kartu materi hub kelas', h(SkeletonGridMateri)),
  seksi('2 · SkeletonGrupTugas — kelompok latihan (2 baris)', h(SkeletonGrupTugas, { label: 'Memuat daftar latihan' })),
  seksi('3 · SkeletonGrupTugas — kelompok ulangan (1 baris)', h(SkeletonGrupTugas, { baris: 1, label: 'Memuat daftar ulangan' })),
  seksi('4 · SkeletonDaftarMateri — daftar editorial beranda', h(SkeletonDaftarMateri), 'bg-surface rounded-2xl border-2 border-slate-200/90 p-4 md:p-5'),
  seksi('5 · SkeletonMateri — isi halaman materi (sidebar + kartu seksi)', h(SkeletonMateri)),
  seksi('6 · SkeletonLatihanList — baris latihan dalam halaman materi', h(SkeletonLatihanList), 'rounded-2xl border border-slate-200 bg-surface p-4 md:p-5'),
  seksi('7 · SkeletonNilai — ringkasan + tabel rekap (panel guru)', h(SkeletonNilai)),
  seksi('8 · SkeletonRiwayat — entri riwayat analisa', h(SkeletonRiwayat), 'rounded-2xl border border-slate-200 bg-surface p-4'),
];

const html = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>${css}</style>
</head>
<body class="font-sans antialiased bg-page" style="margin:0">
<main style="max-width:1100px;margin:0 auto;padding:28px 20px 48px">
  <h1 style="font:900 20px/1.3 ui-sans-serif,system-ui;color:#0f172a;margin:0 0 4px">Kerangka Muat (Skeleton) — v4.9.0</h1>
  <p style="font:600 12.5px/1.5 ui-sans-serif,system-ui;color:#64748b;margin:0 0 28px">Render komponen asli + CSS produksi · mode terang</p>
  ${konten.join('\n')}
</main>
</body>
</html>`;

fs.writeFileSync('.shots-v490/skeleton-preview.html', html);
console.log('OK: .shots-v490/skeleton-preview.html', (html.length / 1024).toFixed(0) + ' KB');
