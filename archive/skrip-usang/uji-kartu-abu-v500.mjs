// Audit kartu materi/latihan per kelas — cari status abu-abu (disembunyikan)
import { chromium } from 'playwright';
const base = 'http://localhost:3000';
const browser = await chromium.launch();
const log = (...a) => console.log(...a);

async function cek(tabLabel, file) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  try {
    await page.goto(base + '/#/guru', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(2500);
    if ((await page.locator('#guru-username').count()) > 0) {
      await page.fill('#guru-username', 'guru');
      await page.fill('#guru-password', 'dian070399');
      await page.getByRole('button', { name: /^Login/ }).click();
      await page.waitForTimeout(4500);
    }
    const tabBtn = page.getByRole('button', { name: tabLabel }).first();
    await tabBtn.click();
    await page.waitForTimeout(2600);
    log(`\n###### TAB ${tabLabel} terbuka`);
    for (const k of ['Kelas 7', 'Kelas 8', 'Kelas 9']) {
      const btn = page.getByRole('radio', { name: k, exact: true }).first();
      const n = await btn.count();
      if (n > 0) {
        await btn.click();
        await page.waitForTimeout(2200);
        const info = await page.evaluate(() => {
          const kartu = [...document.querySelectorAll('div.hover-lift')];
          return kartu.map((k) => {
            const rail = k.querySelector(':scope > span.absolute');
            const judulEl = [...k.querySelectorAll('p')].find((p) => p.textContent.trim().length > 6);
            const chipKode = k.querySelector('.font-mono');
            return {
              judul: (judulEl?.textContent.trim() || chipKode?.textContent.trim() || '?').slice(0, 34),
              rail: rail ? (getComputedStyle(rail).backgroundImage || getComputedStyle(rail).backgroundColor).slice(0, 46) : null,
              bg: getComputedStyle(k).backgroundColor,
            };
          });
        });
        log(`=== ${k}: ${info.length} kartu ===`);
        for (const c of info) log(`  ${c.judul.padEnd(36)} rail=${String(c.rail).padEnd(48)} bg=${c.bg}`);
      } else {
        log(`=== ${k}: tombol kelas tidak ditemukan`);
      }
    }
    await page.screenshot({ path: file, type: 'jpeg', quality: 62 });
    log(`tangkapan: ${file}`);
  } catch (e) {
    log(`GAGAL ${tabLabel}: ${String(e).slice(0, 250)}`);
  }
  await ctx.close();
}

await cek('Materi', '/tmp/audit-v500/guru-materi-k89.jpg');
await cek('Latihan', '/tmp/audit-v500/guru-latihan-k89.jpg');
await browser.close();
log('SELESAI');
