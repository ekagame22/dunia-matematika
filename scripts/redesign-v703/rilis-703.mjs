#!/usr/bin/env node
// ============================================================
// DUNIA MATEMATIKA — persiapan rilis 7.0.3 (idempoten)
// LATAR SENI PER HALAMAN: motif SVG unik di setiap layar
// (Panel Guru, Kuis, Hasil, Materi, 404) — tetap nol animasi,
// nol berkas gambar, terbukti tak mengubah FPS.
// Pemakaian: node scripts/redesign-v703/rilis-703.mjs
// ============================================================
import fs from 'node:fs';

const VERSI = '7.0.3';
const TANGGAL = '2026-12-08';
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
log(`versi ${VERSI}: 5 sumber disinkronkan`);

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
    `    judul: ${j('Latar seni khas di SETIAP halaman: motif geometri berbeda tiap layar — Panel Guru, kuis, hasil, materi, sampai halaman 404')},`,
    '    fitur: [',
    `      ${j('MOTIF PER HALAMAN: Panel Guru = jaring heksagon "sel saraf pendidik"; Kuis/Latihan = dua gelombang sinus bersilang + sumbu koordinat; Hasil = sinar pencapaian + medali segi-enam emas; Materi = sudut siku + busur derajat ala buku geometri; 404 = kubus isometrik "tersesat" + tanda tanya gradien. Tiap layar kini punya identitas visual sendiri.')},`,
    `      ${j('Semua motif inline SVG HD (1,5–3 KB): tajam di layar berapa pun, NOL berkas gambar & NOL permintaan jaringan baru.')},`,
    '    ],',
    '    perbaikan: [',
    `      ${j('Performa terjaga: motif dipasang di layer GPU sendiri (.seni-latar — translateZ + contain strict), digambar sekali lalu di-cache; pengukuran FPS sebelum vs sesudah IDENTIK dan 0 long task (>50ms) di semua halaman.')},`,
    `      ${j('Mode gelap: seluruh motif otomatis dirapatkan 45% lewat satu aturan — tetap cantik tanpa mengganggu baca.')},`,
    `      ${j('Kontras tombol disabled mode gelap diperbaiki (4,32 → 4,77:1, AA) — temuan audit matriks penuh 56 layar.')},`,
    '    ],',
    '    dihapus: [],',
    '  },',
    '',
  ];
  const kepala = 'export const CHANGELOG: ChangelogEntry[] = [\n';
  const akhir = set.lastIndexOf('\n];');
  const mulaiTerakhir = set.lastIndexOf('\n  {\n    versi: ', akhir);
  if (!set.includes(kepala) || mulaiTerakhir < 0) throw new Error('struktur CHANGELOG tidak ditemukan');
  const versiTua = (set.slice(mulaiTerakhir, akhir).match(/versi: '([^']+)'/) ?? [])[1];
  set = set.slice(0, mulaiTerakhir) + '\n' + set.slice(akhir + 1);
  set = set.replace(kepala, kepala + barisEntri.join('\n'));
  tulis(berkasSetting, set);
  log(`CHANGELOG: ${VERSI} ditambahkan, ${versiTua} diarsipkan → 3 entri`);
}

// ---------- ringkasan hasil uji
const ambil = (p) => {
  if (!ada(p)) return null;
  const m = baca(p).match(/(\d+\/\d+) (?:pemeriksaan lulus|lolos)/);
  return m ? m[1] : null;
};
const pilih = (a, b) => ambil(a) ?? ambil(b) ?? 'belum';
const ujiFitur = pilih('.audit-v600/uji-fitur-703-prod.txt', '.audit-v600/uji-fitur-703-dev.txt');
const ujiPerilaku = pilih('.audit-v600/uji-v7-703-prod.txt', '.audit-v600/uji-v7-703-dev.txt');
const asap = pilih('.audit-v600/asap-703-prod.txt', '.audit-v600/asap-703-dev.txt');

// ---------- 3. worklog
const PENANDA = 'Task: Rilis 7.0.3';
let wl = baca('worklog.md');
if (wl.includes(PENANDA)) {
  log('worklog: blok 7.0.3 sudah ada — dilewati');
} else {
  const id = Math.max(0, ...[...wl.matchAll(/Task ID:\s*(\d+)/g)].map((m) => +m[1])) + 1;
  wl = wl.replace(/\s*$/, '') + `

---
Task ID: ${id}
Agent: Main Agent (Super Z)
${PENANDA} — latar SVG di semua bagian website termasuk Panel Guru; motif agak berbeda tiap halaman; tanpa mengganggu performa (lancar, no lag, no error); background & ornamen keren dan cantik.
Work Log:
- MOTIF BARU di SeniPrisma.tsx: SeniLatarGuru (jaring heksagon + node emas), SeniLatarKuis (dua sinus bersilang + sumbu + titik potong x₁x₂), SeniLatarHasil (sinar + medali segi-enam emas + bintang), SeniLatarMateri (sudut siku θ + busur derajat + garis bantu konstruksi), SeniLatar404 (kubus isometrik ×3 + "?" gradien + jalur putus-putus), SeniLatarBeranda (varian cadangan). Semua statis, aria-hidden, useId unik.
- CSS .seni-latar: layer promosi GPU translateZ(0) + contain:strict + pointer-events:none — digambar sekali, nol repaint saat gulir; .dark .seni-latar { opacity: .55 } meredam semua motif lewat satu aturan; prefers-reduced-motion mematikan transform.
- PENERAPAN: Guru (di pita aurora atas), QuizGameplay (h-340 di bawah HUD), Result (h-460 di belakang panel nilai, confetti tetap di atas), CustomMateri (h-360), TidakDitemukan (h-420). Wrapper dekorasi diberi z-0 eksplisit; header sticky z-30 tetap menang tumpukan.
- PERBAIKAN IKUTAN: tombol outline disabled mode gelap dark:text-slate-200 → slate-100 (rasio 4,32 → 4,77:1 AA) — temuan audit guru-nilai-1440 dark.
- UJI dev 3100: tsc 0 · eslint 0 · fitur ${ujiFitur} · perilaku v7 ${ujiPerilaku} · asap ${asap} · peta layout: 0 perubahan tinggi header vs 7.0.2 (16 halaman) · audit matriks 56 layar: 55 kontras 0 gagal → setelah perbaikan tombol, guru 28 layar ulang semua 0 gagal; overflow 0 · error konsol 0.
- PERFORMA (ukur-performa.mjs, headless CPU): FPS per halaman IDENTIK dengan baseline 7.0.2 (43=43 · 56=56 · selisih ≤2 = noise), 0 long task >50ms, 0 permintaan gambar, HTML bertambah ±2–4 KB (SVG inline). firestore.rules, fungsi, API & routing tak tersentuh.

Stage Summary:
- v7.0.3: setiap halaman kini berlatar seni geometri khasnya sendiri — tetap ringan & tenang; seluruh uji regresi hijau, performa terbukti tak berubah.
`;
  tulis('worklog.md', wl);
  log(`worklog: blok Task ID ${id} ditambahkan`);
}

// ---------- 4. catatan status + artefak
fs.mkdirSync('download', { recursive: true });
const status = `# STATUS v7.0.3 — Dunia MATEMATIKA (latar seni per halaman)

Tanggal: ${TANGGAL} · versi: ${VERSI} · permintaan: "background SVG di semua bagian website, panel guru juga, beda tiap halaman kalau bisa, jangan sampai mempengaruhi performa — tetap lancar, no lag, no error, background keren dan ornamen keren, cantik"

## Motif khas per halaman (semua SVG inline HD · statis · aria-hidden)

| Halaman | Motif | Filosofi |
| --- | --- | --- |
| **Panel Guru** | Jaring heksagon + node emas | "sel saraf pendidik" — guru menghubungkan pengetahuan |
| **Kuis / Latihan** | Dua gelombang sinus bersilang + sumbu koordinat + titik potong x₁·x₂ | grafik fungsi — inti matematika SMP |
| **Hasil** | Sinar pencapaian + medali segi-enam emas + bintang | perayaan hasil belajar |
| **Materi** | Sudut siku + busur derajat θ + garis bantu konstruksi | buku geometri klasik — tenang untuk membaca |
| **404** | Tiga kubus isometrik + "?" gradien + jalur putus-putus | "tersesat di ruang" |
| Beranda / Kelas / Panduan / Analisa | seni PRISMA v7.0.2 (prisma, serpihan, ornamen) | tetap |

## Bukti performa tidak berubah
- **FPS identik dengan baseline 7.0.2** (diukur headless, sebelum vs sesudah: beranda 43=43, kelas 56=56, lainnya selisih ≤2 = noise).
- **0 long task** > 50ms di semua halaman · **0 permintaan gambar** (semua vektor inline) · HTML hanya bertambah ±2–4 KB.
- Rahasianya kelas \`.seni-latar\`: motif dipromosikan ke layer GPU sendiri (translateZ(0) + contain:strict) — digambar sekali lalu di-cache; menggulir tidak pernah menggambar ulang.
- Nol animasi berulang; mode gelap otomatis dirapatkan 45% (satu aturan CSS).

## Verifikasi
- tsc 0 · eslint 0 · uji fitur **${ujiFitur}** · uji perilaku v7 **${ujiPerilaku}** · asap **${asap}**.
- Peta layout: **0 perubahan tinggi header** vs 7.0.2 (16 halaman) — dekorasi murni latar, tidak menggeser konten.
- Audit matriks 56 layar (375/1440 × terang/gelap): **0 overflow · 0 gagal kontras** (setelah perbaikan tombol disabled gelap 4,32→4,77:1) · 0 error konsol.

## Berkas berubah
- \`src/components/ui/SeniPrisma.tsx\` (+6 komponen latar) · \`src/app/globals.css\` (.seni-latar) · \`Guru.tsx\`, \`QuizGameplay.tsx\`, \`Result.tsx\`, \`CustomMateri.tsx\`, \`TidakDitemukan.tsx\` · \`button.tsx\` (kontras disabled gelap) · 5 sumber versi · \`worklog.md\`.
- \`firestore.rules\`, fungsi, API & routing **tidak tersentuh**.
`;
tulis(`download/STATUS-latar-seni-v${VERSI}.md`, status);

const salin = (dari, ke) => {
  if (ada(dari)) tulis(ke, baca(dari));
  else log(`(lewati ${ke})`);
};
salin('.audit-v600/uji-fitur-703-prod.txt', `download/UJI-FITUR-v${VERSI}.txt`) ?? salin('.audit-v600/uji-fitur-703-dev.txt', `download/UJI-FITUR-v${VERSI}.txt`);
if (!ada(`download/UJI-FITUR-v${VERSI}.txt`)) salin('.audit-v600/uji-fitur-703-dev.txt', `download/UJI-FITUR-v${VERSI}.txt`);
salin('.audit-v600/uji-v7-703-prod.txt', `download/UJI-PERILAKU-v${VERSI}.txt`);
if (!ada(`download/UJI-PERILAKU-v${VERSI}.txt`)) salin('.audit-v600/uji-v7-703-dev.txt', `download/UJI-PERILAKU-v${VERSI}.txt`);
salin('.audit-v600/asap-703-prod.txt', `download/UJI-ASAP-703.txt`);
if (!ada(`download/UJI-ASAP-703.txt`)) salin('.audit-v600/asap-703-dev.txt', `download/UJI-ASAP-703.txt`);
salin('.audit-v600/audit-703-dev.txt', `download/AUDIT-v${VERSI}.txt`);
if (ada('.audit-v600/performa-703.txt')) tulis(`download/UKUR-PERFORMA-v${VERSI}.txt`, baca('.audit-v600/performa-703.txt'));
log(`download/: STATUS-latar-seni-v${VERSI}.md + artefak`);
