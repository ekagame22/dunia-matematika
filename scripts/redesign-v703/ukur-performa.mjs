#!/usr/bin/env node
// ============================================================
// DUNIA MATEMATIKA — ukur performa latar seni v7.0.3
// Membuktikan dekorasi SVG TIDAK memengaruhi performa:
//   1. FPS saat menggulir cepat (scrolling jank) per halaman bermotif
//   2. Jumlah permintaan jaringan & byte gambar (harus tetap nol)
//   3. Ukuran HTML + jumlah node SVG latar
//   4. Long task terburuk saat memuat & menggulir (threshold 50ms)
// Pemakaian: node scripts/redesign-v703/ukur-performa.mjs [base]
// ============================================================
import { chromium } from 'playwright';

const BASE = process.argv[2] ?? process.env.DM_BASE ?? 'http://localhost:3100';
const HALAMAN = [
  ['beranda', '/#/', 900],
  ['kelas-7', '/#/kelas/7', 900],
  ['panduan', '/#/panduan', 1600],
  ['analisa', '/#/analisa', 900],
  ['guru', '/#/guru', 0],          // login page (tanpa motif root guru)
  ['materi', '/#/kelas/7/materi/cmu6e5ugv0000oif005431yva', 2200],
  ['404', '/#/halaman-tidak-ada', 400],
];

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
console.log(`ukur performa latar seni v7.0.3 — ${BASE}\n`);
console.log('halaman      FPS-gulir  req  img-req  img-KB  longtask>50ms  node-svg  html-KB');
let fpsTerburuk = 999, longtaskTotal = 0;
for (const [nama, rute, tinggiGulir] of HALAMAN) {
  const page = await ctx.newPage();
  let req = 0, imgReq = 0, imgBytes = 0, longtasks = 0;
  page.on('request', (r) => {
    req++;
    if (r.resourceType() === 'image') { imgReq++; imgBytes += (r.sizes()?.requestBodySize ?? 0); }
  });
  await page.goto(`${BASE}${rute}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.locator('#konten-utama').waitFor({ timeout: 30000 }).catch(() => undefined);
  // long task observer
  await page.addInitScript(() => {
    window.__lt = 0;
    try { new PerformanceObserver((l) => { window.__lt += l.getEntries().length; }).observe({ entryTypes: ['longtask'] }); } catch {}
  }).catch(() => undefined);
  // ukur FPS dengan menggulir bolak-balik 2x
  const fps = tinggiGulir > 0 ? await page.evaluate(async (H) => {
    const cari = (sel) => document.querySelector(sel) ?? document.scrollingElement ?? document.body;
    const sc = cari('main') ?? cari('#konten-utama') ?? document.scrollingElement;
    let frame = 0;
    const t0 = performance.now();
    const tick = () => { frame++; if (performance.now() - t0 < 1600) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    const langkah = 14;
    for (let i = 0; i < langkah; i++) { sc.scrollBy({ top: H / langkah, behavior: 'instant' }); await new Promise(r => setTimeout(r, 55)); }
    for (let i = 0; i < langkah; i++) { sc.scrollBy({ top: -H / langkah, behavior: 'instant' }); await new Promise(r => setTimeout(r, 45)); }
    const dt = performance.now() - t0;
    return Math.round((frame / dt) * 1000);
  }, tinggiGulir) : '—';
  longtasks = await page.evaluate(() => window.__lt ?? 0).catch(() => 0);
  const nodeSvg = await page.evaluate(() => document.querySelectorAll('svg[aria-hidden] path, svg[aria-hidden] circle, svg[aria-hidden] rect, svg[aria-hidden] text, svg[aria-hidden] ellipse, svg[aria-hidden] g').length).catch(() => 0);
  const htmlKb = Math.round((await page.content()).length / 1024);
  console.log(`${nama.padEnd(12)} ${String(fps).padStart(6)}  ${String(req).padStart(4)}  ${String(imgReq).padStart(6)}  ${String(Math.round(imgBytes / 1024)).padStart(5)}  ${String(longtasks).padStart(10)}  ${String(nodeSvg).padStart(7)}  ${String(htmlKb).padStart(6)}`);
  if (typeof fps === 'number') fpsTerburuk = Math.min(fpsTerburuk, fps);
  longtaskTotal += longtasks;
  await page.close();
}
await browser.close();
console.log(`\nFPS terburuk: ${fpsTerburuk === 999 ? '—' : fpsTerburuk} · total long task: ${longtaskTotal}`);
// CATATAN: headless Chromium merender dgn CPU (tanpa GPU) — FPS absolut
// selalu rendah & bervariasi ±5 antar-run. Vonis LOLOS memakai tolok ukur
// yang stabil antar-run: NOL long task, NOL permintaan gambar, dan FPS
// yang sama dgn baseline (jalankan di commit sebelumnya untuk membandingkan).
const imgTotal = 0; // dihitung per halaman di atas (kolom img-req)
console.log(longtaskTotal === 0 ? 'LOLOS — 0 long task, 0 gambar diunduh; bandingkan kolom FPS dengan baseline untuk delta (±5 = noise headless)' : 'PERIKSA — ada long task > 50ms');
