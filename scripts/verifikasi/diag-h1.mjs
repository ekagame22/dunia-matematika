// Diagnostik: kenapa h1 tidak memakai Bricolage?
import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://localhost:3000/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('h1', { timeout: 30000 });
  await page.waitForTimeout(2500);

  const d = await page.evaluate(() => {
    const h1 = document.querySelector('h1');
    const cs = getComputedStyle(h1);
    return {
      h1Teks: h1?.textContent?.slice(0, 30),
      bodyClass: document.body.className.slice(0, 200),
      varBricolage_diH1: cs.getPropertyValue('--font-bricolage').trim().slice(0, 60),
      varDisplay_diH1: cs.getPropertyValue('--font-display').trim().slice(0, 90),
      h1FontFamily: cs.fontFamily.slice(0, 60),
      h1FontFamilyAsli: cs.getPropertyValue('font-family').slice(0, 60),
      fontDisplayClass_span: (() => {
        const el = document.querySelector('.font-display');
        return el ? getComputedStyle(el).fontFamily.slice(0, 60) : 'tidak ada elemen';
      })(),
    };
  });
  console.log(JSON.stringify(d, null, 2));
  await browser.close();
})();
