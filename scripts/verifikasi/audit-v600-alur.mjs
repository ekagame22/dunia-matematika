// AUDIT v6.0 — ALUR DALAM: layar yang hanya muncul setelah interaksi.
//   materi (dari beranda) · gerbang siswa · briefing · pengerjaan (pratinjau
//   guru) · pengerjaan siswa · layar hasil
//
// KEAMANAN DATA PRODUKSI:
//   • panel guru: hanya login + navigasi + pratinjau (tanpa simpan/hapus);
//   • alur siswa: SEBELUM tombol kirim ditekan, semua permintaan ke
//     firestore.googleapis.com DIBLOKIR di tingkat konteks browser, jadi tidak
//     ada satu pun pengerjaan yang sampai ke server. Konteks browser sementara
//     (profil dibuang saat ditutup) — antrean luring ikut hilang.
//
// Pemakaian: DM_BASE, DM_OUT, DM_MATRIX, DM_ONLY sama dengan audit-v600.mjs.
import { chromium } from 'playwright';
import fs from 'node:fs';
import { bukaKonteks, pasangPerekam, ukur, bukaHalaman, loginGuru, kosongkan, catatGagal, ringkasan } from './audit-lib.mjs';

const BASE = process.env.DM_BASE ?? 'http://localhost:3000';
const OUT = process.env.DM_OUT ?? '/tmp/audit-v600-alur';
const MATRIX = process.env.DM_MATRIX ?? 'quick';
const ONLY = process.env.DM_ONLY ?? '';
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const hasil = [];
const VP = MATRIX === 'full' ? [[375, 720, '375'], [768, 1024, '768'], [1440, 900, '1440'], [1920, 1080, '1920']] : [[375, 720, '375'], [1440, 900, '1440']];
const mau = (nama) => !ONLY || nama.includes(ONLY);

const tunggu = (page, sel, ms = 12000) => page.locator(sel).first().waitFor({ state: 'visible', timeout: ms });

/** jawab soal lewat keyboard (A lalu Enter) sampai tombol kirim aktif, lalu kirim */
async function kerjakanSemua(page) {
  for (let i = 0; i < 120; i++) {
    const kirim = page.getByRole('button', { name: /Kirim & Lihat Nilai/ }).first();
    if ((await kirim.count()) > 0 && (await kirim.isEnabled())) {
      await kirim.click();
      return true;
    }
    await page.keyboard.press('a');
    await page.waitForTimeout(350);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(450);
  }
  return false;
}

for (const [w, h, tag] of VP) {
  for (const tema of ['light', 'dark']) {
    // ---------- 1. materi (dari beranda) ----------
    if (mau('materi')) {
      const ctx = await bukaKonteks(browser, w, h, tema);
      const page = await ctx.newPage();
      const rec = pasangPerekam(page);
      try {
        await page.goto(`${BASE}/#/`, { waitUntil: 'domcontentloaded', timeout: 45000 });
        await page.waitForLoadState('networkidle', { timeout: 12000 }).catch(() => undefined);
        const tombol = page.locator('button[aria-label^="Buka materi:"]').first();
        await tombol.waitFor({ state: 'visible', timeout: 15000 });
        await tombol.click();
        await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => undefined);
        await ukur(OUT, hasil, `materi-${tag}`, tema, rec, page);
        // gulir ke bawah supaya bagian kaki materi (latihan/kembali) ikut terukur
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        await ukur(OUT, hasil, `materi-bawah-${tag}`, tema, rec, page, { foto: false });
      } catch (e) {
        catatGagal(hasil, `materi-${tag}`, tema, e);
      }
      await ctx.close();
    }

    // ---------- 2. gerbang siswa → briefing → pengerjaan → hasil ----------
    if (mau('siswa')) {
      const ctx = await bukaKonteks(browser, w, h, tema);
      const page = await ctx.newPage();
      const rec = pasangPerekam(page);
      let lewatGerbang = false;
      let punyaGerbang = false;
      try {
        await page.goto(`${BASE}/#/kelas/7`, { waitUntil: 'domcontentloaded', timeout: 45000 });
        await page.waitForLoadState('networkidle', { timeout: 12000 }).catch(() => undefined);
        // coba kelas 7 → 8 → 9, sampai 4 latihan per kelas — yang memasang kode
        // akses dilewati (kode tidak diketahui, dan menambah data uji ke
        // produksi bukan pilihan)
        for (const kelas of [7, 8, 9]) {
          if (lewatGerbang) break;
          if (kelas !== 7) {
            await page.goto(`${BASE}/#/kelas/${kelas}`, { waitUntil: 'domcontentloaded', timeout: 45000 });
            await page.waitForLoadState('networkidle', { timeout: 12000 }).catch(() => undefined);
          }
          const daftar = page.locator('button[aria-label^="Kerjakan "]');
          await daftar.first().waitFor({ state: 'visible', timeout: 15000 }).catch(() => undefined);
          for (let i = 0; i < Math.min(4, await daftar.count()) && !lewatGerbang; i++) {
            await daftar.nth(i).click();
            await tunggu(page, '#siswa-nama');
            if (!punyaGerbang) {
              await ukur(OUT, hasil, `gerbang-${tag}`, tema, rec, page);
              punyaGerbang = true;
            }
            await page.fill('#siswa-nama', 'Uji Audit');
            await page.fill('#siswa-kelas', `${kelas}A`);
            await page.getByRole('button', { name: 'Mulai Mengerjakan' }).click();
            await page.waitForTimeout(3500);
            lewatGerbang = (await page.locator('button[aria-label="Mulai mengerjakan sekarang"], button[aria-label="Lanjutkan pengerjaan dari draf"]').count()) > 0;
            if (!lewatGerbang) {
              const tutup = page.getByRole('button', { name: 'Batal' });
              if ((await tutup.count()) > 0) await tutup.click();
              await page.waitForTimeout(500);
            }
          }
        }
        if (lewatGerbang) {
          await ukur(OUT, hasil, `briefing-${tag}`, tema, rec, page);
          await page.locator('button[aria-label="Mulai mengerjakan sekarang"], button[aria-label="Lanjutkan pengerjaan dari draf"]').first().click();
          await tunggu(page, '[role="group"][aria-label="Pilihan jawaban"] button');
          kosongkan(rec);
          await ukur(OUT, hasil, `kuis-belum-${tag}`, tema, rec, page);
          // BLOKIR Firestore SEBELUM menjawab: hasil mustahil sampai ke server
          await ctx.route(/firestore\.googleapis\.com/, (r) => r.abort());
          await page.locator('[role="group"][aria-label="Pilihan jawaban"] button').first().click();
          await page.waitForTimeout(600);
          await ukur(OUT, hasil, `kuis-sudah-${tag}`, tema, rec, page, { foto: false });
          if (await kerjakanSemua(page)) {
            await page.waitForTimeout(2500);
            await ukur(OUT, hasil, `hasil-${tag}`, tema, rec, page);
          } else {
            console.log(`[hasil-${tag}|${tema}] DILEWATI: tombol kirim tidak aktif`);
          }
        } else {
          console.log(`[briefing-${tag}|${tema}] DILEWATI: semua latihan kelas 7–9 memasang kode akses`);
        }
      } catch (e) {
        catatGagal(hasil, `siswa-${tag}`, tema, e);
      }
      await ctx.close();
    }

    // ---------- 3. pengerjaan mode pratinjau guru ----------
    if (mau('pratinjau')) {
      const ctx = await bukaKonteks(browser, w, h, tema);
      const page = await ctx.newPage();
      const rec = pasangPerekam(page);
      try {
        await page.goto(`${BASE}/#/guru`, { waitUntil: 'domcontentloaded', timeout: 45000 });
        await page.waitForLoadState('networkidle', { timeout: 12000 }).catch(() => undefined);
        await loginGuru(page);
        kosongkan(rec);
        await page.getByRole('navigation', { name: 'Bagian panel guru' }).getByRole('button', { name: 'Latihan', exact: true }).click();
        const tombol = page.locator('button[aria-label^="Pratinjau soal "]').first();
        await tombol.waitFor({ state: 'visible', timeout: 15000 });
        await tombol.click();
        await tunggu(page, '[role="group"][aria-label="Pilihan jawaban"] button');
        kosongkan(rec);
        await ukur(OUT, hasil, `pratinjau-kuis-${tag}`, tema, rec, page);
      } catch (e) {
        catatGagal(hasil, `pratinjau-kuis-${tag}`, tema, e);
      }
      await ctx.close();
    }
  }
}

await browser.close();
fs.writeFileSync(`${OUT}/hasil.json`, JSON.stringify(hasil, null, 1));
ringkasan(hasil, OUT);
