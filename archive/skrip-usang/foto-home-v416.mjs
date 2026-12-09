// Tangkapan ulang beranda setelah justify-center (1440 & 1920)
import { chromium } from 'playwright';
const browser = await chromium.launch();
for (const w of [1440, 1920]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 900 } });
  const page = await ctx.newPage();
  await page.goto('http://localhost:3000/#/', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2600);
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  await page.screenshot({ path: `/tmp/v416-home-${w}-terang-v2.png` });
  console.log(`OK home-${w} (overflow ${over}px)`);
  await ctx.close();
}
await browser.close();
