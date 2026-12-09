// Uji viewport TERSEMPIT 320px: strip guru navbar + nav panel + kartu materi
import { chromium } from 'playwright';
const browser = await chromium.launch();
const errors = [];
let overflow = 0;

async function cekOverflow(page, nama) {
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (over > 1) {
    overflow++;
    errors.push(`[${nama}] OVERFLOW ${over}px`);
  }
  console.log(`${nama}: overflow ${over}px`);
}

// 1) beranda + login guru (strip)
{
  const ctx = await browser.newContext({ viewport: { width: 320, height: 640 } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`[home320] ${String(e).slice(0, 120)}`));
  await page.goto('http://localhost:3000/#/guru', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(2500);
  if ((await page.locator('#guru-username').count()) > 0) {
    await page.fill('#guru-username', 'guru');
    await page.fill('#guru-password', 'dian070399');
    await page.getByRole('button', { name: /^Login/ }).click();
    await page.waitForTimeout(4500);
  }
  await page.goto('http://localhost:3000/#/', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2600);
  const strip = await page.evaluate(() => {
    const s = document.querySelector('[aria-label="Akun guru aktif"]');
    if (!s) return { ada: false };
    const r = s.getBoundingClientRect();
    return { ada: true, satuBaris: r.height <= 44, tinggi: Math.round(r.height), kananMuat: r.right <= document.documentElement.clientWidth };
  });
  console.log('strip-320:', JSON.stringify(strip));
  await cekOverflow(page, 'home-guru-320');
  await page.screenshot({ path: '/tmp/render/v418-home-guru-320.png' });
  await ctx.close();
}

// 2) panel guru nav + materi
{
  const ctx = await browser.newContext({ viewport: { width: 320, height: 640 } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`[panel320] ${String(e).slice(0, 120)}`));
  await page.goto('http://localhost:3000/#/guru', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(2500);
  if ((await page.locator('#guru-username').count()) > 0) {
    await page.fill('#guru-username', 'guru');
    await page.fill('#guru-password', 'dian070399');
    await page.getByRole('button', { name: /^Login/ }).click();
    await page.waitForTimeout(4500);
  }
  await cekOverflow(page, 'panel-nilai-320');
  await page.getByRole('button', { name: /^Materi$/ }).first().click();
  await page.waitForTimeout(2800);
  await cekOverflow(page, 'panel-materi-320');
  await page.screenshot({ path: '/tmp/render/v418-panel-materi-320.png' });
  await ctx.close();
}

await browser.close();
console.log(overflow === 0 && errors.length === 0 ? 'SEMUA BERSIH' : `MASALAH: ${errors.join(' | ')}`);
