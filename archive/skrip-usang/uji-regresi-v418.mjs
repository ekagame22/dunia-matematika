// Regresi akhir: semua tab panel guru × {375, 768, 1440, 1920} — overflow + console error
import { chromium } from 'playwright';
const browser = await chromium.launch();
const tabs = [
  ['nilai', /^Nilai$/],
  ['generate', /^Generate AI$/],
  ['materi', /^Materi$/],
  ['latihan', /^Latihan$/],
  ['analisa', /^Analisa Butir$/],
  ['statistik', /^Statistik$/],
  ['pengaturan', /^Pengaturan$/],
];
const viewports = [
  [375, 812],
  [768, 1024],
  [1440, 900],
  [1920, 1000],
];
const errors = [];
let overflow = 0;
let total = 0;

for (const [w, h] of viewports) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`[${w} ${page.url().slice(-14)}] ${m.text().slice(0, 100)}`); });
  page.on('pageerror', (e) => errors.push(`[${w}] pageerror ${String(e).slice(0, 100)}`));
  await page.goto('http://localhost:3000/#/guru', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(2500);
  if ((await page.locator('#guru-username').count()) > 0) {
    await page.fill('#guru-username', 'guru');
    await page.fill('#guru-password', 'dian070399');
    await page.getByRole('button', { name: /^Login/ }).click();
    await page.waitForTimeout(4500);
  }
  for (const [nama, rx] of tabs) {
    total++;
    await page.getByRole('button', { name: rx }).first().click();
    await page.waitForTimeout(2200);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (over > 1) { overflow++; errors.push(`[${w} ${nama}] OVERFLOW ${over}px`); }
  }
  await ctx.close();
}
await browser.close();
console.log(`diperiksa: ${total} layar-tab — overflow: ${overflow}`);
console.log(errors.length ? errors.join('\n') : 'SEMUA BERSIH (0 overflow, 0 console error)');
