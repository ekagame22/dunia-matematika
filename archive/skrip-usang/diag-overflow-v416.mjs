// Diagnosa overflow horizontal hub Kelas di 375px — temukan elemen pelanggar
import { chromium } from 'playwright';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 375, height: 812 } });
const page = await ctx.newPage();
await page.goto('http://localhost:3000/#/kelas/8', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(2800);
const penyebab = await page.evaluate(() => {
  const vw = document.documentElement.clientWidth;
  const out = [];
  for (const el of document.querySelectorAll('*')) {
    const r = el.getBoundingClientRect();
    if (r.right > vw + 1 || r.left < -1) {
      // rantai induk (maks 6 tingkat) untuk konteks
      const jalur = [];
      let p = el.parentElement;
      while (p && jalur.length < 6) {
        jalur.push(`${p.tagName.toLowerCase()}.${String(p.className?.baseVal ?? p.className).slice(0, 60)}`);
        p = p.parentElement;
      }
      out.push({
        tag: el.tagName.toLowerCase(),
        cls: String(el.className?.baseVal ?? el.className).slice(0, 110),
        teks: (el.textContent ?? '').trim().slice(0, 40),
        left: Math.round(r.left),
        right: Math.round(r.right),
        w: Math.round(r.width),
        jalur,
      });
    }
  }
  return out.slice(0, 6);
});
console.log(JSON.stringify(penyebab, null, 1));
await browser.close();
