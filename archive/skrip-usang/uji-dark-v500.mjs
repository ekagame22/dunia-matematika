// Uji DARK MODE v5.0 — layar yang berubah: guru materi/latihan (kartu abu),
// analisa (2 kolom), kuis HP (strip nomor ringkas)
import { chromium } from 'playwright';
import fs from 'node:fs';
const base = 'http://localhost:3000';
const OUT = '/tmp/audit-v500';
const browser = await chromium.launch();
const hasil = [];

async function gelap(url, label, { login = false, click = null } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 120)));
  try {
    await page.goto(base + url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(2500);
    // nyalakan mode gelap lewat tombol tema bila ada (localStorage lebih andal)
    await page.evaluate(() => {
      try { localStorage.setItem('lift-theme', 'dark'); } catch {}
    });
    await page.reload();
    await page.waitForTimeout(2500);
    if (login && (await page.locator('#guru-username').count()) > 0) {
      await page.fill('#guru-username', 'guru');
      await page.fill('#guru-password', 'dian070399');
      await page.getByRole('button', { name: /^Login/ }).click();
      await page.waitForTimeout(4500);
    }
    if (click) {
      await page.getByRole('button', { name: click }).first().click();
      await page.waitForTimeout(2400);
    }
    const dark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
    const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    await page.screenshot({ path: `${OUT}/dark-${label}.jpg`, type: 'jpeg', quality: 62 });
    console.log(`[dark-${label}] gelap=${dark} overflow=${m.sw - m.cw > 1 ? m.sw - m.cw + 'px' : 'ok'}${errs.length ? ' ERR: ' + errs.join('|') : ''}`);
    hasil.push({ label, dark, overflow: m.sw - m.cw, errs });
  } catch (e) {
    console.log(`[dark-${label}] GAGAL ${String(e).slice(0, 180)}`);
  }
  await ctx.close();
}

// kunci tema: cek nama penyimpanan tema dulu — fallback klik bulan/siramata
await gelap('/#/', 'home');
await gelap('/#/analisa', 'analisa');
await gelap('/#/guru', 'guru-materi', { login: true, click: /^Materi$/ });
await gelap('/#/guru', 'guru-latihan', { login: true, click: /^Latihan$/ });
await browser.close();
console.log('\nSELESAI:', JSON.stringify(hasil.map((h) => ({ l: h.label, dark: h.dark, ov: h.overflow }))));
