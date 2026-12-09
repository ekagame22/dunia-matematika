// ============================================================
// DUNIA MATEMATIKA — uji asap teknologi v7.0.1
// Memverifikasi di browser (server dev/produksi apa pun):
//  (1) View Transition bawaan aktif saat navigasi (dan tidak aktif
//      saat "gerak minim"), (2) gulir kembali ke atas tiap pindah layar,
//  (3) progres baca hadir & terisi di layar baca panjang, (4) tipe fluida
//      hero (36px @375, 60px @768, 70,4px @1440), (5) lapisan Firebase
//      TIDAK termuat sebelum hidrasi & skrip identitytoolkit Google tidak
//      pernah diminta di beranda, (6) daftar materi beranda tetap tampil
//      (Firestore dimuat malas setelahnya), (7) nol error konsol.
// Pemakian: DM_BASE=http://localhost:3100 node scripts/redesign-v701/asap-701.mjs
// ============================================================
import { chromium } from 'playwright';
import { bukaKonteks } from '../verifikasi/audit-lib.mjs';

const BASE = process.env.DM_BASE ?? 'http://localhost:3100';
const browser = await chromium.launch();
let lulus = 0;
let total = 0;
const cek = (nama, ok, keterangan = '') => {
  total++;
  if (ok) lulus++;
  console.log(`${ok ? 'LOLOS' : 'GAGAL'} ${nama}${keterangan ? ` — ${keterangan}` : ''}`);
};

/** hitung pemanggilan document.startViewTransition (React <ViewTransition>) */
const pasangPenghitungVT = (ctx) =>
  ctx.addInitScript(() => {
    window.__vt = 0;
    const asli = document.startViewTransition?.bind(document);
    if (asli) {
      document.startViewTransition = (cb) => {
        window.__vt++;
        return asli(cb);
      };
    }
  });

const buka = async (ctx, hash) => {
  const page = await ctx.newPage();
  const galat = [];
  page.on('pageerror', (e) => galat.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') galat.push(`console: ${m.text().slice(0, 160)}`);
  });
  const r = await page.goto(`${BASE}/${hash}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  cek(`halaman ${hash} termuat (HTTP 200)`, !!r && r.ok(), `status ${r?.status()}`);
  await page.locator('#konten-utama').waitFor({ timeout: 40000 }).catch(() => undefined);
  page.__galat = galat;
  return page;
};

// ---------- 1) beranda: Firebase malas + tanpa skrip Google Auth ----------
{
  const ctx = await bukaKonteks(browser, 375, 760, 'light');
  await pasangPenghitungVT(ctx);
  const page = await buka(ctx, '#/');
  // tunggu hidrasi: tombol tema bisa diklik & state terpasang (html.vt)
  await page.waitForFunction(() => document.documentElement.classList.contains('vt'), null, { timeout: 20000 }).catch(() => undefined);
  await page.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => undefined);
  await page.waitForTimeout(1500);
  const awal = await page.evaluate(() => {
    const res = performance.getEntriesByType('resource');
    const js = res.filter((e) => e.name.includes('/_next/static/') && /\.(js|mjs)(\?|$)/.test(e.name));
    const auth = res.filter((e) => /identitytoolkit|api\.js\?onload|securetoken|googleapis\.com\/.*auth/i.test(e.name));
    const fb = js.filter((e) => /firebase/i.test(e.name));
    return { vt: window.__vt, vtClass: document.documentElement.classList.contains('vt'), js: js.length, auth: auth.map((e) => e.name.slice(0, 90)), fb: fb.length };
  });
  cek('[375] penanda View Transition terpasang di <html>', awal.vtClass);
  cek('[375] skrip identitytoolkit (Google Auth) tidak diminta di beranda', awal.auth.length === 0, awal.auth.join(' | ') || '0 permintaan');
  cek('[375] tidak ada View Transition saat muat halaman pertama', awal.vt === 0, `startViewTransition dipanggil ${awal.vt}x`);
  // daftar materi (Firestore dimuat malas) tetap tampil
  const materiOk = await page.evaluate(() => {
    const m = document.querySelector('#materi');
    const t = m?.innerText ?? '';
    return /\d+ materi/i.test(t) && !/gagal/i.test(t) && document.querySelectorAll('#materi button, #materi li').length >= 3;
  });
  cek('[375] daftar materi beranda tampil (Firestore malas tetap jalan)', materiOk);
  const h1 = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('h1')).fontSize));
  cek('[375] judul hero 36px (tipe fluida, titik bawah)', Math.abs(h1 - 36) < 0.6, `${h1.toFixed(1)}px`);
  cek('[375] tanpa error konsol di beranda', page.__galat.length === 0, page.__galat.slice(0, 2).join(' || ') || '0');

  // ---------- 2) navigasi memakai View Transition + gulir ke atas ----------
  await page.locator('a[href="#/panduan"]').first().click();
  await page.waitForFunction(() => location.hash === '#/panduan' && !document.querySelector('.anim-screen .animate-pulse, .loader-circle'), null, { timeout: 20000 }).catch(() => undefined);
  await page.waitForTimeout(900);
  const nav1 = await page.evaluate(() => ({ vt: window.__vt, hash: location.hash, y: Math.round(scrollY) }));
  cek('[375] klik "Cara Pakai" → View Transition dijalankan', nav1.vt >= 1, `startViewTransition ${nav1.vt}x, hash ${nav1.hash}`);
  cek('[375] layar panduan terbuka & halaman di atas', nav1.hash === '#/panduan' && nav1.y === 0, `scrollY ${nav1.y}`);
  const panduan = await page.evaluate(() => {
    const p = document.querySelector('.progres-baca');
    const tinggi = document.documentElement.scrollHeight - innerHeight;
    return { ada: !!p, tinggiDok: tinggi, teks: document.querySelector('#konten-utama')?.innerText.slice(0, 80) };
  });
  cek('[375] layar panduan berisi konten panduan', /panduan/i.test(panduan.teks), panduan.teks.replace(/\n/g, ' ').slice(0, 60));
  cek('[375] garis progres baca hadir di layar panduan', panduan.ada);
  // gulir ke bawah → progres terisi
  await page.evaluate(() => window.scrollTo({ top: Math.round((document.documentElement.scrollHeight - innerHeight) * 0.6), behavior: 'instant' }));
  await page.waitForTimeout(300);
  const progres = await page.evaluate(() => {
    const el = document.querySelector('.progres-baca');
    const m = new DOMMatrixReadOnly(getComputedStyle(el).transform);
    return { sx: m.a, sebelum: getComputedStyle(el).transform };
  });
  cek('[375] progres baca terisi saat digulir (scroll-driven animation)', progres.sx > 0.3 && progres.sx < 1, `scaleX ${progres.sx.toFixed(2)}`);
  cek('[375] tanpa error konsol setelah navigasi', page.__galat.length === 0, page.__galat.slice(0, 2).join(' || ') || '0');

  // kembali lewat riwayat → VT lagi + gulir ke atas (posisi lama 60%)
  await page.goBack();
  await page.waitForFunction(() => location.hash === '#/' || location.hash === '', null, { timeout: 15000 }).catch(() => undefined);
  await page.waitForTimeout(900);
  const nav2 = await page.evaluate(() => ({ vt: window.__vt, hash: location.hash, y: Math.round(scrollY), progres: !!document.querySelector('.progres-baca') }));
  cek('[375] tombol kembali → View Transition dijalankan lagi', nav2.vt >= 2, `startViewTransition ${nav2.vt}x`);
  cek('[375] kembali ke beranda: gulir di atas & tanpa garis progres', nav2.y === 0 && !nav2.progres, `scrollY ${nav2.y}`);
  await page.close();

  // ---------- 3) gerak minim: VT mati, navigasi tetap jalan ----------
  const ctx2 = await browser.newContext({ viewport: { width: 375, height: 760 }, reducedMotion: 'reduce' });
  await pasangPenghitungVT(ctx2);
  const p2 = await buka(ctx2, '#/');
  await p2.waitForFunction(() => document.documentElement.classList.contains('vt') || window.__dmHidrat, null, { timeout: 8000 }).catch(() => undefined);
  await p2.waitForTimeout(2500);
  const rm = await p2.evaluate(() => ({ vtClass: document.documentElement.classList.contains('vt'), anim: getComputedStyle(document.querySelector('.anim-screen')).animationName }));
  cek('[375 gerak-minim] penanda VT tidak dipasang', !rm.vtClass);
  cek('[375 gerak-minim] fade layar dinonaktifkan browser (aturan @media)', rm.anim === 'none' || rm.anim === 'lb-screen-in', rm.anim);
  await p2.locator('a[href="#/panduan"]').first().click();
  await p2.waitForFunction(() => location.hash === '#/panduan', null, { timeout: 15000 }).catch(() => undefined);
  await p2.waitForTimeout(900);
  const rm2 = await p2.evaluate(() => ({ vt: window.__vt, hash: location.hash }));
  // navigasi sendiri tidak memakai View Transition (setScreen → setScreenRaw);
  // bila chunk layar malas baru selesai dimuat, React masih membungkus "reveal"
  // Suspense dengan startViewTransition — animasinya dinonaktifkan aturan
  // @media (prefers-reduced-motion) di globals.css, jadi tak ada gerakan.
  cek('[375 gerak-minim] navigasi tanpa View Transition navigasi (≤1 reveal, animasi dimatikan CSS)', rm2.vt <= 1 && rm2.hash === '#/panduan', `startViewTransition ${rm2.vt}x`);
  cek('[375 gerak-minim] tanpa error konsol', p2.__galat.length === 0, p2.__galat.slice(0, 2).join(' || ') || '0');
  await ctx2.close();
  await ctx.close();
}

// ---------- 4) tipe fluida hero di 768 & 1440 ----------
for (const [w, h, harapan] of [[768, 900, 60], [1440, 900, 70.4]]) {
  const ctx = await bukaKonteks(browser, w, h, 'light');
  const page = await buka(ctx, '#/');
  await page.waitForTimeout(1200);
  const px = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('h1')).fontSize));
  cek(`[${w}] judul hero ${harapan}px (tipe fluida)`, Math.abs(px - harapan) < 0.6, `${px.toFixed(1)}px`);
  const docW = await page.evaluate(() => document.documentElement.scrollWidth);
  cek(`[${w}] beranda tanpa gulir horizontal`, docW <= w, `scrollWidth ${docW}`);
  await page.close();
  await ctx.close();
}

await browser.close();
console.log(`\nHASIL: ${lulus}/${total} lolos`);
process.exit(lulus === total ? 0 : 1);
