// ============================================================
// DUNIA MATEMATIKA — Tangkapan layar v4.18
// Fokus verifikasi perubahan v4.18:
//   • Beranda dgn strip "Akun Guru aktif" NEMPEL ke navbar (mode
//     guru disimulasikan lewat localStorage sesi — bila tidak
//     tersedia, tangkap versi non-guru)
//   • Analisa publik: seksi Panduan & Contoh kini STATIS
//   • Login guru, Panduan
// 4 rentang viewport (375 / 768 / 1440 / 1920) × tema terang+gelap
// + pemeriksaan OTOMATIS: overflow horizontal & error console.
// Jalankan: node scripts/verifikasi/shots-v418.mjs  (server :3000)
// ============================================================
import { chromium } from 'playwright';

const base = 'http://localhost:3000';
const out = '/tmp/render';
import { mkdirSync, existsSync, rmSync } from 'node:fs';
if (existsSync(out)) rmSync(out, { recursive: true });
mkdirSync(out, { recursive: true });

const shots = [
  // [nama, hash, lebar, tinggi, tema, guru?]
  ['home-375-terang', '#/', 375, 812, 'light'],
  ['home-1440-terang', '#/', 1440, 900, 'light'],
  ['home-1920-terang', '#/', 1920, 1000, 'light'],
  ['home-375-gelap', '#/', 375, 812, 'dark'],
  ['home-1440-gelap', '#/', 1440, 900, 'dark'],
  ['home-guru-375-terang', '#/', 375, 812, 'light', true],
  ['home-guru-1440-terang', '#/', 1440, 900, 'light', true],
  ['home-guru-375-gelap', '#/', 375, 812, 'dark', true],
  ['analisa-375-terang', '#/analisa', 375, 812, 'light'],
  ['analisa-1440-terang', '#/analisa', 1440, 900, 'light'],
  ['analisa-375-gelap', '#/analisa', 375, 812, 'dark'],
  ['panduan-375-terang', '#/panduan', 375, 812, 'light'],
  ['guru-login-768-terang', '#/guru', 768, 900, 'light'],
  ['guru-login-1440-gelap', '#/guru', 1440, 900, 'dark'],
];

const errors = [];
let overflowCount = 0;
const browser = await chromium.launch();

for (const [nama, hash, w, h, tema, guru] of shots) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  await ctx.addInitScript(
    (t, g) => {
      try {
        localStorage.setItem('lift-theme', t);
        // simulasi sesi guru aktif (payload hanya perlu ADA — AppShell
        // memantau Firebase; bila sesi kadaluarsa strip tak muncul dan
        // tangkapan tetap sah untuk versi non-guru)
        if (g) localStorage.setItem('materi-mtk-guru-v1', JSON.stringify({ token: 'sim', username: 'guru' }));
      } catch {}
    },
    tema,
    Boolean(guru),
  );
  const page = await ctx.newPage();
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`[${nama}] console.error: ${m.text().slice(0, 160)}`);
  });
  page.on('pageerror', (e) => errors.push(`[${nama}] pageerror: ${String(e).slice(0, 160)}`));
  try {
    await page.goto(base + hash, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(2600); // tunggu animasi masuk + data Firestore
    const over = await page.evaluate(() => {
      const d = document.documentElement;
      return d.scrollWidth - d.clientWidth;
    });
    if (over > 1) {
      overflowCount++;
      errors.push(`[${nama}] OVERFLOW HORIZONTAL ${over}px`);
    }
    await page.screenshot({ path: `${out}/v418-${nama}.png` });
    console.log(`OK  ${nama}  (overflow: ${over}px)`);
  } catch (e) {
    errors.push(`[${nama}] GAGAL: ${String(e).slice(0, 120)}`);
    console.log(`GAGAL ${nama}`);
  }
  await ctx.close();
}

await browser.close();
console.log(`\n=== Ringkasan ===`);
console.log(`Overflow horizontal: ${overflowCount}/${shots.length} layar`);
if (errors.length) {
  console.log(`\n=== Catatan (${errors.length}) ===`);
  for (const e of errors) console.log('• ' + e);
} else {
  console.log('Tidak ada error console / pageerror.');
}
