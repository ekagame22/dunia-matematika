// ============================================================
// DUNIA MATEMATIKA — diagnosis satu tombol (v6.0)
// Mencetak kelas, warna teks/latar terhitung, dan aturan CSS yang
// mengatur warna teks sebuah tombol (dipilih lewat teksnya), untuk
// mencari sumber warna yang tidak sesuai kanon.
// Pemakaian:
//   DM_BASE=http://localhost:3100 DM_HASH=#/analisa DM_TOMBOL="Mulai Analisa" \
//     node scripts/redesign-v600/diag-tombol.mjs
// ============================================================
import { chromium } from 'playwright';
import { bukaKonteks } from '../verifikasi/audit-lib.mjs';

const base = process.env.DM_BASE ?? 'http://localhost:3100';
const hash = process.env.DM_HASH ?? '#/';
const cari = process.env.DM_TOMBOL ?? 'Mulai Belajar';
const tema = process.env.DM_TEMA ?? 'light';
const browser = await chromium.launch();
const ctx = await bukaKonteks(browser, 375, 720, tema);
const page = await ctx.newPage();
await page.goto(`${base}/${hash}`, { waitUntil: 'domcontentloaded', timeout: 45000 });
await page.waitForLoadState('networkidle', { timeout: 12000 }).catch(() => undefined);
await page.waitForTimeout(1500);
const info = await page.evaluate((teks) => {
  const el = [...document.querySelectorAll('button, a[role="button"], a')].find((b) => (b.textContent ?? '').replace(/\s+/g, ' ').trim().startsWith(teks));
  if (!el) return { error: `tombol "${teks}" tidak ditemukan` };
  const cs = getComputedStyle(el);
  const aturan = [];
  const jalan = (daftar, lapis) => {
    for (const r of daftar) {
      if (r.type === 1) {
        if (r.style && (r.style.color || r.style.backgroundImage || r.style.backgroundColor)) {
          let cocok = false;
          try {
            cocok = el.matches(r.selectorText.replace(/::?[a-z-]+(\([^)]*\))?/g, ''));
          } catch {
            /* abaikan */
          }
          if (cocok) aturan.push(`${lapis} | ${r.selectorText.slice(0, 120)} → color:${r.style.color} bg:${r.style.backgroundColor} img:${(r.style.backgroundImage ?? '').slice(0, 60)}`);
        }
      } else if (r.cssRules) jalan(r.cssRules, r.constructor.name === CSSLayerBlockRule.name ? r.name : lapis);
    }
  };
  for (const sh of document.styleSheets) {
    try {
      jalan(sh.cssRules, '(tanpa layer)');
    } catch {
      /* lintas asal */
    }
  }
  return {
    kelas: el.className,
    warna: cs.color,
    latar: cs.backgroundColor,
    gambar: cs.backgroundImage.slice(0, 120),
    tag: el.tagName,
    aturan: aturan.slice(-8),
  };
}, cari);
console.log(JSON.stringify(info, null, 1));
await browser.close();
