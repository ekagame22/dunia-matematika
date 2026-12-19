// Screenshot beranda utk verifikasi font baru (Bricolage + Caveat)
import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch();
  // desktop light
  const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await desktop.goto('http://localhost:3000/', { waitUntil: 'domcontentloaded' });
  await desktop.waitForSelector('h1', { timeout: 30000 });
  await desktop.waitForTimeout(2500);
  await desktop.screenshot({ path: '/tmp/render/beranda-desktop.png' });
  // dark mode
  await desktop.evaluate(() => {
    localStorage.setItem('lift-theme', 'dark');
    document.documentElement.classList.add('dark');
  });
  await desktop.waitForTimeout(900);
  await desktop.screenshot({ path: '/tmp/render/beranda-dark.png' });
  // mobile light
  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await mobile.goto('http://localhost:3000/', { waitUntil: 'domcontentloaded' });
  await mobile.waitForSelector('h1', { timeout: 30000 });
  await mobile.waitForTimeout(2500);
  await mobile.screenshot({ path: '/tmp/render/beranda-mobile.png' });
  await browser.close();
  console.log('OK — 3 tangkapan disimpan');
})();
