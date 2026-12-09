// AUDIT v6.0 — pemeriksaan objektif seluruh layar (dipakai SEBELUM dan
// SESUDAH redesign supaya perbaikannya terukur, bukan berdasarkan perasaan).
//
// Yang diukur per layar (lihat audit-halaman.mjs):
//   • console error/warning · pageerror · request gagal · respons HTTP ≥ 400
//   • overflow horizontal (+ elemen penyebab)
//   • KONTRAS teks (WCAG 2.x): rasio tiap run teks terhadap latar efektifnya
//   • TIPOGRAFI: sebaran ukuran huruf (teks < 12px dihitung "terlalu kecil")
//   • STATISTIK TOKEN: warna teks/latar/border, radius, bayangan, font
//   • A11Y: kontrol tanpa nama aksesibel, gambar tanpa alt, input tanpa label,
//     id ganda, lompatan tingkat judul, target sentuh kecil
//
// Pemakaian:
//   node scripts/verifikasi/audit-v600.mjs              (mode cepat: 375 & 1440)
//   DM_MATRIX=full node scripts/verifikasi/audit-v600.mjs  (4 viewport)
//   DM_ONLY=home node ...   (hanya label yang mengandung teks ini; "guru" = panel guru; boleh beberapa: "panduan,analisa")
//   DM_VP=375 node ...         (hanya viewport ini: 375 | 768 | 1440 | 1920; beberapa pisah koma)
//   DM_TEMA=dark node ...      (hanya tema ini: light | dark)
//   DM_BASE=http://localhost:3100 node ...  (server lain, mis. dev)
// Keluaran: <DM_OUT>/hasil.json (ditulis ulang setelah tiap layar, jadi
// hasil parsial tetap terbaca bila audit dihentikan) + ringkasan di terminal.
import { chromium } from 'playwright';
import fs from 'node:fs';
import { bukaKonteks, pasangPerekam, ukur, loginGuru, kosongkan, catatGagal, ringkasan } from './audit-lib.mjs';

const BASE = process.env.DM_BASE ?? 'http://localhost:3000';
const OUT = process.env.DM_OUT ?? '/tmp/audit-v600';
const MATRIX = process.env.DM_MATRIX ?? 'quick';
// daftar label yang disaring (boleh beberapa, pisah koma: "panduan,analisa")
const ONLY = (process.env.DM_ONLY ?? '').split(',').map((s) => s.trim()).filter(Boolean);
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const hasil = [];
const SEMUA_VP = { 375: [375, 720, '375'], 768: [768, 1024, '768'], 1440: [1440, 900, '1440'], 1920: [1920, 1080, '1920'] };
const VP = process.env.DM_VP
  ? process.env.DM_VP.split(',').map((v) => SEMUA_VP[v.trim()]).filter(Boolean)
  : MATRIX === 'full'
    ? Object.values(SEMUA_VP)
    : [SEMUA_VP[375], SEMUA_VP[1440]];
if (VP.length === 0) throw new Error('DM_VP tidak dikenal — pakai 375, 768, 1440, atau 1920');
const TEMA = process.env.DM_TEMA ? process.env.DM_TEMA.split(',').map((t) => t.trim()) : ['light', 'dark'];

/** simpan hasil bertahap supaya audit yang dihentikan tetap berguna */
const simpan = () => fs.writeFileSync(`${OUT}/hasil.json`, JSON.stringify(hasil, null, 1));

const RUTE_PUBLIK = [
  ['home', '#/'],
  ['kelas7', '#/kelas/7'],
  ['kelas8', '#/kelas/8'],
  ['kelas9', '#/kelas/9'],
  ['panduan', '#/panduan'],
  ['analisa', '#/analisa'],
  ['guru-login', '#/guru'],
];
const TAB_GURU = ['Nilai', 'Generate AI', 'Materi', 'Latihan', 'Analisa Butir', 'Statistik', 'Pengaturan'];
const hanyaGuru = ONLY.includes('guru');

for (const [w, h, tag] of VP) {
  for (const tema of TEMA) {
    // ---------- layar publik ----------
    if (!hanyaGuru) {
      for (const [label, hash] of RUTE_PUBLIK) {
        if (ONLY.length && !ONLY.some((o) => label.includes(o))) continue;
        const ctx = await bukaKonteks(browser, w, h, tema);
        const page = await ctx.newPage();
        const rec = pasangPerekam(page);
        try {
          await page.goto(`${BASE}/${hash}`, { waitUntil: 'domcontentloaded', timeout: 45000 });
          await page.waitForLoadState('networkidle', { timeout: 12000 }).catch(() => undefined);
          await ukur(OUT, hasil, `${label}-${tag}`, tema, rec, page, { gulirPenuh: label === 'home' });
        } catch (e) {
          catatGagal(hasil, `${label}-${tag}`, tema, e);
        }
        simpan();
        await ctx.close();
      }
    }
    if (ONLY.length && !hanyaGuru) continue;

    // ---------- panel guru: login sekali, telusuri 7 tab ----------
    const ctx = await bukaKonteks(browser, w, h, tema);
    const page = await ctx.newPage();
    const rec = pasangPerekam(page);
    try {
      await page.goto(`${BASE}/#/guru`, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await page.waitForLoadState('networkidle', { timeout: 12000 }).catch(() => undefined);
      await loginGuru(page);
      kosongkan(rec); // peringatan fase login (mis. jaringan) bukan bug satu tab
      for (const tab of TAB_GURU) {
        try {
          const nav = page.getByRole('navigation', { name: 'Bagian panel guru' });
          await nav.getByRole('button', { name: tab, exact: true }).click();
          await ukur(OUT, hasil, `guru-${tab.replace(/\s+/g, '').toLowerCase()}-${tag}`, tema, rec, page, {
            foto: tab === 'Nilai' || tab === 'Materi',
          });
        } catch (e) {
          catatGagal(hasil, `guru-${tab}-${tag}`, tema, e);
        }
        simpan();
      }
    } catch (e) {
      catatGagal(hasil, `guru-${tag}`, tema, e);
    }
    simpan();
    await ctx.close();
  }
}

await browser.close();
simpan();
ringkasan(hasil, OUT);
