// ============================================================
// DUNIA MATEMATIKA — pengumpul fakta riset (v7.0.1)
// Mengambil dari registry npm: versi TERBARU (dist-tag latest), lisensi,
// engines, peerDependencies, dan tanggal terbit versi itu; lalu dari
// Bundlephobia: ukuran mentah & gzip + jumlah dependensi.
// Semua angka disimpan apa adanya di .audit-v600/riset/npm.json agar dapat
// dikutip dalam laporan riset (bukan dari ingatan).
// Pemakaian: node scripts/redesign-v701/riset-npm.mjs
// ============================================================
import fs from 'node:fs';

const PAKET = {
  'Kerangka UI': ['next', 'react', 'react-dom', 'svelte', 'solid-js', 'vue', '@angular/core', '@builder.io/qwik', 'preact', '@tanstack/react-start', 'react-router'],
  'Perkakas bangun': ['vite', 'rolldown', 'esbuild', 'tsdown', 'turbo'],
  'Bahasa & kualitas': ['typescript', 'eslint', '@biomejs/biome', 'oxlint', 'vitest', '@playwright/test', '@testing-library/react'],
  'Gaya': ['tailwindcss', '@tailwindcss/vite', '@vanilla-extract/css', '@pandacss/dev', '@emotion/react', 'styled-components', 'unocss'],
  'Primitif komponen': ['radix-ui', '@base-ui-components/react', 'react-aria-components', '@headlessui/react', '@kobalte/core'],
  'Ikon': ['@phosphor-icons/react', 'lucide-react', '@iconify/react'],
  'Animasi': ['motion', 'framer-motion', 'gsap', '@formkit/auto-animate', '@react-spring/web'],
  'Data & state': ['firebase', '@supabase/supabase-js', 'appwrite', '@tanstack/react-query', 'zustand', 'jotai', 'valtio', '@reduxjs/toolkit'],
  'Formulir & validasi': ['react-hook-form', '@tanstack/react-form', 'zod', 'valibot', 'yup', 'arktype'],
  'Rumus matematika': ['katex', 'mathjax', 'mathjax-full', 'temml'],
  'Grafik': ['recharts', 'chart.js', 'uplot', '@airbnb/visx', 'echarts', 'plotly.js', 'd3', '@unovis/ts'],
  'Tabel & daftar': ['@tanstack/react-table', 'ag-grid-community', '@tanstack/react-virtual', 'react-virtuoso'],
  'Ekspor': ['xlsx', 'exceljs', 'jspdf', 'pdfmake', '@pdf-lib/pdf-lib', 'pdfjs-dist', 'html-to-image'],
  'Tanggal & util': ['dayjs', 'date-fns', 'luxon', 'temporal-polyfill', 'es-toolkit', 'lodash', 'ts-pattern'],
  'PWA': ['workbox-window', 'serwist'],
  'AI / LLM': ['ai', 'openai', '@anthropic-ai/sdk', 'z-ai-web-dev-sdk', 'jsonrepair'],
  'Sanitasi HTML': ['dompurify', 'marked', 'react-markdown'],
  'Umpan balik UI': ['sonner', 'cmdk', 'vaul'],
};

const REGISTRY = 'https://registry.npmjs.org';
const ucap = (u) => fetch(u, { headers: { accept: 'application/json', 'user-agent': 'riset-duniamatematika/7.0.1' }, signal: AbortSignal.timeout(25000) }).then((r) => {
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
});
const padukan = async (items, batas, fn) => {
  const keluar = new Array(items.length);
  let i = 0;
  const pekerja = Array.from({ length: batas }, async () => {
    while (i < items.length) {
      const idx = i++;
      try {
        keluar[idx] = await fn(items[idx]);
      } catch (e) {
        keluar[idx] = { galat: String(e).slice(0, 120) };
      }
    }
  });
  await Promise.all(pekerja);
  return keluar;
};

const daftar = Object.entries(PAKET).flatMap(([kelompok, ps]) => ps.map((p) => ({ kelompok, nama: p })));
console.log(`registry npm: ${daftar.length} paket …`);
const info = await padukan(daftar, 10, async ({ kelompok, nama }) => {
  const m = await ucap(`${REGISTRY}/${encodeURIComponent(nama)}/latest`);
  return {
    kelompok,
    nama,
    versi: m.version,
    lisensi: typeof m.license === 'string' ? m.license : (m.license?.type ?? null),
    engines: m.engines ?? null,
    peer: m.peerDependencies ?? null,
    deskripsi: (m.description ?? '').slice(0, 140),
  };
});

// tanggal terbit versi terbaru — hanya untuk paket inti (paket data penuh besar)
const INTI = ['next', 'react', 'react-dom', 'tailwindcss', 'typescript', 'firebase', 'eslint', 'svelte', 'solid-js', 'vue'];
const tanggal = {};
for (const p of INTI) {
  try {
    const d = await ucap(`${REGISTRY}/${encodeURIComponent(p)}`);
    const v = d['dist-tags']?.latest;
    tanggal[p] = { versi: v, terbit: d.time?.[v] ?? null, dimodifikasi: d.time?.modified ?? null };
  } catch (e) {
    tanggal[p] = { galat: String(e).slice(0, 100) };
  }
}

// Bundlephobia hanya untuk paket yang ukurannya menentukan pilihan
const UKUR = ['react', 'react-dom', 'svelte', 'solid-js', 'vue', 'preact', '@builder.io/qwik', 'motion', 'framer-motion', 'gsap', '@formkit/auto-animate', 'zustand', '@tanstack/react-query', 'firebase', '@supabase/supabase-js', 'recharts', 'chart.js', 'uplot', 'echarts', 'katex', 'mathjax', 'xlsx', 'exceljs', 'jspdf', 'pdfmake', '@pdf-lib/pdf-lib', 'react-hook-form', 'valibot', 'zod', 'lucide-react', '@phosphor-icons/react', 'dayjs', 'date-fns', 'es-toolkit', 'lodash', 'workbox-window', '@tanstack/react-table', '@tanstack/react-virtual', 'dompurify', 'radix-ui', '@base-ui-components/react', '@tanstack/react-form', 'temml', '@airbnb/visx', 'ts-pattern', 'sonner', 'cmdk', 'jotai'];
console.log('bundlephobia …');
const ukuran = await padukan(UKUR, 4, async (nama) => {
  const versi = info.find((i) => i.nama === nama)?.versi;
  if (!versi) return { nama, galat: 'tak ada versi' };
  const b = await ucap(`https://bundlephobia.com/api/size?package=${encodeURIComponent(nama)}@${encodeURIComponent(versi)}&record=true`);
  const total = (b.dependencySizes ?? []).reduce((s, d) => s + d.approximateSize, 0);
  return { nama, versi, mentah: b.size, gzip: b.gzip, dependensi: b.dependencyCount, dependensiMentah: total, punyaESM: b.hasJSModule, punyaSideEffects: b.hasSideEffects };
});

const hasil = { diambil: new Date().toISOString(), sumber: ['https://registry.npmjs.org/<paket>/latest', 'https://bundlephobia.com/api/size'], paket: info, tanggalTerbit: tanggal, ukuran };
fs.mkdirSync('.audit-v600/riset', { recursive: true });
fs.writeFileSync('.audit-v600/riset/npm.json', JSON.stringify(hasil, null, 2));

// cetak ringkasan
const z = (nama) => ukuran.find((u) => u.nama === nama);
for (const [kelompok, ps] of Object.entries(PAKET)) {
  console.log(`\n== ${kelompok}`);
  for (const p of ps) {
    const i = info.find((x) => x.nama === p);
    if (!i || i.galat) {
      console.log(`  ${p.padEnd(30)} (gagal: ${i?.galat ?? '?'})`);
      continue;
    }
    const u = z(p);
    const uk = u && !u.galat ? `${(u.gzip / 1024).toFixed(1)} KB gz · ${u.dependensi} dep` : '—';
    console.log(`  ${p.padEnd(30)} ${String(i.versi).padEnd(10)} ${String(i.lisensi ?? '?').padEnd(11)} ${uk}`);
  }
}
console.log('\ntanggal terbit (dist-tag latest):');
for (const [p, t] of Object.entries(tanggal)) console.log(`  ${p.padEnd(14)} ${t.versi ?? '?'}  ${t.terbit ?? t.galat ?? '?'}`);
console.log('\npeerDependencies penting:');
for (const p of ['eslint-config-next', 'next', '@tailwindcss/postcss', 'tailwindcss', 'typescript', 'firebase', 'zod']) {
  const i = info.find((x) => x.nama === p);
  if (i?.peer) console.log(`  ${p}: ${JSON.stringify(i.peer)}`);
}
const eslc = await ucap(`${REGISTRY}/eslint-config-next/latest`).catch(() => null);
if (eslc) console.log(`  eslint-config-next@${eslc.version} peer: ${JSON.stringify(eslc.peerDependencies ?? {})}`);
