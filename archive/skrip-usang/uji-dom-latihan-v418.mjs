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
await page.getByRole('button', { name: /^Latihan/ }).first().click();
await page.waitForTimeout(3000);
const hasil = await page.evaluate(() => {
  const kartu = [...document.querySelectorAll('div.hover-lift')];
  return kartu.map((k) => {
    const r = k.getBoundingClientRect();
    const nomorSpan = [...k.querySelectorAll('span')].find((s) => /^\d{2}$/.test(s.textContent.trim()));
    if (!nomorSpan) return null;
    const nr = nomorSpan.getBoundingClientRect();
    const chipKode = k.querySelector('.font-mono');
    return {
      nomor: nomorSpan.textContent.trim(),
      offsetDariTepi: Math.round(nr.x - r.left),
      dalamKartu: nr.left >= r.left + 3,
      kodeAkses: chipKode ? chipKode.textContent.trim() : null,
      kodeKananDalam: chipKode ? Math.round(r.right - chipKode.getBoundingClientRect().right) >= 0 : null,
    };
  }).filter(Boolean);
});
console.log(JSON.stringify(hasil, null, 1));
await browser.close();
