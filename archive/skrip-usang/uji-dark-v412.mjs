import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.addInitScript(() => {
  try { localStorage.setItem('lift-theme', 'dark'); } catch {}
});
await page.goto('http://localhost:3000/', { waitUntil: 'load' });
await page.waitForTimeout(2500);
const isDark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
console.log('kelas .dark terpasang:', isDark);
await page.screenshot({ path: '/tmp/render/home-dark.png', fullPage: true });
console.log('dark captured');
await browser.close();
