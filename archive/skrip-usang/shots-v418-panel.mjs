// ============================================================
// DUNIA MATEMATIKA — Tangkapan layar PANEL GURU v4.18
// Login Firebase → tangkap 7 tab (Nilai · Generate · Materi ·
// Latihan · Analisa · Statistik · Pengaturan) × viewport.
// Juga memicu TOAST info secara AMAN (klik "naikkan" materi
// pertama → "Materi sudah di ujung daftar.").
// Jalankan: node scripts/verifikasi/shots-v418-panel.mjs
// ============================================================
import { chromium } from 'playwright';
import { mkdirSync, existsSync, rmSync } from 'node:fs';

const base = 'http://localhost:3000';
const out = '/tmp/render';
if (!existsSync(out)) mkdirSync(out, { recursive: true });

const errors = [];
let overflowCount = 0;

const browser = await chromium.launch();

async function buatCtx(w, h, tema = 'light') {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  await ctx.addInitScript((t) => {
    try {
      localStorage.setItem('lift-theme', t);
    } catch {}
  }, tema);
  return ctx;
}

async function login(page) {
  await page.goto(base + '/#/guru', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(2500);
  const adaForm = await page.locator('#guru-username').count();
  if (adaForm > 0) {
    await page.fill('#guru-username', 'guru');
    await page.fill('#guru-password', 'dian070399');
    await page.getByRole('button', { name: /^Login/ }).click();
    await page.waitForTimeout(4500); // tunggu Firebase auth + auto-seed
  }
}

async function cekDanAmbil(page, nama) {
  const over = await page.evaluate(() => {
    const d = document.documentElement;
    return d.scrollWidth - d.clientWidth;
  });
  if (over > 1) {
    overflowCount++;
    errors.push(`[${nama}] OVERFLOW HORIZONTAL ${over}px`);
  }
  await page.screenshot({ path: `${out}/v418-panel-${nama}.png` });
  console.log(`OK  ${nama}  (overflow: ${over}px)`);
}

// ---- seri 1: ponsel 375 terang ----
{
  const ctx = await buatCtx(375, 812);
  const page = await ctx.newPage();
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`[375 ${page.url().slice(-20)}] console.error: ${m.text().slice(0, 140)}`);
  });
  page.on('pageerror', (e) => errors.push(`[375] pageerror: ${String(e).slice(0, 140)}`));
  try {
    await login(page);
    await cekDanAmbil(page, 'nilai-375');

    for (const [nama, tabLabel] of [
      ['generate-375', 'Generate AI'],
      ['materi-375', 'Materi'],
      ['latihan-375', 'Latihan'],
      ['pengaturan-375', 'Pengaturan'],
    ]) {
      await page.getByRole('button', { name: new RegExp(`^${tabLabel}`) }).first().click();
      await page.waitForTimeout(2800);
      await cekDanAmbil(page, nama);
    }

    // buka bagian "Data & Backup" di pengaturan (cek gabungan seksi)
    await page.getByRole('button', { name: /Data & Backup/ }).click();
    await page.waitForTimeout(900);
    await cekDanAmbil(page, 'pengaturan-data-375');

    // toast info AMAN: kembali ke materi, klik naikkan materi pertama
    await page.getByRole('button', { name: /^Materi$/ }).first().click();
    await page.waitForTimeout(2800);
    const tombolNaik = page.locator('button[title^="Naikkan urutan"]').first();
    if ((await tombolNaik.count()) > 0) {
      await tombolNaik.click();
      await page.waitForTimeout(700);
      await cekDanAmbil(page, 'toast-ujung-375');
    } else {
      console.log('LEWAT toast (tak ada materi)');
    }
  } catch (e) {
    errors.push(`[375] GAGAL: ${String(e).slice(0, 200)}`);
    console.log('GAGAL seri 375:', String(e).slice(0, 200));
  }
  await ctx.close();
}

// ---- seri 2: laptop 1440 terang ----
{
  const ctx = await buatCtx(1440, 900);
  const page = await ctx.newPage();
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`[1440 ${page.url().slice(-20)}] console.error: ${m.text().slice(0, 140)}`);
  });
  page.on('pageerror', (e) => errors.push(`[1440] pageerror: ${String(e).slice(0, 140)}`));
  try {
    await login(page);
    await cekDanAmbil(page, 'nilai-1440');
    for (const [nama, tabLabel] of [
      ['generate-1440', 'Generate AI'],
      ['materi-1440', 'Materi'],
      ['latihan-1440', 'Latihan'],
      ['analisa-1440', 'Analisa Butir'],
      ['statistik-1440', 'Statistik'],
      ['pengaturan-1440', 'Pengaturan'],
    ]) {
      await page.getByRole('button', { name: new RegExp(`^${tabLabel}`) }).first().click();
      await page.waitForTimeout(2800);
      await cekDanAmbil(page, nama);
    }
    // form generate: pilih Latihan → tingkat soal tampil
    await page.getByRole('button', { name: /^Generate AI/ }).first().click();
    await page.waitForTimeout(2000);
    await page.getByRole('radio', { name: /Latihan Materi/ }).click();
    await page.waitForTimeout(700);
    await cekDanAmbil(page, 'generate-latihan-diff-1440');
  } catch (e) {
    errors.push(`[1440] GAGAL: ${String(e).slice(0, 200)}`);
    console.log('GAGAL seri 1440:', String(e).slice(0, 200));
  }
  await ctx.close();
}

// ---- seri 3: monitor 1920 gelap (materi & latihan) ----
{
  const ctx = await buatCtx(1920, 1000, 'dark');
  const page = await ctx.newPage();
  try {
    await login(page);
    await page.getByRole('button', { name: /^Materi$/ }).first().click();
    await page.waitForTimeout(2800);
    await cekDanAmbil(page, 'materi-1920-gelap');
    await page.getByRole('button', { name: /^Latihan/ }).first().click();
    await page.waitForTimeout(2800);
    await cekDanAmbil(page, 'latihan-1920-gelap');
  } catch (e) {
    errors.push(`[1920] GAGAL: ${String(e).slice(0, 200)}`);
    console.log('GAGAL seri 1920:', String(e).slice(0, 200));
  }
  await ctx.close();
}

await browser.close();
console.log(`\n=== Ringkasan ===`);
console.log(`Overflow horizontal: ${overflowCount} layar`);
if (errors.length) {
  console.log(`\n=== Catatan (${errors.length}) ===`);
  for (const e of errors) console.log('• ' + e);
} else {
  console.log('Tidak ada error console / pageerror.');
}
