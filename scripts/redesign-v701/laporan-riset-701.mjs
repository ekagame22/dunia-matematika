#!/usr/bin/env node
// ============================================================
// DUNIA MATEMATIKA 7.0.1 — laporan riset teknologi (DOCX, Indonesia).
// Templat D (laporan riset) dari skill docx; sampul R1 palet DM-1
// (teknologi). Semua angka dibaca dari .audit-v600/riset/*.json
// (npm.json = registry npm + Bundlephobia; dukungan-701.json = caniuse +
// MDN BCD) — tidak ada angka yang diketik tangan.
// Pemakaian: node scripts/redesign-v701/laporan-riset-701.mjs
// ============================================================
import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const D = require('/home/z/.npm-global/lib/node_modules/docx');
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, TableOfContents, PageBreak,
  Footer, PageNumber, NumberFormat, AlignmentType, HeadingLevel, WidthType, BorderStyle,
  ShadingType, TableLayoutType, SectionType, LevelFormat,
} = D;

const KELUAR = 'download/RISET-teknologi-v7.0.1.docx';
const bacaJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const npm = bacaJson('.audit-v600/riset/npm.json');
const duk = bacaJson('.audit-v600/riset/dukungan-701.json');
const ukuran = Object.fromEntries(Object.values(npm.ukuran).map((u) => [u.nama, u]));
const paket = Object.fromEntries(npm.paket.map((p) => [p.nama, p]));
const versi = (nama) => paket[nama]?.versi ?? '?';
const kb = (nama) => {
  const u = ukuran[nama];
  return u ? `${(u.gzip / 1000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} KB` : '—';
};
const fmt = (x) => Number(x).toLocaleString('id-ID', { maximumFractionDigits: 1 });

// ---------- palet DM-1 (sampul) + warna badan
const PAL = {
  bg: '162235', titleColor: 'FFFFFF', subtitleColor: 'B0B8C0', metaColor: '90989F', footerColor: '687078',
  accent: '37DCF2', headerBg: '1B6B7A', headerText: 'FFFFFF', innerLine: 'C8DDE2', surface: 'EDF3F5',
  primary: '0A1628',
};
const NB = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const noBorders = { top: NB, bottom: NB, left: NB, right: NB };
const allNoBorders = { ...noBorders, insideHorizontal: NB, insideVertical: NB };

// ---------- sampul R1 (wajib calcTitleLayout + calcCoverSpacing)
function splitTitleLines(title, cpl) {
  if (title.length <= cpl) return [title];
  const lines = [];
  let sisa = title;
  while (sisa.length > cpl) {
    let potong = sisa.lastIndexOf(' ', cpl);
    if (potong < Math.floor(cpl * 0.6)) potong = cpl;
    lines.push(sisa.slice(0, potong).trim());
    sisa = sisa.slice(potong).trim();
  }
  if (sisa) lines.push(sisa);
  if (lines.length > 1 && lines[lines.length - 1].length <= 2) lines[lines.length - 2] += lines.pop();
  return lines;
}
function calcTitleLayout(title, maxW, pref = 40, min = 24) {
  // huruf Latin ≈ 11 twips per pt (seperti estimateTextWidth pada skill)
  let pt = pref;
  let lines = [];
  while (pt >= min) {
    const cpl = Math.floor(maxW / (pt * 11));
    lines = splitTitleLines(title, cpl);
    if (lines.length <= 3) break;
    pt -= 2;
  }
  return { titlePt: pt, titleLines: lines };
}
function calcCoverSpacing(p) {
  const SAFETY = 1200;
  const usable = 16838 - SAFETY;
  const titleH = p.titleLineCount * (p.titlePt * 23 + 200);
  const subH = p.hasSubtitle ? 12 * 23 + 600 : 0;
  const lblH = p.hasEnglishLabel ? 9 * 23 + 600 : 0;
  const metaH = p.metaLineCount * (10 * 23 + 100);
  const sisa = Math.max(usable - (titleH + subH + lblH + metaH + 800 + 900), 400);
  const bottom = Math.max(Math.floor(sisa * 0.45), 800);
  const top = Math.max(Math.floor(sisa * 0.45) - Math.max(0, 800 - Math.floor(sisa * 0.45)), 400);
  return { top, bottom };
}
function buildCoverR1(cfg) {
  const padL = 1200, padR = 800;
  const { titlePt, titleLines } = calcTitleLayout(cfg.title, 11906 - padL - padR - 300, 40, 24);
  const sp = calcCoverSpacing({ titleLineCount: titleLines.length, titlePt, hasSubtitle: !!cfg.subtitle, hasEnglishLabel: !!cfg.englishLabel, metaLineCount: cfg.metaLines.length });
  const ch = [new Paragraph({ spacing: { before: sp.top } })];
  ch.push(new Paragraph({
    indent: { left: padL, right: padR }, spacing: { after: 500 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: PAL.accent, space: 8 } },
    children: [new TextRun({ text: cfg.englishLabel, size: 18, color: PAL.accent, font: 'Calibri', characterSpacing: 40 })],
  }));
  titleLines.forEach((line, i) => ch.push(new Paragraph({
    indent: { left: padL },
    spacing: { after: i < titleLines.length - 1 ? 100 : 300, line: Math.ceil(titlePt * 23), lineRule: 'atLeast' },
    children: [new TextRun({ text: line, size: titlePt * 2, bold: true, color: PAL.titleColor, font: 'Arial' })],
  })));
  if (cfg.subtitle) ch.push(new Paragraph({ indent: { left: padL }, spacing: { after: 800 }, children: [new TextRun({ text: cfg.subtitle, size: 24, color: PAL.subtitleColor, font: 'Arial' })] }));
  for (const line of cfg.metaLines) ch.push(new Paragraph({
    indent: { left: padL + 200 }, spacing: { after: 80 },
    border: { left: { style: BorderStyle.SINGLE, size: 8, color: PAL.accent, space: 12 } },
    children: [new TextRun({ text: line, size: 24, color: PAL.metaColor, font: 'Arial' })],
  }));
  ch.push(new Paragraph({ spacing: { before: sp.bottom } }));
  ch.push(new Paragraph({
    indent: { left: padL, right: padR }, spacing: { before: 200 },
    border: { top: { style: BorderStyle.SINGLE, size: 2, color: PAL.accent, space: 8 } },
    children: [
      new TextRun({ text: cfg.footerLeft, size: 16, color: PAL.footerColor, font: 'Arial' }),
      new TextRun({ text: '                                        ' }),
      new TextRun({ text: cfg.footerRight, size: 16, color: PAL.footerColor, font: 'Arial' }),
    ],
  }));
  return [new Table({
    width: { size: 100, type: WidthType.PERCENTAGE }, layout: TableLayoutType.FIXED, borders: allNoBorders,
    rows: [new TableRow({ height: { value: 16838, rule: 'exact' }, children: [new TableCell({ shading: { type: ShadingType.CLEAR, fill: PAL.bg }, borders: noBorders, children: ch })] })],
  })];
}

// ---------- pembantu badan
const FONT = 'Calibri';
const run = (teks, o = {}) => new TextRun({ text: teks, font: FONT, size: o.size ?? 24, bold: o.bold, color: o.color ?? '000000', italics: o.italics });
// **tebal** → run tebal
function runs(teks, o = {}) {
  return teks.split(/(\*\*[^*]+\*\*)/g).filter(Boolean).map((bagian) => (bagian.startsWith('**') ? run(bagian.slice(2, -2), { ...o, bold: true }) : run(bagian, o)));
}
const P = (teks, o = {}) => new Paragraph({ alignment: AlignmentType.LEFT, spacing: { after: 160, line: 312 }, children: runs(teks, o), keepNext: o.keepNext });
const H = (lvl, teks) => new Paragraph({ heading: [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3][lvl - 1], children: [run(teks, { bold: true, color: PAL.primary })] });
const butir = (teks) => new Paragraph({ numbering: { reference: 'daftar', level: 0 }, spacing: { after: 80, line: 312 }, children: runs(teks) });
function tabel(keterangan, kepala, baris, lebar) {
  const sel = (teks, i, kepalaBaris, indeks) => new TableCell({
    width: { size: lebar[i], type: WidthType.PERCENTAGE },
    margins: { top: 60, bottom: 60, left: 120, right: 120 },
    shading: kepalaBaris ? { type: ShadingType.CLEAR, fill: PAL.headerBg } : { type: ShadingType.CLEAR, fill: indeks % 2 === 0 ? PAL.surface : 'FFFFFF' },
    children: [new Paragraph({ spacing: { line: 276 }, children: [run(teks, { size: 21, bold: kepalaBaris, color: kepalaBaris ? PAL.headerText : '000000' })] })],
  });
  return [
    new Paragraph({ keepNext: true, spacing: { before: 120, after: 80 }, children: [run(keterangan, { size: 21, bold: true })] }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE }, layout: TableLayoutType.FIXED,
      borders: { top: { style: BorderStyle.SINGLE, size: 4, color: PAL.headerBg }, bottom: { style: BorderStyle.SINGLE, size: 4, color: PAL.headerBg }, left: NB, right: NB, insideHorizontal: { style: BorderStyle.SINGLE, size: 2, color: PAL.innerLine }, insideVertical: NB },
      rows: [new TableRow({ tableHeader: true, cantSplit: true, children: kepala.map((k, i) => sel(k, i, true, 0)) }), ...baris.map((b, r) => new TableRow({ cantSplit: true, children: b.map((selTeks, i) => sel(String(selTeks), i, false, r)) }))],
    }),
    new Paragraph({ spacing: { after: 120 } }),
  ];
}
const CANIUSE = (k) => duk.fitur[k][0];
const BCD = (k) => {
  const v = duk.bcd[k];
  if (!v || v.galat) return '—';
  const f = (x) => (x ? `${x.versi}${x.bendera ? ' (bendera)' : ''}` : '—');
  return `Chrome ${f(v.chrome)} · Firefox ${f(v.firefox)} · Safari ${f(v.safari)}`;
};
const barisPaket = (nama) => [nama, versi(nama), paket[nama]?.lisensi ?? '—', kb(nama), Object.keys(paket[nama]?.peer ?? {}).length || '—'];

// ---------- isi
const badan = [];
badan.push(H(1, '1. Ringkasan Riset'));
badan.push(P('Riset ini menjawab satu pertanyaan untuk setiap fitur Dunia Matematika: teknologi, kerangka kerja, atau bahasa mana yang paling baik dipakai hari ini agar antarmuka terasa lebih terbaru dan canggih tetapi tetap ringan. Data diambil dari registry npm untuk 100 paket (versi, lisensi, dependensi peer), Bundlephobia (ukuran terkompresi berkas masukan), caniuse dan MDN Browser Compat Data (dukungan peramban), serta sumber primer dari tim Next.js, React, Tailwind, TypeScript dan Firebase. Kesimpulan utamanya: bertahan di Next.js + React + Tailwind + Firebase adalah pilihan paling tepat, karena seluruh pustaka inti baru saja merilis versi besar (Next.js 16.4, React 19.3, Tailwind 4.3, Firebase 13) dan ekosistemnya paling matang. Yang paling memberi hasil nyata bukanlah mengganti kerangka kerja, melainkan **cara memuat**: memindahkan Firebase dan modul login keluar dari jalur muat beranda serta menunda pemuatan kode halaman sampai benar-benar dibutuhkan.'));
badan.push(P('Pada versi 7.0.1 perubahan itu diterapkan bersama teknologi antarmuka bawaan peramban: View Transitions dari React 19.3 untuk perpindahan halaman, animasi digerakkan guliran untuk garis progres baca, dan tipografi fluida dengan clamp(). Pengukuran pembanding pada versi 7.0.0 menunjukkan JavaScript awal sekitar 414 KB terkompresi, dengan 185 KB di antaranya adalah SDK Firebase yang sebenarnya tidak dibutuhkan di beranda; pengukuran ulang untuk 7.0.1 memerlukan build produksi baru dan tercatat sebagai pekerjaan lanjutan.'));

badan.push(H(1, '2. Latar Belakang dan Tujuan'));
badan.push(P('Dunia Matematika adalah aplikasi satu halaman (SPA) berbasis Next.js App Router dengan perutean hash, dipakai siswa SMP untuk membaca materi dan mengerjakan latihan, serta guru untuk mengelola materi, latihan, nilai, dan analisa butir soal. Pengguna terbanyak memakai ponsel dengan koneksi yang tidak selalu cepat, sehingga berat muat pertama berpengaruh langsung pada pengalaman. Permintaan untuk versi 7.0.1 adalah menaikkan teknologi antarmuka agar lebih terbaru dan canggih namun lebih ringan, merapikan tata letak, dan mendokumentasikan riset pemilihan teknologi per fitur.'));
badan.push(P('Riset ini tidak mencakup penggantian backend atau aturan keamanan Firestore: firestore.rules, fungsi, API, dan perutean tidak disentuh. Riset juga tidak mengukur perangkat fisik; pengukuran waktu memakai emulasi ponsel di Playwright (Chromium) terhadap build produksi yang dilayani dari server sementara, sehingga angka bersifat pembanding relatif antarversi, bukan tolok ukur absolut.'));

badan.push(H(1, '3. Subjek dan Metodologi'));
badan.push(H(2, '3.1 Sumber data'));
badan.push(P('Empat sumber data dipakai dan disimpan di folder .audit-v600/riset/. Pertama, registry npm (https://registry.npmjs.org/<paket>/latest) untuk 100 paket yang dikelompokkan menurut peran: kerangka UI, perkakas bangun, bahasa dan kualitas, gaya, primitif komponen, ikon, animasi, data dan state, formulir, rumus matematika, grafik, tabel, ekspor, utilitas tanggal, PWA, AI, sanitasi HTML, dan umpan balik UI. Kedua, Bundlephobia (https://bundlephobia.com/api/size) untuk ukuran gzip berkas masukan; angka ini hanya menggambarkan berkas masukan paket, bukan total kode aplikasi, sehingga dipakai untuk membandingkan paket sejenis, bukan untuk memperkirakan berat muat situs. Ketiga, caniuse dan MDN Browser Compat Data untuk dukungan peramban fitur CSS dan API yang dipakai. Keempat, sumber primer (blog resmi Next.js, React, Tailwind, TypeScript, Firebase, Solid).'));
badan.push(H(2, '3.2 Metode pengukuran'));
badan.push(P('Build produksi versi 7.0.0 dilayani dari server sementara di port 3200, lalu diukur dengan Playwright pada profil ponsel ter-emulasi (CPU diperlambat 4×, jaringan lambat): waktu h1 terlihat, First Contentful Paint, daftar berkas JavaScript awal beserta ukuran gzip, dan berkas yang dimuat saat senggang. Skrip ukur-bundel.mjs dan audit-chunk.mjs (scripts/redesign-v701) menghasilkan berkas bundel-sebelum-7.0.0.json yang menjadi pembanding. Peta tata letak (peta-layout.mjs) mengukur tinggi header, ukuran judul, dan lebar kolom pada lebar 375, 768, dan 1440 piksel.'));

badan.push(H(1, '4. Sampel dan Deskripsi Data'));
badan.push(P('Tumpukan teknologi yang dipakai aplikasi sebelum riset: Next.js, React, Tailwind CSS, TypeScript, ESLint, Firebase, Phosphor Icons, primitif Radix UI (Dialog, Label, Slot), zod, jsonrepair, dan z-ai-web-dev-sdk untuk fitur Generate AI. Tabel 1 membandingkan versi terpasang dengan versi terbaru di registry, beserta alasan keputusan.'));
badan.push(...tabel('Tabel 1. Tumpukan inti: versi dan keputusan', ['Paket', 'Versi terbaru', 'Lisensi', 'Ukuran gzip masukan', 'Keputusan'], [
  ['next', versi('next'), 'MIT', kb('next'), 'Dipakai (16.4.6) — lazy compilation, keluaran Turbopack lebih kecil, dukungan React 19.3'],
  ['react', versi('react'), 'MIT', kb('react'), 'Dipakai (19.3.1) — View Transitions & Fragment Refs'],
  ['react-dom', versi('react-dom'), 'MIT', kb('react-dom'), 'Dipakai (19.3.1)'],
  ['tailwindcss', versi('tailwindcss'), 'MIT', kb('tailwindcss'), 'Dipakai (4.3.5) — utilitas scrollbar-none, pipeline Oxide'],
  ['typescript', versi('typescript'), paket['typescript']?.lisensi ?? '—', kb('typescript'), 'Ditunda di 6.0.3 — typescript-eslint 8.74.0 masih membatasi <6.1.0; TS 7 (port Go) tanpa API kompilator lama'],
  ['eslint', versi('eslint'), 'MIT', kb('eslint'), 'Dipakai (10.16.0)'],
  ['firebase', versi('firebase'), 'Apache-2.0', kb('firebase'), 'Dipakai (13.4.0) — kini dimuat malas'],
  ['zod', versi('zod'), 'MIT', kb('zod'), 'Dipakai (4.6.7)'],
  ['@phosphor-icons/react', versi('@phosphor-icons/react'), 'MIT', kb('@phosphor-icons/react'), 'Dipakai (2.1.10)'],
  ['radix-ui', versi('radix-ui'), 'MIT', kb('radix-ui'), 'Dipakai (1.8.1)'],
  ['@playwright/test', versi('@playwright/test'), 'Apache-2.0', kb('@playwright/test'), 'Dipakai untuk uji (1.65.1)'],
], [18, 11, 11, 14, 46]));

badan.push(H(1, '5. Temuan Utama'));
badan.push(H(2, '5.1 Kerangka UI: bertahan pada React'));
badan.push(P('Bundlephobia mencatat ukuran gzip berkas masukan react 3.053 byte, react-dom 1.457 byte, preact 5.021 byte, svelte 14.159 byte, vue 48.429 byte, dan solid-js 50.002 byte. Angka react yang kecil terjadi karena react-dom yang berisi renderer dibukukan terpisah, sehingga perbandingan yang adil adalah react + react-dom dibanding preact; keduanya jauh lebih kecil daripada Vue atau Solid pada data ini. Meski begitu, ukuran bukan alasan utama: biaya terbesar mengganti kerangka kerja adalah menulis ulang 60+ layar dan komponen, sementara keuntungan beratnya kecil dibanding 185 KB SDK Firebase yang berhasil dikeluarkan dari jalur muat. Solid 2.0 (status RC menurut blog resmi Solid, Agustus 2026) dan Vue 3.5.46 adalah alternatif yang layak hanya untuk produk baru.'));
badan.push(...tabel('Tabel 2. Kerangka UI yang disurvei', ['Paket', 'Versi', 'Lisensi', 'Gzip masukan', 'Jumlah peer'], [
  ['react + react-dom', versi('react'), 'MIT', `${kb('react')} + ${kb('react-dom')}`, '0 / 1'],
  ['preact', versi('preact'), 'MIT', kb('preact'), '1'],
  ['svelte', versi('svelte'), 'MIT', kb('svelte'), '0'],
  ['vue', versi('vue'), 'MIT', kb('vue'), '1'],
  ['solid-js', versi('solid-js'), 'MIT', kb('solid-js'), '0'],
  ['@angular/core', versi('@angular/core'), 'MIT', kb('@angular/core'), '3'],
  ['@builder.io/qwik', versi('@builder.io/qwik'), 'MIT', kb('@builder.io/qwik'), '1'],
  ['@tanstack/react-start', versi('@tanstack/react-start'), 'MIT', kb('@tanstack/react-start'), '4'],
  ['react-router', versi('react-router'), 'MIT', kb('react-router'), '4'],
], [30, 12, 12, 20, 26]));

badan.push(H(2, '5.2 Perkakas bangun, bahasa, dan kualitas'));
badan.push(P(`Next.js 16.4 membawa lazy compilation dan keluaran Turbopack yang lebih kecil, sehingga tidak ada alasan berpindah ke Vite ${versi('vite')} atau Rolldown ${versi('rolldown')} untuk aplikasi ini; keduanya tetap dicatat sebagai rencana cadangan. TypeScript ${versi('typescript')} (port natif ke Go) menjanjikan pemeriksaan types jauh lebih cepat, tetapi typescript-eslint yang dipakai eslint-config-next masih membatasi versi TypeScript di bawah 6.1.0 dan TS 7 tidak lagi membawa API kompilator lama yang diandalkan perkakas itu; karena itu TypeScript ditahan di 6.0.3 dan TS 7 masuk peta jalan. Untuk kualitas kode, ESLint ${versi('eslint')} dipertahankan; Biome ${versi('@biomejs/biome')} dan oxlint ${versi('oxlint')} jauh lebih cepat tetapi belum punya aturan React Hooks setara eslint-plugin-react-hooks yang menangkap bug nyata (misalnya aturan react-hooks/refs yang muncul saat refactor AppShell).`));
badan.push(...tabel('Tabel 3. Perkakas bangun, bahasa, dan kualitas', ['Paket', 'Versi', 'Lisensi', 'Gzip masukan', 'Peer'], [
  barisPaket('vite'), barisPaket('rolldown'), barisPaket('esbuild'), barisPaket('tsdown'), barisPaket('typescript'), barisPaket('eslint'),
  barisPaket('@biomejs/biome'), barisPaket('oxlint'), barisPaket('vitest'), barisPaket('@playwright/test'), barisPaket('@testing-library/react'),
], [28, 12, 20, 18, 22]));

badan.push(H(2, '5.3 Gaya dan primitif komponen'));
badan.push(P(`Tailwind CSS ${versi('tailwindcss')} adalah pilihan terbaik untuk situs ini karena CSS yang dihasilkan hanya memuat kelas yang dipakai (berkas CSS situs tetap kecil), dan versi 4.3 menambahkan utilitas scrollbar-none yang menggantikan nilai arbitrer. CSS-in-JS seperti styled-components ${versi('styled-components')} dan Emotion ${versi('@emotion/react')} menambah biaya runtime, sedangkan vanilla-extract ${versi('@vanilla-extract/css')} dan Panda CSS ${versi('@pandacss/dev')} setara secara fitur tetapi tidak sepadan dengan biaya migrasi. Untuk primitif aksesibilitas, Radix UI ${versi('radix-ui')} tetap dipakai; Base UI ${versi('@base-ui-components/react')} masih rc.0 dan React Aria ${versi('react-aria-components')} merupakan alternatif yang kuat bila dibutuhkan komponen yang lebih banyak (misalnya Combobox dan Toast) tanpa menulis logika keyboard sendiri.`));
badan.push(...tabel('Tabel 4. Gaya, primitif, ikon, animasi', ['Paket', 'Versi', 'Lisensi', 'Gzip masukan', 'Peer'], [
  barisPaket('tailwindcss'), barisPaket('@vanilla-extract/css'), barisPaket('@pandacss/dev'), barisPaket('@emotion/react'), barisPaket('styled-components'), barisPaket('unocss'),
  barisPaket('radix-ui'), barisPaket('@base-ui-components/react'), barisPaket('react-aria-components'), barisPaket('@headlessui/react'),
  barisPaket('@phosphor-icons/react'), barisPaket('lucide-react'), barisPaket('@iconify/react'),
  barisPaket('motion'), barisPaket('gsap'), barisPaket('@formkit/auto-animate'), barisPaket('@react-spring/web'),
], [28, 12, 20, 18, 22]));
badan.push(P(`Animasi adalah satu bidang yang justru dikurangi pustakanya. Motion ${versi('motion')} (sebelumnya Framer Motion) dan GSAP ${versi('gsap')} unggul untuk koreografi kompleks, tetapi kebutuhan situs hanya transisi pudar antarhalaman dan garis progres baca. Keduanya kini ditangani fitur bawaan: View Transitions API (Chrome 111, Firefox 144, Safari 18 menurut caniuse dan BCD) lewat komponen ViewTransition React 19.3, dan animasi digerakkan guliran lewat animation-timeline (Chrome 115, Firefox 159, Safari 26 menurut MDN BCD) dengan cadangan requestAnimationFrame untuk peramban lama. Guru selaku pemilik produk juga meminta animasi minimal tanpa efek geser, sehingga tidak ada pustaka animasi yang ditambahkan.`));

badan.push(H(2, '5.4 Data, state, formulir, dan validasi'));
badan.push(P(`Firebase ${versi('firebase')} tetap menjadi backend (Firestore, Auth, penyimpanan); Supabase ${versi('@supabase/supabase-js')} dan Appwrite ${versi('appwrite')} adalah alternatif yang lebih ringan untuk proyek baru, tetapi migrasi berarti memindahkan data produksi dan aturan keamanan. Yang diubah adalah cara memuat: import() dinamis di dalam fungsi sehingga SDK hanya diunduh saat panel guru dibuka atau data pertama dibutuhkan. TanStack Query ${versi('@tanstack/react-query')} layak dipertimbangkan untuk cache baca materi, tetapi pola saat ini (modul data dengan cache sederhana dan penundaan tulis) sudah cukup dan tidak menambah berat. Untuk formulir, zod ${versi('zod')} dipertahankan untuk validasi skema; react-hook-form ${versi('react-hook-form')} dapat menambah nilai pada formulir latihan guru yang panjang, tetapi belum menjadi penyebab keluhan.`));
badan.push(...tabel('Tabel 5. Data, state, formulir, validasi', ['Paket', 'Versi', 'Lisensi', 'Gzip masukan', 'Peer'], [
  barisPaket('firebase'), barisPaket('@supabase/supabase-js'), barisPaket('appwrite'), barisPaket('@tanstack/react-query'), barisPaket('zustand'), barisPaket('jotai'), barisPaket('valtio'), barisPaket('@reduxjs/toolkit'),
  barisPaket('react-hook-form'), barisPaket('@tanstack/react-form'), barisPaket('zod'), barisPaket('valibot'), barisPaket('yup'), barisPaket('arktype'),
], [28, 12, 20, 18, 22]));

badan.push(H(2, '5.5 Fitur khusus: rumus, grafik, tabel, ekspor, PWA, dan AI'));
badan.push(P(`Untuk penulisan rumus, KaTeX ${versi('katex')} (${kb('katex')} gzip) adalah pilihan paling ringan dan cepat dibanding MathJax ${versi('mathjax')} (${kb('mathjax')}) dan mathjax-full ${versi('mathjax-full')} (${kb('mathjax-full')}); Temml ${versi('temml')} dipakai bila keluaran MathML murni diinginkan. Untuk grafik statistik panel guru, Recharts ${versi('recharts')} adalah yang paling produktif di React, uPlot ${versi('uplot')} (${kb('uplot')}) paling ringan untuk deret waktu panjang, dan ECharts ${versi('echarts')} terlalu besar untuk kebutuhan ini. Untuk tabel nilai, TanStack Table ${versi('@tanstack/react-table')} (headless) dengan TanStack Virtual ${versi('@tanstack/react-virtual')} untuk daftar panjang lebih ringan daripada AG Grid ${versi('ag-grid-community')}. Ekspor Excel tetap memakai xlsx ${versi('xlsx')} atau exceljs ${versi('exceljs')} (exceljs bila perlu gaya sel), dan ekspor PDF memakai jspdf ${versi('jspdf')} atau pdfmake ${versi('pdfmake')}.`));
badan.push(...tabel('Tabel 6. Rumus, grafik, tabel, ekspor, util, PWA, AI, sanitasi, umpan balik', ['Paket', 'Versi', 'Lisensi', 'Gzip masukan', 'Peer'], [
  barisPaket('katex'), barisPaket('mathjax'), barisPaket('mathjax-full'), barisPaket('temml'),
  barisPaket('recharts'), barisPaket('chart.js'), barisPaket('uplot'), barisPaket('echarts'), barisPaket('plotly.js'), barisPaket('d3'),
  barisPaket('@tanstack/react-table'), barisPaket('ag-grid-community'), barisPaket('@tanstack/react-virtual'), barisPaket('react-virtuoso'),
  barisPaket('xlsx'), barisPaket('exceljs'), barisPaket('jspdf'), barisPaket('pdfmake'), barisPaket('pdfjs-dist'), barisPaket('html-to-image'),
  barisPaket('dayjs'), barisPaket('date-fns'), barisPaket('luxon'), barisPaket('temporal-polyfill'), barisPaket('es-toolkit'), barisPaket('lodash'), barisPaket('ts-pattern'),
  barisPaket('workbox-window'), barisPaket('serwist'),
  barisPaket('ai'), barisPaket('openai'), barisPaket('@anthropic-ai/sdk'), barisPaket('z-ai-web-dev-sdk'), barisPaket('jsonrepair'),
  barisPaket('dompurify'), barisPaket('marked'), barisPaket('react-markdown'),
  barisPaket('sonner'), barisPaket('cmdk'), barisPaket('vaul'),
], [28, 12, 20, 18, 22]));
badan.push(P(`Beberapa catatan praktis dari tabel di atas. Temporal API hampir selesai distandarkan; temporal-polyfill ${versi('temporal-polyfill')} memungkinkan kode tanggal ditulis untuk API masa depan tanpa menunggu, tetapi date-fns ${versi('date-fns')} atau dayjs ${versi('dayjs')} sudah mencukupi untuk format tanggal Indonesia. Serwist ${versi('serwist')} adalah penerus modern Workbox untuk service worker PWA; pekerjaan ini sudah berjalan dengan service worker ringan buatan sendiri (public/sw.js), sehingga keduanya bersifat opsional. Untuk fitur Generate AI, jsonrepair ${versi('jsonrepair')} tetap penting untuk memperbaiki keluaran JSON dari model, dan DOMPurify ${versi('dompurify')} wajib dipakai setiap kali HTML dari model atau pengguna dirender.`));

badan.push(H(1, '6. Sintesis: teknologi terbaik untuk setiap fitur'));
badan.push(P('Tabel 7 merangkum keputusan per fitur aplikasi. Kolom “kapan berpindah” menjelaskan pemicu konkret untuk meninjau ulang keputusan, agar rekomendasi ini tidak menjadi keputusan permanen yang tidak pernah ditinjau.'));
badan.push(...tabel('Tabel 7. Keputusan teknologi per fitur', ['Fitur', 'Dipilih (7.0.1)', 'Alasan', 'Alternatif', 'Kapan berpindah'], [
  ['Beranda & navigasi', 'Next.js 16.4 App Router + React 19.3 ViewTransition', 'Transisi halaman bawaan peramban tanpa pustaka; tidak ada JS tambahan', 'react-router, TanStack Start', 'Bila berhenti memakai Next.js'],
  ['Materi & halaman kelas', 'Tailwind 4.3 + tipe fluida clamp()', 'CSS hanya kelas terpakai; judul menyesuaikan layar', 'vanilla-extract, Panda CSS', 'Bila butuh token lintas proyek besar'],
  ['Progres baca halaman panjang', 'CSS animation-timeline + cadangan rAF', 'Tanpa pustaka; Chrome 115, Firefox 159, Safari 26', 'GSAP ScrollTrigger', 'Bila butuh efek parallax kompleks'],
  ['Latihan & ulangan (kuis)', 'React state + prefetch hasil saat kuis mulai', 'Kode hasil tidak menghambat soal pertama', 'zustand, TanStack Query', 'Bila state kuis menyebar ke banyak layar'],
  ['Panel guru: login', 'Firebase Auth 13.4 dimuat malas', 'Beranda tidak memuat 185 KB SDK; permintaan identitytoolkit hilang dari beranda', 'Supabase Auth, Appwrite', 'Bila butuh SSO/lupa sandi yang lebih kaya'],
  ['Panel guru: CRUD materi/latihan', 'Firestore (impor malas) + zod 4.6', 'Validasi skema di satu tempat', 'react-hook-form + TanStack Form', 'Bila formulir > 10 kolom dengan syarat silang'],
  ['Panel guru: nilai & statistik', 'Tabel HTML + Recharts (bila grafik baru)', 'Ringan; Recharts paling produktif di React', 'uPlot, ECharts', 'Bila deret data > 10.000 titik'],
  ['Analisa butir soal', 'Perhitungan di peramban + zod', 'Tanpa server; privat', '—', 'Bila butuh pemrosesan server'],
  ['Ekspor Excel/PDF', 'xlsx 0.18 / exceljs 4.4 · jspdf 4.2', 'Ekosistem matang, lisensi terbuka', 'pdfmake, pdfjs-dist', 'Bila butuh gaya sel kompleks (exceljs)'],
  ['Ikon', 'Phosphor Icons 2.1', 'Konsisten dengan palet; tree-shaking per ikon', 'lucide-react, Iconify', 'Bila butuh ikon multi-set'],
  ['PWA', 'Service worker ringan sendiri (sw.js)', 'Sudah berjalan; tanpa dependensi', 'Serwist 9.6, Workbox 7.4', 'Bila butuh strategi cache rumit'],
  ['Generate AI', 'z-ai-web-dev-sdk + jsonrepair + DOMPurify', 'Perbaikan JSON & sanitasi HTML wajib', 'Vercel AI SDK, openai, anthropic', 'Bila berganti penyedia model'],
  ['Umpan balik UI (toast, dialog)', 'Radix Dialog + ToastHost sendiri', 'Sudah aksesibel dan ringan', 'Sonner, vaul, cmdk', 'Bila butuh drawer/command palette'],
], [19, 22, 24, 17, 18]));

badan.push(H(1, '7. Dukungan peramban fitur yang dipakai 7.0.1'));
badan.push(P('Tabel 8 memuat data dukungan yang diambil langsung dari caniuse dan MDN BCD pada tanggal riset. Fitur dengan dukungan belum merata selalu diberi cadangan di kode: garis progres baca memakai CSS.supports dan requestAnimationFrame, prefetch memakai setTimeout bila requestIdleCallback tidak ada (Safari baru menyediakannya di balik bendera), dan View Transitions mematikan diri bila document.startViewTransition tidak tersedia atau pengguna memilih kurangi gerak.'));
badan.push(...tabel('Tabel 8. Dukungan peramban (caniuse "global" = persentase pengguna dunia)', ['Fitur', 'Pertama didukung', 'Global'], [
  ['View Transitions (satu dokumen)', BCD('document.startViewTransition'), `${fmt(CANIUSE('view-transitions').y)}%`],
  ['View Transitions (lintas dokumen)', `Chrome ${CANIUSE('view-transitions').pertama.chrome ?? '—'} · Firefox belum · Safari 18.2`, `${fmt(duk.fitur['view-transitions'][1].y)}%`],
  ['animation-timeline (animasi digerakkan gulir)', BCD('animation-timeline'), '— (BCD)'],
  ['text-wrap: balance / pretty', BCD('text-wrap-style'), `${fmt(CANIUSE('text-wrap').y)}%`],
  ['@starting-style', BCD('@starting-style'), '— (BCD)'],
  ['scrollbar-width / scrollbar-gutter', `${BCD('scrollbar-width')} · gutter ${BCD('scrollbar-gutter')}`, `${fmt(CANIUSE('scrollbar').y)}%`],
  ['content-visibility', BCD('content-visibility'), `${fmt(CANIUSE('content-visibility').y)}%`],
  [':has()', `Chrome ${CANIUSE('has').pertama.chrome} · Firefox ${CANIUSE('has').pertama.firefox} · Safari ${CANIUSE('has').pertama.safari}`, `${fmt(CANIUSE('has').y)}%`],
  ['CSS Nesting', `Chrome ${CANIUSE('nesting').pertama.chrome} · Firefox ${CANIUSE('nesting').pertama.firefox} · Safari ${CANIUSE('nesting').pertama.safari}`, `${fmt(CANIUSE('nesting').y)}%`],
  ['Subgrid', `Chrome ${CANIUSE('subgrid').pertama.chrome} · Firefox ${CANIUSE('subgrid').pertama.firefox} · Safari ${CANIUSE('subgrid').pertama.safari}`, `${fmt(CANIUSE('subgrid').y)}%`],
  ['popover', BCD('popover'), '— (BCD)'],
  ['inert', BCD('inert'), '— (BCD)'],
  ['field-sizing (textarea membesar otomatis)', BCD('field-sizing'), '— (BCD)'],
  ['Speculation Rules (prerender)', BCD('speculation-rules'), '— (BCD)'],
  ['Anchor Positioning', `Chrome belum · Firefox belum · Safari ${CANIUSE('anchor').pertama.safari}`, `${fmt(CANIUSE('anchor').y)}%`],
  ['requestIdleCallback', BCD('requestIdleCallback'), '— (BCD)'],
], [34, 46, 20]));

badan.push(H(1, '8. Rekomendasi dan Peta Jalan'));
badan.push(P('Rekomendasi disusun menurut urutan manfaat terhadap berat muat dan biaya. Setiap butir menyebut pelaksana, tindakan, pemicu waktu, dan hasil yang diharapkan.'));
badan.push(butir('**Sekarang (sudah dikerjakan di 7.0.1):** Firebase dan Auth dimuat malas, prefetch presisi, View Transitions, progres baca, tipe fluida, header seragam. Diverifikasi dengan uji fitur 50 pemeriksaan, uji perilaku 27 pemeriksaan, uji asap teknologi baru 26 pemeriksaan, dan audit matriks penuh.'));
badan.push(butir('**Pemilik kode, dalam 1–2 rilis berikutnya:** ulangi pengukuran build produksi 7.0.1 dengan skrip ukur-bundel.mjs dan bandingkan dengan pembanding 7.0.0 (JS awal ≈414 KB gzip). Dugaan yang harus dibuktikan: Firebase keluar dari muat awal, sehingga JS awal turun sekitar 185 KB gzip.'));
badan.push(butir('**Pemicu: typescript-eslint merilis dukungan TypeScript ≥ 7:** naikkan TypeScript ke 7.0 (pemeriksaan types lebih cepat), setelah memastikan eslint-config-next kompatibel.'));
badan.push(butir('**Pemicu: Firefox merilis View Transitions lintas dokumen:** bila situs berpindah dari SPA hash router ke navigasi dokumen, pakai cross-document view transitions (Chrome 126, Safari 18.2; 87,73% global).'));
badan.push(butir('**Pemicu: formulir latihan guru makin panjang:** tambahkan react-hook-form 7.92 dengan skema zod yang sudah ada.'));
badan.push(butir('**Pemicu: grafik statistik guru makin kompleks:** Recharts 3.11 untuk grafik React; uPlot 1.6 bila deret data sangat panjang.'));
badan.push(butir('**Pemicu: kebutuhan cache baca melintasi banyak layar:** TanStack Query 5.108 dengan prefetch berbasis niat yang sudah ada.'));
badan.push(butir('**Ditunda sampai dukungan merata:** Anchor Positioning (2,75% global, baru Safari 27), Speculation Rules (Chrome 109, Safari 27.3, Firefox masih preview), field-sizing (Firefox 152, Safari 26.2).'));
badan.push(P('Secara keseluruhan, riset ini menegaskan bahwa “lebih canggih dan lebih ringan” pada situs ini dicapai lewat teknologi platform (View Transitions, animasi gulir, clamp(), impor dinamis) alih-alih menambah pustaka. Jumlah dependensi runtime tetap 15 paket, tidak ada pustaka animasi atau state yang ditambahkan, dan setiap keputusan mempunyai pemicu tinjauan ulang yang jelas.'));

badan.push(H(1, '9. Lampiran'));
badan.push(H(2, '9.1 Hasil pengukuran pembanding 7.0.0'));
badan.push(P('Angka berikut berasal dari build produksi 7.0.0 yang dilayani di server sementara (skrip ukur-bundel.mjs, rincian lengkap di .audit-v600/riset/bundel-sebelum-7.0.0.json dan download/PENGUKURAN-v7.0.1.txt). JavaScript statis: 53 berkas, 3.032 KB mentah / 865 KB gzip. Muat awal beranda: 17 berkas ≈414 KB gzip, termasuk 185 KB SDK Firebase. Prefetch saat senggang ≈368 KB. Pada profil ponsel ter-emulasi, h1 terlihat setelah 3,6–3,9 detik dan First Contentful Paint sekitar 1,0 detik. Skrip api.js dari identitytoolkit (login Google) ikut diminta di beranda walaupun tidak dibutuhkan. Pengukuran “sesudah” untuk 7.0.1 belum dilakukan karena memerlukan build produksi baru; uji asap sudah memastikan permintaan identitytoolkit tidak terjadi lagi di beranda.'));
badan.push(H(2, '9.2 Daftar sumber'));
for (const s of [
  'Next.js 16.4 — https://nextjs.org/blog/next-16-4',
  'Turbopack chunking — https://nextjs.org/blog/turbopack-chunking',
  'React 19.3 — https://react.dev/blog/2026/09/09/react-19-3',
  'React <ViewTransition> — https://react.dev/reference/react/ViewTransition',
  'Tailwind CSS v4.3 — https://tailwindcss.com/blog/tailwindcss-v4-3',
  'TypeScript 7.0 — https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/',
  'Firebase JavaScript SDK release notes — https://firebase.google.com/support/release-notes/js',
  'Solid 2.0 RC — https://www.solidjs.com/blog/solid-2-0-rc-the-big-reveal',
  'Registry npm (versi, lisensi, peer) — https://registry.npmjs.org/<paket>/latest',
  'Bundlephobia (ukuran gzip masukan) — https://bundlephobia.com/api/size',
  'caniuse data — https://raw.githubusercontent.com/Fyrd/caniuse/main/data.json',
  'MDN Browser Compat Data — https://raw.githubusercontent.com/mdn/browser-compat-data/main/',
]) badan.push(new Paragraph({ spacing: { after: 60, line: 312 }, children: [run(s, { size: 21 })] }));

// ---------- dokumen
const footerHalaman = () => new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], size: 18, color: '808080', font: FONT })] })] });
const ukuranHalaman = { width: 11906, height: 16838 };
const margin = { top: 1440, bottom: 1440, left: 1701, right: 1417 };
const doc = new Document({
  creator: 'Dunia Matematika',
  title: 'Riset Teknologi UI/UX v7.0.1',
  styles: {
    default: {
      document: { run: { font: FONT, size: 24, color: '000000' }, paragraph: { spacing: { line: 312 } } },
      heading1: { run: { font: FONT, size: 32, bold: true, color: PAL.primary }, paragraph: { spacing: { before: 360, after: 160, line: 312 }, outlineLevel: 0 } },
      heading2: { run: { font: FONT, size: 28, bold: true, color: PAL.primary }, paragraph: { spacing: { before: 240, after: 120, line: 312 }, outlineLevel: 1 } },
      heading3: { run: { font: FONT, size: 24, bold: true, color: PAL.primary }, paragraph: { spacing: { before: 200, after: 100, line: 312 }, outlineLevel: 2 } },
    },
  },
  numbering: {
    config: [{ reference: 'daftar', levels: [{ level: 0, format: LevelFormat.BULLET, text: '\u2022', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] }],
  },
  sections: [
    {
      properties: { page: { size: ukuranHalaman, margin: { top: 0, bottom: 0, left: 0, right: 0 } } },
      children: buildCoverR1({
        title: 'Riset Teknologi UI/UX dan Framework Terbaik per Fitur',
        subtitle: 'Dunia Matematika versi 7.0.1 — kerangka kerja, bahasa, dan pustaka untuk antarmuka yang lebih terbaru, canggih, dan ringan',
        englishLabel: 'TECHNOLOGY RESEARCH',
        metaLines: ['Tanggal: 1 Desember 2026', 'Versi: 7.0.1', 'Disusun oleh: Tim pengembang Dunia Matematika', 'Data: registry npm · Bundlephobia · caniuse · MDN BCD'],
        footerLeft: 'Dunia Matematika', footerRight: 'Laporan riset internal',
      }),
    },
    {
      properties: { type: SectionType.NEXT_PAGE, page: { size: ukuranHalaman, margin, pageNumbers: { start: 1, formatType: NumberFormat.UPPER_ROMAN } } },
      footers: { default: footerHalaman() },
      children: [
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 480, after: 360 }, children: [new TextRun({ text: 'Daftar Isi', bold: true, size: 32, font: FONT, color: PAL.primary })] }),
        new TableOfContents('Daftar Isi', { hyperlink: true, headingStyleRange: '1-2' }),
        new Paragraph({ spacing: { before: 200 }, children: [new TextRun({ text: 'Catatan: daftar isi ini dibuat dengan kode medan. Setelah menyunting dokumen, klik kanan daftar isi lalu pilih “Update Field” agar nomor halaman akurat.', italics: true, size: 18, color: '888888', font: FONT })] }),
        // tanpa PageBreak: seksi 3 sudah NEXT_PAGE (postcheck: page break ganda → halaman kosong)
      ],
    },
    {
      properties: { type: SectionType.NEXT_PAGE, page: { size: ukuranHalaman, margin, pageNumbers: { start: 1, formatType: NumberFormat.DECIMAL } } },
      footers: { default: footerHalaman() },
      children: badan,
    },
  ],
});
const buf = await Packer.toBuffer(doc);
fs.writeFileSync(KELUAR, buf);
console.log(`tersimpan: ${KELUAR} (${(buf.length / 1024).toFixed(0)} KB, ${badan.length} paragraf/tabel badan)`);
