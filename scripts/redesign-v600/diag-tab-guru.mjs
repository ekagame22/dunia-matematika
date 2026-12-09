// Diagnosis 3: kontras sisa di panel guru (mode gelap) — cetak gaya terhitung
// tiap label tab + simpan tangkapan layar mode gelap untuk dilihat.
// Pemakaian: node scripts/redesign-v600/diag-tab-guru.mjs [base]
import { chromium } from 'playwright';
import { bukaKonteks, bukaHalaman, loginGuru } from '../verifikasi/audit-lib.mjs';

const BASE = process.argv[2] ?? 'http://localhost:3100';
const browser = await chromium.launch();
for (const tema of ['light', 'dark']) {
  const ctx = await bukaKonteks(browser, 375, 720, tema);
  const page = await bukaHalaman(ctx, `${BASE}/#/guru`);
  await loginGuru(page);
  await page.waitForTimeout(2500);
  const nav = page.getByRole('navigation', { name: 'Bagian panel guru' });
  const info = await page.evaluate(() => {
    const nav = document.querySelector('nav[aria-label="Bagian panel guru"]');
    if (!nav) return { tidakAda: true, html: document.documentElement.className };
    const chain = (el) => {
      const o = [];
      for (let e = el; e && e !== document.body; e = e.parentElement) {
        const cs = getComputedStyle(e);
        o.push(`${e.tagName.toLowerCase()}.${[...e.classList].slice(0, 6).join('.')} bg=${cs.backgroundColor} warna=${cs.color}`);
      }
      return o;
    };
    const span = [...nav.querySelectorAll('span')].find((s) => s.innerText.trim() === 'Nilai') ?? nav.querySelector('span');
    return {
      html: document.documentElement.className,
      bgNav: getComputedStyle(nav).backgroundColor,
      tombol: [...nav.querySelectorAll('button')].slice(0, 3).map((b) => {
        const cs = getComputedStyle(b);
        return `aria-pressed=${b.getAttribute('aria-pressed')} kelas=${b.className.toString().slice(0, 200)} bg=${cs.backgroundColor}`;
      }),
      rantaiSpan: span ? chain(span) : null,
    };
  });
  console.log(`\n===== ${tema.toUpperCase()} =====`);
  console.log(JSON.stringify(info, null, 1));
  await page.screenshot({ path: `/tmp/audit-v600/diag-tab-guru-${tema}.jpg`, type: 'jpeg', quality: 60 });
  await ctx.close();
}
await browser.close();
