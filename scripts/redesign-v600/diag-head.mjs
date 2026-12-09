// ============================================================
// DUNIA MATEMATIKA — potongan <head> (v6.0)
// Mencetak urutan anak <head> (nama tag + ringkasan) untuk memahami
// penempatan elemen <title> oleh React (metadata vs klien).
// Pemakaian: DM_BASE=http://localhost:3100 DM_HASH="#/panduan" node scripts/redesign-v600/diag-head.mjs
// ============================================================
import { chromium } from 'playwright';

const base = process.env.DM_BASE ?? 'http://localhost:3000';
const hash = process.env.DM_HASH ?? '#/panduan';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 375, height: 740 } })).newPage();
await page.goto(base + '/' + hash, { waitUntil: 'load' });
await page.waitForTimeout(3000);
const info = await page.evaluate(() => ({
  judul: document.title,
  htmlAwal: (window.__htmlAwal ?? ''),
  anak: [...document.head.children].map((e, i) => {
    const k = e.nodeName.toLowerCase();
    const t = (e.getAttribute('rel') || e.getAttribute('name') || e.getAttribute('property') || '').slice(0, 24);
    return `${i}:${k}${t ? '[' + t + ']' : ''}${k === 'title' ? '=' + e.textContent.slice(0, 30) : ''}`;
  }),
}));
console.log('judul:', info.judul);
console.log(info.anak.join('\n'));
await browser.close();
