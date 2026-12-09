// A/B ukur muat: v4.11 lama (port 3100) vs v4.12 baru (port 3000).
// Menunggu HIDRASI selesai (tombol Login ada) sebelum menghitung DOM/animasi;
// cache dimatikan supaya ukuran transfer deterministik.
import { chromium } from 'playwright';

const browser = await chromium.launch();

async function ukur(url, vp) {
  const runs = [];
  for (let i = 0; i < 3; i++) {
    const ctx = await browser.newContext({ viewport: vp, bypassCSP: true });
    const page = await ctx.newPage();
    await page.route('**/*', (route) => route.continue()); // jangan cache di level route
    await page.goto(url, { waitUntil: 'load' });
    // tunggu hidrasi React: tombol Login guru di navbar muncul
    await page.waitForSelector('header button, header a', { timeout: 15000 });
    await page.waitForTimeout(2000); // +2 dtk: prefetch idle & firestore sebagian masuk
    const m = await page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0];
      const paint = performance.getEntriesByType('paint');
      const fcp = paint.find((p) => p.name === 'first-contentful-paint');
      let bytes = 0, n = 0;
      for (const r of performance.getEntriesByType('resource')) { bytes += (r.transferSize || 0); n++; }
      let animInfinite = 0, domAll = 0;
      for (const el of document.querySelectorAll('body *')) {
        domAll++;
        const cs = getComputedStyle(el);
        const dur = parseFloat(cs.animationDuration) || 0;
        if (dur > 0 && cs.animationIterationCount === 'infinite') {
          const cls = typeof el.className === 'string' ? el.className : '';
          if (!cls.includes('animate-pulse')) animInfinite++;
        }
      }
      return {
        domMs: Math.round(nav.domContentLoadedEventEnd),
        fcpMs: Math.round(fcp?.startTime ?? 0),
        bytes, n, animInfinite, domAll,
      };
    });
    runs.push(m);
    await ctx.close();
  }
  const avg = (k) => Math.round(runs.reduce((a, r) => a + r[k], 0) / runs.length);
  return { domMs: avg('domMs'), fcpMs: avg('fcpMs'), bytes: avg('bytes'), n: runs[0].n, anim: runs[0].animInfinite, dom: runs[0].domAll };
}

const vp = { width: 1440, height: 900 };
console.log('mengukur lama (v4.11)…');
const lama = await ukur('http://localhost:3100/', vp);
console.log('mengukur baru (v4.12)…');
const baru = await ukur('http://localhost:3000/', vp);

const baris = (label, a, b, satuan) => {
  const delta = b - a;
  const pct = a === 0 ? 0 : Math.round((delta / a) * 100);
  console.log(`${label.padEnd(34)} ${String(a).padStart(9)} → ${String(b).padStart(9)} ${satuan.padEnd(4)} ${delta === 0 ? '(sama)' : (delta > 0 ? '+' : '') + delta + ` (${pct}%)`}`);
};

console.log('══════ A/B DESKTOP 1440×900 — v4.11 lama → v4.12 baru ══════');
baris('DOM siap', lama.domMs, baru.domMs, 'ms');
baris('First Contentful Paint', lama.fcpMs, baru.fcpMs, 'ms');
baris('Transfer (muat+2dtk)', lama.bytes, baru.bytes, 'B');
baris('Jumlah resource', lama.n, baru.n, 'file');
baris('Elemen DOM beranda', lama.dom, baru.dom, 'el');
baris('Animasi dekoratif berulang', lama.anim, baru.anim, 'el');

await browser.close();
