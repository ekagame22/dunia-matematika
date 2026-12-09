// TANGKAP LAYAR HASIL v7.2.0 — menjalankan kuis nyata sampai layar hasil,
// lalu menyimpan tangkapan untuk verifikasi visual desain baru:
//   /tmp/hasil-720/hasil-light.png   (layar hasil lengkap, tema terang)
//   /tmp/hasil-720/pembahasan-light.png (bagian pembahasan digulir)
//   /tmp/hasil-720/hasil-dark.png    (tema gelap)
// Pemakaian: DM_BASE=http://localhost:3000 node scripts/verifikasi/tangkap-hasil-720.mjs
import { chromium } from 'playwright';
import { bukaKonteks, loginGuru } from './audit-lib.mjs';

const BASE = process.env.DM_BASE ?? 'http://localhost:3000';
const DIR = '/tmp/hasil-720';

const browser = await chromium.launch();

// ---------- 1) kode akses latihan dari panel guru ----------
let kodeAkses = '';
{
  const gctx = await bukaKonteks(browser, 1280, 900, 'light');
  const gpage = await gctx.newPage();
  await gpage.goto(`${BASE}/#/guru`, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await gpage.locator('#konten-utama').waitFor({ timeout: 30000 });
  await gpage.locator('#guru-username').waitFor({ timeout: 30000 }).catch(() => undefined);
  await loginGuru(gpage);
  const navGuru = gpage.getByRole('navigation', { name: 'Bagian panel guru' });
  await navGuru.first().waitFor({ timeout: 30000 }).catch(() => undefined);
  await gpage.getByRole('button', { name: /^Latihan/ }).first().click();
  await gpage.waitForTimeout(1500);
  await gpage.getByRole('button', { name: /bagikan latihan operasi bilangan bulat ke siswa/i }).first().click();
  await gpage.waitForTimeout(800);
  kodeAkses = ((await gpage.locator('.font-mono').first().innerText().catch(() => '')) ?? '').trim();
  console.log('kode akses:', kodeAkses ? '****' : '(kosong)');
  await gctx.close();
}

// ---------- 2) alur siswa sampai layar hasil ----------
const ctx = await bukaKonteks(browser, 1280, 900, 'light');
const page = await ctx.newPage();
await page.goto(`${BASE}/#/kelas/7`, { waitUntil: 'domcontentloaded', timeout: 45000 });
await page.locator('#konten-utama').waitFor({ timeout: 30000 });
await page.waitForTimeout(1500);
await page.getByRole('button', { name: /latihan operasi bilangan bulat/i }).first().click();
await page.waitForTimeout(1000);

await page.locator('input').nth(0).fill('Siswa Uji');
await page.locator('input').nth(1).fill('7A');
if (kodeAkses) await page.locator('input').nth(2).fill(kodeAkses);
await page.getByRole('button', { name: /lanjut|mulai|simpan|buka/i }).first().click();
await page.waitForTimeout(1000);

const mulaiKerja = page.getByRole('button', { name: /mulai mengerjakan|mulai pengerjaan|lanjutkan/i }).first();
if (await mulaiKerja.isVisible().catch(() => false)) {
  await mulaiKerja.click();
  await page.waitForTimeout(1200);
}

// jawab semua soal: campuran A/B agar ada benar & salah di pembahasan.
// Soal 1 sudah aktif — jawab langsung; soal berikutnya lompat lewat chip.
const opsiA = page.getByRole('button', { name: /^Jawaban A:/ }).first();
await opsiA.waitFor({ timeout: 20000 });
for (let i = 1; i <= 25; i++) {
  const target = i % 3 === 0 ? 'B' : 'A';
  await page.getByRole('button', { name: new RegExp(`^Jawaban ${target}:`) }).first().click().catch(() => undefined);
  await page.waitForTimeout(80);
  if (i < 25) {
    const chip = page.getByRole('button', { name: new RegExp(`buka kembali soal ${i + 1}|kerjakan soal ${i + 1}`, 'i') }).first();
    if (!(await chip.isVisible().catch(() => false))) break;
    await chip.click();
    await page.waitForTimeout(80);
  }
}

// kirim
const kirim = page.getByRole('button', { name: /kirim jawaban/i }).first();
await kirim.scrollIntoViewIfNeeded().catch(() => undefined);
await kirim.click();
await page.waitForTimeout(700);
await page.getByRole('button', { name: /ya, kirim/i }).click();
await page.waitForTimeout(2500);

// ---------- 3) tangkapan layar ----------
import { mkdirSync } from 'node:fs';
mkdirSync(DIR, { recursive: true });

await page.screenshot({ path: `${DIR}/hasil-light.png`, fullPage: false });
console.log('tersimpan: hasil-light.png');

// gulir ke bagian pembahasan
await page.getByText(/pembahasan jawabanmu/i).first().scrollIntoViewIfNeeded().catch(() => undefined);
await page.waitForTimeout(500);
await page.screenshot({ path: `${DIR}/pembahasan-light.png`, fullPage: false });
console.log('tersimpan: pembahasan-light.png');

// tema gelap: klik toggle bulan di layar hasil
const toggleDark = page.getByRole('button', { name: /aktifkan mode gelap|mode gelap/i }).first();
if (await toggleDark.isVisible().catch(() => false)) {
  await toggleDark.click();
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${DIR}/hasil-dark.png`, fullPage: false });
  console.log('tersimpan: hasil-dark.png');
} else {
  console.log('toggle dark tidak ketemu — lewati');
}

await ctx.close();
await browser.close();
console.log('selesai');
