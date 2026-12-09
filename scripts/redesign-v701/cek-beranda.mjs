// ============================================================
// DUNIA MATEMATIKA — periksa daftar materi beranda (alat bantu diagnosis)
// Pemakian: DM_BASE=http://localhost:3100 node scripts/redesign-v701/cek-beranda.mjs
// ============================================================
import { chromium } from 'playwright';
const BASE = process.env.DM_BASE ?? 'http://localhost:3100';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 375, height: 760 } });
const page = await ctx.newPage();
const galat = [];
page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) galat.push(`${m.type()}: ${m.text().slice(0, 200)}`); });
page.on('pageerror', (e) => galat.push(`pageerror: ${e.message.slice(0, 200)}`));
page.on('requestfailed', (r) => galat.push(`requestfailed: ${r.url().slice(0, 120)}`));
await page.goto(`${BASE}/#/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
for (const t of [1500, 3000, 5000, 8000]) {
  await page.waitForTimeout(t === 1500 ? 1500 : t - (t === 3000 ? 1500 : t === 5000 ? 3000 : 5000));
  const s = await page.evaluate(() => {
    const m = document.querySelector('#materi');
    const tautan = m ? [...m.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')) : [];
    const fb = performance.getEntriesByType('resource').filter((e) => /firebase|firestore/i.test(e.name)).length;
    return { ada: !!m, teks: m?.innerText.slice(0, 160).replace(/\n/g, ' | '), nTautan: tautan.length, contoh: tautan.slice(0, 3), fb, skeleton: !!m?.querySelector('.animate-pulse') };
  });
  console.log(`t+${t}ms`, JSON.stringify(s));
}
console.log('konsol:', galat.slice(0, 8));
await browser.close();
