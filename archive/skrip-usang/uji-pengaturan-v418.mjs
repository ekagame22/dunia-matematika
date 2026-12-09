// Re-verifikasi Pengaturan setelah perbaikan SubLabel (ikon sejajar baris pertama)
import { chromium } from 'playwright';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 375, height: 812 } });
const page = await ctx.newPage();
await page.goto('http://localhost:3000/#/guru', { waitUntil: 'domcontentloaded', timeout: 30000 });
await page.waitForTimeout(2500);
if ((await page.locator('#guru-username').count()) > 0) {
  await page.fill('#guru-username', 'guru');
  await page.fill('#guru-password', 'dian070399');
  await page.getByRole('button', { name: /^Login/ }).click();
  await page.waitForTimeout(4500);
}
await page.getByRole('button', { name: /^Pengaturan|Atur$/ }).first().click();
await page.waitForTimeout(2800);
// buka Profil (sudah default terbuka) — ukur SubLabel keamanan akun
const ukur = await page.evaluate(() => {
  const label = [...document.querySelectorAll('p')].find((p) => p.textContent.toUpperCase().includes('KEAMANAN AKUN'));
  if (!label) return { ada: false };
  const icon = label.querySelector('span');
  const teks = label.lastElementChild;
  const ir = icon.getBoundingClientRect();
  const tr = teks.getBoundingClientRect();
  return {
    ada: true,
    barisTeks: Math.round(tr.height / 17), // ±17px per baris
    ikonSejajarBarisPertama: Math.abs(ir.top - tr.top) < 6,
    ikonDalamLabel: ir.top >= tr.top - 2 && ir.bottom <= tr.bottom + 2,
  };
});
console.log('SubLabel Keamanan Akun:', JSON.stringify(ukur));
await page.screenshot({ path: '/tmp/render/v418-pengaturan-profil-375-fix.png' });
// Data & Backup
await page.getByRole('button', { name: /Data & Backup/ }).click();
await page.waitForTimeout(900);
await page.screenshot({ path: '/tmp/render/v418-pengaturan-data-375-fix.png' });
console.log('tangkap OK');
await browser.close();
