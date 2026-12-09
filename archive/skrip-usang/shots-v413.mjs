import { chromium } from 'playwright';
const browser = await chromium.launch();
// desktop terang — beranda analisa (reload penuh)
const d = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await d.goto('http://localhost:3000/#/analisa', { waitUntil: 'domcontentloaded' });
await d.waitForTimeout(3000);
await d.screenshot({ path: '/tmp/final-beranda.png' });
// input (klik mulai)
await d.getByRole('button', { name: 'Mulai Analisa' }).first().click();
await d.waitForTimeout(1000);
await d.screenshot({ path: '/tmp/final-input.png' });
// gelap — beranda
const g = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await g.goto('http://localhost:3000/#/analisa', { waitUntil: 'domcontentloaded' });
await g.evaluate(() => { try { localStorage.setItem('dm-tema', 'gelap'); } catch {} });
await g.reload(); await g.waitForTimeout(3000);
await g.screenshot({ path: '/tmp/final-gelap.png' });
// mobile input — cek header & panah
const m = await browser.newPage({ viewport: { width: 390, height: 844 } });
await m.goto('http://localhost:3000/#/analisa', { waitUntil: 'domcontentloaded' });
await m.waitForTimeout(3000);
await m.getByRole('button', { name: 'Mulai Analisa' }).first().click();
await m.waitForTimeout(1000);
await m.screenshot({ path: '/tmp/final-mobile-input.png' });
// beranda (mobile)
await m.getByRole('button', { name: /Panduan & Contoh|Panduan/i }).first().click();
await m.waitForTimeout(800);
await m.screenshot({ path: '/tmp/final-mobile-beranda.png' });
await browser.close();
console.log('OK — 5 tangkapan layar');
