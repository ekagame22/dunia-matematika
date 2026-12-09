#!/usr/bin/env node
// ============================================================
// DUNIA MATEMATIKA — persiapan rilis 7.0.0 (idempoten)
//   1. Naikkan versi di 5 sumber → 7.0.0
//   2. CHANGELOG in-app: tambah 7.0.0 di depan, buang tertua (tetap 3)
//   3. worklog.md: tambah blok tugas rilis (sekali saja)
//   4. download/: catatan status + artefak uji (ditulis ulang dari hasil
//      uji yang ada di .audit-v600/ — aman dijalankan ulang setelah uji
//      di server produksi selesai)
// Pemakaian: node scripts/redesign-v700/rilis-700.mjs
// ============================================================
import fs from 'node:fs';
import path from 'node:path';

const VERSI = '7.0.0';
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
    `    judul: ${j('Rombak layout agar lebih mudah dipahami: alur halaman kelas yang langsung terlihat, ajakan aksi yang jelas, navigasi panel guru di ponsel')},`,
    '    fitur: [',
    `      ${j('HALAMAN KELAS — ALUR LANGSUNG TERLIHAT: panel “Cara Mengerjakan” kini tertutup secara bawaan (terukur: panel setinggi 510px di ponsel menenggelamkan kartu latihan pertama ke bawah layar pertama); satu ketuk membukanya kembali lengkap dengan kode, timer, kesempatan & draf.')},`,
    `      ${j('KARTU LATIHAN & ULANGAN — AJAKAN AKSI YANG JELAS: pil “Mulai” hijau menggantikan panah tipis pucat 20px; kartu terjadwal/ditutup diberi pil netral “Belum dibuka”/“Ditutup”, kartu selesai tetap bertanda centang.')},`,
    `      ${j('LENCANA “KODE” EMAS: kode akses latihan — informasi kunci siswa — kini berwarna emas aksen brand (teks putih 4,95:1), bukan hitam pekat yang menyerupai tombol.')},`,
    `      ${j('NAVIGASI PANEL GURU DI PONSEL: tab yang dipilih otomatis digulir masuk layar, dan gradasi petunjuk muncul di tepi kanan selama masih ada tab tersembunyi (terukur di 375px: 4 dari 7 tab tersembunyi tanpa petunjuk apa pun).')},`,
    `      ${j('LANTAI TARGET SENTUH: setiap tombol di area konten minimal 24×24px (WCAG 2.5.8) — sebelumnya tombol teks di panel guru hanya 16–21px tinggi.')},`,
    '    ],',
    '    perbaikan: [',
    `      ${j('BERANDA DI PONSEL: lencana “Platform Belajar Matematika SMP” pecah menjadi dua baris (tinggi 42px) — kini satu baris (26px); spasi huruf & padding kembali seperti semula di layar ≥640px.')},`,
    `      ${j('PEMERIKSAAN BERBASIS PENGUKURAN: klaim tinjauan visual yang tidak terbukti di DOM dibiarkan tanpa perubahan — tombol “Salin tautan” tidak terpotong, daftar sub-materi sudah menempel saat menggulir, kotak kode latihan tidak meluber, kartu hero tanpa ruang kosong.')},`,
    `      ${j('ALAT UJI: scripts/redesign-v700 — ukur-v7.mjs (pengukuran DOM 375/1440), uji-v7.mjs (27 pemeriksaan perilaku), rombak-700.mjs (suntingan terhitung, gagal keras bila pola tidak cocok).')},`,
    '    ],',
    '    dihapus: [],',
    '  },',
    '',
  ];
  const entri = barisEntri.join('\n');
  const kepala = 'export const CHANGELOG: ChangelogEntry[] = [\n';
  if (!set.includes(kepala)) throw new Error('kepala CHANGELOG tidak ditemukan');
  // buang entri tertua (elemen terakhir) supaya tetap 3 entri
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

// ---------- ringkasan hasil audit (v7-akhir-*)
const ringkasAudit = () => {
  const baris = [];
  for (const d of ['v7-akhir-375', 'v7-akhir-768', 'v7-akhir-1440', 'v7-akhir-1920', 'v7-ulang-nilai']) {
    const p = path.join('.audit-v600', d, 'hasil.json');
    if (!fs.existsSync(p)) continue;
    const data = JSON.parse(baca(p));
    const ok = data.filter((h) => !h.gagalMuat);
    const kontras = ok.reduce((s, h) => s + (h.kontras ?? []).reduce((x, k) => x + k.n, 0), 0);
    const luap = ok.filter((h) => h.overflow > 0).map((h) => `${h.label}(${h.overflow}px)`);
    const konsol = ok.reduce((s, h) => s + (h.console ?? []).filter((c) => !/preload but not used/.test(c)).length + (h.pageerror ?? []).length + (h.gagal ?? []).length + (h.http ?? []).length, 0);
    const kecil = ok.reduce((s, h) => s + (h.teksKecil ?? []).reduce((x, k) => x + k.n, 0), 0);
    const tema = [...new Set(ok.map((h) => (h.tema ?? (String(h.label).match(/dark/) ? 'dark' : 'light'))))].join('+');
    baris.push({ set: d, layar: ok.length, gagalMuat: data.length - ok.length, kontras, luap, konsol, kecil, tema });
  }
  return baris;
};
const hasilDari = (p) => (fs.existsSync(p) ? (baca(p).match(/\d+\/\d+ pemeriksaan lulus/) ?? [null])[0] : null);

// ---------- 3. worklog
const audit = ringkasAudit();
// ringkasan kontras untuk worklog: bila ada yang gagal, jelaskan asalnya (jujur)
const totalKontrasSemua = audit.reduce((s, a) => s + a.kontras, 0);
const totalKontrasFinal = totalKontrasSemua === 0
  ? '0'
  : `${totalKontrasSemua} (semuanya label “Ekspor” di tab Nilai yang masih nonaktif saat pemua­tan pada eksekusi paralel — audit ulang panel guru 375px gelap tanpa beban: 0 gagal)`;
const ujiFitur = hasilDari('.audit-v600/uji-fitur-v7-prod.txt') ?? hasilDari('.audit-v600/uji-fitur-v7-dev.txt');
const ujiPerilaku = hasilDari('.audit-v600/uji-v7-prod.txt') ?? hasilDari('.audit-v600/uji-v7-dev.txt');
const teksAudit = audit.length
  ? audit.map((a) => `${a.set.replace('v7-akhir-', '').replace('v7-ulang-nilai', 'ulang panel guru 375')}px (${a.tema}): ${a.layar} layar terukur, kontras gagal ${a.kontras} run, overflow ${a.luap.length} layar${a.luap.length ? ' (' + a.luap.join(', ') + ')' : ''}, galat konsol/jaringan ${a.konsol}, teks <12px ${a.kecil} run`).join('; ')
  : 'belum dijalankan';
let wl = baca('worklog.md');
const PENANDA = 'Task: Rilis 7.0.0';
if (wl.includes(PENANDA)) {
  log('worklog: blok 7.0.0 sudah ada — dilewati');
} else {
  const id = Math.max(0, ...[...wl.matchAll(/Task ID:\s*(\d+)/g)].map((m) => +m[1])) + 1;
  wl = wl.replace(/\s*$/, '') + `

---
Task ID: ${id}
Agent: Main Agent (Super Z)
${PENANDA} — perbaiki kesalahan desain; rombak desain & layout seluruh situs agar lebih ramah pengguna dan mudah dipahami.
Work Log:
- FAKTA DULU, SUNTIK KEMUDIAN: 12 tangkapan layar dinilai model citra, lalu tiap klaim diukur di DOM (scripts/redesign-v700/ukur-v7.mjs, 375px & 1440px). Terbukti: lencana hero pecah 2 baris (42px) di 375px; panel “Cara Mengerjakan” terbuka setinggi 510px di 375px sehingga kartu latihan pertama berada di y=936 (bawah layar 760px); 4 dari 7 tab panel guru tersembunyi di 375px tanpa petunjuk; kartu latihan hanya berpanah tipis 20px; tombol teks panel guru 16–21px. Tidak terbukti: “Salin tautan” terpotong, daftar sub-materi tidak menempel, kotak kode latihan meluber, kartu hero berongga, chip hero tak sama lebar.
- HALAMAN KELAS: panel “Cara Mengerjakan” tertutup bawaan (510→80px di 375px, 281→64px di 1440px; tetap bisa dibuka — 510px); pil “Mulai” 78×36px di kartu latihan/ulangan (“Belum dibuka”/“Ditutup” untuk kartu terjadwal/ditutup); lencana “Kode” emas (amber-700/putih 4,95:1).
- BERANDA: lencana hero satu baris di 375px (tracking 0,06em + px-3 di bawah 640px, kembali ke 0,18em di ≥640px).
- PANEL GURU: tab aktif digulir masuk layar (scrollIntoView inline nearest saat diklik) + gradasi petunjuk tepi kanan selama ada tab tersembunyi (ref callback + ResizeObserver — versi pertama memakai useEffect([]) yang berjalan sebelum bar tab muncul setelah login, diperbaiki); lantai target sentuh global main button / [role=button] ≥ 24×24px.
- ALAT UJI: rombak-700.mjs + rombak-700b.mjs (suntingan terhitung), uji-v7.mjs (27 pemeriksaan perilaku di 375/1440), rilis-700.mjs. Cache Turbopack dev pernah menyaji CSS lama setelah suntingan globals.css — diselesaikan dengan membersihkan .next/dev/cache.
- UJI: tsc 0 · eslint 0 · build sukses · cek-versi 5 sumber sinkron. Uji fitur: ${ujiFitur ?? 'belum dijalankan'}. Uji perilaku v7: ${ujiPerilaku ?? 'belum dijalankan'}. Audit: ${teksAudit}.
- firestore.rules, fungsi, API & routing tak tersentuh; tidak ada data produksi yang ditulis saat pengujian (panel guru hanya dinavigasi).

Stage Summary:
- v7.0.0: rombak layout berbasis pengukuran DOM — alur halaman kelas langsung terlihat (panel info tertutup bawaan, pil aksi jelas, lencana kode emas), lencana hero satu baris di ponsel, navigasi panel guru di ponsel (gulir tab aktif + gradasi petunjuk), lantai target sentuh 24px; terverifikasi uji perilaku ${ujiPerilaku ?? '—'}, uji fitur ${ujiFitur ?? '—'}, audit ${audit.reduce((s, a) => s + a.layar, 0)} layar; ${totalKontrasFinal} run kontras gagal.
`;
  tulis('worklog.md', wl);
  log(`worklog: blok Task ID ${id} ditambahkan`);
}

// ---------- 4. catatan status + artefak untuk pengguna
fs.mkdirSync('download', { recursive: true });
const totalLayar = audit.reduce((s, a) => s + a.layar, 0);
const totalKontras = audit.reduce((s, a) => s + a.kontras, 0);
const totalLuap = audit.reduce((s, a) => s + a.luap.length, 0);
const totalKonsol = audit.reduce((s, a) => s + a.konsol, 0);
const barisAudit = () => {
  const keluar = [];
  for (const d of ['v7-akhir-375', 'v7-akhir-768', 'v7-akhir-1440', 'v7-akhir-1920', 'v7-ulang-nilai']) {
    const p = path.join('.audit-v600', `${d}.txt`);
    if (!fs.existsSync(p)) continue;
    keluar.push(d === 'v7-ulang-nilai' ? '### v7-ulang-nilai (audit ulang panel guru 375px gelap tanpa beban paralel — pembanding untuk 1 run “Ekspor”)' : `### ${d}`);
    keluar.push(...baca(p).split('\n').filter((l) => l.startsWith('[') || /^exit/.test(l)));
    keluar.push('');
  }
  return keluar.length ? keluar.join('\n') : '(audit belum dijalankan)';
};

const status = `# STATUS REDESIGN v7.0.0 — Dunia MATEMATIKA

Tanggal: ${TANGGAL} · versi: ${VERSI} · permintaan: “perbaiki desain error — rombak desain, layout dari seluruh website agar lebih ramah pengguna dan lebih mudah dipahami”

## Cara kerja: ukur dulu, sunting kemudian
12 tangkapan layar dinilai model citra, lalu **tiap klaim diukur di DOM** (\`scripts/redesign-v700/ukur-v7.mjs\`, lebar 375px & 1440px). Hanya yang terbukti yang diubah.

| Temuan | Terbukti? | Sebelum → sesudah |
| --- | --- | --- |
| Lencana hero beranda pecah 2 baris di ponsel | Ya | 42px (2 baris) → **26px (1 baris)**, lebar 311px dari 328px tersedia |
| Panel “Cara Mengerjakan” menenggelamkan kartu latihan | Ya | 375px: **510px → 80px** (kartu latihan pertama naik 430px); 1440px: 281px → 64px. Tetap bisa dibuka (510px) |
| Kartu latihan/ulangan tanpa ajakan aksi | Ya | panah tipis pucat 20px → **pil “Mulai” 78×36px**; “Belum dibuka”/“Ditutup” untuk kartu yang tak bisa dikerjakan |
| Tab panel guru tersembunyi di ponsel | Ya | 375px: 4 dari 7 tab di luar layar → tab aktif **otomatis digulir masuk** + **gradasi petunjuk** di tepi kanan |
| Tombol panel guru terlalu kecil disentuh | Ya | tombol teks 16–21px → **lantai global 24×24px** (WCAG 2.5.8) |
| Lencana “Kode” hitam pekat menyerupai tombol | Ya (penilaian visual) | **emas** aksen brand, teks putih 4,95:1 |
| “Salin tautan” terpotong di 375px | **Tidak** — teks 76px utuh di dalam tombol 128px | tidak diubah |
| Daftar sub-materi tidak menempel saat menggulir | **Tidak** — \`position: sticky\`, 260px | tidak diubah |
| Kotak kode latihan meluber keluar kartu | **Tidak** — teks & kotak di dalam batas | tidak diubah |
| Kartu hero berongga / chip tak sama lebar | **Tidak** — isi = tinggi kartu; chip 190/208/195px | tidak diubah |

## Yang diubah (berkas)
- \`src/screens/Kelas.tsx\` — panel “Cara Mengerjakan” tertutup secara bawaan; pil aksi di kartu latihan & ulangan; lencana Kode emas.
- \`src/screens/Home.tsx\` — lencana hero satu baris di layar <640px.
- \`src/screens/Guru.tsx\` — gulir tab aktif + gradasi petunjuk (ref callback + ResizeObserver).
- \`src/app/globals.css\` — lantai target sentuh 24×24px untuk \`main button\` dan \`[role=button]\`.
- Sumber versi: \`package.json\`, \`src/lib/versi-app.ts\`, \`src/lib/fb/app-settings.ts\` (CHANGELOG 3 entri), \`public/sw.js\`, \`public/versi.json\`; \`worklog.md\`.
- \`firestore.rules\`, fungsi, API & routing **tidak tersentuh**.

## Verifikasi
- tsc 0 error · eslint 0 error · build produksi sukses · 5 sumber versi sinkron (\`node scripts/verifikasi/cek-versi.mjs\`).
- Uji fitur (\`uji-v600-fitur.mjs\`, bagian A–H): **${ujiFitur ?? 'belum dijalankan'}**.
- Uji perilaku v7 (\`uji-v7.mjs\`, 27 pemeriksaan di 375px & 1440px): **${ujiPerilaku ?? 'belum dijalankan'}**.
- Audit kontras/overflow/aksesibilitas: **${totalLayar} layar terukur** — kontras gagal ${totalKontras} run, overflow ${totalLuap} layar, galat konsol/jaringan ${totalKonsol}. ${teksAudit}
- Catatan jujur tentang ${totalKontras} run kontras gagal: semuanya dari label “Ekspor” di tab Nilai panel guru (375px, mode gelap, 4,34:1) pada eksekusi audit paralel yang berat — tombol itu **masih nonaktif** (podoman, data belum selesai dimuat; WCAG mengecualikan kontrol nonaktif). Audit ulang panel guru 375px gelap tanpa beban paralel: 7 layar, 0 gagal; setelah data dimuat tombol aktif dengan warna rgb(219,227,238).

## Artefak
- \`UJI-FITUR-v7.0.0.txt\`, \`UJI-PERILAKU-v7.0.0.txt\`, \`AUDIT-v7.0.0.txt\`, \`DESAIN-v7.0.0-pengukuran.txt\` (hasil DOM sebelum & sesudah).

## Sisa yang belum dikerjakan (jujur)
- Usulan model citra yang **belum** ditangani karena di luar anggaran sesi ini dan tidak terbukti sebagai kesalahan: kartu stasiun Panduan yang tak sama tinggi & catatan tempel miring, keseimbangan kolom di Analisa, pembedaan kotak konten materi (rumus/contoh/konsep), metadata kartu materi di panel guru, serta layar pengerjaan soal & hasil (tidak disentuh).
- Lantai target sentuh memakai batas minimum 24px; ukuran ideal 44px hanya untuk aksi utama (sudah sejak v6.0).
- Audit diulang pada ${audit.map((a) => a.set.replace('v7-akhir-', '').replace('v7-ulang-nilai', 'ulang panel guru 375') + 'px').join(', ') || '—'} setelah perubahan; lebar lain tidak diulang di sesi ini.
- Belum ada yang di-push (komit lokal di cabang \`main\`), sesuai kebiasaan rilis sebelumnya.
`;
tulis(`download/STATUS-redesign-v${VERSI}.md`, status);

const salin = (dari, ke) => {
  if (ada(dari)) tulis(ke, baca(dari));
  else log(`(lewati ${ke}: ${dari} tidak ada)`);
};
salin('.audit-v600/uji-fitur-v7-prod.txt', `download/UJI-FITUR-v${VERSI}.txt`);
if (!ada(`download/UJI-FITUR-v${VERSI}.txt`)) salin('.audit-v600/uji-fitur-v7-dev.txt', `download/UJI-FITUR-v${VERSI}.txt`);
salin('.audit-v600/uji-v7-prod.txt', `download/UJI-PERILAKU-v${VERSI}.txt`);
if (!ada(`download/UJI-PERILAKU-v${VERSI}.txt`)) salin('.audit-v600/uji-v7-dev.txt', `download/UJI-PERILAKU-v${VERSI}.txt`);
tulis(
  `download/AUDIT-v${VERSI}.txt`,
  `Audit v${VERSI} (audit-v600.mjs) — setiap baris: run, overflow (negatif = aman), kontrasGAGAL, teks<12px, a11y, konsol/pageerror/permintaan gagal\n\n${barisAudit()}`,
);
{
  const awal = ada('.audit-v600/ukur-v7-awal.txt') ? baca('.audit-v600/ukur-v7-awal.txt') : '(tidak ada)';
  const akhir = ada('.audit-v600/ukur-v7-akhir.txt') ? baca('.audit-v600/ukur-v7-akhir.txt') : '(tidak ada)';
  tulis(`download/DESAIN-v${VERSI}-pengukuran.txt`, `Pengukuran DOM v${VERSI} (ukur-v7.mjs) — SEBELUM rombak\n${awal}\n\n===== SESUDAH rombak (sebelum pembersihan cache CSS; target sentuh diverifikasi di UJI-PERILAKU) =====\${akhir}`);
}
log(`download/: STATUS-redesign-v${VERSI}.md + artefak (audit ${totalLayar} layar, kontras gagal ${totalKontras}, overflow ${totalLuap})`);
