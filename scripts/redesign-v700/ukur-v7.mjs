// ============================================================
// DUNIA MATEMATIKA — pengukuran objektif temuan desain (v7.0)
// Memverifikasi klaim tinjauan citra dengan angka DOM (bukan tebakan):
// lencana hero pecah baris? label "Salin tautan" terpotong? tab navigasi
// guru tersembunyi? kotak kode latihan menimpa kartu? ukuran tombol ikon?
// Hanya NAVIGASI + baca (login uji guru, tanpa menulis data).
// Pemakaian: DM_BASE=http://localhost:3100 node scripts/redesign-v700/ukur-v7.mjs
// ============================================================
import { chromium } from 'playwright';
import { bukaKonteks, loginGuru } from '../verifikasi/audit-lib.mjs';

const BASE = process.env.DM_BASE ?? 'http://localhost:3100';
const MATERI = process.env.DM_MATERI ?? '#/kelas/7/materi/cmu6e5ugv0000oif005431yva';
const browser = await chromium.launch();

const buka = async (ctx, hash) => {
  const page = await ctx.newPage();
  await page.goto(`${BASE}/${hash}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.locator('#konten-utama').waitFor({ timeout: 40000 }).catch(() => undefined);
  await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => undefined);
  await page.waitForTimeout(2500);
  return page;
};
// fungsi bantu yang disuntikkan ke halaman: kotak pembatas ringkas
const R = `
  const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect();
    return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), right: Math.round(b.right), bottom: Math.round(b.bottom) }; };
  const teks = (el) => (el?.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 60);
`;

for (const w of [375, 1440]) {
  const ctx = await bukaKonteks(browser, w, w === 375 ? 760 : 900, 'light');

  // ---------- BERANDA ----------
  let page = await buka(ctx, '#/');
  console.log(`HOME ${w}`, JSON.stringify(await page.evaluate(new Function(`${R}
    const badge = document.querySelector('main p.inline-flex');
    const card = document.querySelector('#materi');
    const main = document.querySelector('main');
    const footer = document.querySelector('footer');
    const chips = [...document.querySelectorAll('main span.inline-flex')].filter((c) => /gap-1[.]5/.test(c.className)).slice(0, 6).map((c) => ({ t: teks(c), w: r(c).w }));
    const ctas = [...document.querySelectorAll('main a[href^="#/analisa"], main a[href^="#/panduan"]')].map((a) => ({ href: a.getAttribute('href'), ...r(a) }));
    return {
      badge: r(badge), badgeTeks: teks(badge), badgeLH: badge ? getComputedStyle(badge).lineHeight : null,
      badgeCls: badge ? badge.className.slice(0, 260) : null,
      card: r(card), cardIsi: card ? card.scrollHeight : null,
      chips, ctas, footer: r(footer), docH: document.documentElement.scrollHeight, vh: innerHeight,
      mainAnakTerakhir: main?.lastElementChild ? main.lastElementChild.tagName + ' ' + r(main.lastElementChild).y + '..' + r(main.lastElementChild).bottom : null,
    };
  `))));
  await page.close();

  // ---------- KELAS ----------
  page = await buka(ctx, '#/kelas/7');
  console.log(`KELAS ${w}`, JSON.stringify(await page.evaluate(new Function(`${R}
    const cm = [...document.querySelectorAll('button[aria-expanded]')].find((b) => b.textContent.includes('Cara Mengerjakan'));
    const panel = cm?.parentElement;
    const h2m = [...document.querySelectorAll('main h2')].find((h) => /materi/i.test(h.textContent));
    const h2l = [...document.querySelectorAll('main h2')].find((h) => /latihan/i.test(h.textContent));
    const badgeKode = [...document.querySelectorAll('main span')].find((s) => s.textContent.trim() === 'KODE');
    const panah = [...document.querySelectorAll('main button svg')].filter((s) => s.parentElement?.getAttribute('aria-label')?.startsWith('Kerjakan'));
    return {
      cara: r(panel), expanded: cm?.getAttribute('aria-expanded'), h2Materi: r(h2m), h2MateriTeks: teks(h2m),
      h2Latihan: r(h2l), badgeKode: r(badgeKode), badgeKodeCls: badgeKode ? badgeKode.className.slice(0, 200) : null,
      panahJumlah: panah.length, panahUkuran: panah[0] ? r(panah[0]) : null, vh: innerHeight,
    };
  `))));
  await page.close();

  // ---------- MATERI ----------
  page = await buka(ctx, MATERI);
  console.log(`MATERI ${w}`, JSON.stringify(await page.evaluate(new Function(`${R}
    const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Salin tautan');
    if (!b) return { tombol: null };
    const br = b.getBoundingClientRect();
    const walker = document.createTreeWalker(b, NodeFilter.SHOW_TEXT);
    let n, tr = null;
    while ((n = walker.nextNode())) { if (n.textContent.trim() === 'Salin tautan') { const rg = document.createRange(); rg.selectNodeContents(n); tr = rg.getBoundingClientRect(); } }
    const row = b.parentElement; const rr = row.getBoundingClientRect();
    const asideInner = document.querySelector('aside > div');
    return {
      btn: r(b), btnCls: b.className.slice(0, 200), teks: tr ? { w: Math.round(tr.width), right: Math.round(tr.right) } : null,
      terpotong: tr ? (tr.right > br.right + 0.5 || tr.width < 62) : null,
      row: r(row), rowCls: row.className.slice(0, 160), rowAnak: [...row.children].map((c) => teks(c) + '|' + r(c).w),
      asidePos: asideInner ? getComputedStyle(asideInner).position : null, aside: r(asideInner),
      artikel: r(document.querySelector('main article') || document.querySelector('#konten-utama')),
    };
  `))));
  await page.close();

  // ---------- PANEL GURU ----------
  page = await buka(ctx, '#/guru');
  await page.locator('#guru-username').waitFor({ timeout: 30000 }).catch(() => undefined);
  await loginGuru(page);
  const nav = page.getByRole('navigation', { name: 'Bagian panel guru' });
  await nav.first().waitFor({ timeout: 30000 }).catch(() => undefined);
  console.log(`GURU-NAV ${w}`, JSON.stringify(await page.evaluate(new Function(`${R}
    const nav = document.querySelector('nav[aria-label="Bagian panel guru"]');
    if (!nav) return { nav: null };
    const nb = nav.getBoundingClientRect();
    const tabs = [...nav.querySelectorAll('button')].map((b) => { const q = b.getBoundingClientRect();
      return { t: (b.getAttribute('aria-label') || teks(b)).slice(0, 16), w: Math.round(q.width), h: Math.round(q.height), right: Math.round(q.right), terlihat: q.right <= nb.right + 1 && q.left >= nb.left - 1 }; });
    const headerBtns = [...document.querySelectorAll('header button')].map((b) => ({ l: (b.getAttribute('aria-label') || teks(b)).slice(0, 24), w: r(b).w, h: r(b).h }));
    return { nav: r(nav), navSW: nav.scrollWidth, navCls: nav.className.slice(0, 200), tabs, headerBtns };
  `))));
  await nav.getByRole('button', { name: 'Latihan', exact: true }).click().catch(() => undefined);
  await page.waitForTimeout(2500);
  console.log(`GURU-LATIHAN ${w}`, JSON.stringify(await page.evaluate(new Function(`${R}
    const kode = [...document.querySelectorAll('main span.font-mono, #konten-utama span.font-mono')].find((s) => /^[A-Z0-9]{4}$/.test(s.textContent.trim()));
    if (!kode) return { kode: null };
    const box = kode.parentElement; const kb = box.getBoundingClientRect();
    const kr = kode.getBoundingClientRect();
    let a = kode.parentElement, card = null;
    while (a && a !== document.body) { const c = String(a.className || ''); if (/rounded/.test(c) && /border/.test(c) && a.getBoundingClientRect().width > 250) { card = a; break; } a = a.parentElement; }
    const cb = card ? card.getBoundingClientRect() : null;
    return {
      kode: kode.textContent.trim(), teksKode: r(kode), kotak: r(box), kotakCls: String(box.className).slice(0, 200),
      kotakSW: box.scrollWidth, kotakCW: box.clientWidth,
      keluarKotak: kr.right > kb.right + 0.5 || kr.left < kb.left - 0.5,
      kartu: r(card), kartuCls: card ? String(card.className).slice(0, 200) : null,
      keluarKartu: cb ? (kb.left < cb.left - 1 || kb.right > cb.right + 1 || kb.top < cb.top - 1 || kb.bottom > cb.bottom + 1) : null,
    };
  `))));
  // tombol kecil di panel guru (target sentuh < 24px, WCAG 2.5.8) per tab
  for (const tab of ['Latihan', 'Materi', 'Nilai Siswa']) {
    const t = nav.getByRole('button', { name: tab, exact: true });
    if ((await t.count()) === 0) continue;
    await t.click().catch(() => undefined);
    await page.waitForTimeout(2500);
    const kecil = await page.evaluate(new Function(`${R}
      const akar = document.querySelector('#konten-utama') || document.body;
      return [...akar.querySelectorAll('button, a[href], [role="button"]')]
        .map((b) => ({ b, q: b.getBoundingClientRect() }))
        .filter(({ q }) => q.width > 0 && q.height > 0 && (q.height < 24 || q.width < 24))
        .map(({ b, q }) => ({ l: (b.getAttribute('aria-label') || teks(b)).slice(0, 22), w: Math.round(q.width), h: Math.round(q.height) }));
    `));
    console.log(`GURU-KECIL ${w} [${tab}] jumlah=${kecil.length}`, JSON.stringify(kecil.slice(0, 14)));
  }
  await page.close();
  await ctx.close();
}
await browser.close();
