// ============================================================
// DUNIA MATEMATIKA — Uji E2E v4.14 (terhadap FIRESTORE EMULATOR,
// port 3100 — bukan produksi):
//  (1) LAYAR LEBAR 1440 (xl): 3 zona — kartu soal | opsi | daftar
//      nomor di SAMPING; tombol nav di bawah soal; tanpa footer sticky;
//  (2) KIRIM CEPAT + INFO BENAR: setelah Kirim — TIDAK PERNAH muncul
//      "sudah habis (0/2x)"; "kesempatan tersisa 1x lagi" & "nilai
//      terbaikmu" langsung tampil (pratinjau); status terkirim cepat;
//      tombol Kerjakan Ulang tampil (belum tuntas + sisa 1);
//  (3) RUN 2: habis (2/2x), tanpa tombol ulang, nilai terbaik 100;
//  (4) GERBANG BATAS: siswa yang sudah 2x ditolak di dialog batas;
//  (5) 1100 (lg): 2 kolom — daftar nomor di samping, opsi DI BAWAH soal;
//  (6) PONSEL 390: chip nomor di atas + footer sticky; tanpa sidebar;
//      tanpa overflow horizontal;
//  (7) layar hasil 2 kolom di 1440.
// Jalankan: node scripts/uji-v414.mjs   (emulator + app :3100 harus hidup)
// ============================================================
import { chromium } from 'playwright';

const base = 'http://localhost:3100';
const browser = await chromium.launch();
let pass = 0, fail = 0;
const ok = (name, cond) => { cond ? pass++ : fail++; console.log(`${cond ? '✓' : '✗ GAGAL'} — ${name}`); };

/** masuk sampai layar pengerjaan (nama unik per konteks) */
async function masukLatihan(page, nama) {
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
  // tunggu layar briefing muncul (fetchLatihan selesai; gerbang tertutup)
  await page.getByText('Sebelum Mulai').first().waitFor({ timeout: 12000 });
  await page.waitForTimeout(400);
  // tombol utama briefing (aria-label "Mulai mengerjakan sekarang")
  await page.getByRole('button', { name: /mulai mengerjakan/i }).last().click();
  await page.waitForTimeout(1500);
}

/** jawab N soal memakai indeks opsi (array), kirim di soal terakhir */
async function kerjakan(page, indeks) {
  for (let i = 0; i < indeks.length; i++) {
    await page.locator(`[aria-label^="Jawaban ${String.fromCharCode(65 + indeks[i])}:"]`).first().click();
    await page.waitForTimeout(450);
    if (i < indeks.length - 1) {
      await page.getByRole('button', { name: 'Selanjutnya' }).first().click();
      await page.waitForTimeout(650);
    }
  }
}

// ============ A. DESKTOP 1440 — 3 ZONA + KIRIM + HASIL ============
const ctxA = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const a = await ctxA.newPage();
await masukLatihan(a, 'Siswa Uji Kirim');

// (1) zona: kartu soal | opsi | sidebar
const card = a.locator('.rounded-2xl.border-2').filter({ has: a.getByText(/Soal 1\/5/) }).first();
const cardBox = await card.boundingBox();
const optGrid = a.locator('[aria-label="Pilihan jawaban"]').first();
const optBox = await optGrid.boundingBox();
const sidebar = a.locator('aside').filter({ has: a.getByText('Daftar Nomor') }).first();
const sbVisible = (await sidebar.count()) > 0 && (await sidebar.isVisible());
const sbBox = sbVisible ? await sidebar.boundingBox() : null;
ok('1440: sidebar "Daftar Nomor" TAMPIL di kanan', sbVisible && sbBox.x > 1000);
ok(`1440: opsi BERDAMPINGAN soal (opsi.x=${Math.round(optBox.x)} > soal.x+w=${Math.round(cardBox.x + cardBox.width)})`, optBox.x > cardBox.x + cardBox.width - 8);
ok('1440: kartu soal tak melebar penuh (kolom, ≤700px)', cardBox.width <= 700);
ok('1440: sidebar di KANAN opsi', sbBox.x > optBox.x + optBox.width - 8);
ok('1440: tombol Sebelumnya/Selanjutnya tampil (bukan footer sticky)', (await a.getByRole('button', { name: 'Selanjutnya' }).first().isVisible()));
const footerA = a.locator('footer');
ok('1440: footer sticky ponsel TERSEMBUNYI', (await footerA.count()) === 0 || !(await footerA.first().isVisible()));
await a.screenshot({ path: '/tmp/v414-quiz-1440.png' });

// (2) jawab SEMUA SALAH (A,A,A,A,A → 1 benar dari 5 = 20 < KKM 70)
// pantau DOM selama pengiriman: teks "habis (0/" TIDAK BOLEH muncul
let teksSalahMuncul = false;
const pengawas = setInterval(async () => {
  try {
    if ((await a.getByText(/habis \(0\/2x\)/i).count()) > 0) teksSalahMuncul = true;
  } catch { /* halaman berpindah */ }
}, 60);
await kerjakan(a, [0, 0, 0, 0, 0]);
const t0 = Date.now();
await a.getByRole('button', { name: /Kirim & Lihat Nilai/i }).first().click();
// tunggu layar hasil + status terkirim
await a.getByText('Mengirim hasil ke guru').first().waitFor({ timeout: 4000 }).catch(() => {});
const terkirim = a.getByText('sudah terkirim ke gurumu').first();
await terkirim.waitFor({ timeout: 8000 });
const ms = Date.now() - t0;
ok(`kirim → "terkirim ke gurumu" dalam ${ms}ms (cepat, tanpa menggantung)`, ms < 6000);
ok('TIDAK ada teks keliru "sudah habis (0/2x)" selama proses', !teksSalahMuncul);
clearInterval(pengawas);
ok('pratinjau: "Kesempatan pengerjaan tersisa: 1x lagi" tampil', (await a.getByText('Kesempatan pengerjaan tersisa: 1x lagi').count()) > 0);
ok('pratinjau: "Nilai terbaikmu: 20/100" tampil', (await a.getByText('Nilai terbaikmu: 20/100').count()) > 0);
const ulang = a.getByRole('button', { name: /Kerjakan Ulang/i });
ok('tombol "Kerjakan Ulang (1x kesempatan lagi)" TAMPIL (belum tuntas)', (await ulang.count()) > 0 && (await ulang.first().isVisible()));
ok('judul hasil "Belum Optimal" (nilai 20 < KKM 70)', (await a.getByText('Belum Optimal, Ayo Coba Lagi!').count()) > 0);

// (7) hasil 2 kolom di 1440: panel nilai kiri, aksi kanan
const panelNilai = a.getByText('NILAI AKHIR (MAKS 100)').first();
const aksiKembali = a.getByRole('button', { name: /Kembali ke Kelas/i }).first();
const pnBox = await panelNilai.boundingBox();
const aksiBox = await aksiKembali.boundingBox();
ok(`hasil 1440: 2 kolom (aksi.x=${Math.round(aksiBox.x)} > nilai.x+w=${Math.round(pnBox.x + pnBox.width)})`, aksiBox.x > pnBox.x + pnBox.width - 8);
await a.screenshot({ path: '/tmp/v414-hasil-1440.png' });

// (3) run 2 — jawab semua benar (B,B,C,C,A) → 100, habis 2/2x
await ulang.first().click();
await a.waitForTimeout(1500);
await kerjakan(a, [1, 1, 2, 2, 0]);
await a.getByRole('button', { name: /Kirim & Lihat Nilai/i }).first().click();
await a.getByText('sudah terkirim ke gurumu').first().waitFor({ timeout: 8000 });
ok('run 2: "sudah habis (2/2x)" tampil', (await a.getByText(/habis \(2\/2x\)/i).count()) > 0);
ok('run 2: nilai terbaik 100 — "dari 2x percobaanmu"', (await a.getByText(/100\/100/i).count()) > 0 && (await a.getByText(/2x percobaanmu/i).count()) > 0);
ok('run 2: tombol Kerjakan Ulang HILANG', (await a.getByRole('button', { name: /Kerjakan Ulang/i }).count()) === 0);
ok('run 2: TUNTAS! (100 ≥ KKM)', (await a.getByText('TUNTAS!').count()) > 0);
await a.screenshot({ path: '/tmp/v414-hasil-2-1440.png' });

// (4) kartu latihan yang habis: tombol Kerjakan DIGANTI badge "Selesai"
//     (jangan ada klik mati); dialog batas diuji lewat TAUTAN BAGIKAN ?l=
await a.getByRole('button', { name: /Kembali ke Hub Kelas|Kembali ke Kelas/i }).last().click();
await a.waitForTimeout(2000);
const kartuSelesai = a.locator('a,button').filter({ hasText: 'Uji Kirim v4.14' }).first();
const barisSelesai = kartuSelesai.locator('..');
ok('hub: kartu menampilkan status selesai (1/1 atau Selesai)', (await a.getByText(/selesai/i).count()) > 0);
ok('hub: TIDAK ada tombol "Kerjakan" untuk latihan yang habis', (await a.getByRole('button', { name: /^Kerjakan$|^Mulai$/ }).count()) === 0);
// dialog batas via tautan bagikan guru (?l=) — jalur startLatihan langsung
await a.goto(base + '/#/kelas/9?l=uji-kirim-v414', { waitUntil: 'domcontentloaded' });
await a.waitForTimeout(3000);
ok('tautan ?l= bagi siswa 2x: dialog "Batas Pengerjaan Tercapai" muncul', (await a.getByText('Batas Pengerjaan Tercapai').count()) > 0);
await a.screenshot({ path: '/tmp/v414-batas-1440.png' });
await ctxA.close();

// ============ B. 1100 (lg) — 2 KOLOM: opsi DI BAWAH soal ============
const ctxB = await browser.newContext({ viewport: { width: 1100, height: 800 } });
const b = await ctxB.newPage();
await masukLatihan(b, 'Siswa Lebar Dua');
const cardB = await b.locator('.rounded-2xl.border-2').filter({ has: b.getByText(/Soal 1\/5/) }).first().boundingBox();
const optB = await b.locator('[aria-label="Pilihan jawaban"]').first().boundingBox();
const sbB = b.locator('aside').filter({ has: b.getByText('Daftar Nomor') }).first();
const sbBBox = await sbB.boundingBox();
ok('1100: sidebar Daftar Nomor TAMPIL di kanan (lg, bukan xl)', (await sbB.isVisible()) && sbBBox.x > optB.x + optB.width - 8);
ok(`1100: opsi DI BAWAH soal — menumpuk (opsi.y=${Math.round(optB.y)} > soal.y+h=${Math.round(cardB.y + cardB.height)})`, optB.y > cardB.y + cardB.height - 8);
ok('1100: tombol Selanjutnya tampil', (await b.getByRole('button', { name: 'Selanjutnya' }).first().isVisible()));
ok('1100: tanpa overflow horizontal', (await b.evaluate(() => document.documentElement.scrollWidth)) <= 1100);
await b.screenshot({ path: '/tmp/v414-quiz-1100.png' });
// jawab 1 soal lalu keluar (draf) — cukup verifikasi layout
await b.locator('[aria-label^="Jawaban A:"]').first().click();
await b.waitForTimeout(400);
await ctxB.close();

// ============ C. PONSEL 390 — chip di atas + footer sticky ============
const ctxC = await browser.newContext({ viewport: { width: 390, height: 844 } });
const c = await ctxC.newPage();
await masukLatihan(c, 'Siswa Ponsel');
const navScroll = c.getByText('Daftar Nomor').first();
ok('ponsel: baris Daftar Nomor (chip gulir) tampil di ATAS', (await navScroll.isVisible()) && (await navScroll.boundingBox()).y < 260);
const asideC = c.locator('aside').filter({ has: c.getByText('Daftar Nomor') });
ok('ponsel: TANPA sidebar', (await asideC.count()) === 0 || !(await asideC.first().isVisible()));
const footerC = c.locator('footer');
ok('ponsel: footer sticky Selanjutnya tampil', (await footerC.first().isVisible()) && (await c.getByRole('button', { name: 'Selanjutnya' }).first().isVisible()));
const chipC = c.locator('button[aria-label*="Kerjakan Soal 2"]').first();
ok('ponsel: chip nomor ≥48px (sentuh nyaman)', (await chipC.boundingBox()).height >= 48);
ok('ponsel: tanpa overflow horizontal', (await c.evaluate(() => document.documentElement.scrollWidth)) <= 390);
await c.locator('[aria-label^="Jawaban A:"]').first().click();
await c.waitForTimeout(500);
await c.screenshot({ path: '/tmp/v414-quiz-390.png' });
await ctxC.close();

await browser.close();
console.log(`\n${pass} lulus · ${fail} gagal`);
process.exit(fail === 0 ? 0 : 1);
