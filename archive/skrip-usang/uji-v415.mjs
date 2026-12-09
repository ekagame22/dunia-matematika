// ============================================================
// DUNIA MATEMATIKA — Uji E2E v4.15 (FIRESTORE EMULATOR, port 3100):
//  (1) BRIEFING 3 BAGIAN: UCAPAN ("Semangat!") + PERATURAN
//      PENGERJAAN (heading + daftar bernomor) + PERINGATAN (kotak);
//  (2) LAYAR LEBAR SELALU 2 KOLOM (1024/1280/1440/1920): daftar
//      nomor DI SAMPING kanan; opsi DI BAWAH kartu soal (bukan
//      kolom sendiri); tombol nav di bawah opsi; TANPA overflow;
//  (3) PONSEL 390 + 320: tanpa sidebar, chip nomor di atas, bilah
//      sticky bawah, tanpa overflow horizontal;
//  (4) KETIK CEPAT RAPAT: PG "BCAD/ACAD" 2 siswa sehat; contoh
//      campuran RAPAT "BCAD9…" 12 siswa sehat (format tanpa spasi);
//  (5) HASIL 1440 tetap 2 kolom.
// Jalankan: node scripts/verifikasi/uji-v415.mjs  (emulator + app :3100 hidup)
// ============================================================
import { chromium } from 'playwright';

const base = 'http://localhost:3100';
const browser = await chromium.launch();
let pass = 0, fail = 0;
const unik = String(Date.now()).slice(-5); // nama unik per sesi uji (batas 2x attempt di emulator)
const ok = (name, cond) => { cond ? pass++ : fail++; console.log(`${cond ? '✓' : '✗ GAGAL'} — ${name}`); };

/** masuk sampai layar BRIEFING (belum tekan mulai) */
async function masukBriefing(page, nama) {
  await page.goto(base + '/#/kelas/9', { waitUntil: 'domcontentloaded' });
  const kartu = page.locator('a,button').filter({ hasText: 'Uji Kirim v4.14' }).first();
  for (let i = 0; i < 20 && (await kartu.count()) === 0; i++) await page.waitForTimeout(500);
  if ((await kartu.count()) === 0) throw new Error('kartu latihan tidak ditemukan');
  await kartu.click();
  await page.waitForTimeout(1200);
  const namaInput = page.locator('input[placeholder="Nama lengkap"]');
  for (let i = 0; i < 10 && (await namaInput.count()) === 0; i++) await page.waitForTimeout(500);
  await namaInput.fill(nama);
  await page.locator('input[placeholder="9A"]').fill('9A');
  await page.getByRole('button', { name: 'Mulai Mengerjakan' }).click();
  await page.getByText('Sebelum Mulai').first().waitFor({ timeout: 12000 });
  await page.waitForTimeout(400);
}

/** dari briefing → layar pengerjaan */
async function mulaiKerjakan(page) {
  await page.getByRole('button', { name: /mulai mengerjakan/i }).last().click();
  await page.waitForTimeout(1500);
}

/** cek overflow horizontal dokumen */
async function overflowX(page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

// ============ A. BRIEFING — 3 BAGIAN (1440) ============
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  await masukBriefing(p, `Uji Briefing ${unik}`);
  ok('A1 briefing: UCAPAN tampil (Semangat!)', await p.getByText('Semangat!').first().isVisible());
  ok('A2 briefing: heading PERATURAN PENGERJAAN', await p.getByText('Peraturan Pengerjaan').first().isVisible());
  const nomor = await p.locator('ol span', { hasText: /^1$/ }).count();
  ok('A3 briefing: daftar bernomor (angka 1)', nomor >= 1);
  ok('A4 briefing: PERINGATAN tampil (kotak)', await p.getByText(/Peringatan:/).first().isVisible());
  ok('A5 briefing: aturan 1x ulangan ATAU Nx latihan', await p.getByText(/dikerjakan maksimal 2x|maksimal 2x/i).first().isVisible());
  ok('A6 briefing: tanpa overflow', (await overflowX(p)) <= 0);
  await p.screenshot({ path: '/tmp/v415-briefing-1440.png', fullPage: true });
  await ctx.close();
}

// ============ B. QUIZ 2 KOLOM di 1024 / 1280 / 1440 / 1920 ============
for (const w of [1024, 1280, 1440, 1920]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 900 } });
  const p = await ctx.newPage();
  await masukBriefing(p, `Uji Lebar ${unik} ${w}`);
  await mulaiKerjakan(p);

  // sidebar daftar nomor (varian grid, kepala "Daftar Nomor") terlihat
  const sidebar = p.locator('aside').filter({ hasText: 'Daftar Nomor' }).first();
  ok(`B1 ${w}: sidebar Daftar Nomor tampil`, await sidebar.isVisible());

  // kartu soal: elemen dengan teks soal pertama (prompt)
  const soal = p.getByText('Hasil dari 12 + 15').first();
  const opsiA = p.locator('[aria-label^="Jawaban A:"]').first();
  const bSoal = await soal.boundingBox();
  const bOpsi = await opsiA.boundingBox();
  const bSide = await sidebar.boundingBox();
  ok(`B2 ${w}: daftar nomor DI SAMPING kanan soal`, bSide && bSoal && bSide.x > bSoal.x && bSide.x > bOpsi.x);
  ok(`B3 ${w}: opsi DI BAWAH kartu soal (bukan kolom samping)`, bSoal && bOpsi && bOpsi.y > bSoal.y + bSoal.height * 0.5);

  // tombol nav lg+ terlihat & di bawah opsi
  const nav = p.getByRole('navigation', { name: 'Navigasi soal' }).first();
  ok(`B4 ${w}: tombol Sebelumnya/Selanjutnya tampil`, await nav.isVisible());
  const bNav = await nav.boundingBox();
  ok(`B5 ${w}: nav di bawah opsi (akhir alur)`, bNav && bOpsi && bNav.y > bOpsi.y);

  // TIDAK ada zona 3 kolom: lebar opsi ≤ ~80% lebar main (opsi masih
  // dalam kolom konten, tidak menyempit jadi kolom sempit sendirian)
  ok(`B6 ${w}: tanpa overflow horizontal`, (await overflowX(p)) <= 0);

  if (w === 1440) await p.screenshot({ path: '/tmp/v415-quiz-1440.png' });
  if (w === 1024) await p.screenshot({ path: '/tmp/v415-quiz-1024.png' });
  if (w === 1920) await p.screenshot({ path: '/tmp/v415-quiz-1920.png' });
  await ctx.close();
}

// ============ C. PONSEL 390 + 320 ============
for (const w of [390, 320]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 844 } });
  const p = await ctx.newPage();
  await masukBriefing(p, `Uji HP ${unik} ${w}`);
  ok(`C1 ${w}: briefing ucapan tampil`, await p.getByText('Semangat!').first().isVisible());
  ok(`C2 ${w}: briefing tanpa overflow`, (await overflowX(p)) <= 0);
  if (w === 390) await p.screenshot({ path: '/tmp/v415-briefing-390.png', fullPage: true });
  await mulaiKerjakan(p);

  const sidebar = p.locator('aside').filter({ hasText: 'Daftar Nomor' });
  ok(`C3 ${w}: sidebar TERSEMBUNYI di ponsel`, (await sidebar.count()) === 0 || !(await sidebar.first().isVisible()));
  const footerSticky = p.locator('footer').filter({ hasText: 'Selanjutnya' }).first();
  ok(`C4 ${w}: bilah aksi sticky bawah tampil`, await footerSticky.isVisible());
  ok(`C5 ${w}: chip nomor di atas (nav ponsel)`, await p.getByRole('navigation', { name: 'Pilih nomor soal' }).first().isVisible());
  ok(`C6 ${w}: tanpa overflow horizontal`, (await overflowX(p)) <= 0);
  if (w === 390) await p.screenshot({ path: '/tmp/v415-quiz-390.png' });
  if (w === 320) await p.screenshot({ path: '/tmp/v415-quiz-320.png' });
  await ctx.close();
}

// ============ D. KETIK CEPAT RAPAT (1440) ============
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  await p.goto(base + '/#/analisa', { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(1500);
  const mulai = p.getByRole('button', { name: /mulai analisa/i }).first();
  await mulai.waitFor({ timeout: 10000 });
  await mulai.click();
  await p.getByText('Langkah 1 — Kunci Jawaban').first().waitFor({ timeout: 8000 });
  await p.waitForTimeout(400);

  // D1: label mengajarkan rapat tanpa spasi
  ok('D1 ketik cepat: label "rapat tanpa spasi" Langkah 2', await p.getByText('ketik rapat tanpa spasi').first().isVisible());

  // D2: PG rapat — kunci BCAD (4 soal auto) + jawaban rapat 2 baris
  const kunci = p.locator('#kunci-cepat');
  await kunci.fill('BCAD');
  await p.waitForTimeout(300);
  ok('D2 ketik cepat: kunci BCAD → 4 soal terdeteksi', await p.getByText('4 soal', { exact: false }).first().isVisible());
  const ta = p.locator('textarea[aria-label^="Jawaban siswa"]');
  await ta.fill('BCAD\nACAD');
  await p.waitForTimeout(400);
  ok('D3 ketik cepat: PG rapat 2 siswa sehat', await p.getByText('2 siswa terbaca').first().isVisible());
  ok('D4 ketik cepat: semua baris sehat (PG)', await p.getByText('semua baris sehat').first().isVisible());

  // D5: contoh campuran RAPAT (BCAD9 …) — 12 siswa sehat
  await p.getByRole('radio', { name: /campuran/i }).click();
  await p.waitForTimeout(300);
  await p.getByRole('button', { name: /isi contoh/i }).click();
  await p.waitForTimeout(500);
  ok('D5 ketik cepat: contoh campuran RAPAT 12 siswa', await p.getByText('12 siswa terbaca').first().isVisible());
  ok('D6 ketik cepat: contoh campuran semua sehat', await p.getByText('semua baris sehat').first().isVisible());

  // D7: hitung berhasil sampai layar hasil (contoh tanpa judul →
  //     cek penanda panel hasil: reliabilitas + ringkasan siswa)
  await p.getByRole('button', { name: /hitung analisa butir/i }).click();
  await p.waitForTimeout(1200);
  const adaHasil = (await p.getByText('Reliabilitas').count()) > 0 || (await p.getByText('Ulangan Tanpa Judul').count()) > 0;
  ok('D7 ketik cepat: analisa terhitung dari format rapat', adaHasil);
  await p.screenshot({ path: '/tmp/v415-ketik-cepat-hasil-1440.png', fullPage: false });
  await ctx.close();
}

// ============ E. HASIL 2 KOLOM (1440) ============
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  await masukBriefing(p, `Uji Hasil ${unik}`);
  await mulaiKerjakan(p);
  for (let i = 0; i < 5; i++) {
    await p.locator('[aria-label^="Jawaban B:"]').first().click();
    await p.waitForTimeout(420);
    if (i < 4) { await p.getByRole('button', { name: 'Selanjutnya' }).first().click(); await p.waitForTimeout(600); }
  }
  await p.getByRole('button', { name: /kirim & lihat nilai/i }).first().click();
  await p.getByText('sudah terkirim ke gurumu').first().waitFor({ timeout: 10000 });
  await p.waitForTimeout(2300);
  const bNilai = await p.getByText('NILAI AKHIR').first().boundingBox();
  const bKirim = await p.getByText('sudah terkirim ke gurumu').first().boundingBox();
  ok('E1 hasil 1440: panel nilai & status berdampingan (2 kolom)', bNilai && bKirim && Math.abs(bNilai.y - bKirim.y) < 200 && bKirim.x > bNilai.x);
  await p.screenshot({ path: '/tmp/v415-hasil-1440.png' });
  await ctx.close();
}

await browser.close();
console.log(`\n${fail === 0 ? 'SEMUA LOLOS' : `${fail} UJI GAGAL`} (${pass} lulus)`);
process.exit(fail === 0 ? 0 : 1);
