// ============================================================
// DUNIA MATEMATIKA — tangkapan layar layar utama (v7.0)
// Mengambil tangkapan halaman penuh (JPEG ringan) dari layar utama di
// beberapa lebar, untuk diperiksa lewat model citra (z-ai vision) maupun
// dibaca manusia. Hanya NAVIGASI + baca: panel guru dibuka lewat login uji
// dan tidak ada data yang ditulis.
// Pemakaian:
//   DM_BASE=http://localhost:3100 node scripts/redesign-v700/shot.mjs
// Keluaran: .audit-v600/shot/<nama>-<lebar>.jpg
// ============================================================
import { chromium } from 'playwright';
import { bukaKonteks, loginGuru } from '../verifikasi/audit-lib.mjs';
import fs from 'node:fs';

const BASE = process.env.DM_BASE ?? 'http://localhost:3100';
const OUT = '.audit-v600/shot';
const LEBAR = (process.env.DM_LEBAR ?? '375,1440').split(',').map(Number);
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const TINGGI = { 375: 760, 768: 1024, 1440: 900, 1920: 1080 };
const MATERI = process.env.DM_MATERI ?? '#/kelas/7/materi/cmu6e5ugv0000oif005431yva';
const PUBLIK = [
  ['home', '#/'],
  ['kelas7', '#/kelas/7'],
  ['panduan', '#/panduan'],
  ['analisa', '#/analisa'],
  ['materi', MATERI],
];

const ambil = async (page, nama, w) => {
  const berkas = `${OUT}/${nama}-${w}.jpg`;
  await page.screenshot({ path: berkas, type: 'jpeg', quality: 60, fullPage: true });
  const kb = Math.round(fs.statSync(berkas).size / 1024);
  console.log(`${berkas} (${kb} KB)`);
};

for (const w of LEBAR) {
  const ctx = await bukaKonteks(browser, w, TINGGI[w] ?? 900, 'light');
  for (const [label, hash] of PUBLIK) {
    if (w !== 1440 && (label === 'panduan' || label === 'analisa')) continue;
    const page = await ctx.newPage();
    await page.goto(`${BASE}/${hash}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.locator('#konten-utama').waitFor({ timeout: 40000 }).catch(() => undefined);
    await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => undefined);
    await page.waitForTimeout(3000);
    await ambil(page, label, w);
    await page.close();
  }
  // panel guru: login uji lalu potong tab-tab utama
  if (process.env.DM_GURU !== '0') {
    const page = await ctx.newPage();
    await page.goto(`${BASE}/#/guru`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.locator('#konten-utama').waitFor({ timeout: 40000 }).catch(() => undefined);
    await page.locator('#guru-username').waitFor({ timeout: 30000 }).catch(() => undefined);
    await loginGuru(page);
    const nav = page.getByRole('navigation', { name: 'Bagian panel guru' });
    await nav.first().waitFor({ timeout: 30000 }).catch(() => undefined);
    for (const tab of ['Nilai', 'Materi', 'Latihan']) {
      if (w !== 1440 && tab !== 'Materi') continue;
      const t = nav.getByRole('button', { name: tab, exact: true });
      if ((await t.count()) === 0) break;
      await t.click();
      await page.waitForTimeout(2500);
      await ambil(page, `guru-${tab.toLowerCase()}`, w);
    }
    await page.close();
  }
  await ctx.close();
}
await browser.close();
