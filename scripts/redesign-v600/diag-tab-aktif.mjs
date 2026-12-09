// ============================================================
// DUNIA MATEMATIKA — diagnosis pil tab aktif (v6.0)
// Audit kontras melaporkan label tab kelas aktif di beranda berwarna
// putih di atas latar trek (#e9eff7). Skrip ini memeriksa unsur penyorot
// (highlight) tab aktif: kelas, gaya terhitung, kotak, dan warna piksel
// di sekitar label pada beberapa titik waktu.
// Pemakaian:
//   DM_BASE=http://localhost:3100 node scripts/redesign-v600/diag-tab-aktif.mjs
// ============================================================
import { chromium } from 'playwright';

const base = process.env.DM_BASE ?? 'http://localhost:3100';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 375, height: 720 }, colorScheme: 'light' });
const page = await ctx.newPage();
await page.goto(`${base}/#/`, { waitUntil: 'domcontentloaded', timeout: 45000 });
await page.locator('#konten-utama').waitFor({ timeout: 30000 });

const ukur = async (t) => {
  const info = await page.evaluate(() => {
    const aktif = document.querySelector('[role="radiogroup"][aria-label="Pilih kelas"] [aria-checked="true"]');
    if (!aktif) return { error: 'tab aktif tidak ditemukan' };
    const sorot = aktif.querySelector('span[aria-hidden]');
    const label = aktif.querySelector('span.relative');
    const cs = sorot ? getComputedStyle(sorot) : null;
    const r = aktif.getBoundingClientRect();
    const rl = label.getBoundingClientRect();
    return {
      kelasSorot: sorot?.className ?? '(tidak ada)',
      sorot: cs
        ? {
            backgroundImage: cs.backgroundImage.slice(0, 160),
            backgroundColor: cs.backgroundColor,
            opacity: cs.opacity,
            transform: cs.transform,
            zIndex: cs.zIndex,
            animation: cs.animationName,
            inset: `${cs.top} ${cs.left}`,
            posisi: cs.position,
          }
        : null,
      kotakTab: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)],
      kotakLabel: [Math.round(rl.x), Math.round(rl.y), Math.round(rl.width), Math.round(rl.height)],
      warnaLabel: getComputedStyle(label.querySelector('span')).color,
      scrollY: window.scrollY,
    };
  });
  console.log(`\n--- t=${t}ms`);
  console.log(JSON.stringify(info, null, 1));
  if (info.kotakLabel) {
    // contoh piksel: kiri-tengah label (harus latar pil bila pil tergambar)
    const buf = await page.screenshot({ type: 'png' });
    const dek = await ctx.newPage();
    await dek.setContent('<!doctype html><canvas id="c"></canvas>');
    const b64 = buf.toString('base64');
    const px = await dek.evaluate(async ({ data, kotak }) => {
      const img = new Image();
      img.src = `data:image/png;base64,${data}`;
      await img.decode();
      const c = document.querySelector('#c');
      c.width = img.width;
      c.height = img.height;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      const [x, y, w, h] = kotak;
      const ambil = (dx, dy) => {
        const d = g.getImageData(Math.round(x + dx), Math.round(y + dy), 1, 1).data;
        return `#${[d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
      };
      return { tengahKiri: ambil(2, h / 2), tengahKanan: ambil(w - 3, h / 2), atasTengah: ambil(w / 2, 1), bawahTengah: ambil(w / 2, h - 2) };
    }, { data: b64, kotak: info.kotakLabel });
    console.log('piksel di sekitar label:', JSON.stringify(px));
    await dek.close();
  }
};

for (const t of [300, 1200, 3000, 6000]) {
  await page.waitForTimeout(t === 300 ? 300 : t - (t === 1200 ? 300 : t === 3000 ? 1200 : 3000));
  await ukur(t);
}
await browser.close();
