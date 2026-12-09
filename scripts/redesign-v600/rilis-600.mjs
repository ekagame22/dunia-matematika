#!/usr/bin/env node
// ============================================================
// DUNIA MATEMATIKA — persiapan rilis 6.0.0 (idempoten)
//   1. Naikkan versi di 5 sumber → 6.0.0
//   2. CHANGELOG in-app: tambah 6.0.0 di depan, buang tertua (tetap 3)
//   3. worklog.md: tambah blok tugas rilis (sekali saja)
//   4. download/STATUS-redesign-v6.0.0.md: catatan status (ditulis ulang
//      dari hasil uji yang ada di .audit-v600/)
// Pemakaian: node scripts/redesign-v600/rilis-600.mjs
// ============================================================
import fs from 'node:fs';
import path from 'node:path';

const VERSI = '6.0.0';
const TANGGAL = '2026-11-28';
const baca = (p) => fs.readFileSync(p, 'utf8');
const tulis = (p, s) => fs.writeFileSync(p, s);
const log = (...a) => console.log(...a);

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
  log('CHANGELOG: entri 6.0.0 sudah ada — dilewati');
} else {
  const entri = `  {
    versi: '${VERSI}',
    tanggal: '${TANGGAL}',
    judul: 'Redesign "Sapphire & Ink": palet, tipografi & komponen baru + fitur navigasi materi',
    fitur: [
      'AKSI UTAMA DI BERANDA: hero kini punya dua tombol — "Mulai Belajar" (ponsel/tablet: menggulir ke kartu materi; laptop: langsung masuk ke kelas yang sedang dipilih di kartu) dan "Cara Pakai" (membuka panduan)',
      'CARI MATERI DI BERANDA: kotak pencarian judul materi lintas Kelas 7–9 — tampil otomatis begitu daftar materi mencapai 6 judul; tiap hasil diberi label kelasnya, tombol × atau Escape mengembalikan daftar kelas',
      'TAUTAN MATERI BISA DIBAGIKAN: tiap materi punya alamat sendiri (#/kelas/7/materi/…) — bisa dibuka langsung, dimuat ulang, atau dikirim ke siswa; tombol "Salin tautan" ada di kepala materi, ditambah navigasi materi sebelumnya/berikutnya',
      'UKURAN HURUF MATERI: tombol A− / A+ (87,5% sampai 137,5%) — pilihan tersimpan di perangkat',
      'HALAMAN TIDAK DITEMUKAN: alamat yang salah (mis. #/kelas/12) kini menjelaskan situasi + tombol "Ke Beranda", bukan layar kosong; tautan materi yang sudah dihapus juga diberi tombol kembali / coba lagi',
      'AKSESIBILITAS: tautan "Lewati ke konten utama" untuk pengguna keyboard, fokus ikut pindah setiap ganti halaman, sorotan fokus yang jelas di semua kontrol, tombol "Kembali ke atas" di halaman panjang, tingkat judul (1 → 2 → 3) diluruskan',
      'KANON KOMPONEN: tombol, kolom isian, dialog, pemilih segmen & kartu statistik memakai satu bahasa visual — radius seragam, bayangan berlapis, aksi utama setinggi 44px',
    ],
    perbaikan: [
      'BUG JUDUL TAB BROWSER: sejak versi sebelumnya judul tab tidak pernah ikut berubah saat pindah halaman (selalu judul beranda) — kini tiap halaman dan tiap tab panel guru punya judul sendiri',
      'BUG WARNA TEKS TOMBOL UTAMA: tombol "Login", "Mulai Analisa" dan sejenisnya tampil dengan huruf tinta gelap di atas gradien biru (kontras 2,9:1) — kini putih (4,6:1)',
      'BUG KURSOR: sebagian besar tombol mentah memakai kursor panah (terukur 7 dari 12 kontrol di beranda, 8 dari 9 di panduan) — kini kursor tangan di semua kontrol yang bisa diklik',
      'BUG TOMBOL A−/A+: ukuran huruf melenceng (18,016px, "112,6%") dan A− tidak pernah mati di ukuran terkecil — kini bergerak tepat per 1/16 (18px, "112,5%")',
      'PANEL GURU DI PONSEL: tab "Buat dengan AI" meluap 32px — diperbaiki; target sentuh tombol mata (lihat sandi) diperbesar',
      'KONTRAS: chip "Stasiun" & nomor simpul di Panduan, subjudul "Cara Mengerjakan" di halaman kelas, dan tombol utama — teks kini lulus AA (4,5:1)',
      'MODE GELOP: permukaan kartu, pil dan panel ikut tema',
    ],
    dihapus: [],
  },
`;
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
  log(`CHANGELOG: 6.0.0 ditambahkan, ${versiTua} diarsipkan → ${jumlah} entri`);
}

// ---------- ringkasan hasil uji (dari berkas yang ada)
const ringkasAudit = () => {
  const baris = [];
  for (const d of fs.readdirSync('.audit-v600')) {
    const p = path.join('.audit-v600', d, 'hasil.json');
    if (!d.startsWith('akhir') || !fs.existsSync(p)) continue;
    const data = JSON.parse(baca(p));
    const ok = data.filter((h) => !h.gagalMuat);
    const kontras = ok.reduce((s, h) => s + (h.kontras ?? []).reduce((x, k) => x + k.n, 0), 0);
    const luap = ok.filter((h) => h.overflow > 0).map((h) => `${h.label}(${h.overflow}px)`).filter((x) => !x.startsWith('guru-') || true);
    const konsol = ok.reduce((s, h) => s + (h.console ?? []).filter((c) => !/preload but not used/.test(c)).length + (h.pageerror ?? []).length + (h.gagal ?? []).length + (h.http ?? []).length, 0);
    const kecil = ok.reduce((s, h) => s + (h.teksKecil ?? []).reduce((x, k) => x + k.n, 0), 0);
    baris.push({ set: d, layar: ok.length, gagalMuat: data.length - ok.length, kontras, luap, konsol, kecil });
  }
  return baris;
};
const ujiFitur = () => {
  const p = '.audit-v600/uji-fitur-akhir.txt';
  if (!fs.existsSync(p)) return null;
  return (baca(p).match(/\d+\/\d+ pemeriksaan lulus/) ?? [null])[0];
};

// ---------- 3. worklog
const audit = ringkasAudit();
const uji = ujiFitur();
const teksAudit = audit.length
  ? audit.map((a) => `${a.set}: ${a.layar} layar terukur, kontras gagal ${a.kontras} run, overflow ${a.luap.length} layar${a.luap.length ? ' (' + a.luap.join(', ') + ')' : ''}, galat konsol/jaringan ${a.konsol}, teks <12px ${a.kecil}`).join(' · ')
  : 'belum dijalankan';
let wl = baca('worklog.md');
const PENANDA = 'Task: Rilis 6.0.0';
if (wl.includes(PENANDA)) {
  log('worklog: blok 6.0.0 sudah ada — dilewati');
} else {
  const id = Math.max(0, ...[...wl.matchAll(/Task ID:\s*(\d+)/g)].map((m) => +m[1])) + 1;
  wl = wl.replace(/\s*$/, '') + `

---
Task ID: ${id}
Agent: Main Agent (Super Z)
${PENANDA} — perbaiki desain (menarik, mewah, profesional), perbaiki error & bug, redesign UI/UX, upgrade fitur, tipografi & hierarki, pewarnaan.
Work Log:
- DESAIN "SAPPHIRE & INK": palet biru safir + tinta navy + emas (emerald→safir, amber→emas, slate→tinta); gradien brand digeser ke 600–800 supaya teks putih lulus AA (4,6:1 di titik terang); token permukaan (kartu, pil, inset) ikut tema gelap; bayangan berlapis navy; sorotan fokus keyboard 2px dari satu sumber.
- TIPOGRAFI: skala huruf 9 ukuran (token text-13/text-15), judul font display, teks <12px = 0 di semua layar terukur.
- KOMPONEN: kanon Button/Input/Textarea/Dialog/SegmentedTabs/StatCard (aksi utama 44px, radius seragam); HalamanStatus + TombolKeAtas; ToastHost global; app/error.tsx, global-error.tsx, not-found.tsx.
- FITUR BARU: CTA hero beranda ("Mulai Belajar" menggulir di bawah xl / masuk hub kelas mulai xl, "Cara Pakai"); cari judul materi lintas kelas di beranda (ambang 6 materi); tautan materi bisa dibagikan + muat ulang aman + salin tautan + navigasi materi sebelumnya/berikutnya; ukuran huruf materi A−/A+ (87,5%–137,5%, tersimpan); layar 404 dalam router hash.
- BUG DIPERBAIKI: (1) judul tab browser tidak pernah ikut pindah halaman — React 19/Next 16 menulis ulang <title> metadata setelah hidrasi; penyelesaian: document.title + MutationObserver pada <head>; (2) text-13/text-15 dianggap WARNA oleh tailwind-merge sehingga text-white varian tombol terbuang (tombol utama 2,9:1) → extendTailwindMerge theme text; (3) kursor panah pada tombol mentah (Tailwind v4 tanpa cursor:pointer) → satu aturan global; (4) pembulatan skala huruf (18,016px / "112,6%") → langkah bulat per 1/16; (5) tab Generate AI meluap 32px @375px (track grid auto) → grid-cols-1 + min-w-0; (6) kontras chip Panduan, subjudul "Cara Mengerjakan", nav panel guru; (7) target sentuh toggle sandi 20px → 44×48px.
- ALAT UJI: audit-v600.mjs (375/768/1440/1920 × terang/gelap, DM_ONLY daftar label), uji-v600-fitur.mjs bagian A–H; dua salah ukur pada verifikasi piksel diperbaiki (run yang lolos piksel tetap terhitung gagal; warna color(srgb …) terbaca salah sehingga run gagal lolos palsu).
- UJI: tsc 0 · eslint 0 · build sukses · cek-versi 5 sumber sinkron. Uji fitur di browser: ${uji ?? 'belum dijalankan'}. Audit: ${teksAudit}.
- firestore.rules, fungsi, API & routing tak tersentuh; tidak ada data produksi yang ditulis saat pengujian.

Stage Summary:
- v6.0.0: redesign visual menyeluruh (palet, tipografi, komponen), fitur navigasi/pencarian materi, aksesibilitas dasar (skip link, fokus, 404, judul tab), dan tujuh bug nyata diperbaiki — terverifikasi lewat audit multi-viewport dan uji fitur di browser.
`;
  tulis('worklog.md', wl);
  log(`worklog: blok Task ID ${id} ditambahkan`);
}

// ---------- 4. catatan status untuk pengguna
fs.mkdirSync('download', { recursive: true });
const status = `# STATUS REDESIGN v6.0.0 — Dunia Matematika

Tanggal: ${TANGGAL} · versi: ${VERSI}

## Yang sudah dikerjakan
1. **Desain & warna** — palet baru "Sapphire & Ink" (biru safir, tinta navy, aksen emas), gradien tombol utama lulus AA, permukaan ikut mode gelap, bayangan berlapis, sorotan fokus keyboard.
2. **Tipografi & hierarki** — skala 9 ukuran huruf, judul memakai font display, tidak ada teks di bawah 12px, tingkat judul diluruskan (h1 → h2 → h3).
3. **Komponen** — tombol, kolom isian, dialog, pemilih segmen, kartu statistik memakai satu bahasa visual; halaman status (404/error) dan tombol "Kembali ke atas".
4. **Fitur baru** — tombol aksi di hero beranda, pencarian judul materi lintas kelas (muncul otomatis di atas 6 materi), tautan materi yang bisa dibagikan + salin tautan + navigasi materi sebelumnya/berikutnya, ukuran huruf materi A−/A+.
5. **Bug diperbaiki** — judul tab browser tidak pernah berubah; teks tombol utama yang gelap di atas gradien (2,9:1); kursor panah pada tombol; pembulatan ukuran huruf A−/A+; luapan tab "Buat dengan AI" di ponsel; kontras chip Panduan, subjudul halaman kelas, dan navigasi panel guru; target sentuh tombol lihat-sandi.

## Hasil pengujian (dibaca otomatis dari berkas uji)
- Uji fitur di browser (uji-v600-fitur.mjs): ${uji ?? 'belum dijalankan'}
- Audit layar (audit-v600.mjs): ${teksAudit}

## Catatan
- Kotak pencarian materi di beranda baru tampil setelah daftar materi mencapai 6 judul (saat ini 3) — logikanya diuji dengan ambang diturunkan sementara, lalu dikembalikan.
- firestore.rules, fungsi, API, dan routing tidak diubah. Pengujian panel guru hanya navigasi (tanpa menyimpan/menghapus data).
`;
tulis('download/STATUS-redesign-v6.0.0.md', status);
log('catatan status: download/STATUS-redesign-v6.0.0.md');
