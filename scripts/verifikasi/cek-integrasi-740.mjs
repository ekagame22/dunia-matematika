// Verifikasi programatik integrasi v7.4.0 (tanpa lihat gambar)
import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });

  await page.goto('http://localhost:3000/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('h1', { timeout: 30000 });
  await page.waitForTimeout(3000);

  const hasil = await page.evaluate(async () => {
    await document.fonts.ready;
    const h1 = document.querySelector('h1');
    const sub = [...document.querySelectorAll('p')].find((p) => p.textContent?.includes('Belajar matematika SMP'));
    const pita = document.querySelector('section[aria-label="Ringkasan konten platform"]');
    const alur = !!document.querySelector('section[aria-label="Alur belajar di Dunia Matematika"]');
    const langkah = [...document.querySelectorAll('section')].filter((s) => /01|02|03/.test(s.textContent || '')).length;
    const navbarBrand = document.querySelector('header a span');
    return {
      fontBricolageLoaded: document.fonts.check('700 32px "Bricolage Grotesque"'),
      fontCaveatLoaded: document.fonts.check('700 24px "Caveat"'),
      h1Family: h1 ? getComputedStyle(h1).fontFamily.slice(0, 40) : null,
      subFamily: sub ? getComputedStyle(sub).fontFamily.slice(0, 30) : null,
      subText: sub?.textContent?.trim().slice(0, 40),
      pitaRingkasanAda: !!pita,
      pitaIsi: pita?.textContent?.replace(/\s+/g, ' ').trim().slice(0, 80) || null,
      judulAlurAda: alur,
      navbarBrandFamily: navbarBrand ? getComputedStyle(navbarBrand).fontFamily.slice(0, 30) : null,
      jumlahFontTerpakai: document.fonts.check('700 32px "Bricolage Grotesque"') && document.fonts.check('700 24px "Caveat"') ? 'OK' : 'GAGAL',
    };
  });

  console.log(JSON.stringify(hasil, null, 2));
  console.log('ERROR HALAMAN:', errors.length === 0 ? 'tidak ada' : errors.slice(0, 3));

  // mobile: pastikan tidak ada overflow horizontal
  const m = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await m.goto('http://localhost:3000/', { waitUntil: 'domcontentloaded' });
  await m.waitForSelector('h1', { timeout: 30000 });
  await m.waitForTimeout(2000);
  const overflow = await m.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  console.log('OVERFLOW-X MOBILE (px):', overflow, overflow <= 0 ? 'AMAN' : 'BAHAYA');
  await browser.close();
})();
