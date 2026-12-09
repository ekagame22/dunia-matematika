// AUDIT v5.0 — layar publik + panel guru + pratinjau pengerjaan soal
// Ukuran: 375 (HP) · 768 (tablet) · 1440 (laptop) · 1920 (monitor)
// Cek: console error · overflow horizontal · tangkapan layar kunci
import { chromium } from 'playwright';
import fs from 'node:fs';

const base = 'http://localhost:3000';
const OUT = '/tmp/audit-v500';
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const errors = [];
const shots = [];

async function auditPage(url, { w, h, label, click = null, wait = 2600, login = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await ctx.newPage();
  const consoleErrs = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrs.push(m.text().slice(0, 160));
  });
  page.on('pageerror', (e) => consoleErrs.push('PAGEERROR: ' + String(e).slice(0, 160)));
  try {
    await page.goto(base + url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(wait);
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
    const m = await page.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      cw: document.documentElement.clientWidth,
      sh: document.documentElement.scrollHeight,
    }));
    const overflow = m.sw - m.cw;
    const file = `${OUT}/${label}.jpg`;
    await page.screenshot({ path: file, type: 'jpeg', quality: 62 });
    shots.push(file);
    const status = overflow > 1 ? `OVERFLOW ${overflow}px` : 'ok';
    console.log(`[${label}] ${status} (h=${m.sh})${consoleErrs.length ? ' ERR: ' + consoleErrs.join(' | ') : ''}`);
    errors.push({ label, overflow, consoleErrs });
  } catch (e) {
    console.log(`[${label}] GAGAL: ${String(e).slice(0, 200)}`);
    errors.push({ label, fail: String(e).slice(0, 200) });
  }
  await ctx.close();
}

// ---- layar publik ----
for (const [w, h, tag] of [[375, 720, '375'], [768, 1024, '768'], [1440, 900, '1440'], [1920, 1080, '1920']]) {
  await auditPage('/#/', { w, h, label: `home-${tag}` });
  await auditPage('/#/kelas/7', { w, h, label: `kelas-${tag}` });
  await auditPage('/#/analisa', { w, h, label: `analisa-${tag}` });
  await auditPage('/#/panduan', { w, h, label: `panduan-${tag}` });
}

// ---- panel guru: tab Materi & Latihan & Analisa (kartu baru + panduan 2 kolom) ----
await auditPage('/#/guru', { w: 1440, h: 900, label: 'guru-materi-1440', login: true, click: /^Materi$/ });
await auditPage('/#/guru', { w: 375, h: 720, label: 'guru-materi-375', login: true, click: /^Materi$/ });
await auditPage('/#/guru', { w: 1440, h: 900, label: 'guru-latihan-1440', login: true, click: /^Latihan$/ });
await auditPage('/#/guru', { w: 375, h: 720, label: 'guru-latihan-375', login: true, click: /^Latihan$/ });
await auditPage('/#/guru', { w: 1440, h: 900, label: 'guru-analisa-1440', login: true, click: /^Analisa/ });
await auditPage('/#/guru', { w: 768, h: 1024, label: 'guru-analisa-768', login: true, click: /^Analisa/ });
await auditPage('/#/guru', { w: 375, h: 720, label: 'guru-analisa-375', login: true, click: /^Analisa/ });
await auditPage('/#/guru', { w: 1440, h: 900, label: 'guru-pengaturan-1440', login: true, click: /^Pengaturan$/ });

await browser.close();
const bad = errors.filter((e) => (e.overflow ?? 0) > 1 || (e.consoleErrs && e.consoleErrs.length) || e.fail);
console.log(`\nRINGKASAN: ${errors.length} layar · ${bad.length} bermasalah`);
if (bad.length) console.log(JSON.stringify(bad, null, 1));
