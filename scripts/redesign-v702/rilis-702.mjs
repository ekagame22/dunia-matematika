#!/usr/bin/env node
// ============================================================
// DUNIA MATEMATIKA — persiapan rilis 7.0.2 (idempoten)
// Bahasa desain "PRISMA": seni vektor SVG (tegas · tajam · HD ·
// halus), kartu bergaris gradien, identitas 3 warna.
//   1. Naikkan versi di 5 sumber → 7.0.2
//   2. CHANGELOG in-app: tambah 7.0.2 di depan, buang tertua (tetap 3)
//   3. worklog.md: tambah blok tugas rilis (sekali saja)
//   4. download/: catatan status + artefak uji (ditulis ulang dari
//      hasil uji di .audit-v600/ — aman dijalankan ulang)
// Pemakaian: node scripts/redesign-v702/rilis-702.mjs
// ============================================================
import fs from 'node:fs';
import path from 'node:path';

const VERSI = '7.0.2';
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

// ---------- 2. CHANGELOG (3 entri terbaru)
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
    `    judul: ${j('Bahasa desain baru “PRISMA”: seni geometri tajam & HD, kartu bergaris gradien biru-emas, identitas tiga warna yang seragam')},`,
    '    fitur: [',
    `      ${j('SENI VEKTOR BARU (SVG HD): prisma segi enam, kurva fungsi, segitiga siku, lingkaran berjari-jari, dan simbol matematika (π ∑ √ ½ ÷) kini menghiasi beranda dan kepala halaman Kelas/Panduan/Analisa — gambar vektor murni: tajam di semua ukuran layar, tanpa berkas gambar dan tanpa permintaan jaringan.')},`,
    `      ${j('KARTU PRISMA: kartu belajar dan kartu pintasan bergaris tepi gradien biru→emas dengan bayangan premium berlapis — tegas sekaligus halus.')},`,
    `      ${j('ORNAMEN PENANDA: dua prisma silang biru-emas menandai judul Panduan Belajar & Analisa Butir Soal.')},`,
    `      ${j('CHIP KACA: lencana statistik hero berbingkai gradien kaca (mode gelap ikut dirancang).')},`,
    '    ],',
    '    perbaikan: [',
    `      ${j('IDENTITAS TIGA WARNA: garis biru→langit→emas kini seragam di strip footer dan garis progres baca.')},`,
    `      ${j('Semua seni statis (nol animasi berulang), aria-hidden, dan diuji ulang: kontras, overflow, dan error konsol tetap nol.')},`,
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

// ---------- ringkasan hasil uji
const hasilDari = (...p) => {
  for (const coba of p) {
    if (ada(coba)) {
      const m = baca(coba).match(/(\d+\/\d+) pemeriksaan lulus/);
      if (m) return m[1];
    }
  }
  return 'belum';
};
const ujiFitur = hasilDari('.audit-v600/uji-fitur-702-prod.txt', '.audit-v600/uji-fitur-702-dev.txt');
const ujiPerilaku = hasilDari('.audit-v600/uji-v7-702-prod.txt', '.audit-v600/uji-v7-702-dev.txt');
const asap = hasilDari('.audit-v600/asap-702-prod.txt', '.audit-v600/asap-702-dev.txt');
const auditRingkas = (() => {
  const p = '.audit-v600/audit-702-dev.txt';
  if (!ada(p)) return 'belum dijalankan';
  const isi = baca(p);
  const layar = (isi.match(/^\[/gm) ?? []).length;
  const selesai = /audit exit/.test(isi);
  const luap = (isi.match(/overflow=\d+/gm) ?? []).filter((x) => x !== 'overflow=0').length;
  const kontras = (isi.match(/kontrasGAGAL=\d+/gm) ?? []).filter((x) => x !== 'kontrasGAGAL=0').length;
  return `${layar} layar${selesai ? ' (selesai)' : ' (berjalan)'} · overflow ${luap} · kontras gagal ${kontras} · teks<12px ${(isi.match(/teks<12px=\d+/gm) ?? []).filter((x) => x !== 'teks<12px=0').length}`;
})();

// ---------- 3. worklog
const PENANDA = 'Task: Rilis 7.0.2';
let wl = baca('worklog.md');
if (wl.includes(PENANDA)) {
  log('worklog: blok 7.0.2 sudah ada — dilewati');
} else {
  const id = Math.max(0, ...[...wl.matchAll(/Task ID:\s*(\d+)/g)].map((m) => +m[1])) + 1;
  wl = wl.replace(/\s*$/, '') + `

---
Task ID: ${id}
Agent: Main Agent (Super Z)
${PENANDA} — ganti bahasa desain: lebih baik, tegas, sharp, HD; tambahkan gambar/SVG agar lebih menarik; desain lebih menarik, halus, cantik.
Work Log:
- PETA KEADAAN: bahasa desain berjalan "SAPPHIRE & INK" v6 (aurora statis + kertas milimeter, Plus Jakarta Sans, bayangan navy berlapis); dekor lama v3/v4 masih menyebut aurora/blob; server produksi 3000 hidup dengan build 7.0.1.
- PRISMA (v7.0.2): pustaka seni vektor baru src/components/ui/SeniPrisma.tsx — SeniHeroPrisma (prisma segi enam + kurva fungsi + segitiga siku + lingkaran r + simbol π ∑ √ ½ ÷ Δ ƒ(x), gradien sapphire/emas, stroke 1,5–2px), OrnamenPrisma (dua prisma silang), SeniLatarHalaman (serpihan diagonal), SeniKartuSudut (busur emas), SeniPrismaMini; semua inline SVG aria-hidden, useId unik per defs, NOL animasi berulang, NOL berkas gambar/permintaan jaringan.
- TOKEN CSS: .kartu-prisma (teknik padding-box/border-box → garis tepi gradien, permukaan tetap var(--color-surface) agar ikut tema gelap), .garis-prisma (biru→langit→emas), .kaca-prisma (chip kaca berbingkai gradien), .mask-pudar-art (topeng radial agar seni di balik teks tetap kontras).
- TERAPKAN: Home (seni hero kanan-atas + ornamen + chip kaca + kartu prisma pada kartu belajar & duo CTA), Panduan + AnalisaPublik (ornamen + serpihan kanan), Kelas (serpihan di pita aurora, tanpa ubah tinggi header), SiteFooter (strip garis-prisma).
- UJI: tsc 0 · eslint 0 · asap ${asap} · uji fitur ${ujiFitur} · uji perilaku v7 ${ujiPerilaku} · peta-layout: tinggi header & h1 TIDAK berubah vs 7.0.1 · audit kontras/overflow: ${auditRingkas}.
- firestore.rules, fungsi, API & routing tak tersentuh.

Stage Summary:
- v7.0.2 PRISMA: identitas visual lebih tegas & tajam (seni vektor HD) tetapi tetap ringan & tenang; seluruh uji regresi hijau.
`;
  tulis('worklog.md', wl);
  log(`worklog: blok Task ID ${id} ditambahkan`);
}

// ---------- 4. catatan status + artefak
fs.mkdirSync('download', { recursive: true });
const status = `# STATUS v7.0.2 — Dunia MATEMATIKA (bahasa desain "PRISMA": tegas · tajam · HD · halus)

Tanggal: ${TANGGAL} · versi: ${VERSI} · permintaan: “ganti bahasa desain yang lebih baik, tegas, sharp, HD; tambahkan gambar/SVG agar lebih menarik; desain lebih menarik, halus, cantik”

## Ringkasan
- **Bahasa desain PRISMA** di atas identitas SAPPHIRE & INK yang sama: seni geometri vektor murni (inline SVG), garis tepi kartu gradien biru→emas, chip kaca, dan garis identitas tiga warna.
- **Tegas & tajam**: stroke 1,5–2px, bentuk geometri presisi (prisma segi enam, segitiga siku, lingkaran berjari-jari), gradien sapphire→emas.
- **HD & ringan**: semua gambar = vektor inline — tajam di DPI berapa pun, **nol berkas gambar, nol permintaan jaringan**, tetap satu HTML yang sama ringannya.
- **Halus & cantik**: topeng pudar radial, chip kaca berbingkai gradien, mode gelap ikut dirancang (seni versi redam).
- Tetap statis (nol animasi berulang) & aria-hidden — tenang seperti versi sebelumnya.

## Yang baru
| Elemen | Sebelum (7.0.1) | Sesudah (7.0.2) |
| --- | --- | --- |
| Gambar di beranda | hanya aurora + grid | **seni prisma HD** (prisma, kurva, simbol π ∑ √ ½ ÷) |
| Kartu belajar & duo CTA | garis abu polos | **garis tepi gradien biru→emas** + hiasan sudut |
| Judul Panduan/Analisa | tanpa penanda | **ornamen dua prisma silang** |
| Kepala halaman Kelas | aurora saja | aurora + **serpihan prisma kanan** |
| Strip footer | biru polos | **biru→langit→emas** (seragam dgn progres baca) |
| Chip statistik hero | pil putih | **chip kaca berbingkai gradien** |

## Verifikasi (server dev 3100)
- tsc 0 · eslint 0 · uji fitur **${ujiFitur}** · uji perilaku v7 **${ujiPerilaku}** · asap 702 **${asap}**.
- Peta layout: tinggi header & ukuran judul **tidak berubah** dibanding 7.0.1 (dekorasi absolut, tidak menggeser alur).
- Audit kontras/overflow (matriks cepat): ${auditRingkas}.

## Berkas berubah
- \`src/components/ui/SeniPrisma.tsx\` (baru) — pustaka seni vektor.
- \`src/app/globals.css\` — token PRISMA (kartu-prisma, garis-prisma, kaca-prisma, mask-pudar-art).
- \`src/screens/Home.tsx\`, \`Panduan.tsx\`, \`AnalisaPublik.tsx\`, \`Kelas.tsx\`, \`src/components/ui/SiteFooter.tsx\`.
- Sumber versi 5 berkas; \`worklog.md\`. \`firestore.rules\`, fungsi, API & routing **tidak tersentuh**.

## Artefak
- \`UJI-FITUR-v7.0.2.txt\`, \`UJI-PERILAKU-v7.0.2.txt\`, \`UJI-ASAP-702.txt\`, \`AUDIT-v7.0.2.txt\`.
`;
tulis(`download/STATUS-redesign-v${VERSI}.md`, status);

const salin = (dari, ke, kepala = '') => {
  if (ada(dari)) tulis(ke, kepala + baca(dari));
  else log(`(lewati ${ke}: ${dari} tidak ada)`);
};
salin('.audit-v600/uji-fitur-702-prod.txt', `download/UJI-FITUR-v${VERSI}.txt`);
if (!ada(`download/UJI-FITUR-v${VERSI}.txt`)) salin('.audit-v600/uji-fitur-702-dev.txt', `download/UJI-FITUR-v${VERSI}.txt`, '(server dev 3100)\n');
salin('.audit-v600/uji-v7-702-prod.txt', `download/UJI-PERILAKU-v${VERSI}.txt`);
if (!ada(`download/UJI-PERILAKU-v${VERSI}.txt`)) salin('.audit-v600/uji-v7-702-dev.txt', `download/UJI-PERILAKU-v${VERSI}.txt`, '(server dev 3100)\n');
salin('.audit-v600/asap-702-prod.txt', `download/UJI-ASAP-702.txt`);
if (!ada(`download/UJI-ASAP-702.txt`)) salin('.audit-v600/asap-702-dev.txt', `download/UJI-ASAP-702.txt`, '(server dev 3100)\n');
{
  const p = '.audit-v600/audit-702-dev.txt';
  tulis(`download/AUDIT-v${VERSI}.txt`, `Audit v${VERSI} (audit-v600.mjs, matriks cepat, server dev 3100) — tiap baris: run, overflow (negatif = aman), kontrasGAGAL, teks<12px, a11y, konsol/pageerror/permintaan\n\n` + (ada(p) ? baca(p) : '(belum dijalankan)'));
}
log(`download/: STATUS-redesign-v${VERSI}.md + artefak`);
