// ============================================================
// Uji v5.0 — STATUS ABU-ABU kartu materi & latihan (aman & reversibel):
// toggle "sembunyikan" → kartu HARUS abu-abu (rel kelabu, judul redup,
// latar kelabu) → toggle kembali → kartu berwarna lagi + status pulih.
// ============================================================
import { chromium } from 'playwright';
const base = 'http://localhost:3000';
const browser = await chromium.launch();
const hasil = [];

async function ujiTab(tabLabel, prefix) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 120)));
  try {
    await page.goto(base + '/#/guru', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(2500);
    if ((await page.locator('#guru-username').count()) > 0) {
      await page.fill('#guru-username', 'guru');
      await page.fill('#guru-password', 'dian070399');
      await page.getByRole('button', { name: /^Login/ }).click();
      await page.waitForTimeout(4500);
    }
    await page.getByRole('button', { name: tabLabel }).first().click();
    await page.waitForTimeout(3000);

    const bacaKartu = () =>
      page.evaluate(() => {
        const k = document.querySelector('div.hover-lift');
        if (!k) return null;
        const rail = k.querySelector(':scope > span.absolute');
        const judul = [...k.querySelectorAll('p, span.line-clamp-2')].find((e) => e.textContent.trim().length > 5);
        const gaya = judul ? getComputedStyle(judul) : null;
        return {
          rail: rail ? (getComputedStyle(rail).backgroundImage || getComputedStyle(rail).backgroundColor) : '',
          railAbu: rail ? getComputedStyle(rail).backgroundColor : '',
          bgKartu: getComputedStyle(k).backgroundColor,
          warnaJudul: gaya ? gaya.color : '',
        };
      });

    const mataButtons = page.locator('button[title^="Tampil ke siswa"], button[title^="Disembunyikan"]');
    const n = await mataButtons.count();
    if (n === 0) throw new Error('tidak ada kartu');
    console.log(`\n===== ${prefix}: ${n} kartu =====`);
    const sebelum = await bacaKartu();
    console.log('SEBELUM (tampil/berwarna):', JSON.stringify(sebelum));

    // 1) sembunyikan → kartu abu-abu
    await mataButtons.first().click();
    await page.waitForTimeout(1600);
    const saatSembunyi = await bacaKartu();
    const railAbuSaatSembunyi = /rgb\(203, 213, 225\)|rgb\(71, 85, 105\)|gradient/.test(String(saatSembunyi.railAbu)) || saatSembunyi.rail.includes('rgb(203') || !saatSembunyi.rail.includes('gradient');
    console.log('SAAT SEMBUNYI:', JSON.stringify(saatSembunyi));
    await page.screenshot({ path: `/tmp/audit-v500/${prefix}-abu.jpg`, type: 'jpeg', quality: 62 });
    const okAbu =
      saatSembunyi.bgKartu !== 'rgb(255, 255, 255)' && // latar tidak putih murni
      saatSembunyi.rail === 'rgb(203, 213, 225)'; // slate-300
    console.log(`kartu abu-abu: ${okAbu ? 'OK' : 'GAGAL'}`);
    hasil.push({ tab: prefix, abu: okAbu });

    // 2) tampilkan kembali → pulih
    await mataButtons.first().click();
    await page.waitForTimeout(1600);
    const sesudah = await bacaKartu();
    console.log('SESUDAH PULIH:', JSON.stringify(sesudah));
    const okPulih = sesudah.bgKartu === 'rgb(255, 255, 255)' && sesudah.rail.includes('gradient');
    console.log(`kartu berwarna lagi: ${okPulih ? 'OK' : 'GAGAL'}`);
    hasil.push({ tab: prefix, pulih: okPulih });
    await page.screenshot({ path: `/tmp/audit-v500/${prefix}-warna.jpg`, type: 'jpeg', quality: 62 });
  } catch (e) {
    console.log(`GAGAL ${prefix}: ${String(e).slice(0, 220)}`);
    hasil.push({ tab: prefix, fail: String(e).slice(0, 150) });
  }
  if (errs.length) console.log('console errors:', errs);
  await ctx.close();
}

await ujiTab('Materi', 'materi');
await ujiTab('Latihan', 'latihan');
await browser.close();
console.log('\nRINGKASAN:', JSON.stringify(hasil));
