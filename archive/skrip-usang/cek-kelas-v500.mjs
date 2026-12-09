import { chromium } from 'playwright';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.goto('http://localhost:3000/#/kelas/7', { waitUntil: 'domcontentloaded', timeout: 30000 });
// tunggu sampai skeleton hilang (maks 15 dtk)
const t0 = Date.now();
await page.waitForFunction(() => !document.querySelector('.animate-pulse, [class*="skeleton"]') || document.body.innerText.includes('Materi'), null, { timeout: 15000 }).catch(() => {});
await page.waitForTimeout(1500);
const cek = await page.evaluate(() => ({
  skeletonAda: !!document.querySelector('[class*="animate-pulse"]'),
  teks: document.body.innerText.slice(0, 300).replace(/\n+/g, ' | '),
}));
console.log('waktu muat:', ((Date.now() - t0) / 1000).toFixed(1) + 's', JSON.stringify(cek, null, 1).slice(0, 500));
await page.screenshot({ path: '/tmp/audit-v500/kelas-1440-lengkap.jpg', type: 'jpeg', quality: 62 });
await browser.close();
