// Ukur metrik muat halaman v4.12 (produksi lokal) — dipakai untuk
// analisa perbandingan desain lama vs baru.
import { chromium } from 'playwright';

const browser = await chromium.launch();
const hasil = [];

for (const [nama, url, vp] of [
  ['beranda', 'http://localhost:3000/', { width: 1440, height: 900 }],
  ['beranda-mobile', 'http://localhost:3000/', { width: 390, height: 844 }],
  ['analisa', 'http://localhost:3000/#/analisa', { width: 1440, height: 900 }],
]) {
  // ambil rata-rata 3x biar stabil
  const runs = [];
  for (let i = 0; i < 3; i++) {
    const ctx = await browser.newContext({ viewport: vp });
    const page = await ctx.newPage();
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    const m = await page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0];
      const paint = performance.getEntriesByType('paint');
      const fcp = paint.find((p) => p.name === 'first-contentful-paint');
      // sumber daya: jumlah & total byte transfer
      let bytes = 0, n = 0;
      for (const r of performance.getEntriesByType('resource')) { bytes += (r.transferSize || 0); n++; }
      return {
        domMs: Math.round(nav.domContentLoadedEventEnd),
        fcpMs: Math.round(fcp?.startTime ?? -1),
        loadMs: Math.round(nav.loadEventEnd),
        bytes, n,
      };
    });
    runs.push(m);
    await ctx.close();
  }
  const avg = (k) => Math.round(runs.reduce((a, r) => a + r[k], 0) / runs.length);
  hasil.push({ nama, domMs: avg('domMs'), fcpMs: avg('fcpMs'), loadMs: avg('loadMs'), bytes: avg('bytes'), res: runs[0].n });
  console.log(`${nama.padEnd(15)} DOM ${String(avg('domMs')).padStart(5)}ms · FCP ${String(avg('fcpMs')).padStart(5)}ms · LOAD ${String(avg('loadMs')).padStart(5)}ms · transfer ${(avg('bytes') / 1024).toFixed(0)}KB · ${runs[0].n} resource`);
}

await browser.close();
console.log('\nJSON:', JSON.stringify(hasil));
