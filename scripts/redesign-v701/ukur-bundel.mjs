// ============================================================
// DUNIA MATEMATIKA — pengukur "ringan" (v7.0.1)
//   (A) Ukuran berkas bundel statis (mentah & gzip) per jenis berkas.
//   (B) Byte yang benar-benar dimuat + waktu muat halaman pertama di browser
//       dengan emulasi ponsel: jaringan 4G lambat (1,6 Mbps, latensi 150 ms)
//       dan CPU 4× lebih lambat — angka yang dirasakan siswa, bukan angka lab.
// Hanya membaca halaman publik (tanpa login, tanpa menulis data).
// Pemakaian:
//   node scripts/redesign-v701/ukur-bundel.mjs --label sebelum \
//        --static .next/standalone/.next/static --base http://localhost:3000
// ============================================================
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const args = process.argv.slice(2);
const opt = (nama, bawaan = null) => {
  const i = args.indexOf(`--${nama}`);
  return i >= 0 ? args[i + 1] : bawaan;
};
const LABEL = opt('label', 'tanpa-label');
const STATIC = opt('static');
const BASE = opt('base');
const KELUAR = opt('out', `.audit-v600/riset/bundel-${LABEL}.json`);
const RUTE = (opt('rute') ?? '#/,#/kelas/7,#/panduan').split(',');
const DETAIL = args.includes('--detail');
const KB = (n) => Math.round((n / 1024) * 10) / 10;

const hasil = { label: LABEL, diukur: new Date().toISOString(), statis: null, browser: null };

// ---------- (A) berkas statis
if (STATIC) {
  if (!fs.existsSync(STATIC)) {
    console.log(`[A] direktori bundel tidak ditemukan: ${STATIC} — dilewati`);
    hasil.statis = { galat: 'direktori tidak ada' };
  } else {
  const jenis = {};
  const daftarJs = [];
  const jalan = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) jalan(p);
      else {
        const ext = path.extname(e.name) || '(tanpa)';
        const buf = fs.readFileSync(p);
        const j = (jenis[ext] ??= { berkas: 0, mentah: 0, gzip: 0 });
        j.berkas++;
        j.mentah += buf.length;
        j.gzip += zlib.gzipSync(buf, { level: 9 }).length;
        if (ext === '.js') daftarJs.push({ nama: e.name, mentah: buf.length, gzip: zlib.gzipSync(buf, { level: 9 }).length });
      }
    }
  };
  jalan(STATIC);
  for (const k of Object.keys(jenis)) {
    jenis[k].mentah = KB(jenis[k].mentah);
    jenis[k].gzip = KB(jenis[k].gzip);
  }
  daftarJs.sort((a, b) => b.mentah - a.mentah);
  hasil.statis = { jenis, jsTerbesar: daftarJs.slice(0, 12).map((f) => ({ ...f, mentah: KB(f.mentah), gzip: KB(f.gzip) })) };
  console.log(`[A] bundel statis (${STATIC}):`);
  for (const [ext, j] of Object.entries(jenis)) console.log(`    ${ext.padEnd(8)} ${String(j.berkas).padStart(3)} berkas · mentah ${j.mentah} KB · gzip ${j.gzip} KB`);
  console.log('    JS terbesar:');
  for (const f of hasil.statis.jsTerbesar) console.log(`      ${String(f.mentah).padStart(8)} KB (gzip ${f.gzip} KB)  ${f.nama}`);
  }
}

// ---------- (B) pemuatan nyata di browser ter-emulasi
if (BASE) {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  const perRute = [];
  for (const rute of RUTE) {
    const ctx = await browser.newContext({ viewport: { width: 375, height: 760 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36' });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const t0 = Date.now();
    try {
      await page.goto(`${BASE}/${rute}`, { waitUntil: 'load', timeout: 90000 });
      // waktu sampai judul halaman (h1) benar-benar terlihat — "isi sudah muncul"
      const keH1 = await page.evaluate(
        () =>
          new Promise((selesai) => {
            const cek = () => {
              const h = document.querySelector('main h1, h1');
              if (h && h.getBoundingClientRect().height > 0) selesai(Math.round(performance.now()));
              else requestAnimationFrame(cek);
            };
            cek();
            setTimeout(() => selesai(-1), 30000);
          }),
      );
      await page.waitForTimeout(1500);
      const m = await page.evaluate(() => {
        const nav = performance.getEntriesByType('navigation')[0];
        const sumber = performance.getEntriesByType('resource');
        const jenis = {};
        const rincian = [];
        for (const r of sumber) {
          const u = r.name;
          const k = /\.js(\?|$)/.test(u) ? 'js' : /\.css(\?|$)/.test(u) ? 'css' : /\.woff2?(\?|$)/.test(u) ? 'font' : u.includes('firestore') || u.includes('googleapis') || u.includes('firebase') ? 'jaringan-google' : u.includes('/api/') ? 'api' : 'lain';
          const j = (jenis[k] ??= { permintaan: 0, byte: 0 });
          j.permintaan++;
          j.byte += r.encodedBodySize || r.transferSize || 0;
          rincian.push({ u: u.replace(location.origin, ''), k, e: r.encodedBodySize || 0, t: r.transferSize || 0, decoded: r.decodedBodySize || 0, mulai: Math.round(r.startTime) });
        }
        const catat = (t) => performance.getEntriesByType('paint').find((p) => p.name === t)?.startTime ?? null;
        return {
          dcl: Math.round(nav?.domContentLoadedEventEnd ?? -1),
          muat: Math.round(nav?.loadEventEnd ?? -1),
          fcp: catat('first-contentful-paint') === null ? null : Math.round(catat('first-contentful-paint')),
          jenis: Object.fromEntries(Object.entries(jenis).map(([k, v]) => [k, { ...v, KB: Math.round((v.byte / 1024) * 10) / 10 }])),
          permintaan: sumber.length,
          byteTotal: sumber.reduce((s, r) => s + (r.encodedBodySize || r.transferSize || 0), 0),
          rincian,
        };
      });
      perRute.push({ rute, keH1, ...m, byteTotalKB: KB(m.byteTotal) });
      console.log(`[B] ${rute}: h1 terlihat ${keH1} ms · FCP ${m.fcp} ms · DCL ${m.dcl} ms · muat ${m.muat} ms · ${m.permintaan} permintaan · ${KB(m.byteTotal)} KB`);
      console.log(`      ${JSON.stringify(m.jenis)}`);
      if (DETAIL) {
        const js = m.rincian.filter((x) => x.k === 'js').sort((a, b) => b.e - a.e);
        console.log(`      rincian JS (${js.length} berkas, KB terkompresi · ms mulai): ${js.map((x) => `${KB(x.e)}@${x.mulai} ${x.u.split('/').pop().slice(0, 28)}`).join(' · ')}`);
      }
    } catch (e) {
      perRute.push({ rute, galat: String(e).slice(0, 200) });
      console.log(`[B] ${rute}: GAGAL — ${String(e).slice(0, 160)}`);
    } finally {
      await ctx.close().catch(() => undefined);
    }
    void t0;
  }
  await browser.close();
  hasil.browser = { emulasi: '4G lambat 1,6 Mbps / latensi 150 ms / CPU 4×', rute: perRute };
}
fs.mkdirSync(path.dirname(KELUAR), { recursive: true });
fs.writeFileSync(KELUAR, JSON.stringify(hasil, null, 2));
console.log(`tersimpan: ${KELUAR}`);
