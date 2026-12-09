// Ambil ulang tangkapan layar hasil (setelah animasi hitung naik selesai)
// + layar pengerjaan MODE GELAP 1440px — untuk audit VLM bersih.
import { chromium } from 'playwright';
const base = 'http://localhost:3100';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();

// masuk sebagai siswa baru
await page.goto(base + '/#/kelas/9', { waitUntil: 'domcontentloaded' });
const kartu = page.locator('a,button').filter({ hasText: 'Uji Kirim v4.14' }).first();
for (let i = 0; i < 20 && (await kartu.count()) === 0; i++) await page.waitForTimeout(500);
await kartu.click();
await page.waitForTimeout(1200);
await page.locator('input[placeholder="Nama lengkap"]').fill('Siswa Foto');
await page.locator('input[placeholder="9A"]').fill('9A');
await page.getByRole('button', { name: 'Mulai Mengerjakan' }).click();
await page.getByText('Sebelum Mulai').first().waitFor({ timeout: 12000 });
await page.waitForTimeout(400);
await page.getByRole('button', { name: /mulai mengerjakan/i }).last().click();
await page.waitForTimeout(1500);

// mode gelap lewat toggle di HUD
await page.getByRole('button', { name: 'Ganti ke mode gelap' }).click();
await page.waitForTimeout(600);
await page.screenshot({ path: '/tmp/v414-quiz-1440-gelap.png' });
await page.getByRole('button', { name: 'Ganti ke mode terang' }).click();
await page.waitForTimeout(400);

// jawab semua (A,A,A,A,A → nilai 20) lalu kirim; TUNGGU animasi selesai
for (let i = 0; i < 5; i++) {
  await page.locator('[aria-label^="Jawaban A:"]').first().click();
  await page.waitForTimeout(450);
  if (i < 4) { await page.getByRole('button', { name: 'Selanjutnya' }).first().click(); await page.waitForTimeout(600); }
}
await page.getByRole('button', { name: /Kirim & Lihat Nilai/i }).first().click();
await page.getByText('sudah terkirim ke gurumu').first().waitFor({ timeout: 8000 });
await page.waitForTimeout(2200); // pastikan hitung-naik 900ms + confetti selesai
await page.screenshot({ path: '/tmp/v414-hasil-1440.png' });
console.log('OK: 2 tangkapan diambil (quiz gelap + hasil final)');
await browser.close();
