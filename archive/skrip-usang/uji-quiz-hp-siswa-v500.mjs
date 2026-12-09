// Ukur ulang jarak soal↔navbar di HP TANPA banner pratinjau (simulasi siswa asli)
import { chromium } from 'playwright';
const base = 'http://localhost:3000';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 375, height: 720 } });
const page = await ctx.newPage();
await page.goto(base + '/#/guru', { waitUntil: 'domcontentloaded', timeout: 30000 });
await page.waitForTimeout(2500);
if ((await page.locator('#guru-username').count()) > 0) {
  await page.fill('#guru-username', 'guru');
  await page.fill('#guru-password', 'dian070399');
  await page.getByRole('button', { name: /^Login/ }).click();
  await page.waitForTimeout(4500);
}
await page.getByRole('button', { name: 'Latihan' }).first().click();
await page.waitForTimeout(2800);
await page.locator('button[title^="Pratinjau soal mode guru"]').first().click();
await page.waitForTimeout(3500);
const m = await page.evaluate(() => {
  // sembunyikan banner pratinjau (elemen violet flex pertama di main) —
  // siswa asli tidak melihatnya
  const banner = [...document.querySelectorAll('main > div')].find((d) => /Pratinjau guru/.test(d.textContent));
  if (banner) banner.style.display = 'none';
  const hud = document.querySelector('header');
  const nav = document.querySelector('[aria-label="Pilih nomor soal"]');
  const soal = nav?.nextElementSibling;
  return {
    bannerDisembunyikan: !!banner,
    hudBawah: Math.round(hud.getBoundingClientRect().bottom),
    topNav: Math.round(nav.getBoundingClientRect().top),
    tinggiNav: Math.round(nav.getBoundingClientRect().height),
    topSoal: Math.round(soal.getBoundingClientRect().top),
    jarak: Math.round(soal.getBoundingClientRect().top - hud.getBoundingClientRect().bottom),
  };
});
console.log(JSON.stringify(m, null, 1));
await page.screenshot({ path: '/tmp/audit-v500/quiz-hp-siswa.jpg', type: 'jpeg', quality: 62 });
await browser.close();
const ok = m.jarak <= 100;
console.log(`\nASSERT (siswa asli, tanpa banner): soal ≤100px di bawah navbar → ${ok ? 'OK' : 'GAGAL'} (${m.jarak}px)`);
