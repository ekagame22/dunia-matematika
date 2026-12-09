// UJI ALUR KUIS v7.1.0 — memverifikasi alur UJIAN SUNGGUHAN lewat browser:
// jawab bebas → ubah jawaban → kirim sekali (konfirmasi) → nilai +
// pembahasan; jawaban salah TIDAK menampilkan kunci jawaban.
// Kode akses latihan dibaca dari dialog "Bagikan" di panel guru.
// Pemakaian: DM_BASE=http://localhost:3000 node scripts/verifikasi/uji-alur-kuis-v710.mjs
import { chromium } from 'playwright';
import { bukaKonteks, loginGuru } from './audit-lib.mjs';

const BASE = process.env.DM_BASE ?? 'http://localhost:3000';
const hasil = [];
const cek = (nama, ok, ket = '') => {
  hasil.push({ nama, ok });
  console.log(`${ok ? 'OK  ' : 'GAGAL'}  ${nama}${ket ? `  — ${ket}` : ''}`);
};

const browser = await chromium.launch();

// ---------- 1) ambil kode akses latihan dari panel guru ----------
let kodeAkses = '';
try {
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
  const mono = gpage.locator('.font-mono').first();
  kodeAkses = ((await mono.innerText().catch(() => '')) ?? '').trim();
  cek('Panel guru: kode akses latihan terbaca dari dialog Bagikan', kodeAkses.length === 4, `kode=${kodeAkses ? '****' : '(kosong)'}`);
  await gctx.close();
} catch (e) {
  cek('Panel guru: kode akses latihan terbaca dari dialog Bagikan', false, String(e).slice(0, 120));
}

// ---------- 2) alur siswa ----------
const ctx = await bukaKonteks(browser, 1280, 900, 'light');
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

try {
  await page.goto(`${BASE}/#/kelas/7`, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.locator('#konten-utama').waitFor({ timeout: 30000 });
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: /latihan operasi bilangan bulat/i }).first().click();
  await page.waitForTimeout(1000);

  // gerbang siswa: nama + kode akses
  await page.locator('input').nth(0).fill('Siswa Uji');
  await page.locator('input').nth(1).fill('7A');
  if (kodeAkses) await page.locator('input').nth(2).fill(kodeAkses);
  const konfirmasi = page.getByRole('button', { name: /lanjut|mulai|simpan|buka/i }).first();
  await konfirmasi.click();
  await page.waitForTimeout(1000);

  // briefing → mulai pengerjaan
  const mulaiKerja = page.getByRole('button', { name: /mulai mengerjakan|mulai pengerjaan|lanjutkan/i }).first();
  if (await mulaiKerja.isVisible().catch(() => false)) {
    await mulaiKerja.click();
    await page.waitForTimeout(1200);
  }

  // layar kuis: pilih opsi A
  const opsiA = page.getByRole('button', { name: /^Jawaban A:/ }).first();
  await opsiA.waitFor({ timeout: 20000 });
  await opsiA.click();
  await page.waitForTimeout(500);
  cek('Memilih opsi: pilihan ditandai (aria "pilihanmu")', (await page.getByRole('button', { name: /pilihanmu/ }).count()) === 1);

  // tidak ada warna "salah" (rose) saat pengerjaan
  const kelasOpsi = (await opsiA.getAttribute('class')) ?? '';
  cek('Saat menjawab: tidak ada penanda merah "salah"', !/rose-600/.test(kelasOpsi));

  // ubah jawaban ke opsi B — masih bisa (belum dikunci)
  const opsiB = page.getByRole('button', { name: /^Jawaban B:/ }).first();
  await opsiB.click();
  await page.waitForTimeout(400);
  const labelB = (await opsiB.getAttribute('aria-label')) ?? '';
  cek('Mengubah jawaban: opsi B menjadi pilihanmu', labelB.includes('pilihanmu'), labelB);

  // navigator: chip 1 "sudah dijawab" tanpa status benar/salah
  const chip1 = page.getByRole('button', { name: /soal 1/i }).first();
  const chipLabel = (await chip1.getAttribute('aria-label')) ?? '';
  cek('Navigator: chip 1 berstatus "sudah dijawab" (tanpa benar/salah)', /sudah dijawab|sedang dikerjakan/.test(chipLabel), chipLabel);

  // jawab semua soal: buka tiap nomor & pilih opsi A (agar semua terjawab)
  for (let i = 2; i <= 25; i++) {
    const chip = page.getByRole('button', { name: new RegExp(`buka kembali soal ${i}|kerjakan soal ${i}`, 'i') }).first();
    if (!(await chip.isVisible().catch(() => false))) break;
    await chip.click();
    await page.waitForTimeout(120);
    await page.getByRole('button', { name: /^Jawaban A:/ }).first().click().catch(() => undefined);
    await page.waitForTimeout(120);
  }

  // kirim jawaban → dialog konfirmasi
  const kirim = page.getByRole('button', { name: /kirim jawaban/i }).first();
  await kirim.scrollIntoViewIfNeeded().catch(() => undefined);
  await kirim.click();
  await page.waitForTimeout(700);
  cek('Kirim: dialog konfirmasi muncul', await page.getByText(/kirim jawaban sekarang/i).isVisible().catch(() => false));

  // konfirmasi → layar hasil
  await page.getByRole('button', { name: /ya, kirim/i }).click();
  await page.waitForTimeout(2500);
  // v7.2.0: panel nilai tanpa label teks — deteksi lewat role progressbar "Nilai akhir"
  cek('Hasil: panel nilai akhir tampil', await page.getByRole('progressbar', { name: /nilai akhir/i }).isVisible().catch(() => false));

  // pembahasan
  const tombolPembahasan = page.getByRole('button', { name: /pembahasan jawabanmu/i }).first();
  cek('Hasil: tombol "Pembahasan Jawabanmu" tersedia', await tombolPembahasan.isVisible().catch(() => false));
  // v7.2.0: pembahasan TERBUKA secara bawaan — buka hanya bila tertutup
  if ((await page.locator('ol li').filter({ hasText: /jawabanmu/i }).count()) === 0) {
    await tombolPembahasan.click();
  }
  await page.waitForTimeout(700);
  const item = page.locator('ol li').filter({ hasText: /jawabanmu/i });
  cek('Pembahasan: daftar soal + jawaban siswa tampil', (await item.count()) > 0, `${await item.count()} item`);

  const bodyText = await page.locator('body').innerText();
  cek('Pembahasan: TIDAK menampilkan kunci jawaban', !/kunci jawaban:|jawaban benar:/i.test(bodyText));
  cek('Pembahasan: status Benar/Salah per soal tampil', /\b(benar|salah)\b/i.test(bodyText));
  cek('Alur kuis: 0 page error', errors.length === 0, errors.slice(0, 2).join(' | ').slice(0, 140));
} catch (e) {
  cek('Alur kuis berjalan tanpa galat', false, String(e).slice(0, 180));
} finally {
  await browser.close();
}

const gagal = hasil.filter((h) => !h.ok).length;
console.log(`\nHASIL: ${hasil.length - gagal}/${hasil.length} lolos`);
process.exit(gagal > 0 ? 1 : 0);
