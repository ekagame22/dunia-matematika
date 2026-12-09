// ============================================================
// DUNIA MATEMATIKA — uji perilaku navigasi panel guru + target sentuh (v7.0)
// Memverifikasi di browser: (1) gradasi petunjuk tampil di <1024px selama
// ada tab tersembunyi, (2) tab yang dipilih digulir masuk layar, (3) tidak
// ada gradasi di ≥1024px, (4) lantai target sentuh 24px mengena, (5) pil
// "Mulai" hadir di kartu latihan siswa, (6) panel Cara Mengerjakan bisa
// dibuka. Hanya navigasi + baca (login uji guru, tanpa menulis data).
// Pemakaian: DM_BASE=http://localhost:3100 node scripts/redesign-v700/uji-v7.mjs
// ============================================================
import { chromium } from 'playwright';
import { bukaKonteks, loginGuru } from '../verifikasi/audit-lib.mjs';

const BASE = process.env.DM_BASE ?? 'http://localhost:3100';
const MATERI = process.env.DM_MATERI ?? '#/kelas/7/materi/cmu6e5ugv0000oif005431yva';
const browser = await chromium.launch();
let lulus = 0;
let total = 0;
const cek = (nama, ok, keterangan = '') => {
  total++;
  if (ok) lulus++;
  console.log(`${ok ? 'LOLOS' : 'GAGAL'} ${nama}${keterangan ? ` — ${keterangan}` : ''}`);
};

const buka = async (ctx, hash) => {
  const page = await ctx.newPage();
  const r = await page.goto(`${BASE}/${hash}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  cek(`halaman ${hash} termuat (HTTP 200)`, !!r && r.ok(), `status ${r?.status()}`);
  await page.locator('#konten-utama').waitFor({ timeout: 40000 }).catch(() => undefined);
  await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => undefined);
  await page.waitForTimeout(2500);
  return page;
};

for (const w of [375, 1440]) {
  const ctx = await bukaKonteks(browser, w, w === 375 ? 760 : 900, 'light');

  // ---------- halaman kelas siswa ----------
  let page = await buka(ctx, '#/kelas/7');
  const kelas = await page.evaluate(() => {
    const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { y: Math.round(b.y), h: Math.round(b.height), w: Math.round(b.width), right: Math.round(b.right) }; };
    const pil = [...document.querySelectorAll('main button[aria-label^="Kerjakan "] span')].find((s) => /Mulai|Ditutup|Belum dibuka/.test(s.textContent));
    const cm = [...document.querySelectorAll('button[aria-expanded]')].find((b) => b.textContent.includes('Cara Mengerjakan'));
    return { pil: r(pil), pilTeks: pil?.textContent.trim(), pilWarna: pil ? getComputedStyle(pil).color : null, cm: r(cm?.parentElement), expanded: cm?.getAttribute('aria-expanded'), vh: innerHeight, docW: document.documentElement.scrollWidth };
  });
  if (w === 375) cek(`[${w}] halaman kelas tanpa gulir horizontal`, kelas.docW <= w, `scrollWidth ${kelas.docW}`);
  cek(`[${w}] pil tindakan di kartu latihan siswa`, !!kelas.pil && kelas.pil.h >= 36, kelas.pil ? `${kelas.pilTeks} ${kelas.pil.w}x${kelas.pil.h}` : 'tidak ada');
  cek(`[${w}] "Cara Mengerjakan" tertutup secara bawaan`, kelas.expanded === 'false' && kelas.cm.h < 120, `tinggi ${kelas.cm?.h}px`);
  if (w === 375) {
    const tombol = page.locator('button[aria-expanded]', { hasText: 'Cara Mengerjakan' }).first();
    await tombol.click();
    await page.waitForTimeout(400);
    const setelah = await page.evaluate(() => {
      const cm = [...document.querySelectorAll('button[aria-expanded]')].find((b) => b.textContent.includes('Cara Mengerjakan'));
      return { expanded: cm?.getAttribute('aria-expanded'), h: Math.round(cm.parentElement.getBoundingClientRect().height) };
    });
    cek('[375] "Cara Mengerjakan" tetap bisa dibuka', setelah.expanded === 'true' && setelah.h > 200, `tinggi ${setelah.h}px`);
  }
  await page.close();

  // ---------- beranda ----------
  page = await buka(ctx, '#/');
  const badge = await page.evaluate(() => {
    const b = document.querySelector('main p.inline-flex');
    return { h: Math.round(b.getBoundingClientRect().height), lh: parseFloat(getComputedStyle(b).lineHeight), right: Math.round(b.getBoundingClientRect().right), vw: innerWidth };
  });
  cek(`[${w}] lencana hero satu baris`, badge.h <= badge.lh + 12, `tinggi ${badge.h}px (satu baris = ${badge.lh + 10}px; dua baris ≈ ${2 * badge.lh + 10}px)`);
  cek(`[${w}] lencana hero tidak melewati tepi kanan`, badge.right <= badge.vw, `kanan ${badge.right} / ${badge.vw}`);
  await page.close();

  // ---------- panel guru ----------
  page = await buka(ctx, '#/guru');
  await page.locator('#guru-username').waitFor({ timeout: 30000 }).catch(() => undefined);
  await loginGuru(page);
  const nav = page.getByRole('navigation', { name: 'Bagian panel guru' });
  await nav.first().waitFor({ timeout: 30000 }).catch(() => undefined);
  await page.waitForTimeout(800);
  const awal = await page.evaluate(() => {
    const navEl = document.querySelector('nav[aria-label="Bagian panel guru"]');
    const gradasi = navEl?.querySelector('div.pointer-events-none.absolute');
    const nr = navEl.getBoundingClientRect();
    const gulir = navEl.querySelector('div.overflow-x-auto');
    const tersembunyi = [...navEl.querySelectorAll('button[aria-current]')].length === 0
      ? []
      : [...navEl.querySelectorAll('button')].filter((b) => b.getBoundingClientRect().right > nr.right + 1).length;
    return { gradasi: !!gradasi, tersembunyi, sw: gulir?.scrollWidth, cw: gulir?.clientWidth, anak: navEl.children.length, terakhir: String(navEl.lastElementChild?.className).slice(0, 60), navPos: getComputedStyle(navEl).position };
  });
  if (w === 375) {
    cek('[375] gradasi petunjuk tampil karena ada tab tersembunyi', awal.gradasi && awal.tersembunyi > 0, `${awal.tersembunyi} tab tersembunyi; wadah ${awal.sw}/${awal.cw}; anak nav ${awal.anak}, terakhir "${awal.terakhir}", posisi nav ${awal.navPos}`);
    const target = nav.getByRole('button', { name: 'Pengaturan', exact: true });
    await target.click();
    await page.waitForTimeout(600);
    const setelah = await page.evaluate(() => {
      const navEl = document.querySelector('nav[aria-label="Bagian panel guru"]');
      const nr = navEl.getBoundingClientRect();
      const b = [...navEl.querySelectorAll('button')].find((x) => (x.getAttribute('aria-label') || x.textContent).includes('Pengaturan'));
      const q = b.getBoundingClientRect();
      return { terlihat: q.left >= nr.left - 1 && q.right <= nr.right + 1, aktif: b.getAttribute('aria-current') === 'page', gradasi: !!navEl.querySelector('div.pointer-events-none.absolute'), scrollY: Math.round(scrollY) };
      });
    cek('[375] tab "Pengaturan" masuk layar setelah dipilih', setelah.terlihat && setelah.aktif);
    cek('[375] memilih tab tidak menggulir halaman', setelah.scrollY === 0, `scrollY ${setelah.scrollY}`);
    cek('[375] gradasi hilang saat semua tab sudah terlihat', !setelah.gradasi);
  } else {
    cek('[1440] tidak ada tab tersembunyi & tanpa gradasi', awal.tersembunyi === 0 && !awal.gradasi);
  }
  // target sentuh: tombol teks "Pratinjau materi …" di tab Materi
  await nav.getByRole('button', { name: 'Materi', exact: true }).click().catch(() => undefined);
  await page.waitForTimeout(2000);
  const sentuh = await page.evaluate(() => {
    const akar = document.querySelector('#konten-utama') || document.body;
    const kecil = [...akar.querySelectorAll('button, [role="button"]')]
      .map((b) => ({ b, q: b.getBoundingClientRect() }))
      .filter(({ q }) => q.width > 0 && q.height > 0 && (q.height < 24 || q.width < 24))
      .map(({ b, q }) => `${(b.getAttribute('aria-label') || b.textContent.trim()).slice(0, 20)} ${Math.round(q.width)}x${Math.round(q.height)}`);
    const pratinjau = [...akar.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') || b.textContent).includes('Pratinjau materi'));
    return { kecil, pratinjauH: pratinjau ? Math.round(pratinjau.getBoundingClientRect().height) : null, pratinjauMinH: pratinjau ? getComputedStyle(pratinjau).minHeight : null, dalamMain: pratinjau ? !!pratinjau.closest('main') : null };
  });
  cek(`[${w}] semua tombol tab Materi ≥ 24px`, sentuh.kecil.length === 0, `pratinjau ${sentuh.pratinjauH}px (min-height ${sentuh.pratinjauMinH}, dalam main: ${sentuh.dalamMain})` + (sentuh.kecil.length ? ` — kecil: ${sentuh.kecil.slice(0, 4).join('; ')}` : ''));
  await page.close();

  // ---------- materi (toolbar) ----------
  page = await buka(ctx, MATERI);
  const materi = await page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Salin tautan');
    const q = b?.getBoundingClientRect();
    return { ada: !!b, w: q ? Math.round(q.width) : 0, h: q ? Math.round(q.height) : 0, docW: document.documentElement.scrollWidth };
  });
  cek(`[${w}] tombol "Salin tautan" utuh & tanpa gulir horizontal`, materi.ada && materi.w >= 100 && materi.docW <= w, `${materi.w}x${materi.h}, scrollWidth ${materi.docW}`);
  await page.close();
  await ctx.close();
}
await browser.close();
console.log(`\n${lulus}/${total} pemeriksaan lulus`);
process.exit(lulus === total ? 0 : 1);
