// Diagnosa elemen penyebab overflow horizontal di tab Nilai 320px
import { chromium } from 'playwright';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 320, height: 640 } });
const page = await ctx.newPage();
await page.goto('http://localhost:3000/#/guru', { waitUntil: 'domcontentloaded', timeout: 30000 });
await page.waitForTimeout(2500);
if ((await page.locator('#guru-username').count()) > 0) {
  await page.fill('#guru-username', 'guru');
  await page.fill('#guru-password', 'dian070399');
  await page.getByRole('button', { name: /^Login/ }).click();
  await page.waitForTimeout(4500);
}
await page.waitForTimeout(2500); // nilai terbuka default
const hasil = await page.evaluate(() => {
  const vw = document.documentElement.clientWidth;
  const penyebab = [];
  for (const el of document.querySelectorAll('*')) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && (r.right > vw + 1 || r.left < -1)) {
      const st = getComputedStyle(el);
      // abaikan wadah scrollable (nav horizontal memang bergulir)
      let dalamScroll = false;
      let p = el.parentElement;
      while (p) {
        const ps = getComputedStyle(p);
        if (/(auto|scroll)/.test(ps.overflowX)) { dalamScroll = true; break; }
        p = p.parentElement;
      }
      if (!dalamScroll) {
        penyebab.push({
          tag: el.tagName,
          cls: String(el.className).slice(0, 90),
          teks: el.textContent?.trim().slice(0, 40),
          kiri: Math.round(r.left),
          kanan: Math.round(r.right),
          lebar: Math.round(r.width),
        });
      }
    }
  }
  return { vw, penyebab: penyenyap => penyebab, daftar: penyebab.slice(0, 12) };
});
console.log(JSON.stringify({ vw: hasil.vw, daftar: hasil.daftar }, null, 1));
await browser.close();
