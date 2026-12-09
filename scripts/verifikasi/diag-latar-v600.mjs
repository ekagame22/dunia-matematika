// Diagnostik cepat: why does an element report a gradient background?
import { chromium } from 'playwright';
const base = process.env.DM_BASE ?? 'http://localhost:3000';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 375, height: 720 } });
await ctx.addInitScript(() => localStorage.setItem('lift-theme', 'light'));
const page = await ctx.newPage();
await page.goto(base + '/#/', { waitUntil: 'domcontentloaded' });
await page.waitForLoadState('networkidle', { timeout: 12000 }).catch(() => {});
await page.waitForTimeout(1500);
const out = await page.evaluate(() => {
  const p = [...document.querySelectorAll('p')].find((e) => e.innerText?.startsWith('Pelajari'));
  const chain = [];
  for (let e = p; e; e = e.parentElement) {
    const cs = getComputedStyle(e);
    chain.push(`${e.tagName.toLowerCase()}.${[...e.classList].slice(0, 4).join('.')} | bg=${cs.backgroundColor} | img=${cs.backgroundImage.slice(0, 150)}`);
  }
  return { color: getComputedStyle(p).color, chain };
});
console.log(out.color);
console.log(out.chain.join('\n'));
await browser.close();
