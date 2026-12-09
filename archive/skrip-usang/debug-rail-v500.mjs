// Debug: dump markup kartu latihan & materi live
import { chromium } from 'playwright';
const base = 'http://localhost:3000';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.goto(base + '/#/guru', { waitUntil: 'domcontentloaded', timeout: 30000 });
await page.waitForTimeout(2500);
if ((await page.locator('#guru-username').count()) > 0) {
  await page.fill('#guru-username', 'guru');
  await page.fill('#guru-password', 'dian070399');
  await page.getByRole('button', { name: /^Login/ }).click();
  await page.waitForTimeout(4500);
}
await page.getByRole('button', { name: 'Latihan' }).first().click();
await page.waitForTimeout(2600);
const dump = await page.evaluate(() => {
  const kartu = [...document.querySelectorAll('div.hover-lift')];
  return kartu.map((k) => ({
    kelasDiv: k.className.slice(0, 120),
    anakSpan: [...k.children].map((c) => ({
      tag: c.tagName,
      cls: String(c.className).slice(0, 110),
      computedBg: (getComputedStyle(c).backgroundImage || getComputedStyle(c).backgroundColor).slice(0, 80),
    })),
  }));
});
console.log(JSON.stringify(dump, null, 1));
await browser.close();
