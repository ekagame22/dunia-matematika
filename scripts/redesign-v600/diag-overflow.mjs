// DIAGNOSTIK OVERFLOW (v6.0) — mencari ELEMEN yang benar-benar melebarkan
// halaman (bukan yang sekadar berada di dalam wadah gulir mendatar).
//
// Audit umum (audit-v600.mjs) hanya melaporkan lebar dokumen; daftar
// "penyebab" di sana memuat semua elemen yang ujung kanannya melewati
// viewport — termasuk isi strip yang memang digulirkan. Skrip ini
// menyaring: elemen di dalam leluhur overflow-x auto/scroll/hidden
// dianggap wajar, sisanya (yang meluap ke halaman) dicetak berikut
// rantai leluhurnya sampai ke wadah yang pertama kali meluap.
//
// Pemakaian:
//   DM_BASE=http://localhost:3100 DM_TAB="Generate AI" DM_VP=375 node scripts/redesign-v600/diag-overflow.mjs
//   DM_HASH="#/kelas/7"  (layar publik, tanpa login) · DM_VP=375,768 · DM_TEMA=light,dark
import { chromium } from 'playwright';
import { bukaKonteks, loginGuru } from '../verifikasi/audit-lib.mjs';

const BASE = process.env.DM_BASE ?? 'http://localhost:3000';
const TAB = process.env.DM_TAB ?? '';
const HASH = process.env.DM_HASH ?? '#/guru';
const VPS = (process.env.DM_VP ?? '375').split(',').map((v) => [Number(v), 800, v]);
const TEMAS = (process.env.DM_TEMA ?? 'light').split(',');
const LOGIN = !process.env.DM_HASH || TAB;

const UKUR = () => {
  const vw = document.documentElement.clientWidth;
  const sw = document.documentElement.scrollWidth;
  const scroller = (el) => {
    for (let p = el.parentElement; p; p = p.parentElement) {
      const o = getComputedStyle(p).overflowX;
      if (o === 'auto' || o === 'scroll' || o === 'hidden') return p;
    }
    return null;
  };
  const tulis = (el) => {
    const r = el.getBoundingClientRect();
    const cls = (typeof el.className === 'string' ? el.className : '').split(/\s+/).slice(0, 9).join('.');
    const teks = (el.innerText || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').slice(0, 40);
    return `${el.tagName.toLowerCase()}.${cls} kiri=${Math.round(r.left)} kanan=${Math.round(r.right)} lebar=${Math.round(r.width)}${teks ? ` "${teks}"` : ''}`;
  };
  const out = { vw, sw, meluap: [], jalur: [] };
  for (const el of document.body.querySelectorAll('*')) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.right <= vw) continue;
    const s = scroller(el);
    if (s && s.getBoundingClientRect().right <= vw + 1) continue; // wajar: di dalam wadah gulir
    out.meluap.push(tulis(el));
    if (out.jalur.length === 0) {
      // rantai leluhur: dari elemen ke wadah pertama yang lebarnya > vw
      const rantai = [];
      for (let p = el; p && p !== document.body; p = p.parentElement) {
        rantai.push(`${p.tagName.toLowerCase()} lebar=${Math.round(p.getBoundingClientRect().width)} kiri=${Math.round(p.getBoundingClientRect().left)}`);
        if (rantai.length > 9) break;
      }
      out.jalur = rantai;
    }
  }
  out.meluap = out.meluap.slice(0, 12);
  return out;
};

const browser = await chromium.launch();
for (const [w, h, tag] of VPS) {
  for (const tema of TEMAS) {
    const ctx = await bukaKonteks(browser, w, h, tema);
    const page = await ctx.newPage();
    await page.goto(`${BASE}/${HASH}`, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await page.waitForLoadState('networkidle', { timeout: 12000 }).catch(() => undefined);
    if (LOGIN) {
      await loginGuru(page);
      if (TAB) {
        await page.getByRole('navigation', { name: 'Bagian panel guru' }).getByRole('button', { name: TAB, exact: true }).click();
        await page.waitForTimeout(900);
      }
    }
    const hasil = await page.evaluate(UKUR);
    console.log(`\n=== ${tag}|${tema} ${HASH} ${TAB} → dokumen ${hasil.sw}px, viewport ${hasil.vw}px, luap ${hasil.sw - hasil.vw}px ===`);
    for (const baris of hasil.meluap) console.log('  ' + baris);
    if (hasil.jalur.length) console.log('  rantai leluhur (dalam→luar):\n    ' + hasil.jalur.join('\n    '));
    await ctx.close();
  }
}
await browser.close();
