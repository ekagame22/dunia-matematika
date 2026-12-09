// Verifikasi STRIP "Akun Guru aktif" v4.18: login Firebase sungguhan
// → buka beranda → strip harus NEMPEL di bawah navbar (sub-bar).
// Tangkap 375 terang, 1440 terang, 375 gelap.
import { chromium } from 'playwright';
import { mkdirSync, existsSync } from 'node:fs';

const base = 'http://localhost:3000';
const out = '/tmp/render';
if (!existsSync(out)) mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const errors = [];

async function seri(w, h, tema, nama) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  await ctx.addInitScript(
    (t) => {
      try {
        localStorage.setItem('lift-theme', t);
      } catch {}
    },
    tema,
  );
  const page = await ctx.newPage();
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`[${nama}] ${m.text().slice(0, 140)}`);
  });
  try {
    // login dulu di #/guru (sesi Firebase tersimpan di context ini)
    await page.goto(base + '/#/guru', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(2500);
    if ((await page.locator('#guru-username').count()) > 0) {
      await page.fill('#guru-username', 'guru');
      await page.fill('#guru-password', 'dian070399');
      await page.getByRole('button', { name: /^Login/ }).click();
      await page.waitForTimeout(4500);
    }
    // kembali ke beranda — strip harus tampil menempel navbar
    await page.goto(base + '/#/', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(2800);

    // cek STRIP ada & berada DI DALAM header sticky (nempel navbar)
    const info = await page.evaluate(() => {
      const strip = document.querySelector('[aria-label="Akun guru aktif"]');
      if (!strip) return { ada: false };
      const header = strip.closest('header');
      const nav = header?.querySelector('nav');
      const stripRect = strip.getBoundingClientRect();
      const navRect = nav?.getBoundingClientRect();
      const computed = strip ? getComputedStyle(strip) : null;
      return {
        ada: true,
        diHeader: Boolean(header),
        gapKeNavbar: navRect ? Math.round(stripRect.top - navRect.bottom) : null,
        tinggiStrip: Math.round(stripRect.height),
        satuBaris: Math.round(stripRect.height) <= 44,
        bg: computed?.backgroundColor ?? '',
        borderAtas: computed?.borderTopWidth ?? '',
      };
    });
    console.log(`${nama}:`, JSON.stringify(info));

    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    await page.screenshot({ path: `${out}/v418-strip-${nama}.png` });
    console.log(`  tangkap OK (overflow ${over}px)`);

    // gulir ke bawah — strip harus ikut melekat (sticky header)
    await page.evaluate(() => window.scrollTo({ top: 400 }));
    await page.waitForTimeout(600);
    const sticky = await page.evaluate(() => {
      const strip = document.querySelector('[aria-label="Akun guru aktif"]');
      if (!strip) return { ada: false };
      const r = strip.getBoundingClientRect();
      return { ada: true, top: Math.round(r.top), masihTerlihat: r.top >= 0 && r.bottom <= 120 };
    });
    console.log(`  saat digulir:`, JSON.stringify(sticky));
    await page.screenshot({ path: `${out}/v418-strip-${nama}-scroll.png` });
  } catch (e) {
    errors.push(`[${nama}] ${String(e).slice(0, 180)}`);
    console.log(`GAGAL ${nama}:`, String(e).slice(0, 180));
  }
  await ctx.close();
}

await seri(375, 812, 'light', '375-terang');
await seri(1440, 900, 'light', '1440-terang');
await seri(375, 812, 'dark', '375-gelap');

await browser.close();
console.log(errors.length ? `ERRORS: ${errors.join(' | ')}` : 'TANPA ERROR');
