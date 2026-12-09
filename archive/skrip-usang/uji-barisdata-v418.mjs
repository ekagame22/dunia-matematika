// DOM check: chip "Server/Perangkat" pada BarisData tidak terpotong (fullpage juga)
import { chromium } from 'playwright';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 375, height: 812 } });
const page = await ctx.newPage();
await page.goto('http://localhost:3000/#/guru', { waitUntil: 'domcontentloaded', timeout: 30000 });
await page.waitForTimeout(2500);
if ((await page.locator('#guru-username').count()) > 0) {
  await page.fill('#guru-username', 'guru');
  await page.fill('#guru-password', 'dian070399');
  await page.getByRole('button', { name: /^Login/ }).click();
  await page.waitForTimeout(4500);
}
await page.getByRole('button', { name: /^Pengaturan|Atur$/ }).first().click();
await page.waitForTimeout(2600);
await page.getByRole('button', { name: /Data & Backup/ }).click();
await page.waitForTimeout(900);
const cek = await page.evaluate(() => {
  return [...document.querySelectorAll('li.rounded-2xl span.rounded-full')].map((chip) => {
    const r = chip.getBoundingClientRect();
    return {
      teks: chip.textContent.trim(),
      muat: chip.scrollWidth <= chip.clientWidth + 1,
      dalamLayar: r.right <= document.documentElement.clientWidth + 1,
    };
  });
});
console.log(JSON.stringify(cek, null, 1));
await page.screenshot({ path: '/tmp/render/v418-pengaturan-data-full.png', fullPage: true });
console.log('fullpage OK');
await browser.close();
