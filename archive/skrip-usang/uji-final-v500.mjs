// Verifikasi akhir v5.0.0: server 200 + versi tampil + CHANGELOG 3 entri (5.0.0 teratas)
import { chromium } from 'playwright';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errs = [];
page.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 120)));
await page.goto('http://localhost:3000/#/guru', { waitUntil: 'domcontentloaded', timeout: 30000 });
await page.waitForTimeout(2500);
if ((await page.locator('#guru-username').count()) > 0) {
  await page.fill('#guru-username', 'guru');
  await page.fill('#guru-password', 'dian070399');
  await page.getByRole('button', { name: /^Login/ }).click();
  await page.waitForTimeout(4500);
}
await page.getByRole('button', { name: 'Pengaturan' }).first().click();
await page.waitForTimeout(2600);
// cari seksi Informasi Website
const info = await page.evaluate(() => {
  const t = document.body.innerText;
  return {
    versiTampil: (t.match(/5\.0\.0/g) || []).length > 0,
    ada5: t.includes('Panduan analisa 2 kolom'),
    ada418: t.includes('Generate AI lebih pintar'),
    ada417: t.includes('Notifikasi guru dirampingkan'),
    ada416: t.includes('Redesign premium menyeluruh'), // harus FALSE (terarsip)
  };
});
console.log('CHANGELOG UI:', JSON.stringify(info), errs.length ? 'ERR:' + errs.join('|') : '· 0 console error');
await page.screenshot({ path: '/tmp/audit-v500/guru-pengaturan-final.jpg', type: 'jpeg', quality: 62 });
await browser.close();
const ok = info.versiTampil && info.ada5 && info.ada418 && info.ada417 && !info.ada416 && errs.length === 0;
console.log(ok ? 'FINAL: LULUS' : 'FINAL: PERIKSA LAGI');
