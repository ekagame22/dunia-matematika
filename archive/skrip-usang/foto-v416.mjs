// ============================================================
// DUNIA MATEMATIKA — Tangkapan layar redesign v4.16
// 4 rentang viewport (375 / 768 / 1440 / 1920) × tema terang+gelap
// + pemeriksaan OTOMATIS: overflow horizontal & error console.
// Jalankan: node scripts/verifikasi/foto-v416.mjs  (server :3000)
// ============================================================
import { chromium } from 'playwright';

const base = 'http://localhost:3000';
const out = '/tmp';
const shots = [
  // [nama, hash, lebar, tinggi, tema]
  ['home-375-terang', '#/', 375, 812, 'light'],
  ['home-768-terang', '#/', 768, 1024, 'light'],
  ['home-1440-terang', '#/', 1440, 900, 'light'],
  ['home-1920-terang', '#/', 1920, 1000, 'light'],
  ['home-1440-gelap', '#/', 1440, 900, 'dark'],
  ['home-375-gelap', '#/', 375, 812, 'dark'],
  ['kelas8-375-terang', '#/kelas/8', 375, 812, 'light'],
  ['kelas8-1440-terang', '#/kelas/8', 1440, 900, 'light'],
  ['kelas8-1440-gelap', '#/kelas/8', 1440, 900, 'dark'],
  ['panduan-1440-terang', '#/panduan', 1440, 900, 'light'],
  ['analisa-1440-terang', '#/analisa', 1440, 900, 'light'],
  ['analisa-375-terang', '#/analisa', 375, 812, 'light'],
  ['guru-login-1440-terang', '#/guru', 1440, 900, 'light'],
  ['guru-login-1440-gelap', '#/guru', 1440, 900, 'dark'],
];

const errors = [];
let overflowCount = 0;
const browser = await chromium.launch();

for (const [nama, hash, w, h, tema] of shots) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  await ctx.addInitScript((t) => {
    try { localStorage.setItem('lift-theme', t); } catch {}
  }, tema);
  const page = await ctx.newPage();
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`[${nama}] console.error: ${m.text().slice(0, 160)}`);
  });
  page.on('pageerror', (e) => errors.push(`[${nama}] pageerror: ${String(e).slice(0, 160)}`));
  try {
    await page.goto(base + hash, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(2600); // tunggu animasi masuk + data Firestore
    // cek overflow horizontal pada elemen akar (abaikan scrollbar)
    const over = await page.evaluate(() => {
      const d = document.documentElement;
      return d.scrollWidth - d.clientWidth;
    });
    if (over > 1) {
      overflowCount++;
      errors.push(`[${nama}] OVERFLOW HORIZONTAL ${over}px`);
    }
    await page.screenshot({ path: `${out}/v416-${nama}.png` });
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
