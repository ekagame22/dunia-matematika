// ============================================================
// DUNIA MATEMATIKA — diagnosis judul dokumen (v6.0)
// Mencari SIAPA yang menulis ulang teks elemen <title> setelah
// efek sinkronisasi AppShell mengatur document.title.
//   • setter document.title  (jalur "resmi")
//   • teks elemen <title>    (textContent / nodeValue / data / childList)
//   • MutationObserver di <head> sebagai saksi ke-3
// Pemakaian:
//   DM_BASE=http://localhost:3100 DM_HASH="#/panduan" node scripts/redesign-v600/diag-judul.mjs
// ============================================================
import { chromium } from 'playwright';

const base = process.env.DM_BASE ?? 'http://localhost:3000';
const hash = process.env.DM_HASH ?? '#/panduan';

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 375, height: 740 } });
const page = await ctx.newPage();

await page.addInitScript(() => {
  const log = (window.__judulLog = []);
  const t0 = performance.now();
  const rekam = (jenis, nilai) => {
    log.push({
      t: Math.round(performance.now() - t0),
      jenis,
      nilai: String(nilai ?? '').slice(0, 80),
      stack: (new Error().stack || '')
        .split('\n')
        .slice(2, 9)
        .map((s) => s.trim().slice(0, 150))
        .join('\n      '),
    });
  };
  // 1) setter document.title
  const desc = Object.getOwnPropertyDescriptor(Document.prototype, 'title');
  Object.defineProperty(Document.prototype, 'title', {
    configurable: true,
    get: desc.get,
    set(v) {
      rekam('document.title=', v);
      desc.set.call(this, v);
    },
  });
  // 2) penulisan teks langsung ke elemen <title>
  const cek = (el, jalur, nilai) => {
    try {
      if (el && el.nodeName === 'TITLE') rekam('title.' + jalur, nilai);
    } catch {
      /* abaikan */
    }
  };
  const tcd = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent');
  Object.defineProperty(Node.prototype, 'textContent', {
    configurable: true,
    get: tcd.get,
    set(v) {
      cek(this, 'textContent=', v);
      tcd.set.call(this, v);
    },
  });
  const nvd = Object.getOwnPropertyDescriptor(Node.prototype, 'nodeValue');
  Object.defineProperty(Node.prototype, 'nodeValue', {
    configurable: true,
    get: nvd.get,
    set(v) {
      cek(this.parentNode, 'nodeValue=', v);
      nvd.set.call(this, v);
    },
  });
  const datad = Object.getOwnPropertyDescriptor(CharacterData.prototype, 'data');
  Object.defineProperty(CharacterData.prototype, 'data', {
    configurable: true,
    get: datad.get,
    set(v) {
      cek(this.parentNode, 'data=', v);
      datad.set.call(this, v);
    },
  });
  for (const m of ['appendChild', 'insertBefore', 'removeChild', 'replaceChild', 'append', 'prepend']) {
    const asli = Node.prototype[m];
    if (!asli) continue;
    Node.prototype[m] = function (...args) {
      if (this.nodeName === 'TITLE' || (args[0] && args[0].nodeName === 'TITLE')) {
        rekam('title.' + m, args[0] && (args[0].textContent || args[0].nodeName));
      }
      return asli.apply(this, args);
    };
  }
  // 3) saksi: observer di <head> (dipasang begitu <head> ada)
  const pasang = () => {
    if (!document.head) {
      setTimeout(pasang, 0);
      return;
    }
    new MutationObserver((daftar) => {
      for (const m of daftar) {
        const el = m.target.nodeName === 'TITLE' ? m.target : m.target.parentNode;
        rekam('observer ' + m.type, el && el.nodeName === 'TITLE' ? el.textContent : m.addedNodes?.[0]?.textContent);
      }
    }).observe(document.head, { childList: true, subtree: true, characterData: true });
  };
  pasang();
});

await page.goto(base + '/' + hash, { waitUntil: 'load' });
let lewat = 0;
for (const t of [500, 1200, 2000, 3000, 4500, 6500]) {
  await page.waitForTimeout(t - lewat);
  lewat = t;
  const s = await page.evaluate(() => ({
    t: Math.round(performance.now()),
    judul: document.title,
    semua: [...document.querySelectorAll('title')].map((e) => e.textContent),
    diHead: [...document.head.children].filter((e) => e.nodeName === 'TITLE').length,
  }));
  console.log(`[${s.t}ms] judul="${s.judul}" | <title> x${s.semua.length} (di head ${s.diHead}) | ${s.semua.join(' || ')}`);
}

const log = await page.evaluate(() => window.__judulLog);
console.log('\n--- LOG PENULISAN JUDUL ---');
for (const e of log) console.log(`${e.t}ms  ${e.jenis}${e.nilai ? ' "' + e.nilai + '"' : ''}\n      ${e.stack}`);

await browser.close();
