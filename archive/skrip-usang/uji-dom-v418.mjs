// Verifikasi DOM deterministik untuk 2 catatan VLM:
// 1. Strip guru 375: jarak antar tombol (7/8/9/Panel) — tidak rapat berlebihan
// 2. Kartu materi: chip "N SUB-MATERI/HTML/Tampil" tidak terpotong/tumpang tindih
// 3. Kartu latihan: nomor "01" tidak keluar tepi kiri kartu
import { chromium } from 'playwright';

const base = 'http://localhost:3000';
const browser = await chromium.launch();

async function loginDanBuka(page, route) {
  await page.goto(base + '/#/guru', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(2500);
  if ((await page.locator('#guru-username').count()) > 0) {
    await page.fill('#guru-username', 'guru');
    await page.fill('#guru-password', 'dian070399');
    await page.getByRole('button', { name: /^Login/ }).click();
    await page.waitForTimeout(4500);
  }
  await page.goto(base + '/' + route, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(2800);
}

// --- 1. strip guru di 375 ---
{
  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 } });
  const page = await ctx.newPage();
  await loginDanBuka(page, '#/');
  await page.waitForTimeout(1500);
  const strip = await page.evaluate(() => {
    const el = document.querySelector('[aria-label="Akun guru aktif"]');
    if (!el) return null;
    const btns = [...el.querySelectorAll('button')].map((b) => {
      const r = b.getBoundingClientRect();
      return { teks: b.textContent.trim(), x: Math.round(r.x), w: Math.round(r.width), h: Math.round(r.height) };
    });
    // jarak antar tombol berurutan
    const gaps = [];
    for (let i = 1; i < btns.length; i++) gaps.push(btns[i].x - (btns[i - 1].x + btns[i - 1].w));
    const barisEl = el.firstElementChild;
    return { btns, gaps, tinggiBaris: Math.round(barisEl.getBoundingClientRect().height) };
  });
  console.log('STRIP 375:', JSON.stringify(strip, null, 1));
  await ctx.close();
}

// --- 2 & 3. kartu materi + latihan ---
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await loginDanBuka(page, '#/guru');
  await page.getByRole('button', { name: /^Materi$/ }).first().click();
  await page.waitForTimeout(2800);
  const materi = await page.evaluate(() => {
    const kartu = document.querySelector('.grid > div.relative');
    if (!kartu) return null;
    const r = kartu.getBoundingClientRect();
    // chip pertama (mis. "5 SUB-MATERI") — pastikan teks tak terpotong
    const chip = kartu.querySelector('.rounded-full.bg-slate-100');
    let chipInfo = null;
    if (chip) {
      const cr = chip.getBoundingClientRect();
      chipInfo = {
        teks: chip.textContent.trim(),
        lebar: Math.round(cr.width),
        // teks harus muat: scrollWidth <= clientWidth
        teksMuat: chip.scrollWidth <= chip.clientWidth + 1,
        dalamKartu: cr.left >= r.left && cr.right <= r.right + 1,
      };
    }
    // nomor urut
    const nomor = kartu.querySelector('span[aria-hidden]'); // span pertama = rel aksen; cari teks 2 digit
    const semuaSpan = [...kartu.querySelectorAll('span')].find((s) => /^\d{2}$/.test(s.textContent.trim()));
    const nomorInfo = semuaSpan
      ? (() => {
          const nr = semuaSpan.getBoundingClientRect();
          return { teks: semuaSpan.textContent.trim(), x: Math.round(nr.x), kartuX: Math.round(r.left), offsetDariTepi: Math.round(nr.x - r.left), dalamKartu: nr.left >= r.left + 3 };
        })()
      : null;
    return { chipInfo, nomorInfo };
  });
  console.log('KARTU MATERI:', JSON.stringify(materi, null, 1));

  await page.getByRole('button', { name: /^Latihan/ }).first().click();
  await page.waitForTimeout(2800);
  const latihan = await page.evaluate(() => {
    const kartu = [...document.querySelectorAll('div.relative.hover-lift')].find((k) => /^\d{2}$/.test(k.querySelector('span')?.textContent?.trim() ?? ''));
    if (!kartu) return null;
    const r = kartu.getBoundingClientRect();
    const nomorSpan = [...kartu.querySelectorAll('span')].find((s) => /^\d{2}$/.test(s.textContent.trim()));
    const nr = nomorSpan.getBoundingClientRect();
    return {
      nomor: nomorSpan.textContent.trim(),
      x: Math.round(nr.x),
      kartuX: Math.round(r.left),
      offsetDariTepi: Math.round(nr.x - r.left),
      dalamKartu: nr.left >= r.left + 3,
    };
  });
  console.log('KARTU LATIHAN:', JSON.stringify(latihan, null, 1));
  await ctx.close();
}

await browser.close();
console.log('SELESAI');
