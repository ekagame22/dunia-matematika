// ============================================================
// Uji TOAST v4.18 (aman & reversibel):
// toggle "sembunyikan" materi TERAKHIR → tangkap toast →
// toggle kembali → pastikan status kembali "Tampil".
// ============================================================
import { chromium } from 'playwright';
import { mkdirSync, existsSync } from 'node:fs';

const base = 'http://localhost:3000';
const out = '/tmp/render';
if (!existsSync(out)) mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 375, height: 812 } });
const page = await ctx.newPage();
const errors = [];
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`console.error: ${m.text().slice(0, 140)}`);
});

try {
  await page.goto(base + '/#/guru', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(2500);
  if ((await page.locator('#guru-username').count()) > 0) {
    await page.fill('#guru-username', 'guru');
    await page.fill('#guru-password', 'dian070399');
    await page.getByRole('button', { name: /^Login/ }).click();
    await page.waitForTimeout(4500);
  }
  await page.getByRole('button', { name: /^Materi$/ }).first().click();
  await page.waitForTimeout(3000);

  const mataButtons = page.locator('button[title^="Tampil ke siswa"], button[title^="Disembunyikan"]');
  const n = await mataButtons.count();
  console.log(`materi ditemukan: ${n}`);
  if (n === 0) throw new Error('tidak ada materi');

  const target = mataButtons.nth(n - 1); // materi terakhir
  const judulAwal = await target.getAttribute('aria-label');
  console.log('target:', judulAwal);

  // 1) sembunyikan → toast muncul
  await target.click();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${out}/v418-toast-hapus-sem bunyikan.png`.replace(' ', '') });
  const toast1 = await page.locator('button[role="status"], button[role="alert"]').allTextContents();
  console.log('toast #1:', toast1);

  // pastikan toast hilang sendiri (±3,2 dtk)
  await page.waitForTimeout(3600);
  const toastMasih = await page.locator('button[role="status"], button[role="alert"]').count();
  console.log('toast auto-tutup:', toastMasih === 0 ? 'OK' : `MASIH ADA (${toastMasih})`);

  // 2) tampilkan kembali → status pulih
  await mataButtons.nth(n - 1).click();
  await page.waitForTimeout(1200);
  const toast2 = await page.locator('button[role="status"], button[role="alert"]').allTextContents();
  console.log('toast #2:', toast2);
  await page.screenshot({ path: `${out}/v418-toast-tampilkan.png` });
  console.log('status pulih: cek tangkapan');
} catch (e) {
  errors.push(String(e).slice(0, 200));
  console.log('GAGAL:', String(e).slice(0, 200));
}

await browser.close();
console.log(errors.length ? `ERRORS: ${errors.join(' | ')}` : 'TANPA ERROR');
