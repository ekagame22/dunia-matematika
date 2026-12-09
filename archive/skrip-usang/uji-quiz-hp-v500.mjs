// ============================================================
// Uji v5.0 — LAYOUT PENGERJAAN SOAL DI HP (pratinjau mode guru,
// aman: hasil tidak dikirim, draf tidak disimpan):
// ukur tinggi HUD + strip daftar nomor + jarak soal dari navbar.
// ============================================================
import { chromium } from 'playwright';
const base = 'http://localhost:3000';
const browser = await chromium.launch();

async function ukur(w, h, label) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 130)));
  try {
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
    const prev = page.locator('button[title^="Pratinjau soal mode guru"]').first();
    await prev.click();
    await page.waitForTimeout(3500);

    const m = await page.evaluate(() => {
      const hud = document.querySelector('header');
      const nav = document.querySelector('[aria-label="Pilih nomor soal"]');
      const chip = nav?.querySelector('button');
      const kartu = [...document.querySelectorAll('h1, h2, h3, [class*="rounded-2xl"]')].find((e) => /soal/i.test(e.textContent) && e.getBoundingClientRect().height > 40);
      const r = (el) => (el ? Math.round(el.getBoundingClientRect().height) : null);
      return {
        tinggiHUD: r(hud),
        adaNav: !!nav,
        tinggiNav: r(nav),
        tinggiChip: r(chip),
        topNav: nav ? Math.round(nav.getBoundingClientRect().top) : null,
        // elemen pertama setelah nav = kartu soal
        topSoal: nav ? Math.round(nav.nextElementSibling?.getBoundingClientRect().top ?? -1) : null,
        jarakSoalDariBawahNavbar: nav ? Math.round(nav.nextElementSibling?.getBoundingClientRect().top - (hud?.getBoundingClientRect().bottom ?? 0)) : null,
      };
    });
    await page.screenshot({ path: `/tmp/audit-v500/quiz-${label}.jpg`, type: 'jpeg', quality: 62 });
    console.log(`[${label}]`, JSON.stringify(m), errs.length ? 'ERR: ' + errs.join('|') : '');
    return m;
  } catch (e) {
    console.log(`[${label}] GAGAL: ${String(e).slice(0, 250)}`);
  }
  await ctx.close();
}

const hp = await ukur(375, 720, 'hp-375');
await ukur(390, 844, 'hp-390');
await ukur(768, 1024, 'tablet-768');
await ukur(1440, 900, 'desktop-1440');
await browser.close();

// assert HP: strip nomor ramping & soal dekat navbar
if (hp) {
  const okNavKecil = hp.tinggiChip !== null && hp.tinggiChip <= 40;
  const okStripRamping = hp.tinggiNav !== null && hp.tinggiNav <= 60;
  const okSoalDekat = hp.jarakSoalDariBawahNavbar !== null && hp.jarakSoalDariBawahNavbar <= 120;
  console.log(`\nASSERT HP: chip≤40px ${okNavKecil ? 'OK' : 'GAGAL(' + hp.tinggiChip + ')'} · strip≤60px ${okStripRamping ? 'OK' : 'GAGAL(' + hp.tinggiNav + ')'} · soal ≤120px di bawah navbar ${okSoalDekat ? 'OK' : 'GAGAL(' + hp.jarakSoalDariBawahNavbar + ')'}`);
}
