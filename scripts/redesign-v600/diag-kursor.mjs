// ============================================================
// DUNIA MATEMATIKA — diagnosis kursor (v6.0)
// Menghitung kontrol yang bisa diklik tetapi TIDAK menunjukkan kursor
// tangan (Tailwind v4 tidak lagi memberi cursor:pointer pada tombol).
// Pemakaian:
//   DM_BASE=http://localhost:3100 DM_HASH="#/" node scripts/redesign-v600/diag-kursor.mjs
//   DM_TAB="Generate AI"  → setelah login guru, buka tab itu dulu
// ============================================================
import { chromium } from 'playwright';
import { bukaKonteks, loginGuru } from '../verifikasi/audit-lib.mjs';

const base = process.env.DM_BASE ?? 'http://localhost:3000';
const hash = process.env.DM_HASH ?? '#/';
const tab = process.env.DM_TAB ?? '';
const vp = (process.env.DM_VP ?? '375').split(',').map(Number);

const browser = await chromium.launch();
const ctx = await bukaKonteks(browser, vp[0] ?? 375, vp[1] ?? 740, 'light');
const page = await ctx.newPage();
await page.goto(base + '/' + hash, { waitUntil: 'domcontentloaded', timeout: 45000 });
await page.locator('#konten-utama').waitFor({ timeout: 30000 });
if (tab || hash.startsWith('#/guru')) {
  await page.locator('#guru-username').waitFor({ timeout: 30000 }).catch(() => undefined);
  await loginGuru(page);
}
if (tab) {
  const nav = page.getByRole('navigation', { name: 'Bagian panel guru' });
  await nav.first().waitFor({ timeout: 30000 }).catch(() => undefined);
  await nav.getByRole('button', { name: tab, exact: true }).click();
}
await page.waitForTimeout(2500);

const hasil = await page.evaluate(() => {
  const pilih = 'button, [role="button"], a[href], summary, select, [role="tab"], [role="switch"], [role="radio"], [role="checkbox"]';
  const semua = [...document.querySelectorAll(pilih)].filter((el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.pointerEvents !== 'none';
  });
  const tanpaTangan = semua.filter((el) => {
    const cs = getComputedStyle(el);
    const mati = el.matches(':disabled') || el.getAttribute('aria-disabled') === 'true';
    return !mati && cs.cursor !== 'pointer';
  });
  const ringkas = tanpaTangan.map((el) => ({
    tag: el.tagName.toLowerCase(),
    nama: (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40),
    kursor: getComputedStyle(el).cursor,
    kelas: String(el.className.baseVal ?? el.className).slice(0, 70),
    induk: el.parentElement ? el.parentElement.tagName.toLowerCase() + '.' + String(el.parentElement.className).slice(0, 40) : '',
  }));
  return { total: semua.length, tanpaTangan: tanpaTangan.length, ringkas };
});
console.log(`hash=${hash}${tab ? ' tab=' + tab : ''} — kontrol terlihat: ${hasil.total} · tanpa kursor tangan: ${hasil.tanpaTangan}`);
for (const r of hasil.ringkas) console.log(`  ${r.tag} "${r.nama}" [${r.kursor}] .${r.kelas}  ← ${r.induk}`);
await browser.close();
