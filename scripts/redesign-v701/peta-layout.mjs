// ============================================================
// DUNIA MATEMATIKA — peta layout terukur (v7.0.1)
// Mengukur ritme layout tiap layar di 375 / 768 / 1440 (terang):
// tinggi header, jarak header→isi, ukuran & jumlah baris judul, lebar
// kolom isi vs viewport, jarak antar kartu, lebar bacaan paragraf (ch),
// tinggi footer, dan celah vertikal kosong > 48px di dalam <main>.
// Hasil: JSON ke .audit-v600/riset/peta-layout-<label>.json
// Pemakian: DM_BASE=http://localhost:3100 DM_LABEL=sebelum node scripts/redesign-v701/peta-layout.mjs
// ============================================================
import { chromium, firefox } from 'playwright';
import { bukaKonteks } from '../verifikasi/audit-lib.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';

const BASE = process.env.DM_BASE ?? 'http://localhost:3100';
const LABEL = process.env.DM_LABEL ?? 'sebelum';
const MATERI = process.env.DM_MATERI ?? '#/kelas/7/materi/cmu6e5ugv0000oif005431yva';
const LAYAR = ['#/', '#/kelas/7', MATERI, '#/panduan', '#/analisa'];
const browser = await chromium.launch();
const hasil = {};

for (const [w, h] of [[375, 760], [768, 900], [1440, 900]]) {
  const ctx = await bukaKonteks(browser, w, h, 'light');
  for (const rute of LAYAR) {
    const page = await ctx.newPage();
    await page.goto(`${BASE}/${rute}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.locator('#konten-utama').waitFor({ timeout: 40000 }).catch(() => undefined);
    await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => undefined);
    await page.waitForTimeout(2500);
    const m = await page.evaluate(() => {
      const R = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), right: Math.round(b.right) }; };
      const utama = document.querySelector('#konten-utama');
      const header = utama?.querySelector('header');
      const main = utama?.querySelector('main');
      const h1 = utama?.querySelector('h1');
      const footer = utama?.querySelector('footer');
      const cs = (el) => (el ? getComputedStyle(el) : null);
      const h1cs = cs(h1);
      const lh = h1cs ? parseFloat(h1cs.lineHeight) || parseFloat(h1cs.fontSize) * 1.15 : 0;
      // wadah konten pertama di main (kartu/seksi teratas)
      const isi = main ? [...main.querySelectorAll(':scope > *, :scope > * > *')].filter((el) => el.getBoundingClientRect().height > 24) : [];
      const pertama = isi[0];
      const kedua = isi.find((el) => pertama && el.getBoundingClientRect().top >= pertama.getBoundingClientRect().bottom - 1);
      // paragraf bacaan terpanjang → lebar dalam ch
      const par = main ? [...main.querySelectorAll('p, li')].filter((el) => el.textContent.trim().length > 120 && el.getBoundingClientRect().width > 100) : [];
      const parCS = par[0] ? getComputedStyle(par[0]) : null;
      const parW = par[0] ? par[0].getBoundingClientRect().width : 0;
      const ch = parCS ? parseFloat(parCS.fontSize) : 16;
      // celah vertikal kosong di dalam main (antar blok berurutan, > 48px)
      const blok = main ? [...main.querySelectorAll(':scope *, :scope * *')].filter((el) => {
        const b = el.getBoundingClientRect();
        return b.height > 8 && b.width > 40 && getComputedStyle(el).display !== 'inline' && getComputedStyle(el).position !== 'absolute';
      }) : [];
      let celah = [];
      const tinggiDoc = document.documentElement.scrollHeight;
      // sampel: jarak tiap elemen ke elemen berikutnya yang berada di bawahnya & tumpang tindih horizontal
      for (let i = 0; i < blok.length && celah.length < 400; i += 1) {
        const a = blok[i].getBoundingClientRect();
        let terdekat = Infinity;
        for (let j = 0; j < blok.length; j += 1) {
          if (i === j) continue;
          const b = blok[j].getBoundingClientRect();
          if (b.top >= a.bottom - 1 && b.left < a.right && b.right > a.left && b.top < terdekat) terdekat = b.top;
        }
        if (terdekat - a.bottom > 48) celah.push({ tag: blok[i].tagName.toLowerCase(), cls: (blok[i].className || '').toString().slice(0, 40), besar: Math.round(terdekat - a.bottom) });
      }
      celah.sort((x, y) => y.besar - x.besar);
      return {
        header: R(header), headerSticky: header ? cs(header).position : null, headerPadY: header ? `${cs(header).paddingTop}/${cs(header).paddingBottom}` : null,
        main: R(main), mainPadY: main ? `${cs(main).paddingTop}/${cs(main).paddingBottom}` : null,
        jarakHeaderIsi: header && pertama ? Math.round(pertama.getBoundingClientRect().top - header.getBoundingClientRect().bottom) : null,
        h1: R(h1), h1Teks: h1?.textContent.trim().slice(0, 60), h1Px: h1cs ? parseFloat(h1cs.fontSize) : null, h1Baris: h1 && lh ? Math.round(h1.getBoundingClientRect().height / lh) : null,
        kartu1: R(pertama), kartu2: R(kedua), jarakKartu: pertama && kedua ? Math.round(kedua.getBoundingClientRect().top - pertama.getBoundingClientRect().bottom) : null,
        parW: Math.round(parW), parCh: parW && ch ? +(parW / ch).toFixed(1) : null, parPx: ch,
        footer: R(footer), marginKiri: main ? Math.round(main.getBoundingClientRect().left) : null, marginKanan: main && innerWidth ? innerWidth - Math.round(main.getBoundingClientRect().right) : null,
        tinggiDoc, kartuCount: main ? main.querySelectorAll('[class*="rounded-xl"], [class*="rounded-2xl"]').length : 0,
        celahBesar: celah.slice(0, 5),
        fontKecil: main ? [...main.querySelectorAll('*')].filter((el) => el.childNodes.length && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(el).fontSize) < 12).length : 0,
      };
    });
    hasil[`${w}|${rute}`] = m;
    await page.close();
  }
  await ctx.close();
}

// Firefox: scrollbar nav tab guru & QuestionNav (scrollbar-width: none) —
// hanya bila browser Firefox Playwright terpasang (opsional)
try {
  const ff = await firefox.launch();
  const ctx = await ff.newContext({ viewport: { width: 375, height: 760 } });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/#/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.locator('#konten-utama').waitFor({ timeout: 40000 }).catch(() => undefined);
  const vt = await page.evaluate(() => typeof document.startViewTransition);
  hasil.firefox = { startViewTransition: vt };
  await ff.close();
} catch {
  hasil.firefox = { error: 'Firefox Playwright tidak terpasang — dilewati' };
}

await browser.close();
mkdirSync('.audit-v600/riset', { recursive: true });
writeFileSync(`.audit-v600/riset/peta-layout-${LABEL}.json`, JSON.stringify(hasil, null, 2));
for (const [k, m] of Object.entries(hasil)) {
  if (k === 'firefox') { console.log('firefox:', JSON.stringify(m)); continue; }
  console.log(`${k.padEnd(48)} header ${String(m.header?.h).padStart(3)}px sticky=${m.headerSticky} pad=${m.headerPadY} | jarak header→isi ${String(m.jarakHeaderIsi).padStart(4)}px | h1 ${m.h1Px}px ${m.h1Baris} baris | margin L/R ${m.marginKiri}/${m.marginKanan} | par ${m.parCh ?? '-'}ch | footer ${m.footer?.h}px | doc ${m.tinggiDoc}px | kartu ${m.kartuCount} | font<12: ${m.fontKecil}`);
}
