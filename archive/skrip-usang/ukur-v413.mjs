// Ukur metrik ringan v4.13: DOM elemen + resource + transfer di #/analisa & beranda
import { chromium } from 'playwright';
const browser = await chromium.launch();
for (const [nama, url] of [['beranda', 'http://localhost:3000/'], ['analisa', 'http://localhost:3000/#/analisa']]) {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  let transfer = 0, res = 0;
  p.on('response', (r) => { transfer += Number(r.headers()['content-length'] ?? 0); res++; });
  await p.goto(url, { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(4000);
  const dom = await p.evaluate(() => document.querySelectorAll('*').length);
  console.log(`${nama}: DOM=${dom} elemen · resource=${res} · transfer≈${(transfer/1024).toFixed(1)}KB`);
  await p.close();
}
await browser.close();
