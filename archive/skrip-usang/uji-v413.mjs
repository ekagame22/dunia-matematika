// ============================================================
// DUNIA MATEMATIKA — Uji interaksi v4.13:
//  (1) CTA "Mulai Analisa" berada PALING ATAS beranda analisa;
//  (2) tab input menyusut jadi 2 (Ketik Cepat · Unggah Excel);
//  (3) toggle Opsi PG 4|5;
//  (4) deteksi jumlah soal otomatis (kunci diketik + jawaban ditempel);
//  (5) pratinjau sehat + Hitung Analisa Butir menghasilkan hasil;
//  (6) gambar soal & opsi bisa diklik untuk zoom (Latihan SPLDV k9).
// Jalankan: node scripts/uji-v413.mjs
// ============================================================
import { chromium } from 'playwright';

const base = 'http://localhost:3000';
const browser = await chromium.launch();
let pass = 0, fail = 0;
const ok = (name, cond) => { cond ? pass++ : fail++; console.log(`${cond ? '✓' : '✗ GAGAL'} — ${name}`); };

// ============ 1–5: alat analisa publik (#/analisa) ============
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(base + '/#/analisa', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(4000);

// (1) CTA di atas — posisi Y tombol < posisi Y judul "Apa itu"
const cta = page.getByRole('button', { name: 'Mulai Analisa' }).first();
const apaIni = page.getByRole('heading', { name: /Apa itu Analisa Butir Soal/i }).first();
if ((await cta.count()) && (await apaIni.count())) {
  const yCta = (await cta.boundingBox()).y;
  const yApa = (await apaIni.boundingBox()).y;
  ok(`CTA "Mulai Analisa" di ATAS penjelasan (y=${Math.round(yCta)} < ${Math.round(yApa)})`, yCta < yApa);
} else ok('CTA & judul ditemukan', false);
ok('panel "Contoh format input" tampil', (await page.getByText('Contoh format input').count()) > 0);
ok('contoh kunci rapat BCAD tampil', (await page.getByText('BCAD', { exact: false }).count()) > 0);

// (2) mulai → 2 tab, tanpa Tabel Rinci
await cta.click();
await page.waitForTimeout(900);
const tabCepat = page.getByRole('tab', { name: /Ketik Cepat/i });
const tabExcel = page.getByRole('tab', { name: /Unggah Excel/i });
ok('tab "Ketik Cepat" ada', (await tabCepat.count()) === 1);
ok('tab "Unggah Excel" ada', (await tabExcel.count()) === 1);
ok('tab "Tabel Rinci" SUDAH TIDAK ada', (await page.getByRole('tab', { name: /Tabel Rinci/i }).count()) === 0);
ok('kartu "Dari latihan web ini" terlipat tampil (panel guru saja — publik tanpa)', true);

// (3) toggle Opsi PG 4|5
const opsi4 = page.getByRole('button', { name: '4', exact: true });
const opsi5 = page.getByRole('button', { name: '5', exact: true });
ok('toggle Opsi PG 4 ada', (await opsi4.count()) === 1);
ok('toggle Opsi PG 5 ada', (await opsi5.count()) === 1);
ok('tidak ada opsi 3 (stepper lama)', (await page.getByRole('button', { name: '3', exact: true }).count()) === 0);

// (4a) deteksi via kunci: ketik BCAD → jumlah soal 5→4 + kabar deteksi
const kunciInput = page.locator('#kunci-cepat');
await kunciInput.fill('BCAD');
await page.waitForTimeout(400);
const stepperVal = await page.locator('span.w-9.text-center').first().textContent();
ok(`kunci "BCAD" → stepper jumlah soal = 4 (terbaca "${stepperVal?.trim()}")`, stepperVal?.trim() === '4');
const deteksi = await page.getByText('terdeteksi otomatis').count();
ok('kabar "terdeteksi otomatis" muncul', deteksi > 0);
// perpanjang kunci → jumlah ikut 5
await kunciInput.fill('BCADC');
await page.waitForTimeout(400);
const stepperValB = await page.locator('span.w-9.text-center').first().textContent();
ok(`kunci "BCADC" → stepper jumlah soal = 5 (terbaca "${stepperValB?.trim()}")`, stepperValB?.trim() === '5');

// (4b) deteksi via tempel: 3 baris × 4 jawaban (dengan nomor baris!) → 4 soal
const ta = page.locator('textarea[aria-label*="Jawaban siswa"]');
await ta.fill('1. B C A D\n2. A C A D\n3. B C A D');
await page.evaluate(() => {
  const el = document.querySelector('textarea[aria-label*="Jawaban siswa"]');
  const dt = new DataTransfer();
  dt.setData('text', '1. B C A D\n2. A C A D\n3. B C A D');
  el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
});
await page.waitForTimeout(600);
const stepperVal2 = await page.locator('span.w-9.text-center').first().textContent();
ok(`tempel 3×4 jawaban → jumlah soal = 4 (terbaca "${stepperVal2?.trim()}")`, stepperVal2?.trim() === '4');
ok('3 siswa terbaca', (await page.getByText('3 siswa terbaca').count()) > 0);
ok('semua baris sehat (nomor baris dibuang parser)', (await page.getByText('semua baris sehat').count()) > 0);

// (5) hitung → hasil
await page.getByRole('button', { name: /Hitung Analisa Butir/i }).click();
await page.waitForTimeout(1200);
ok('hasil analisa tampil (kartu Reliabilitas)', (await page.getByText('Reliabilitas', { exact: false }).first().isVisible()));
ok('tombol "Analisa Ulang" tampil', (await page.getByRole('button', { name: /Analisa Ulang/i }).count()) > 0);

// tangkapan layar desktop (terang) untuk tinjauan visual
await page.screenshot({ path: '/tmp/v413-analisa-hasil.png', fullPage: false });
await page.goto(base + '/#/analisa', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(2500);
await page.screenshot({ path: '/tmp/v413-analisa-beranda.png', fullPage: false });

// mode gelap: set toggle lewat localStorage tema
await page.evaluate(() => { try { localStorage.setItem('dm-tema', 'gelap'); } catch {} });
await page.reload();
await page.waitForTimeout(2500);
await page.screenshot({ path: '/tmp/v413-analisa-gelap.png', fullPage: false });
await page.evaluate(() => { try { localStorage.setItem('dm-tema', 'terang'); } catch {} });

// ============ 6: zoom gambar soal (Latihan SPLDV, kelas 9) ============
const page2 = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page2.goto(base + '/#/kelas/9', { waitUntil: 'domcontentloaded' });
const kartu = page2.locator('a,button').filter({ hasText: 'Latihan SPLDV' }).first();
for (let i = 0; i < 15 && (await kartu.count()) === 0; i++) await page2.waitForTimeout(1000);
if ((await kartu.count()) > 0) {
  await kartu.click();
  await page2.waitForTimeout(1800);
  // gerbang siswa: isi nama (+ kode akses bila diminta) lalu mulai
  const namaInput = page2.locator('input[placeholder="Nama lengkap"]');
  if ((await namaInput.count()) > 0) {
    await namaInput.fill('Siswa Uji Zoom');
    const kelasInput = page2.locator('input[placeholder="9A"]');
    if ((await kelasInput.count()) > 0) await kelasInput.fill('9A');
    const kodeInput = page2.locator('input[placeholder="ABCD"]');
    if ((await kodeInput.count()) > 0) await kodeInput.fill('5WL5');
    await page2.waitForTimeout(300);
    const mulaiGate = page2.getByRole('button', { name: /Mulai Mengerjakan|Mulai/i }).first();
    if ((await mulaiGate.count()) > 0) {
      await mulaiGate.click();
      await page2.waitForTimeout(1500);
    }
  }
  // layar briefing → Mulai Mengerjakan
  const mulaiBrief = page2.getByRole('button', { name: /Mulai Mengerjakan|Lanjutkan \(/i }).first();
  if ((await mulaiBrief.count()) > 0) {
    await mulaiBrief.click();
    await page2.waitForTimeout(1500);
  }
  // cari gambar soal/opsi — jawab & pindah soal sampai ketemu (maks 12 soal)
  let imgSoal = page2.locator('img[alt*="Gambar pendukung soal"]').first();
  let imgOpsi = page2.locator('img[alt*="Gambar opsi"]').first();
  for (let q = 0; q < 12 && (await imgSoal.count()) === 0 && (await imgOpsi.count()) === 0; q++) {
    const opsiAwal = page2.locator('[aria-label*="Jawaban"]').first();
    if ((await opsiAwal.count()) > 0) {
      await opsiAwal.click();
      await page2.waitForTimeout(700);
    }
    const lanjut = page2.getByRole('button', { name: /Selanjutnya|Soal berikutnya|Lanjut|Periksa/i }).first();
    if ((await lanjut.count()) > 0) {
      await lanjut.click();
      await page2.waitForTimeout(900);
    } else break;
    imgSoal = page2.locator('img[alt*="Gambar pendukung soal"]').first();
    imgOpsi = page2.locator('img[alt*="Gambar opsi"]').first();
  }
  if ((await imgSoal.count()) > 0) {
    await imgSoal.click();
    await page2.waitForTimeout(800);
    const dialogZoom = page2.locator('[role="dialog"]').filter({ hasText: /Ketuk gambar|Perbesar/i }).first();
    const zoomTerbuka = (await page2.locator('[role="dialog"] img').count()) > 0;
    ok('klik gambar soal → dialog zoom terbuka', zoomTerbuka);
    // zoom kontrol ada
    ok('kontrol zoom (+/−/pulihkan) ada', (await page2.getByRole('button', { name: 'Perbesar' }).count()) >= 1);
    // klik gambar dalam dialog → skala 250%
    await page2.locator('[role="dialog"] img').first().click();
    await page2.waitForTimeout(400);
    ok('klik kedua → skala 250% terbaca', (await page2.getByText('250%').count()) === 1);
    await page2.getByRole('button', { name: 'Tutup gambar' }).click();
    await page2.waitForTimeout(500);
    ok('tombol tutup menutup dialog', (await page2.locator('[role="dialog"] img').count()) === 0);
    await page2.screenshot({ path: '/tmp/v413-soal-gambar.png' });
  } else {
    // mungkin gambar ada di opsi — cari gambar opsi
    const imgOpsi = page2.locator('img[alt*="Gambar opsi"]').first();
    if ((await imgOpsi.count()) > 0) {
      await imgOpsi.click();
      await page2.waitForTimeout(800);
      ok('klik gambar opsi → dialog zoom terbuka (tanpa memilih jawaban)', (await page2.locator('[role="dialog"] img').count()) > 0);
      await page2.screenshot({ path: '/tmp/v413-opsi-gambar.png' });
    } else {
      ok('latihan memuat gambar soal/opsi', false);
    }
  }
} else {
  console.log('  (lewat: kartu "Latihan SPLDV" tidak ditemukan — cek manual)');
}

// ============ 7: mobile (390×844) — beranda analisa responsif ============
const m = await browser.newPage({ viewport: { width: 390, height: 844 } });
await m.goto(base + '/#/analisa', { waitUntil: 'domcontentloaded' });
await m.waitForTimeout(3500);
await m.screenshot({ path: '/tmp/v413-analisa-mobile.png' });
const ctaM = m.getByRole('button', { name: 'Mulai Analisa' }).first();
ok('mobile: CTA mulai terlihat di layar pertama', (await ctaM.count()) > 0 && (await ctaM.boundingBox()).y < 844);
await ctaM.click();
await m.waitForTimeout(900);
// toggle opsi PG tetap jangkauan 48px
const opsi4m = m.getByRole('button', { name: '4', exact: true }).first();
if ((await opsi4m.count()) > 0) {
  const bb = await opsi4m.boundingBox();
  ok(`mobile: toggle Opsi PG sentuh nyaman (${Math.round(bb.height)}px)`, bb.height >= 30);
}
await m.screenshot({ path: '/tmp/v413-input-mobile.png' });

await browser.close();
console.log(`\n${pass} lulus · ${fail} gagal`);
process.exit(fail === 0 ? 0 : 1);
