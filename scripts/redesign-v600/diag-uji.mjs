// ============================================================
// DUNIA MATEMATIKA — diagnosis uji fitur (v6.0)
// Mencari sebab dua kegagalan uji fitur: (1) tombol "Kembali ke Daftar
// Materi" pada kartu "materi tidak ditemukan", (2) tautan "Panduan
// Belajar" dari beranda.
// Pemakaian: DM_BASE=http://localhost:3100 node scripts/redesign-v600/diag-uji.mjs
// ============================================================
import { chromium } from 'playwright';

const base = process.env.DM_BASE ?? 'http://localhost:3100';
const browser = await chromium.launch();

async function skenario(nama, lebar, tinggi, hash, fn) {
  const ctx = await browser.newContext({ viewport: { width: lebar, height: tinggi } });
  const page = await ctx.newPage();
  const pesan = [];
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') pesan.push(`[${m.type()}] ${m.text().slice(0, 220)}`);
  });
  page.on('pageerror', (e) => pesan.push(`[pageerror] ${String(e).slice(0, 260)}`));
  await page.goto(base + '/' + hash, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.locator('#konten-utama').waitFor({ timeout: 30000 });
  console.log(`\n===== ${nama} =====`);
  await fn(page);
  console.log('console:', pesan.length ? '\n  ' + pesan.join('\n  ') : 'bersih');
  await ctx.close();
}

await skenario('1. materi tidak ditemukan', 375, 720, '#/kelas/7/materi/id-tidak-ada-xyz', async (p) => {
  await p.getByText('Materi tidak ditemukan').waitFor({ timeout: 20000 }).catch(() => console.log('(teks tidak muncul)'));
  const tombol = await p.evaluate(() =>
    [...document.querySelectorAll('#konten-utama button')].map((b) => ({
      teks: (b.textContent || '').trim().slice(0, 50),
      aria: b.getAttribute('aria-label'),
      kelas: b.className.slice(0, 90),
    })),
  );
  console.log('tombol:', JSON.stringify(tombol, null, 1));
  const b = p.getByRole('button', { name: 'Kembali ke Daftar Materi' });
  console.log('jumlah pemilih:', await b.count());
  const kotak = await b.first().boundingBox().catch(() => null);
  console.log('kotak:', JSON.stringify(kotak));
  if (kotak) {
    const atas = await p.evaluate(({ x, y }) => {
      const el = document.elementFromPoint(x, y);
      return el ? el.tagName + '.' + String(el.className).slice(0, 80) : null;
    }, { x: kotak.x + kotak.width / 2, y: kotak.y + kotak.height / 2 });
    console.log('elemen di titik tengah:', atas);
  }
  await b.first().click({ timeout: 8000 }).catch((e) => console.log('KLIK GAGAL:', String(e).slice(0, 300)));
  for (const t of [300, 900, 2000]) {
    await p.waitForTimeout(t === 300 ? 300 : t - (t === 900 ? 300 : 900));
    const s = await p.evaluate(() => ({
      hash: location.hash,
      h1: document.querySelector('h1')?.textContent ?? '(tanpa h1)',
      teks: (document.querySelector('#konten-utama')?.textContent ?? '').replace(/\s+/g, ' ').slice(0, 160),
    }));
    console.log(`[${t}ms]`, JSON.stringify(s));
  }
});

await skenario('2. tautan panduan dari beranda', 768, 1024, '#/', async (p) => {
  await p.waitForTimeout(800);
  const tautan = await p.evaluate(() =>
    [...document.querySelectorAll('a[aria-label="Panduan Belajar"]')].map((a) => {
      const r = a.getBoundingClientRect();
      return { href: a.getAttribute('href'), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), teks: (a.textContent || '').trim().slice(0, 40) };
    }),
  );
  console.log('tautan:', JSON.stringify(tautan));
  await p.locator('a[aria-label="Panduan Belajar"]').first().click({ timeout: 8000 }).catch((e) => console.log('KLIK GAGAL:', String(e).slice(0, 300)));
  for (const t of [500, 1500, 3000]) {
    await p.waitForTimeout(t === 500 ? 500 : t - (t === 1500 ? 500 : 1500));
    const s = await p.evaluate(() => ({
      hash: location.hash,
      h1: document.querySelector('h1')?.textContent ?? '(tanpa h1)',
      fokus: document.activeElement?.id || document.activeElement?.tagName,
      loader: (document.body.textContent || '').includes('Memuat layar'),
    }));
    console.log(`[${t}ms]`, JSON.stringify(s));
  }
});

await browser.close();
