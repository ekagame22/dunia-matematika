// v7.0 — periksa keadaan tombol "Ekspor" di tab Nilai panel guru (hanya baca):
// apakah nonaktif (disabled) saat diukur, dan berapa kontras labelnya.
import { chromium } from 'playwright';
import { bukaKonteks, loginGuru } from '../verifikasi/audit-lib.mjs';
const BASE = process.env.DM_BASE ?? 'http://localhost:3100';
const browser = await chromium.launch();
const ctx = await bukaKonteks(browser, 375, 760, 'dark');
const page = await ctx.newPage();
await page.goto(`${BASE}/#/guru`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.locator('#guru-username').waitFor({ timeout: 30000 });
await loginGuru(page);
const nav = page.getByRole('navigation', { name: 'Bagian panel guru' });
await nav.first().waitFor({ timeout: 30000 });
await page.waitForTimeout(4000);
for (const t of [4000, 6000]) {
  await page.waitForTimeout(t === 4000 ? 0 : 2000);
  const s = await page.evaluate(() => {
    const span = [...document.querySelectorAll('button span')].find((x) => x.textContent.trim() === 'Ekspor' && getComputedStyle(x).display !== 'none');
    const b = span?.closest('button');
    return span ? { disabled: b.disabled, warna: getComputedStyle(span).color, opacity: getComputedStyle(b).opacity, title: b.title.slice(0, 40) } : null;
  });
  console.log(`setelah +${t}ms:`, JSON.stringify(s));
}
await browser.close();
