import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await b.newPage();
await p.goto('https://dunia-matematika-fqmt.zai-ai.site/', { waitUntil: 'domcontentloaded' });
await p.waitForSelector('h1', { timeout: 30000 });
await p.waitForTimeout(2500);
const r = await p.evaluate(() => {
  const h1 = document.querySelector('h1');
  const cs = getComputedStyle(h1);
  return {
    h1: cs.fontFamily.slice(0, 40),
    varDisplay: cs.getPropertyValue('--font-display').trim().slice(0, 70) || '(KOSONG)',
  };
});
console.log(JSON.stringify(r));
await b.close();
