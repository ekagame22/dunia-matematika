// Diagnosis 2: cetak aturan CSS varian dark: yang sebenarnya di browser.
// Pemakaian: node scripts/redesign-v600/diag-gelap2.mjs [base]
import { chromium } from 'playwright';

const BASE = process.argv[2] ?? 'http://localhost:3100';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addInitScript(() => localStorage.setItem('lift-theme', 'dark'));
const page = await ctx.newPage();
await page.goto(`${BASE}/#/`, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(3500);
const info = await page.evaluate(() => {
  const el = document.querySelector('[class*="dark:text-"]');
  const keluar = { cocok: null, aturan: [], leluhur: [] };
  if (el) {
    keluar.cocok = el.matches('.dark\\:text-slate-50');
    for (let e = el; e; e = e.parentElement) keluar.leluhur.push(e.tagName.toLowerCase() + '.' + String(e.className?.baseVal ?? e.className).split(' ').slice(0, 2).join('.'));
  }
  const jalan = (daftar, jalur) => {
    for (const r of daftar) {
      const nama = r.constructor.name;
      if (r.cssRules && nama !== 'CSSStyleRule') {
        if (nama === 'CSSLayerBlockRule' || nama === 'CSSMediaRule' || nama === 'CSSSupportsRule') jalan(r.cssRules, `${jalur}>${r.name ?? r.conditionText ?? ''}(${nama})`);
        continue;
      }
      if (r.selectorText && /dark\\:text-slate-50(?![0-9])/.test(r.selectorText)) keluar.aturan.push(`${jalur} :: ${r.cssText.slice(0, 200)}`);
    }
  };
  for (const s of document.styleSheets) {
    try {
      jalan(s.cssRules, 'root');
    } catch {
      /* lintas asal */
    }
  }
  // urutan lapisan
  let urutan = [];
  for (const s of document.styleSheets) {
    try {
      urutan = [...s.cssRules].slice(0, 12).map((r) => r.constructor.name + ':' + (r.name ?? r.conditionText ?? r.selectorText ?? '').slice(0, 40));
    } catch {
      /* */
    }
  }
  return { ...keluar, urutan };
});
console.log(JSON.stringify(info, null, 1));
await browser.close();
