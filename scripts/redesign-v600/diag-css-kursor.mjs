// ============================================================
// DUNIA MATEMATIKA — diagnosis CSS kursor (v6.0)
// Memastikan perubahan globals.css sudah dikompilasi server dev, dan
// mencari aturan apa yang "menang" untuk kursor sebuah tombol.
// Pemakaian:
//   DM_BASE=http://localhost:3100 node scripts/redesign-v600/diag-css-kursor.mjs
// ============================================================
import { chromium } from 'playwright';

const base = process.env.DM_BASE ?? 'http://localhost:3100';
const browser = await chromium.launch();
const page = await (await browser.newContext()).newPage();
await page.goto(base + '/#/', { waitUntil: 'load' });
await page.waitForTimeout(1500);

const hasil = await page.evaluate(() => {
  const el = document.querySelector('button[aria-label="Login guru"]');
  const aturan = [];
  let total = 0;
  const jalan = (daftar, lapis) => {
    for (const r of daftar) {
      if (r.type === 1) {
        total++;
        if (r.style && r.style.cursor && /button|\[role/.test(r.selectorText ?? '')) {
          let cocok = false;
          try {
            cocok = el.matches(r.selectorText.replace(/::?[a-z-]+(\([^)]*\))?/g, ''));
          } catch {
            /* selektor kompleks — lewati */
          }
          aturan.push(`${lapis} | ${r.selectorText.slice(0, 110)} → cursor:${r.style.cursor}${cocok ? '  [COCOK]' : ''}`);
        }
      } else if (r.cssRules) jalan(r.cssRules, r.constructor.name === CSSLayerBlockRule.name ? r.name : lapis);
    }
  };
  for (const sh of document.styleSheets) {
    try {
      jalan(sh.cssRules, '(tanpa layer)');
    } catch {
      /* stylesheet lintas asal */
    }
  }
  return { total, kursor: getComputedStyle(el).cursor, aturan };
});
console.log(`aturan CSS termuat: ${hasil.total} | kursor tombol Login: ${hasil.kursor}`);
console.log(hasil.aturan.join('\n'));
await browser.close();
