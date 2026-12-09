// ============================================================
// DUNIA MATEMATIKA — diagnosis verifikasi piksel audit (v6.0)
// Mengulang persis alur audit (bukaKonteks → auditHalaman → tangkapan
// halaman penuh) untuk satu layar, lalu mencetak kotak run yang gagal
// kontras beserta warna latar terpilih di kotak itu dan warna piksel
// di sekitarnya — untuk membedakan bug tampilan dari salah ukur.
// Pemakaian:
//   DM_BASE=http://localhost:3100 DM_HASH=#/ node scripts/redesign-v600/diag-piksel.mjs
// ============================================================
import { chromium } from 'playwright';
import { bukaKonteks } from '../verifikasi/audit-lib.mjs';
import { auditHalaman } from '../verifikasi/audit-halaman.mjs';

const base = process.env.DM_BASE ?? 'http://localhost:3100';
const hash = process.env.DM_HASH ?? '#/';
const tema = process.env.DM_TEMA ?? 'light';
const browser = await chromium.launch();
const ctx = await bukaKonteks(browser, 375, 720, tema);
const page = await ctx.newPage();
await page.goto(`${base}/${hash}`, { waitUntil: 'domcontentloaded', timeout: 45000 });
await page.waitForLoadState('networkidle', { timeout: 12000 }).catch(() => undefined);
await page.waitForTimeout(1500);
const data = await page.evaluate(auditHalaman);
const gagal = data.kontras.filter((k) => k.kotak?.length);
console.log('run gagal menurut gaya:', gagal.map((k) => `${k.fg} di ${k.bg} "${k.samples.join('/')}" kotak=${JSON.stringify(k.kotak.slice(0, 3))}`).join('\n  ') || '(tidak ada)');
const buf = await page.screenshot({ type: 'png', fullPage: true });
const dek = await ctx.newPage();
await dek.setContent('<!doctype html><canvas id="c"></canvas>');
const hasilPx = await dek.evaluate(async ({ b64, kotak }) => {
  const img = new Image();
  img.src = 'data:image/png;base64,' + b64;
  await img.decode();
  const c = document.querySelector('#c');
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  return kotak.map(([x0, y0, w0, h0]) => {
    const x = Math.max(0, Math.floor(x0));
    const y = Math.max(0, Math.floor(y0));
    const w = Math.min(Math.ceil(w0), c.width - x);
    const h = Math.min(Math.ceil(h0), c.height - y);
    if (w < 2 || h < 2) return { kotak: [x0, y0, w0, h0], error: 'terlalu kecil' };
    const d = g.getImageData(x, y, w, h).data;
    const hitung = new Map();
    for (let i = 0; i < d.length; i += 4) {
      const k = ((d[i] >> 5) << 6) | ((d[i + 1] >> 5) << 3) | ((d[i + 2] >> 5));
      const e = hitung.get(k) ?? { n: 0, r: 0, g: 0, b: 0 };
      e.n++;
      e.r += d[i];
      e.g += d[i + 1];
      e.b += d[i + 2];
      hitung.set(k, e);
    }
    const urut = [...hitung.values()].sort((a, b) => b.n - a.n).slice(0, 4);
    const hex = (e) => '#' + [e.r, e.g, e.b].map((v) => Math.round(v / e.n).toString(16).padStart(2, '0')).join('');
    return { kotak: [x, y, w, h], ukuranGambar: [c.width, c.height], modus: urut.map((e) => `${hex(e)} ${(100 * e.n / (w * h)).toFixed(0)}%`) };
  });
}, { b64: buf.toString('base64'), kotak: gagal.flatMap((k) => k.kotak) });
let i = 0;
for (const k of gagal) {
  for (const kotak of k.kotak) console.log(`  "${k.samples.join('/')}" fg=${k.fg} gaya=${k.bg} →`, JSON.stringify(hasilPx[i++]));
}
await browser.close();
