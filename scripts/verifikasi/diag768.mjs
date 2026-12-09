import { chromium } from 'playwright';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 768, height: 1024 } });
const page = await ctx.newPage();
await page.goto('http://localhost:3000/#/guru', { waitUntil: 'domcontentloaded', timeout: 30000 });
await page.waitForTimeout(2500);
if ((await page.locator('#guru-username').count()) > 0) {
  await page.fill('#guru-username', 'guru');
  await page.fill('#guru-password', 'dian070399');
  await page.getByRole('button', { name: /^Login/ }).click();
  await page.waitForTimeout(4500);
}
await page.waitForTimeout(2000);
const hasil = await page.evaluate(() => {
  const vw = document.documentElement.clientWidth;
  const daftar = [];
  for (const el of document.querySelectorAll('*')) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.right > vw + 1) {
      let dalamScroll = false;
      let p = el.parentElement;
      while (p) {
        const ps = getComputedStyle(p);
        if (/(auto|scroll)/.test(ps.overflowX)) { dalamScroll = true; break; }
        p = p.parentElement;
      }
      if (!dalamScroll) daftar.push({ tag: el.tagName, cls: String(el.className).slice(0, 70), kanan: Math.round(r.right), lebar: Math.round(r.width), teks: el.textContent?.trim().slice(0, 30) });
    }
  }
  return { vw, daftar: daftar.slice(0, 10) };
});
console.log(JSON.stringify(hasil, null, 1));
await browser.close();
