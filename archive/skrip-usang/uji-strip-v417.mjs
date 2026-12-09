// UJI E2E v4.17 — strip guru ramping:
//  1. Render 4 rentang viewport × 2 tema (320-480 / 768-1024 / 1280-1440 / ≥1600)
//  2. Tombol pintasan berfungsi (Kelas 8 → hub, Panel Guru → layar guru)
//  3. Sinkron antar-tab (logout di tab lain → strip hilang di tab ini)
//  4. Nol console error + nol overflow horizontal
import { chromium } from 'playwright';

const GURU = JSON.stringify({ token: 'dummy-token-uji', username: 'guru' });
const SHOT = '/tmp/uji-v417';
let gagal = 0;
const cek = (nama, ok, detail = '') => {
  console.log(`${ok ? '✓' : '✗ GAGAL'} ${nama}${detail ? ` — ${detail}` : ''}`);
  if (!ok) gagal++;
};

const browser = await chromium.launch();

// ---------- 1. render + console + overflow di 4 rentang × 2 tema ----------
for (const [nama, w, h] of [['320', 320, 700], ['480', 480, 860], ['768', 768, 1024], ['1440', 1440, 900], ['1920', 1920, 1080]]) {
  for (const tema of ['terang', 'gelap']) {
    const p = await browser.newPage({ viewport: { width: w, height: h } });
    const errs = [];
    p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 110)));
    p.on('pageerror', (e) => errs.push(String(e).slice(0, 110)));
    await p.addInitScript((g, t) => {
      try {
        localStorage.setItem('materi-mtk-guru-v1', g);
        if (t === 'gelap') localStorage.setItem('materi-mtk-tema', 'gelap');
      } catch {}
    }, GURU, tema);
    await p.goto('http://localhost:3000/', { waitUntil: 'domcontentloaded' });
    await p.waitForTimeout(1800);
    const stripAda = (await p.locator('[aria-label="Akun guru aktif"]').count()) > 0;
    cek(`[${nama}/${tema}] strip muncul`, stripAda);
    const miskin = await p.evaluate(() => {
      const strip = document.querySelector('[aria-label="Akun guru aktif"] > div');
      return {
        overflowDoc: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        stripW: strip ? Math.round(strip.getBoundingClientRect().width) : 0,
        stripH: strip ? Math.round(strip.getBoundingClientRect().height) : 0,
      };
    });
    cek(`[${nama}/${tema}] tanpa overflow horizontal`, miskin.overflowDoc <= 0, `delta=${miskin.overflowDoc}px`);
    cek(`[${nama}/${tema}] nol console error`, errs.length === 0, errs.join(' | '));
    if (w === 1440 || w === 320) await p.screenshot({ path: `${SHOT}-home-${nama}-${tema}.png` });
    await p.close();
  }
}

// ---------- 2. tombol pintasan berfungsi ----------
const nav = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await nav.addInitScript((g) => {
  try { localStorage.setItem('materi-mtk-guru-v1', g); } catch {}
}, GURU);
await nav.goto('http://localhost:3000/', { waitUntil: 'domcontentloaded' });
await nav.waitForTimeout(1500);
await nav.getByRole('button', { name: 'Kelas 8' }).click();
await nav.waitForTimeout(1200);
cek('tombol "Kelas 8" → hub kelas 8', (await nav.evaluate(() => window.location.hash)) === '#/kelas/8');
const bannerGuru = (await nav.locator('p:has-text("Mode Guru aktif")').count()) > 0;
cek('banner "Mode Guru aktif" tampil di hub', bannerGuru);
await nav.screenshot({ path: `${SHOT}-kelas8-guru.png` });
await nav.goBack();
await nav.waitForTimeout(1200);
await nav.getByRole('button', { name: 'Panel Guru' }).click();
await nav.waitForTimeout(1500);
cek('tombol "Panel Guru" → layar guru', (await nav.evaluate(() => window.location.hash)) === '#/guru');
await nav.close();

// ---------- 3. sinkron antar-tab: hapus sesi di tab lain → strip hilang ----------
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const tabA = await ctx.newPage();
await tabA.addInitScript((g) => {
  try { localStorage.setItem('materi-mtk-guru-v1', g); } catch {}
}, GURU);
await tabA.goto('http://localhost:3000/', { waitUntil: 'domcontentloaded' });
await tabA.waitForTimeout(1500);
cek('tab A: strip tampil sebelum logout di tab B', (await tabA.locator('[aria-label="Akun guru aktif"]').count()) > 0);
const tabB = await ctx.newPage();
await tabB.goto('http://localhost:3000/', { waitUntil: 'domcontentloaded' });
await tabB.waitForTimeout(800);
await tabB.evaluate(() => localStorage.removeItem('materi-mtk-guru-v1'));
await tabA.waitForTimeout(900);
cek('tab A: strip HILANG setelah logout di tab B (sinkron)', (await tabA.locator('[aria-label="Akun guru aktif"]').count()) === 0);
await tabA.close();
await tabB.close();
await ctx.close();

await browser.close();
console.log(gagal === 0 ? '\nSEMUA UJI LULUS ✓' : `\n${gagal} UJI GAGAL ✗`);
process.exit(gagal === 0 ? 0 : 1);
