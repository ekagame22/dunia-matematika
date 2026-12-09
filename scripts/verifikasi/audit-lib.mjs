// Pustaka bersama audit v6.0 — dipakai audit-v600.mjs (matriks layar) dan
// audit-v600-alur.mjs (alur dalam: materi, gerbang siswa, pengerjaan, hasil).
// Semua pengukuran layar memakai fungsi yang sama (./audit-halaman.mjs)
// supaya angka SEBELUM dan SESUDAH redesign sebanding.
import fs from 'node:fs';
import path from 'node:path';
import { auditHalaman } from './audit-halaman.mjs';

export const ROOT = path.resolve(new URL('../../', import.meta.url).pathname);

// Kredensial akun uji guru TIDAK disalin ke berkas mana pun di sini — dibaca
// saat jalan dari skrip uji yang sudah ada (satu-satunya tempatnya di repo).
// Jangan pernah mencetak nilai yang dikembalikan fungsi ini.
export function kredensilUji() {
  // v7.1.0 — skrip uji-audit-v500 dipindah ke archive/skrip-usang/ saat
  // regrouping (Task 28); kredensial uji tetap dibaca dari sana.
  const src = fs.readFileSync(path.join(ROOT, 'archive/skrip-usang/uji-audit-v500.mjs'), 'utf8');
  const u = src.match(/#guru-username',\s*'([^']+)'/);
  const p = src.match(/#guru-password',\s*'([^']+)'/);
  return { user: u?.[1] ?? '', pass: p?.[1] ?? '' };
}

export async function bukaKonteks(browser, w, h, tema) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: tema });
  await ctx.addInitScript((t) => {
    try {
      localStorage.setItem('lift-theme', t);
    } catch {
      /* abaikan */
    }
  }, tema);
  return ctx;
}

export function pasangPerekam(page) {
  const rec = { console: [], pageerror: [], gagal: [], http: [] };
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') rec.console.push(`${m.type()}: ${m.text().slice(0, 220)}`);
  });
  page.on('pageerror', (e) => rec.pageerror.push(String(e?.message ?? e).slice(0, 220)));
  page.on('requestfailed', (r) => {
    const u = r.url();
    // jaringan eksternal (Firebase, font, beacon Analytics) — bukan bug UI
    if (/firestore|identitytoolkit|securetoken|fonts\.g|googleapis|google-analytics/.test(u)) return;
    rec.gagal.push(`${r.failure()?.errorText ?? 'gagal'} ${u.slice(0, 110)}`);
  });
  page.on('response', (r) => {
    const u = r.url();
    if (r.status() >= 400 && !/firestore|identitytoolkit|securetoken|googleapis/.test(u)) rec.http.push(`${r.status()} ${u.slice(0, 110)}`);
  });
  return rec;
}

export function kosongkan(rec) {
  for (const k of ['console', 'pageerror', 'gagal', 'http']) rec[k].length = 0;
}

// ------------------------------------------------------------ verifikasi piksel
// Hitungan gaya (computed style) bisa menilai latar gradien terlalu gelap
// dan tidak melihat latar milik elemen SAUDARA (indikator tab). Setiap run
// yang gagal menurut hitungan gaya dihitung ulang di sini dengan warna latar
// SEBENARNYA: tangkapan layar halaman penuh → warna modus di dalam kotak run.
const dekoderPiksel = new WeakMap();
const lum = (c) => {
  const f = (x) => {
    x /= 255;
    return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
};
const rasio = (a, b) => {
  const l1 = lum(a);
  const l2 = lum(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
};
const keHex = (c) => '#' + [c.r, c.g, c.b].map((x) => Math.round(x).toString(16).padStart(2, '0')).join('');

export async function verifikasiPiksel(page, data) {
  const kunci = data.kontras.filter((k) => k.kotak?.length);
  if (!kunci.length) return 0;
  const ctx = page.context();
  let buf;
  try {
    buf = await page.screenshot({ type: 'png', fullPage: true });
  } catch {
    return 0;
  }
  let dek = dekoderPiksel.get(ctx);
  if (!dek || dek.isClosed()) {
    dek = await ctx.newPage();
    await dek.setContent('<!doctype html><title>pembaca piksel</title><canvas id="c"></canvas>');
    dekoderPiksel.set(ctx, dek);
  }
  const semua = kunci.flatMap((k) => k.kotak);
  let piksel;
  try {
    piksel = await dek.evaluate(
      async ({ b64, kotak }) => {
        const img = new Image();
        await new Promise((ok, no) => {
          img.onload = ok;
          img.onerror = no;
          img.src = 'data:image/png;base64,' + b64;
        });
        const c = document.getElementById('c');
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        const cx = c.getContext('2d', { willReadFrequently: true });
        cx.drawImage(img, 0, 0);
        return kotak.map(([x0, y0, w0, h0]) => {
          const x = Math.max(0, Math.floor(x0));
          const y = Math.max(0, Math.floor(y0));
          const w = Math.min(Math.ceil(w0), c.width - x);
          const h = Math.min(Math.ceil(h0), c.height - y);
          if (w < 2 || h < 2) return null;
          const d = cx.getImageData(x, y, w, h).data;
          // modus warna (kuantisasi 3 bit/kanal) = latar; teks anti-alias tersebar
          const hitung = new Map();
          for (let i = 0; i < d.length; i += 4) {
            const k = ((d[i] >> 5) << 6) | ((d[i + 1] >> 5) << 3) | (d[i + 2] >> 5);
            const e = hitung.get(k) ?? { n: 0, r: 0, g: 0, b: 0 };
            e.n++;
            e.r += d[i];
            e.g += d[i + 1];
            e.b += d[i + 2];
            hitung.set(k, e);
          }
          let modus = null;
          for (const e of hitung.values()) if (!modus || e.n > modus.n) modus = e;
          return { r: modus.r / modus.n, g: modus.g / modus.n, b: modus.b / modus.n };
        });
      },
      { b64: buf.toString('base64'), kotak: semua },
    );
  } catch {
    return 0;
  }
  let i = 0;
  let dibuang = 0;
  for (const k of kunci) {
    // warna teks asli sudah berupa { r, g, b, a } dari auditHalaman (0–255).
    // Versi lama memecah string gaya dengan regex: format color(srgb 0.01
    // 0.41 0.63 / 0.8) terbaca sebagai nilai 0–255 → teks dianggap hitam
    // pekat dan run gagal kontras lolos palsu.
    const w = k.warnaAsli && typeof k.warnaAsli === 'object' ? k.warnaAsli : null;
    const fg = { r: w?.r ?? 0, g: w?.g ?? 0, b: w?.b ?? 0 };
    const a = w ? w.a : 1;
    const tetap = [];
    let terverifikasi = 0;
    for (const kotak of k.kotak) {
      const bg = piksel[i++];
      if (!bg) {
        tetap.push({ kotak, ratio: k.ratio, bg: null }); // di luar tangkapan — pakai hitungan gaya
        continue;
      }
      terverifikasi++;
      // teks semi-transparan dicampur di atas latar piksel
      const nyata = { r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a) };
      const r = rasio(nyata, bg);
      if (r < k.butuh - 0.005) tetap.push({ kotak, ratio: +r.toFixed(2), bg });
      else dibuang++;
    }
    if (terverifikasi > 0) {
      k.rasioGaya = k.ratio;
      k.rasioTerverifikasi = terverifikasi / k.kotak.length;
      if (tetap.length) {
        const terburuk = tetap.reduce((x, y) => (y.ratio < x.ratio ? y : x));
        k.ratio = terburuk.ratio;
        // bila SEMUA kotak terverifikasi, latar piksel adalah latar sebenarnya
        if (terburuk.bg) k.bg = keHex(terburuk.bg);
        k.n = Math.max(1, Math.round(k.n * (tetap.length / k.kotak.length)));
      } else {
        // v6.0 — seluruh kotak lolos di piksel (mis. label putih di atas pil
        // gradien milik elemen saudara): run ini BUKAN kegagalan kontras
        k.n = 0;
      }
    }
    delete k.kotak;
    delete k.warnaAsli;
  }
  data.kontras = data.kontras.filter((k) => k.n > 0);
  return dibuang;
}

/** Ukur halaman aktif: audit DOM + tangkapan layar + satu baris ringkasan. */
export async function ukur(OUT, hasil, label, tema, rec, page, { foto = true, gulirPenuh = false } = {}) {
  await page.waitForTimeout(1500);
  const data = await page.evaluate(auditHalaman);
  await verifikasiPiksel(page, data);
  if (foto) {
    try {
      await page.screenshot({ path: `${OUT}/${label}.jpg`, type: 'jpeg', quality: 58, fullPage: gulirPenuh });
    } catch {
      /* tangkapan gagal bukan bug aplikasi */
    }
  }
  const unik = (a) => [...new Set(a)];
  const baris = {
    label,
    tema,
    ...data,
    console: unik(rec.console),
    pageerror: unik(rec.pageerror),
    gagal: unik(rec.gagal),
    http: unik(rec.http),
  };
  hasil.push(baris);
  kosongkan(rec);
  const gagalKontras = data.kontras.reduce((s, k) => s + k.n, 0);
  const kecil = data.teksKecil.reduce((s, k) => s + k.n, 0);
  const masalah = baris.console.length + baris.pageerror.length + baris.gagal.length + baris.http.length;
  console.log(
    `[${label}|${tema}] run=${data.jumlahRun} overflow=${data.overflow}` +
      ` kontrasGAGAL=${gagalKontras}(${data.kontras.length} kombinasi) teks<12px=${kecil}` +
      ` a11y(nama=${data.a11y.tanpaNama.length} label=${data.a11y.tanpaLabel.length} imgAlt=${data.a11y.imgTanpaAlt.length} idGanda=${data.a11y.idGanda.length} lompatJudul=${data.a11y.lompatanJudul.length}) tertempeli=${(data.kelasMenempel ?? []).length}` +
      ` console/pageerr/req=${masalah}` +
      (data.overflow > 1 ? ` PENYEBAB: ${data.penyebabOverflow.join(' ; ')}` : ''),
  );
  return baris;
}

export async function bukaHalaman(ctx, url) {
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.waitForLoadState('networkidle', { timeout: 12000 }).catch(() => undefined);
  return page;
}

/** Login guru (bila formulir login tampil). Navigasi saja — tanpa tulis data. */
export async function loginGuru(page) {
  const k = kredensilUji();
  if ((await page.locator('#guru-username').count()) > 0 && k.user) {
    await page.fill('#guru-username', k.user);
    await page.fill('#guru-password', k.pass);
    await page.getByRole('button', { name: /^Login/ }).click();
    await page.waitForTimeout(4500);
  }
}

export function catatGagal(hasil, label, tema, e) {
  console.log(`[${label}|${tema}] GAGAL: ${String(e).slice(0, 200)}`);
  hasil.push({ label, tema, gagalMuat: String(e).slice(0, 200) });
}

// ------------------------------------------------------------ ringkasan global
export function ringkasan(hasil, OUT) {
  const ok = hasil.filter((h) => !h.gagalMuat);
  const jumlahList = (fn) => ok.reduce((s, h) => s + fn(h).length, 0);
  console.log('\n════════ RINGKASAN AUDIT v6.0 ════════');
  console.log(`Layar diukur: ${ok.length} · gagal muat: ${hasil.length - ok.length}`);

  const kons = new Map();
  for (const h of ok) for (const k of h.kontras) {
    const key = `${k.fg} di atas ${k.bg}`;
    const d = kons.get(key) ?? { ...k, n: 0, layar: new Set(), samples: [] };
    d.n += k.n;
    d.ratio = Math.min(d.ratio, k.ratio);
    d.layar.add(h.label);
    for (const s of k.samples) if (d.samples.length < 3 && !d.samples.includes(s)) d.samples.push(s);
    for (const [c, n] of Object.entries(k.cls)) d.cls[c] = (d.cls[c] ?? 0) + n;
    kons.set(key, d);
  }
  const totalGagalKontras = [...kons.values()].reduce((s, k) => s + k.n, 0);
  console.log(`\nKONTRAS: ${totalGagalKontras} run teks gagal (${kons.size} kombinasi warna unik). Teratas:`);
  for (const k of [...kons.values()].sort((a, b) => b.n - a.n).slice(0, 22)) {
    const cls = Object.entries(k.cls).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([c]) => c).join(' · ');
    console.log(`  ${String(k.n).padStart(4)}x  ${k.fg} di ${k.bg} = ${k.ratio}:1  [${[...k.layar].slice(0, 3).join(',')}]  "${k.samples.join(' / ')}"  <${cls}>`);
  }

  const kecil = new Map();
  for (const h of ok) for (const k of h.teksKecil) {
    const d = kecil.get(k.px) ?? { n: 0, samples: [] };
    d.n += k.n;
    for (const s of k.samples) if (d.samples.length < 3 && !d.samples.includes(s)) d.samples.push(s);
    kecil.set(k.px, d);
  }
  console.log('\nTEKS < 12px menurut ukuran:');
  for (const [px, d] of [...kecil.entries()].sort((a, b) => a[0] - b[0])) console.log(`  ${px}px: ${d.n} run  contoh: ${d.samples.join(' / ')}`);

  const gabung = (kunci) => {
    const m = new Map();
    for (const h of ok) for (const [k, n] of Object.entries(h.token[kunci] ?? {})) m.set(k, (m.get(k) ?? 0) + n);
    return m;
  };
  for (const kunci of ['warnaTeks', 'ukuran', 'font', 'berat', 'latar', 'border', 'radius', 'bayangan']) {
    const m = gabung(kunci);
    const atas = [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, n]) => `${k}(${n})`);
    console.log(`\nTOKEN ${kunci}: ${m.size} variasi — ${atas.join(' · ')}`);
  }

  console.log('\nA11Y:');
  console.log(`  kontrol tanpa nama aksesibel: ${jumlahList((h) => h.a11y.tanpaNama)}`);
  for (const s of [...new Set(ok.flatMap((h) => h.a11y.tanpaNama))].slice(0, 20)) console.log(`     - ${s}`);
  console.log(`  input tanpa label: ${jumlahList((h) => h.a11y.tanpaLabel)}`);
  for (const s of [...new Set(ok.flatMap((h) => h.a11y.tanpaLabel))].slice(0, 12)) console.log(`     - ${s}`);
  console.log(`  input bernama lewat placeholder saja: ${jumlahList((h) => h.a11y.namaPlaceholder ?? [])}`);
  for (const s of [...new Set(ok.flatMap((h) => h.a11y.namaPlaceholder ?? []))].slice(0, 12)) console.log(`     - ${s}`);
  console.log(`  gambar tanpa alt: ${jumlahList((h) => h.a11y.imgTanpaAlt)}`);
  for (const s of [...new Set(ok.flatMap((h) => h.a11y.imgTanpaAlt))].slice(0, 12)) console.log(`     - ${s}`);
  console.log(`  id ganda: ${jumlahList((h) => h.a11y.idGanda)}`);
  for (const s of [...new Set(ok.flatMap((h) => h.a11y.idGanda))].slice(0, 12)) console.log(`     - ${s}`);
  console.log(`  lompatan tingkat judul: ${jumlahList((h) => h.a11y.lompatanJudul)}`);
  for (const s of [...new Set(ok.flatMap((h) => h.a11y.lompatanJudul))].slice(0, 12)) console.log(`     - ${s}`);
  console.log(`  target sentuh < 24px (viewport ≤ 480): ${ok.reduce((s, h) => s + h.a11y.targetKecil.diBawah24, 0)} · 24–32px: ${ok.reduce((s, h) => s + h.a11y.targetKecil.diBawah32, 0)}`);
  for (const s of [...new Set(ok.flatMap((h) => h.a11y.targetKecil.samples))].slice(0, 16)) console.log(`     - ${s}`);
  console.log(`  jumlah H1 ≠ 1: ${ok.filter((h) => h.jumlahH1 !== 1).map((h) => `${h.label}=${h.jumlahH1}`).join(', ') || 'tidak ada'}`);

  const tempel = [...new Set(ok.flatMap((h) => h.kelasMenempel ?? []))];
  console.log(`  kelas tertempeli di DOM: ${tempel.length ? 'ADA → ' + tempel.slice(0, 10).join(' · ') : 'tidak ada'}`);
  console.log('\nKONSOL / JARINGAN / OVERFLOW:');
  const semuaConsole = new Map();
  for (const h of ok) for (const c of [...h.console, ...h.pageerror, ...h.gagal, ...h.http]) {
    const d = semuaConsole.get(c) ?? [];
    d.push(`${h.label}|${h.tema}`);
    semuaConsole.set(c, d);
  }
  if (semuaConsole.size === 0) console.log('  bersih — 0 error/warning console, 0 request gagal');
  for (const [c, layar] of semuaConsole) console.log(`  ${c}  <${[...new Set(layar)].slice(0, 4).join(', ')}>`);
  const ov = ok.filter((h) => h.overflow > 1);
  console.log(`  overflow: ${ov.length} layar${ov.length ? ' → ' + ov.map((h) => `${h.label}|${h.tema}=${h.overflow}px (${h.penyebabOverflow.slice(0, 2).join('; ')})`).join(' | ') : ''}`);
  console.log(`\nRincian lengkap: ${OUT}/hasil.json`);
}
