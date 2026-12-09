// Uji interaksi v4.12: (1) klik materi di beranda → langsung buka halaman materi;
// (2) seksi terlipat analisa terbuka saat diklik.
import { chromium } from 'playwright';

const base = 'http://localhost:3000';
const browser = await chromium.launch();
let pass = 0, fail = 0;
const ok = (name, cond) => { cond ? pass++ : fail++; console.log(`${cond ? '✓' : '✗ GAGAL'} — ${name}`); };

// ---- 1. beranda: daftar materi tampil & tombol materi membawa ke halaman materi ----
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(3500); // tunggu Firestore

const materiBtn = page.locator('ul[aria-label*="Daftar materi"] button').first();
const countMateri = await page.locator('ul[aria-label*="Daftar materi"] button').count();
console.log(`  (daftar materi: ${countMateri} tombol)`);
if (countMateri > 0) {
  const label = await materiBtn.getAttribute('aria-label');
  await materiBtn.click();
  await page.waitForTimeout(1500);
  const title = await page.title();
  const onMateri = title.includes('· Dunia Matematika') && !title.includes('Belajar Matematika SMP');
  ok(`klik materi "${label}" → halaman materi terbuka (judul: ${title})`, onMateri);
  // tombol kembali dari materi → hub kelas
  const backBtn = page.getByRole('button', { name: /kelas/i }).first();
  if (await backBtn.count()) {
    await backBtn.click();
    await page.waitForTimeout(800);
    ok('kembali dari materi → mendarat di hub kelas', (await page.title()).includes('Kelas'));
  } else {
    console.log('  (tombol kembali kelas tidak ditemukan — lewati uji kembali)');
  }
} else {
  console.log('  ! daftar materi kosong (Firestore lokal tanpa data?) — uji klik dilewati');
}

// ---- 2. analisa: seksi terlipat terbuka + tutup ----
const page2 = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page2.goto(base + '/#/analisa', { waitUntil: 'domcontentloaded' });
await page2.waitForTimeout(1200);
const lipatBtn = page2.locator('button[aria-expanded]').first();
if (await lipatBtn.count()) {
  const before = await lipatBtn.getAttribute('aria-expanded');
  await lipatBtn.click();
  await page2.waitForTimeout(500);
  const after = await lipatBtn.getAttribute('aria-expanded');
  const tabelContoh = await page2.locator('table').count();
  ok(`seksi terlipat: aria-expanded ${before} → ${after} (tabel contoh tampil: ${tabelContoh > 0})`, after === 'true' && tabelContoh > 0);
} else {
  ok('seksi terlipat ditemukan', false);
}

// ---- 3. ukur jumlah elemen beranimasi-infinite tersisa di beranda (harus 0 dekoratif) ----
const page3 = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page3.goto(base + '/', { waitUntil: 'domcontentloaded' });
await page3.waitForTimeout(800);
const infiniteAnims = await page3.evaluate(() => {
  let n = 0;
  for (const el of document.querySelectorAll('*')) {
    const cs = getComputedStyle(el);
    const dur = parseFloat(cs.animationDuration) || 0;
    const iter = cs.animationIterationCount;
    if (dur > 0 && (iter === 'infinite')) {
      // kecuali loader (skeleton pulse) — itu fungsional
      const cls = el.className && typeof el.className === 'string' ? el.className : '';
      if (!cls.includes('animate-pulse')) n++;
    }
  }
  return n;
});
ok(`elemen animasi berulang non-fungsional di beranda: ${infiniteAnims} (target 0)`, infiniteAnims === 0);

await browser.close();
console.log(`\n${fail === 0 ? 'SEMUA UJI LULUS' : 'ADA UJI GAGAL'} — ${pass} lulus, ${fail} gagal`);
process.exit(fail === 0 ? 0 : 1);
