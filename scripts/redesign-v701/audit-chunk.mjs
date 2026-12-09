// ============================================================
// DUNIA MATEMATIKA — peta isi bundel produksi (v7.0.1)
// Menjawab: chunk mana yang BERISI apa, dan chunk mana yang BENAR-BENAR
// dimuat saat halaman pertama dibuka (bukan sekadar ada di disk).
//   (1) setiap berkas JS di .next/standalone/.next/static: ukuran mentah &
//       gzip-9 + penanda isi (dari teks UI/identitas pustaka yang lolos minifikasi)
//   (2) di browser: JS mana yang dimuat untuk #/ , lalu tambahan untuk
//       #/kelas/7 dan #/panduan
// Pemakaian: node scripts/redesign-v701/audit-chunk.mjs --base http://localhost:3200
// ============================================================
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const args = process.argv.slice(2);
const opt = (n, d = null) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d);
const BASE = opt('base', 'http://localhost:3200');
const STATIC = opt('static', '.next/standalone/.next/static');
const KELUAR = opt('out', '.audit-v600/riset/chunk.json');

const PENANDA = [
  ['firebase', /firebaseapp|firestore|WebChannel|@firebase/],
  ['zod', /ZodError|_zod|invalid_type/],
  ['radix', /radix-ui|DismissableLayer|__dialog/],
  ['phosphor', /PhosphorIcon|IconContext/],
  ['jsonrepair', /jsonrepair/],
  ['ekspor-xlsx', /openxmlformats|eksporSoalXlsx|exportXlsx/],
  ['ekspor-pdf', /buildPdf|%PDF-/],
  ['analisa-butir', /daya pembeda|reliabilitas|KR-?20/i],
  ['guru-nilai', /Atur KKM|Ekspor Nilai/],
  ['guru-latihan', /kode akses|Kode akses harus/],
  ['guru-materi', /Materi Baru|Pratinjau materi/],
  ['guru-generate', /Generate AI|GenerateManager|generate/],
  ['guru-statistik', /Statistik|MonitoringManager/],
  ['guru-pengaturan', /Pengaturan|KKM default/],
  ['guru-shell', /Bagian panel guru|Keluar dari panel guru/],
  ['panduan', /Panduan|PANDUAN/],
  ['kuis', /BriefingScreen|StudentGate|jawaban benar/i],
  ['hasil', /LevelResult|Tuntas/],
  ['materi-kustom', /Daftar Sub-Materi|Salin tautan/],
  ['beranda', /Platform Belajar|Cari judul materi/],
  ['kelas', /Cara Mengerjakan|Belum ada ulangan/],
  ['next-runtime', /__next_f|__next_route|app-router|createFromFetch|next\/dist/],
  ['react-dom', /__CLIENT_INTERNALS_DO_NOT_USE|react-dom|scheduler/],
  ['materi-html', /materi-html|RUMUS PENTING/i],
];

const KB = (n) => Math.round((n / 1024) * 10) / 10;
const berkas = [];
const jalan = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) jalan(p);
    else if (e.name.endsWith('.js')) {
      const buf = fs.readFileSync(p);
      const teks = buf.toString('utf8');
      berkas.push({ nama: e.name, mentah: KB(buf.length), gzip: KB(zlib.gzipSync(buf, { level: 9 }).length), penanda: PENANDA.filter(([, re]) => re.test(teks)).map(([n]) => n) });
    }
  }
};
if (fs.existsSync(STATIC)) jalan(STATIC);
else console.log(`(direktori ${STATIC} tidak ada — hanya pengukuran browser)`);

const muat = { '/': [], '#/kelas/7': [], '#/panduan': [] };
if (BASE) {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 375, height: 760 } });
  for (const rute of Object.keys(muat)) {
    const page = await ctx.newPage();
    const url = new Set();
    page.on('request', (r) => {
      const u = r.url();
      if (/\.js(\?|$)/.test(u)) url.add(u.split('/').pop());
    });
    await page.goto(`${BASE}/${rute}`, { waitUntil: 'load', timeout: 90000 });
    await page.waitForTimeout(2500);
    muat[rute] = [...url];
    await page.close();
  }
  await browser.close();
}

const idx = new Map(berkas.map((b) => [b.nama, b]));
const namaChunk = (u) => u.split('?')[0];
const setAwal = new Set(muat['/'].map(namaChunk));
const setKelas = new Set(muat['#/kelas/7'].map(namaChunk));
const setPanduan = new Set(muat['#/panduan'].map(namaChunk));
let gzAwal = 0;
let gzKelas = 0;
let gzPanduan = 0;
const baris = [];
for (const b of berkas) {
  const awal = setAwal.has(b.nama);
  const kelas = setKelas.has(b.nama);
  const panduan = setPanduan.has(b.nama);
  if (awal) gzAwal += b.gzip;
  if (kelas) gzKelas += b.gzip;
  if (panduan) gzPanduan += b.gzip;
  baris.push({ ...b, awal, kelas, panduan });
}
baris.sort((a, b) => b.gzip - a.gzip);
console.log(`JS dimuat di halaman pertama #/         : ${setAwal.size} berkas · ${KB(gzAwal)} KB gzip`);
console.log(`JS dimuat untuk #/kelas/7 (konteks baru): ${setKelas.size} berkas · ${KB(gzKelas)} KB gzip`);
console.log(`JS dimuat untuk #/panduan (konteks baru): ${setPanduan.size} berkas · ${KB(gzPanduan)} KB gzip`);
console.log('\nchunk terbesar (gzip) — penanda isi; A = dimuat di #/ , K = #/kelas/7 , P = #/panduan');
for (const b of baris.slice(0, 34)) {
  const f = `${b.awal ? 'A' : '-'}${b.kelas ? 'K' : '-'}${b.panduan ? 'P' : '-'}`;
  console.log(`  ${String(b.gzip).padStart(7)} KB  ${String(b.mentah).padStart(8)} KB  [${f}]  ${b.penanda.join(', ').slice(0, 110)}`);
}
const takDikenal = muat['/'].map(namaChunk).filter((n) => !idx.has(n));
if (takDikenal.length) console.log(`\n(ada ${takDikenal.length} berkas dimuat yang tak ditemukan di ${STATIC}: ${takDikenal.slice(0, 3).join(', ')})`);
fs.mkdirSync(path.dirname(KELUAR), { recursive: true });
fs.writeFileSync(KELUAR, JSON.stringify({ base: BASE, diukur: new Date().toISOString(), ringkas: { awal: { n: setAwal.size, gzip: KB(gzAwal) }, kelas: { n: setKelas.size, gzip: KB(gzKelas) }, panduan: { n: setPanduan.size, gzip: KB(gzPanduan) } }, baris }, null, 2));
console.log(`tersimpan: ${KELUAR}`);
