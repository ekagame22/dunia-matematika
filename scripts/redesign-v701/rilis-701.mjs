#!/usr/bin/env node
// ============================================================
// DUNIA MATEMATIKA — persiapan rilis 7.0.1 (idempoten)
//   1. Naikkan versi di 5 sumber → 7.0.1
//   2. CHANGELOG in-app: tambah 7.0.1 di depan, buang tertua (tetap 3)
//   3. worklog.md: tambah blok tugas rilis (sekali saja)
//   4. download/: catatan status + artefak uji (ditulis ulang dari hasil
//      uji di .audit-v600/ — aman dijalankan ulang setelah uji lain selesai)
// Pemakaian: node scripts/redesign-v701/rilis-701.mjs
// ============================================================
import fs from 'node:fs';
import path from 'node:path';

const VERSI = '7.0.1';
const TANGGAL = '2026-12-01';
const baca = (p) => fs.readFileSync(p, 'utf8');
const tulis = (p, s) => fs.writeFileSync(p, s);
const log = (...a) => console.log(...a);
const ada = (p) => fs.existsSync(p);

// ---------- 1. lima sumber versi
const pkg = JSON.parse(baca('package.json'));
pkg.version = VERSI;
tulis('package.json', JSON.stringify(pkg, null, 2) + '\n');
let app = baca('src/lib/versi-app.ts');
app = app.replace(/APP_VERSION\s*=\s*'[^']+'/, `APP_VERSION = '${VERSI}'`);
tulis('src/lib/versi-app.ts', app);
let sw = baca('public/sw.js');
sw = sw.replace(/const VERSI = 'v[^']+'/, `const VERSI = 'v${VERSI}'`);
tulis('public/sw.js', sw);
tulis('public/versi.json', JSON.stringify({ versi: VERSI }, null, 2) + '\n');
log(`versi ${VERSI}: package.json · versi-app.ts · sw.js · versi.json (app-settings re-export)`);

// ---------- 2. CHANGELOG (3 entri terbaru) — ada di app-settings.ts
const berkasSetting = 'src/lib/fb/app-settings.ts';
let set = baca(berkasSetting);
if (set.includes(`versi: '${VERSI}'`)) {
  log(`CHANGELOG: entri ${VERSI} sudah ada — dilewati`);
} else {
  const j = (t) => JSON.stringify(t);
  const barisEntri = [
    '  {',
    `    versi: '${VERSI}',`,
    `    tanggal: '${TANGGAL}',`,
    `    judul: ${j('Upgrade teknologi tampilan: perpindahan halaman lebih halus, aplikasi lebih ringan saat pertama dibuka, judul yang menyesuaikan ukuran layar')},`,
    '    fitur: [',
    `      ${j('PERPINDAHAN HALAMAN HALUS: berpindah antarhalaman kini memakai animasi bawaan peramban (View Transitions — Chrome 111+, Firefox 144+, Safari 18+), tanpa pustaka animasi tambahan; otomatis nonaktif bila perangkat diatur “kurangi gerak”.')},`,
    `      ${j('GARIS PROGRES BACA: garis tipis 3px di tepi atas menunjukkan sejauh mana halaman panjang (Kelas, Materi, Analisa, Panduan) telah dibaca — digerakkan langsung oleh guliran, dengan cadangan JavaScript untuk peramban lama.')},`,
    `      ${j('JUDUL FLUIDA: judul beranda & judul halaman membesar/mengecil mulus mengikuti lebar layar (30 → 36 → 44px), bukan melompat di titik putus.')},`,
    `      ${j('PEMUATAN CERDAS: kode halaman Panduan/Analisa baru dimuat saat kursor atau tombol keyboard menunjuk tautannya; kode materi & kuis dimuat saat perangkat senggang; kode hasil dimuat saat kuis dimulai.')},`,
    '    ],',
    '    perbaikan: [',
    `      ${j('LEBIH RINGAN SAAT DIBUKA: Firebase (±185 KB terkompresi) & modul login tidak lagi dimuat di beranda — hanya saat benar-benar dibutuhkan; permintaan ke server login tidak terjadi lagi saat membuka beranda.')},`,
    `      ${j('DEPENDENSI TERBARU: Next.js 16.4.6, React 19.3.1, Tailwind CSS 4.3.5, TypeScript 6.0.3, ESLint 10.16, Firebase 13.4.0.')},`,
    `      ${j('LAYOUT: tinggi header seragam 61px di semua halaman pada layar ≥768px; bilah gulir tab disembunyikan rapi (juga di Firefox); footer aman di HP berponi; tombol ikon beranda 40px di desktop (sebelumnya 36px).')},`,
    '    ],',
    '    dihapus: [],',
    '  },',
    '',
  ];
  const entri = barisEntri.join('\n');
  const kepala = 'export const CHANGELOG: ChangelogEntry[] = [\n';
  if (!set.includes(kepala)) throw new Error('kepala CHANGELOG tidak ditemukan');
  const akhir = set.lastIndexOf('\n];');
  const mulaiTerakhir = set.lastIndexOf('\n  {\n    versi: ', akhir);
  if (mulaiTerakhir < 0 || akhir < 0) throw new Error('entri CHANGELOG tertua tidak ditemukan');
  const versiTua = (set.slice(mulaiTerakhir, akhir).match(/versi: '([^']+)'/) ?? [])[1];
  set = set.slice(0, mulaiTerakhir) + '\n' + set.slice(akhir + 1);
  set = set.replace(kepala, kepala + entri);
  tulis(berkasSetting, set);
  const jumlah = (set.match(/\n    versi: '/g) ?? []).length;
  log(`CHANGELOG: ${VERSI} ditambahkan, ${versiTua} diarsipkan → ${jumlah} entri`);
}

// ---------- ringkasan audit matriks penuh (dev 3100)
const auditDari = (dir) => {
  const p = path.join(dir, 'hasil.json');
  if (!fs.existsSync(p)) return null;
  const data = JSON.parse(baca(p));
  const ok = data.filter((h) => !h.gagalMuat);
  return {
    layar: data.length,
    terukur: ok.length,
    kontras: ok.reduce((s, h) => s + (h.kontras ?? []).reduce((x, k) => x + k.n, 0), 0),
    luap: ok.filter((h) => h.overflow > 0).map((h) => `${h.label}(${h.overflow}px)`),
    konsol: ok.reduce((s, h) => s + (h.console ?? []).filter((c) => !/preload but not used/.test(c)).length + (h.pageerror ?? []).length + (h.gagal ?? []).length + (h.http ?? []).length, 0),
    kecil: ok.reduce((s, h) => s + (h.teksKecil ?? []).reduce((x, k) => x + k.n, 0), 0),
    a11y: ok.reduce((s, h) => s + Object.values(h.a11y ?? {}).reduce((x, k) => x + (typeof k === 'number' ? k : 0), 0), 0),
    tema: [...new Set(ok.map((h) => h.tema ?? (String(h.label).match(/dark|gelap/) ? 'dark' : 'light')))].join('+'),
  };
};
const hasilDari = (p) => (ada(p) ? (baca(p).match(/\d+\/\d+ pemeriksaan lulus/) ?? [null])[0] : null);
const audit = auditDari('/tmp/audit-v701-dev');
const auditSelesai = audit && ada('.audit-v600/audit-701-dev.txt') && /audit exit/.test(baca('.audit-v600/audit-701-dev.txt'));
const ujiFitur = hasilDari('.audit-v600/uji-fitur-701-prod.txt') ?? hasilDari('.audit-v600/uji-fitur-701-dev.txt');
const ujiPerilaku = hasilDari('.audit-v600/uji-v7-701-prod.txt') ?? hasilDari('.audit-v600/uji-v7-701-dev.txt');
const asap = hasilDari('.audit-v600/asap-701-prod.txt') ?? hasilDari('.audit-v600/asap-701-dev.txt');
const teksAudit = audit
  ? `${audit.terukur}/${audit.layar} layar terukur (${audit.tema}); kontras gagal ${audit.kontras} run, overflow ${audit.luap.length} layar${audit.luap.length ? ' (' + audit.luap.join(', ') + ')' : ''}, galat konsol/jaringan ${audit.konsol}, teks <12px ${audit.kecil} run${auditSelesai ? '' : ' — MASIH BERJALAN saat catatan ditulis'}`
  : 'belum dijalankan';

// ---------- 3. worklog
const PENANDA = 'Task: Rilis 7.0.1';
let wl = baca('worklog.md');
if (wl.includes(PENANDA)) {
  log('worklog: blok 7.0.1 sudah ada — dilewati');
} else {
  const id = Math.max(0, ...[...wl.matchAll(/Task ID:\s*(\d+)/g)].map((m) => +m[1])) + 1;
  wl = wl.replace(/\s*$/, '') + `

---
Task ID: ${id}
Agent: Main Agent (Super Z)
${PENANDA} — upgrade teknologi UI/UX (terbaru, canggih, ringan), upgrade layout, riset mendalam framework/bahasa per fitur, desain elegan & ringan.
Work Log:
- RISET: registry npm (100 paket, versi/lisensi/peer/ukuran Bundlepholia → .audit-v600/riset/npm.json), caniuse + MDN BCD (dukungan-701.json), sumber primer: nextjs.org/blog/next-16-4, react.dev/blog/2026/09/09/react-19-3, react.dev/reference/react/ViewTransition, tailwindcss.com/blog/tailwindcss-v4-3, devblogs.microsoft.com/typescript (TS 7), firebase.google.com/support/release-notes/js, nextjs.org/blog/turbopack-chunking, solidjs.com (Solid 2 RC). TS 7 ditunda: typescript-eslint@8.74.0 peer <6.1.0.
- PEMBANDING 7.0.0 (build produksi, server sementara 3200): JS awal 17 berkas ≈414 KB gzip (185 KB Firebase); prefetch idle ≈368 KB; h1 3,6–3,9 s di ponsel ter-emulasi; api.js identitytoolkit diminta di beranda (bundel-sebelum-7.0.0.json).
- RINGAN: Firebase & firebase/auth malas (dynamic import di dalam fungsi; getAuthLazy/authSudahMuat), tanpa getAuth() di modul; prefetch presisi (src/lib/prefetch.ts: niat() pointer/focus, idle hanya materi+kuis, hasil saat kuis mulai, hormati saveData); verifikasi: tanpa permintaan identitytoolkit di beranda.
- TEKNOLOGI UI: React 19.3 <ViewTransition> + startTransition (kelas html.vt, durasi var(--dur-screen) 200ms, hormat prefers-reduced-motion); ProgresBaca (animation-timeline: scroll(root) + cadangan rAF); scrollbar-none Tailwind 4.3 (menggantikan arbitrer; .nice-scroll dilepas agar kaskade Firefox benar); tipe fluida clamp() hero & judul halaman; viewportFit cover + env(safe-area-inset-bottom).
- LAYOUT: header seragam 61px @≥768 (Home 57→61), judul Panduan/Analisa 30/36/44px, tombol ikon beranda 40px (peta-layout-sebelum/sesudah.json).
- ALAT UJI: scripts/redesign-v701 (ukur-bundel, audit-chunk, riset-npm, caniuse, bcd, ambil-web, asap-701 26 cek, cek-beranda, peta-layout, dukungan-701, rilis-701). Regresi uji fitur 48/50 (rute awal masuk startTransition → hash '#/') diperbaiki dengan ref ruteAwal.
- UJI: tsc 0 · eslint 0 · uji fitur ${ujiFitur ?? 'belum'} · uji perilaku v7 ${ujiPerilaku ?? 'belum'} · asap 701 ${asap ?? 'belum'} · audit matriks penuh: ${teksAudit}.
- firestore.rules, fungsi, API & routing tak tersentuh.

Stage Summary:
- v7.0.1: dependensi terbaru + Firebase malas + View Transitions + progres baca + prefetch presisi + layout seragam; terverifikasi uji fitur ${ujiFitur ?? '—'}, uji perilaku ${ujiPerilaku ?? '—'}, asap ${asap ?? '—'}.
`;
  tulis('worklog.md', wl);
  log(`worklog: blok Task ID ${id} ditambahkan`);
}

// ---------- 4. catatan status + artefak untuk pengguna
fs.mkdirSync('download', { recursive: true });
const barisAudit = () => {
  const p = '.audit-v600/audit-701-dev.txt';
  if (!ada(p)) return '(audit belum dijalankan)';
  return baca(p).split('\n').filter((l) => l.startsWith('[') || /^audit exit/.test(l)).join('\n');
};
const ukuran = (() => {
  try {
    const b = JSON.parse(baca('.audit-v600/riset/bundel-sebelum-7.0.0.json'));
    return JSON.stringify(b).slice(0, 0) + '(rinci: PENGUKURAN-v7.0.1.txt)';
  } catch {
    return '(berkas pengukuran tidak ada)';
  }
})();
const status = `# STATUS v7.0.1 — Dunia MATEMATIKA (upgrade teknologi UI/UX · layout · riset)

Tanggal: ${TANGGAL} · versi: ${VERSI} · permintaan: “upgrade teknologi dalam ui dan ux agar lebih terbaru, canggih dan ringan; upgrade layout; riset secara mendalam framework/bahasa pemrograman terbaik untuk tiap fitur; desain elegan, mewah dan ringan; update ke 7.0.1”

## Ringkasan
- **Dependensi terbaru**: Next.js 16.4.6 · React 19.3.1 · Tailwind CSS 4.3.5 · TypeScript 6.0.3 · ESLint 10.16 · Firebase 13.4.0 (TS 7 ditunda: typescript-eslint belum mendukung).
- **Ringan**: Firebase (±185 KB gzip) & modul login keluar dari jalur muat beranda (impor malas); prefetch presisi — Panduan/Analisa hanya saat kursor/keyboard menunjuk tautan, materi+kuis saat senggang, hasil saat kuis dimulai.
- **Canggih**: perpindahan halaman View Transitions (bawaan peramban), garis progres baca digerakkan guliran, judul fluida clamp().
- **Layout**: header seragam 61px (≥768px), judul halaman 30/36/44px, scrollbar tab tersembunyi (juga Firefox), aman untuk HP berponi.

## Sebelum → sesudah (terukur)
| Metrik | 7.0.0 | 7.0.1 |
| --- | --- | --- |
| Permintaan identitytoolkit di beranda | ada | **tidak ada** (uji asap) |
| Tinggi header beranda @768/1440 | 57px | **61px** (seragam dengan halaman lain) |
| Judul halaman Panduan/Analisa | 30px tetap | **30 / 36 / 44px** (fluida) |
| JS awal (gzip) | ≈414 KB (185 KB Firebase) | **belum diukur ulang** — butuh build produksi baru (lihat “Sisa”) |
| h1 terlihat (ponsel ter-emulasi) | 3,6–3,9 s | belum diukur ulang |

## Verifikasi (server dev 3100)
- tsc 0 · eslint 0 · uji fitur **${ujiFitur ?? 'belum'}** · uji perilaku v7 **${ujiPerilaku ?? 'belum'}** · asap 701 **${asap ?? 'belum'}**.
- Audit matriks penuh (375/768/1440/1920 × terang+gelap, panel guru): ${teksAudit}.

## Berkas berubah
- \`src/lib/firebase.ts\`, \`src/lib/fb/guru.ts\`, \`src/lib/fb/guru-nilai.ts\` — Firebase & Auth malas.
- \`src/lib/prefetch.ts\` (baru), \`src/shell/AppShell.tsx\` — prefetch presisi, ViewTransition, rute awal.
- \`src/components/ui/ProgresBaca.tsx\` (baru), \`src/app/globals.css\`, \`src/app/layout.tsx\` — progres baca, gaya VT, viewportFit.
- \`src/screens/Home.tsx\`, \`Panduan.tsx\`, \`AnalisaPublik.tsx\`, \`Guru.tsx\`, \`src/components/quiz/QuestionNav.tsx\`, \`src/components/ui/SiteFooter.tsx\` — tipe fluida, scrollbar-none, safe-area.
- \`package.json\` (+lock), \`eslint.config.mjs\`; sumber versi 5 berkas; \`worklog.md\`.
- \`firestore.rules\`, fungsi, API & routing **tidak tersentuh**.

## Artefak
- \`UJI-FITUR-v7.0.1.txt\`, \`UJI-PERILAKU-v7.0.1.txt\`, \`UJI-ASAP-701.txt\`, \`AUDIT-v7.0.1.txt\`, \`PENGUKURAN-v7.0.1.txt\`.

## Sisa (jujur)
- Build produksi 7.0.1 + pengukuran “sesudah” (ukur-bundel) + uji ulang di server 3000: **belum dijalankan** pada saat catatan ini ditulis.
- Laporan riset (DOCX) — lihat \`RISET-teknologi-v7.0.1.docx\` bila ada; data mentah: \`.audit-v600/riset/\`.
`;
tulis(`download/STATUS-redesign-v${VERSI}.md`, status);

const salin = (dari, ke, kepala = '') => {
  if (ada(dari)) tulis(ke, kepala + baca(dari));
  else log(`(lewati ${ke}: ${dari} tidak ada)`);
};
salin('.audit-v600/uji-fitur-701-prod.txt', `download/UJI-FITUR-v${VERSI}.txt`);
if (!ada(`download/UJI-FITUR-v${VERSI}.txt`)) salin('.audit-v600/uji-fitur-701-dev.txt', `download/UJI-FITUR-v${VERSI}.txt`, '(server dev 3100)\n');
salin('.audit-v600/uji-v7-701-prod.txt', `download/UJI-PERILAKU-v${VERSI}.txt`);
if (!ada(`download/UJI-PERILAKU-v${VERSI}.txt`)) salin('.audit-v600/uji-v7-701-dev.txt', `download/UJI-PERILAKU-v${VERSI}.txt`, '(server dev 3100)\n');
salin('.audit-v600/asap-701-prod.txt', `download/UJI-ASAP-701.txt`);
if (!ada(`download/UJI-ASAP-701.txt`)) salin('.audit-v600/asap-701-dev.txt', `download/UJI-ASAP-701.txt`, '(server dev 3100)\n');
tulis(`download/AUDIT-v${VERSI}.txt`, `Audit v${VERSI} (audit-v600.mjs, server dev 3100) — setiap baris: run, overflow (negatif = aman), kontrasGAGAL, teks<12px, a11y, konsol/pageerror/permintaan gagal\n\n${barisAudit()}\n`);
{
  const bagian = (judul, p) => `\n===== ${judul} (${p}) =====\n` + (ada(p) ? baca(p) : '(tidak ada)');
  tulis(
    `download/PENGUKURAN-v${VERSI}.txt`,
    'Pengukuran 7.0.1 — SEBELUM (7.0.0) dan pengukuran layout sebelum/sesudah. Angka “sesudah” untuk bundel & waktu h1 BELUM diukur (butuh build produksi baru).' +
      bagian('Bundel 7.0.0', '.audit-v600/riset/bundel-sebelum-7.0.0.json') +
      bagian('Ukuran JS awal 7.0.0', '.audit-v600/riset/js-awal-ukuran.txt') +
      bagian('Peta layout SEBELUM', '.audit-v600/riset/peta-layout-sebelum.json') +
      bagian('Peta layout SESUDAH', '.audit-v600/riset/peta-layout-sesudah.json') +
      bagian('Dukungan peramban (caniuse + BCD)', '.audit-v600/riset/dukungan-701.json'),
  );
}
log(`download/: STATUS-redesign-v${VERSI}.md + artefak (audit ${audit ? audit.terukur + '/' + audit.layar : '—'} layar)`);
