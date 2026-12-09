// Diagnosis mode gelap: apakah varian dark: Tailwind masih bekerja?
// Pemakaian: node scripts/redesign-v600/diag-gelap.mjs [base]
import { chromium } from 'playwright';

const BASE = process.argv[2] ?? 'http://localhost:3100';
const browser = await chromium.launch();
for (const tema of ['light', 'dark']) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: tema });
  await ctx.addInitScript((t) => localStorage.setItem('lift-theme', t), tema);
  const page = await ctx.newPage();
  await page.goto(`${BASE}/#/`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3500);
  const info = await page.evaluate(() => {
    const html = document.documentElement;
    const sheetInfo = [...document.styleSheets].map((s) => {
      let aturan = 0;
      let darkVarian = 0;
      let sampel = '';
      try {
        const jalan = (daftar) => {
          for (const r of daftar) {
            if (r.cssRules) jalan(r.cssRules);
            aturan++;
            if (r.selectorText && r.selectorText.includes('.dark')) {
              darkVarian++;
              if (!sampel) sampel = r.cssText.slice(0, 160);
            }
          }
        };
        jalan(s.cssRules);
      } catch {
        /* cross-origin */
      }
      return { href: (s.href ?? 'inline').slice(-40), aturan, darkVarian, sampel };
    });
    const el = document.querySelector('[class*="dark:text-"]');
    const cs = el ? getComputedStyle(el) : null;
    return {
      kelasHtml: html.className,
      dataTheme: html.getAttribute('data-theme'),
      colorScheme: getComputedStyle(html).colorScheme,
      varSlate100: getComputedStyle(html).getPropertyValue('--color-slate-100').trim(),
      varSlate500: getComputedStyle(html).getPropertyValue('--color-slate-500').trim(),
      varForeground: getComputedStyle(html).getPropertyValue('--foreground').trim(),
      el: el ? { cls: el.className.toString().slice(0, 140), warna: cs.color, bg: getComputedStyle(document.body).backgroundColor, gambar: getComputedStyle(document.body).backgroundImage.slice(0, 80) } : null,
      sheetInfo,
    };
  });
  console.log(`\n===== ${tema.toUpperCase()} =====`);
  console.log(JSON.stringify(info, null, 1).slice(0, 2400));
  await ctx.close();
}
await browser.close();
