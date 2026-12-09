// UJI FITUR v6.0 — memeriksa perilaku BARU redesign lewat browser sungguhan
// (bukan lewat kompilasi): rute 404, tautan materi + muat ulang, ukuran
// huruf, navigasi materi, tautan lompat + fokus, tombol ke atas, dan
// regresi overflow panel guru. Hanya NAVIGASI + baca — tidak ada data
// yang ditulis (login guru dipakai sekali untuk membuka panel).
//
// Pemakaian:
//   DM_BASE=http://localhost:3100 node scripts/verifikasi/uji-v600-fitur.mjs
// Keluar nonzero bila ada pemeriksaan yang gagal.
import { chromium } from 'playwright';
import { bukaKonteks, loginGuru } from './audit-lib.mjs';

const BASE = process.env.DM_BASE ?? 'http://localhost:3000';
// DM_BAGIAN=A,E,F,G,H — jalankan hanya bagian tertentu (untuk uji ulang cepat)
const BAGIAN = (process.env.DM_BAGIAN ?? 'AEFGH').toUpperCase();
const hasil = [];
const cek = (nama, ok, ket = '') => {
  hasil.push({ nama, ok });
  console.log(`${ok ? 'OK  ' : 'GAGAL'}  ${nama}${ket ? `  — ${ket}` : ''}`);
};

const browser = await chromium.launch();

/** buka halaman hash dan tunggu aplikasi selesai dirender (di luar loader) */
async function buka(ctx, hash) {
  const page = await ctx.newPage();
  await page.goto(`${BASE}/${hash}`, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.locator('#konten-utama').waitFor({ timeout: 30000 });
  await page.waitForTimeout(600);
  return page;
}
const h1 = (page) => page.locator('h1').first().innerText({ timeout: 15000 }).catch(() => '(tanpa h1)');
const hashKini = (page) => page.evaluate(() => location.hash);

// ============================================================ A. RUTE TAK DIKENAL → 404
// (blok ini juga memuat B4 tautan kadaluarsa, B tautan materi, C ukuran
//  huruf, D navigasi materi)
if (BAGIAN.includes('A')) {
  const ctx = await bukaKonteks(browser, 375, 720, 'light');
  const p1 = await buka(ctx, '#/kelas/12');
  const t1 = await h1(p1);
  cek('404: #/kelas/12 menampilkan layar "Halaman tidak ditemukan"', /tidak ditemukan/i.test(t1), `"${t1}"`);
  cek('404: alamat yang salah tetap di bilah alamat (bisa diperiksa pengguna)', (await hashKini(p1)) === '#/kelas/12');
  const judul1 = await p1.title();
  cek('404: judul tab dokumen ikut berubah', /tidak ditemukan/i.test(judul1), judul1);

  await p1.getByRole('button', { name: 'Ke Beranda', exact: true }).click();
  await p1.waitForTimeout(700);
  const t2 = await h1(p1);
  cek('404: tombol "Ke Beranda" pulang ke beranda', (await hashKini(p1)) === '#/' && /MATEMATIKA/i.test(t2), `"${t2}"`);

  const p2 = await buka(ctx, '#/halaman-lama');
  const t3 = await h1(p2);
  cek('404: #/halaman-lama juga ditangani', /tidak ditemukan/i.test(t3), `"${t3}"`);
  await p2.close();

  // ============================================================ B4. tautan materi kadaluarsa
  const p4 = await buka(ctx, '#/kelas/7/materi/id-tidak-ada-xyz');
  await p4.getByText('Materi tidak ditemukan').waitFor({ timeout: 20000 }).catch(() => undefined);
  cek('Materi hilang: tautan materi yang tidak ada dijelaskan, bukan layar kosong', (await p4.getByText('Materi tidak ditemukan').count()) > 0);
  // dua tombol bernama hampir sama (ikon kembali di kepala halaman + tombol
  // di kartu) → ambil yang pertama; keduanya mengantar ke hub kelas
  await p4.getByRole('button', { name: 'Kembali ke Daftar Materi' }).first().click();
  await p4.waitForTimeout(700);
  const t4 = await h1(p4);
  cek('Materi hilang: tombol kembali mendarat di hub Kelas 7', (await hashKini(p4)) === '#/kelas/7' && /Kelas 7/.test(t4), `"${t4}" hash=${await hashKini(p4)}`);
  await p4.close();

  // ============================================================ B. TAUTAN MATERI
  // pilih kelas yang punya ≥2 materi supaya navigasi sebelumnya/berikutnya
  // ikut teruji (bila hanya ada kelas dengan 1 materi, bagian itu dilewati)
  let KELAS = 7;
  for (const k of [7, 8, 9]) {
    const pk = await buka(ctx, `#/kelas/${k}`);
    const n = await pk.locator('button[aria-label^="Baca materi"]').count();
    await pk.close();
    if (n >= 2) {
      KELAS = k;
      break;
    }
  }
  const KELAS_SALAH = KELAS === 9 ? 8 : 9;
  const p5 = await buka(ctx, `#/kelas/${KELAS}`);
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => undefined);
  const tombolMateri = p5.locator('button[aria-label^="Baca materi"]').first();
  const adaMateri = (await tombolMateri.count()) > 0;
  cek(`Tautan materi: ada materi yang bisa dibuka di Kelas ${KELAS}`, adaMateri);
  let idMateri = '';
  let judulMateri = '';
  if (adaMateri) {
    await tombolMateri.click();
    await p5.waitForFunction((k) => new RegExp(`^#/kelas/${k}/materi/.+`).test(location.hash), KELAS, { timeout: 20000 });
    const hash5 = await hashKini(p5);
    idMateri = decodeURIComponent(hash5.replace(`#/kelas/${KELAS}/materi/`, ''));
    // tunggu judul sebenarnya termuat (bukan "Memuat materi…")
    await p5.waitForFunction(() => {
      const t = document.querySelector('h1')?.textContent ?? '';
      return t.length > 0 && !/Memuat materi/.test(t) && !/tidak ditemukan/i.test(t);
    }, null, { timeout: 20000 }).catch(() => undefined);
    judulMateri = (await h1(p5)).trim();
    const judulTab = await p5.title();
    cek('Tautan materi: alamat halaman berubah ke #/kelas/<k>/materi/<id>', new RegExp(`^#/kelas/${KELAS}/materi/.+`).test(hash5), hash5.slice(0, 60));
    cek('Tautan materi: judul tab memuat judul materi', judulMateri.length > 0 && judulTab.includes(judulMateri), judulTab.slice(0, 90));
    cek('Tautan materi: materi benar-benar tampil (bukan loader/galat)', judulMateri.length > 0 && !/Memuat|tidak ditemukan|gagal/i.test(judulMateri), `"${judulMateri}"`);

    // muat ulang = harus tetap di materi yang sama
    await p5.reload({ waitUntil: 'domcontentloaded' });
    await p5.locator('#konten-utama').waitFor({ timeout: 30000 });
    await p5.waitForFunction((j) => (document.querySelector('h1')?.textContent ?? '').trim() === j, judulMateri, { timeout: 20000 }).catch(() => undefined);
    const t6 = (await h1(p5)).trim();
    cek('Tautan materi: MUAT ULANG tetap di materi yang sama', t6 === judulMateri && (await hashKini(p5)) === hash5, `"${t6}"`);

    // tombol back browser → hub kelas
    await p5.goBack();
    await p5.waitForTimeout(900);
    const t7 = await h1(p5);
    cek('Tautan materi: tombol Back browser kembali ke hub kelas', (await hashKini(p5)) === `#/kelas/${KELAS}` && new RegExp(`Kelas ${KELAS}`).test(t7), `"${t7}" hash=${await hashKini(p5)}`);

    // kelas keliru di alamat → diluruskan tanpa entri riwayat baru
    const p8 = await buka(ctx, `#/kelas/${KELAS_SALAH}/materi/${encodeURIComponent(idMateri)}`);
    await p8.waitForFunction((k) => new RegExp(`^#/kelas/${k}/materi/.+`).test(location.hash), KELAS, { timeout: 20000 }).catch(() => undefined);
    cek(`Tautan materi: kelas keliru di alamat (/${KELAS_SALAH}/) diluruskan ke kelas sebenarnya (/${KELAS}/)`, new RegExp(`^#/kelas/${KELAS}/materi/.+`).test(await hashKini(p8)), await hashKini(p8));

    // salin tautan
    await p8.getByRole('button', { name: 'Salin tautan' }).click();
    await p8.getByText(/Tautan materi disalin/).waitFor({ timeout: 6000 }).catch(() => undefined);
    const toastMuncul = (await p8.getByText(/Tautan materi disalin/).count()) > 0;
    const papan = await p8.evaluate(() => navigator.clipboard.readText().catch(() => '')).catch(() => '');
    const alamat = await p8.evaluate(() => location.origin + location.pathname + location.hash);
    cek('Salin tautan: muncul notifikasi "Tautan materi disalin"', toastMuncul);
    cek('Salin tautan: isi papan klip = alamat materi saat ini', papan === alamat, `${papan.slice(0, 80)} vs ${alamat.slice(0, 80)}`);

    // ============================================================ C. UKURAN HURUF
    const sasaran = (await p8.locator('.materi-html').count()) > 0 ? '.materi-html' : 'main p.whitespace-pre-line';
    const ukurHuruf = () => p8.locator(sasaran).first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize)).catch(() => 0);
    const s0 = await ukurHuruf();
    const plus = p8.getByRole('button', { name: 'Perbesar huruf materi' });
    await plus.click();
    await plus.click();
    await p8.waitForTimeout(250);
    const s1 = await ukurHuruf();
    const label = (await p8.getByText(/^\d+(,\d+)?%$/).first().innerText().catch(() => '')).trim();
    const simpan = await p8.evaluate(() => localStorage.getItem('materi-mtk-skala-v1'));
    cek('Ukuran huruf: A+ dua langkah memperbesar huruf isi 16 → 18px', s0 === 16 && s1 === 18, `${s0}px → ${s1}px (${sasaran})`);
    cek('Ukuran huruf: label persen & simpanan perangkat ikut (112,5%)', label === '112,5%' && simpan === '1.125', `label="${label}" simpanan=${simpan}`);

    await p8.reload({ waitUntil: 'domcontentloaded' });
    await p8.locator('#konten-utama').waitFor({ timeout: 30000 });
    await p8.locator(sasaran).first().waitFor({ timeout: 20000 }).catch(() => undefined);
    const s2 = await ukurHuruf();
    cek('Ukuran huruf: pilihan TERSIMPAN dan terpakai setelah muat ulang', s2 === 18, `${s2}px`);

    const minus = p8.getByRole('button', { name: 'Perkecil huruf materi' });
    await minus.click();
    await minus.click();
    await p8.waitForTimeout(250);
    const s3 = await ukurHuruf();
    const simpan3 = await p8.evaluate(() => localStorage.getItem('materi-mtk-skala-v1'));
    cek('Ukuran huruf: A− dua langkah kembali ke 16px & simpanan dibuang', s3 === 16 && simpan3 === null, `${s3}px simpanan=${simpan3}`);

    // batas: dua langkah lagi ke bawah = minimum 87,5% → A− nonaktif, A+ aktif
    await minus.click();
    await minus.click();
    await p8.waitForTimeout(250);
    const s4 = await ukurHuruf();
    cek(
      'Ukuran huruf: berhenti di batas minimum 87,5% (14px) — A− nonaktif',
      s4 === 14 && !(await minus.isEnabled()) && (await plus.isEnabled()),
      `${s4}px A− ${minus.isEnabled() ? 'aktif' : 'nonaktif'}`,
    );
    // kembalikan ke 100% supaya uji berikutnya mulai dari keadaan bersih
    await plus.click();
    await plus.click();
    await p8.waitForTimeout(200);

    // ============================================================ D. NAVIGASI MATERI
    const navTetangga = p8.locator('nav[aria-label="Materi lain di kelas ini"]');
    if ((await navTetangga.count()) > 0 && (await navTetangga.getByRole('button').count()) > 0) {
      const berikut = navTetangga.getByRole('button').filter({ hasText: 'Berikutnya' });
      const sebelum = navTetangga.getByRole('button').filter({ hasText: 'Sebelumnya' });
      const target = (await berikut.count()) > 0 ? berikut : sebelum;
      const judulTarget = (await target.locator('span').last().innerText()).trim();
      await p8.evaluate(() => window.scrollTo(0, 900));
      await p8.waitForTimeout(300);
      await target.click();
      await p8.waitForFunction((j) => (document.querySelector('h1')?.textContent ?? '').trim() === j, judulTarget, { timeout: 20000 }).catch(() => undefined);
      await p8.waitForTimeout(400);
      const t9 = (await h1(p8)).trim();
      const gulir = await p8.evaluate(() => window.scrollY);
      cek('Navigasi materi: tombol sebelumnya/berikutnya membuka materi itu', t9 === judulTarget && (await hashKini(p8)) !== `#/kelas/${KELAS}/materi/${encodeURIComponent(idMateri)}`, `"${t9}" hash=${(await hashKini(p8)).slice(0, 50)}`);
      cek('Navigasi materi: halaman mulai dari atas', gulir === 0, `scrollY=${gulir}`);
    } else {
      cek('Navigasi materi: (dilewati — tidak ada kelas dengan ≥2 materi)', true);
    }
    await p5.close();
    await p8.close();
  }
  await ctx.close();
}

// ============================================================ E. TAUTAN LOMPAT + FOKUS + KE ATAS
if (BAGIAN.includes('E')) {
  const ctx = await bukaKonteks(browser, 768, 1024, 'light');
  const p = await buka(ctx, '#/');
  await p.keyboard.press('Tab');
  const fokus1 = await p.evaluate(() => ({ teks: document.activeElement?.textContent?.trim() ?? '', kelas: document.activeElement?.className?.baseVal ?? document.activeElement?.className ?? '' }));
  cek('Tautan lompat: Tab pertama mengenai "Lewati ke konten utama"', /Lewati ke konten utama/.test(fokus1.teks), `"${fokus1.teks}"`);
  await p.keyboard.press('Enter');
  await p.waitForTimeout(500);
  const fokus2 = await p.evaluate(() => document.activeElement?.id ?? '');
  cek('Tautan lompat: Enter memindahkan fokus ke wadah konten', fokus2 === 'konten-utama', `id=${fokus2}`);
  cek('Tautan lompat: hash tidak tersentuh oleh tautan lompat', (await hashKini(p)) === '#/', await hashKini(p));

  // fokus ikut pindah saat berganti layar
  await p.locator('a[aria-label="Panduan Belajar"]').first().click();
  await p.waitForTimeout(1200);
  const fokus3 = await p.evaluate(() => document.activeElement?.id ?? '');
  const hashPanduan = await hashKini(p);
  cek('Fokus: pindah layar (beranda → panduan) → fokus ada di konten layar baru', fokus3 === 'konten-utama' && hashPanduan === '#/panduan', `id=${fokus3} hash=${hashPanduan}`);

  // tombol kembali ke atas
  const keAtas = p.locator('button[aria-label="Kembali ke atas"]');
  cek('Ke atas: tombol ada di halaman panduan (panjang)', (await keAtas.count()) === 1);
  const tabAwal = await keAtas.getAttribute('tabindex');
  await p.evaluate(() => window.scrollTo(0, 1600));
  await p.waitForTimeout(400);
  const tabTampil = await keAtas.getAttribute('tabindex');
  cek('Ke atas: tak bisa di-Tab saat tersembunyi, bisa di-Tab setelah menggulir', tabAwal === '-1' && tabTampil === '0', `tabindex ${tabAwal} → ${tabTampil}`);
  await keAtas.click();
  await p.waitForTimeout(900);
  const gulir = await p.evaluate(() => window.scrollY);
  cek('Ke atas: menekan tombol menggulir ke atas halaman', gulir === 0, `scrollY=${gulir}`);

  // layar pendek (beranda) tidak mendapat tombol ke atas
  const p2 = await buka(ctx, '#/');
  cek('Ke atas: tidak muncul di beranda', (await p2.locator('button[aria-label="Kembali ke atas"]').count()) === 0);
  await p2.close();
  await p.close();
  await ctx.close();
}

// ============================================================ H. BERANDA v6.0: AKSI HERO + PENCARIAN MATERI
if (BAGIAN.includes('H')) {
  const galat = [];
  const rekamGalat = (p) => {
    p.on('pageerror', (e) => galat.push(String(e).slice(0, 200)));
    p.on('console', (m) => {
      if (m.type() === 'error') galat.push(m.text().slice(0, 200));
    });
  };

  // ---- ponsel & tablet (satu kolom): "Mulai Belajar" menggulir ke kartu
  for (const lebar of [375, 768]) {
    const ctx = await bukaKonteks(browser, lebar, 760, 'light');
    const p = await buka(ctx, '#/');
    rekamGalat(p);
    await p.locator('ul[aria-label^="Daftar materi Kelas"], ul[aria-label="Hasil pencarian materi"]').first().waitFor({ timeout: 20000 }).catch(() => undefined);
    const y0 = await p.evaluate(() => window.scrollY);
    await p.getByRole('button', { name: 'Mulai Belajar', exact: true }).click();
    await p.waitForTimeout(900);
    const s = await p.evaluate(() => ({ y: window.scrollY, fokus: document.activeElement?.id ?? '', hash: location.hash }));
    cek(`Beranda (${lebar}px): "Mulai Belajar" menggulir ke kartu belajar`, s.y > y0 + 80, `scrollY ${y0} → ${s.y}`);
    cek(`Beranda (${lebar}px): fokus ikut ke kartu & hash tetap #/ (bukan jangkar)`, s.fokus === 'materi' && s.hash === '#/', `id=${s.fokus} hash=${s.hash}`);
    await p.getByRole('link', { name: 'Cara Pakai', exact: true }).first().click();
    await p.waitForTimeout(1000);
    cek(`Beranda (${lebar}px): "Cara Pakai" membuka panduan`, (await hashKini(p)) === '#/panduan', await hashKini(p));
    await p.close();
    await ctx.close();
  }

  // ---- layar lebar (dua kolom): kartu sudah di samping hero → tombol
  //      "Mulai Belajar" masuk ke hub kelas yang dipilih di kartu
  {
    const ctx = await bukaKonteks(browser, 1440, 900, 'light');
    const p = await buka(ctx, '#/');
    rekamGalat(p);
    await p.locator('ul[aria-label^="Daftar materi Kelas"]').first().waitFor({ timeout: 20000 }).catch(() => undefined);
    const mulai = p.getByRole('button', { name: 'Mulai Belajar', exact: true });
    await mulai.click();
    await p.waitForTimeout(1000);
    cek('Beranda (1440px): "Mulai Belajar" masuk ke hub Kelas 7', (await hashKini(p)) === '#/kelas/7', await hashKini(p));
    await p.goBack();
    await p.waitForTimeout(800);
    if ((await hashKini(p)) !== '#/') {
      await buka(ctx, '#/');
    }
    // ganti kelas di kartu → tombol hero mengikuti
    await p.getByRole('radio', { name: /Kelas 8/ }).first().click();
    await p.waitForTimeout(600);
    await p.getByRole('button', { name: 'Mulai Belajar', exact: true }).click();
    await p.waitForTimeout(1000);
    cek('Beranda (1440px): "Mulai Belajar" mengikuti kelas yang dipilih di kartu (Kelas 8)', (await hashKini(p)) === '#/kelas/8', await hashKini(p));
    await p.close();
    await ctx.close();
  }

  // ---- pencarian judul materi lintas kelas (kotak tampil setelah daftar
  //      mencapai ambang panjang — bila masih sedikit, diberi tahu saja)
  {
    const ctx = await bukaKonteks(browser, 375, 760, 'light');
    const p = await buka(ctx, '#/');
    rekamGalat(p);
    const daftar = p.locator('ul[aria-label^="Daftar materi Kelas"]').first();
    await daftar.waitFor({ timeout: 20000 }).catch(() => undefined);
    const kotak = p.getByRole('textbox', { name: 'Cari judul materi di semua kelas' });
    if ((await kotak.count()) === 0) {
      console.log('INFO   Pencarian materi: kotak pencarian tersembunyi (daftar belum mencapai ambang panjang) — bagian pencarian dilewati');
    } else {
      // judul diambil dari aria-label tombol ("Buka materi: <judul>") — teks
      // tombol juga memuat nomor urut & (saat mencari) label kelas
      const labelJudul = (sel) => p.locator(`${sel} button`).evaluateAll((tombol) => tombol.map((b) => (b.getAttribute('aria-label') ?? '').replace(/^Buka materi:\s*/, '')));
      const judulAwal = await labelJudul('ul[aria-label^="Daftar materi Kelas"]');
      const kata = (judulAwal[0] ?? '').trim().split(/\s+/)[0].toLowerCase();
      await kotak.fill(kata);
      await p.waitForTimeout(500);
      const judulHasil = await labelJudul('ul[aria-label="Hasil pencarian materi"]');
      cek('Cari materi: mengetik mengubah daftar menjadi hasil pencarian', judulHasil.length > 0 && judulHasil.every((t) => t.toLowerCase().includes(kata)), `kata "${kata}" → ${JSON.stringify(judulHasil)}`);
      const kepala = await p.locator('#judul-materi-kelas').innerText();
      // innerText mengikuti CSS (uppercase) → cocokkan tanpa membedakan huruf
      cek('Cari materi: judul daftar menyebut "Hasil pencarian"', /hasil pencarian/i.test(kepala), kepala.replace(/\s+/g, ' '));
      // setiap baris hasil diberi label kelas (hasilnya campuran kelas)
      const labelKelas = await p.locator('ul[aria-label="Hasil pencarian materi"] li').evaluateAll((baris) => baris.map((li) => (li.querySelector('.uppercase')?.textContent ?? '').trim()));
      cek('Cari materi: tiap baris hasil menyebut kelasnya', labelKelas.length === judulHasil.length && labelKelas.every((k) => /^Kelas [789]$/.test(k)), JSON.stringify(labelKelas));
      // pindah kelas TIDAK mengubah hasil (pencarian meliputi semua kelas)
      await p.getByRole('radio', { name: /Kelas 8/ }).first().click();
      await p.waitForTimeout(500);
      const judulHasil2 = await labelJudul('ul[aria-label="Hasil pencarian materi"]');
      cek('Cari materi: hasil pencarian lintas kelas tetap saat kelas diganti', JSON.stringify(judulHasil2) === JSON.stringify(judulHasil), `${judulHasil.length} → ${judulHasil2.length} baris`);
      // tanpa hasil → pesan + jalan keluar
      await kotak.fill('zzqq-tidak-ada-materi');
      await p.waitForTimeout(400);
      const pesanKosong = await p.getByText('Tidak ada materi berjudul seperti').count();
      const daftarHilang = await p.locator('ul[aria-label="Hasil pencarian materi"]').count();
      cek('Cari materi: kata tanpa hasil menampilkan pesan, bukan daftar kosong', pesanKosong === 1 && daftarHilang === 0, `pesan=${pesanKosong} daftar=${daftarHilang}`);
      await p.getByRole('button', { name: 'Hapus pencarian' }).last().click();
      await p.waitForTimeout(500);
      cek('Cari materi: "Hapus pencarian" mengembalikan daftar kelas', (await kotak.inputValue()) === '' && (await p.locator('ul[aria-label^="Daftar materi Kelas"]').count()) === 1);
      // Escape & tombol × mengosongkan
      await kotak.fill(kata);
      await p.waitForTimeout(300);
      await kotak.press('Escape');
      await p.waitForTimeout(300);
      cek('Cari materi: Escape mengosongkan pencarian', (await kotak.inputValue()) === '');
      await kotak.fill(kata);
      await p.waitForTimeout(300);
      await p.getByRole('button', { name: 'Hapus pencarian' }).first().click();
      await p.waitForTimeout(300);
      cek('Cari materi: tombol × mengosongkan pencarian', (await kotak.inputValue()) === '');
      const l = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
      cek('Cari materi: kartu tidak meluap di 375px', l.sw <= l.cw, `dokumen ${l.sw}px / viewport ${l.cw}px`);
    }
    await p.close();
    await ctx.close();
  }
  cek('Beranda: 0 console error selama uji aksi hero & pencarian', galat.length === 0, galat.slice(0, 3).join(' | '));
}

// ============================================================ F. PANEL GURU (hanya navigasi)
if (BAGIAN.includes('F')) {
  const ctx = await bukaKonteks(browser, 375, 720, 'light');
  const p = await ctx.newPage();
  const galat = [];
  p.on('pageerror', (e) => galat.push(String(e).slice(0, 200)));
  p.on('console', (m) => {
    if (m.type() === 'error') galat.push(m.text().slice(0, 200));
  });
  await p.goto(`${BASE}/#/guru`, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await p.locator('#konten-utama').waitFor({ timeout: 30000 });
  // loginGuru hanya mengisi formulir bila sudah tampil — tunggu dulu (chunk
  // guru dimuat malas: bisa beberapa ratus ms sebelum formulir login muncul)
  await p.locator('#guru-username').waitFor({ timeout: 30000 }).catch(() => undefined);
  await loginGuru(p);
  galat.length = 0; // galat fase login (jaringan) bukan bug satu tab — lihat audit alur
  const nav = p.getByRole('navigation', { name: 'Bagian panel guru' });
  // di server dev chunk guru + pemeriksaan sesi bisa lebih lama dari jeda bawaan loginGuru
  await nav.first().waitFor({ timeout: 30000 }).catch(() => undefined);
  if ((await nav.count()) === 0) {
    cek('Panel guru: login uji berhasil', false, 'navigasi panel tidak ditemukan');
  } else {
    cek('Panel guru: login uji berhasil', true);
    cek('Panel guru: judul tab mengikuti tab aktif', /Panel Guru — /.test(await p.title()), await p.title());
    await nav.getByRole('button', { name: 'Generate AI', exact: true }).click();
    await p.waitForTimeout(1500);
    const lebar = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    cek('Panel guru: tab Generate AI tidak meluap di 375px (regresi 32px)', lebar.sw <= lebar.cw, `dokumen ${lebar.sw}px / viewport ${lebar.cw}px`);
    for (const tab of ['Latihan', 'Materi', 'Nilai', 'Analisa Butir', 'Statistik', 'Pengaturan']) {
      await nav.getByRole('button', { name: tab, exact: true }).click();
      await p.waitForTimeout(1200);
      const l = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
      cek(`Panel guru: tab ${tab} tidak meluap di 375px`, l.sw <= l.cw, `dokumen ${l.sw}px / viewport ${l.cw}px`);
    }
    cek('Panel guru: 0 console error saat berpindah 7 tab', galat.length === 0, galat.slice(0, 3).join(' | '));
  }
  await p.close();
  await ctx.close();
}

// ============================================================ G. 404 DI LUAR ROUTER (jalur server)
if (BAGIAN.includes('G')) {
  const ctx = await bukaKonteks(browser, 375, 720, 'light');
  const p = await ctx.newPage();
  const r = await p.goto(`${BASE}/halaman-tidak-ada`, { waitUntil: 'domcontentloaded', timeout: 45000 });
  const t = await h1(p);
  cek('404: jalur non-aplikasi (/halaman-tidak-ada) menampilkan halaman 404 bermerek', r.status() === 404 && /tidak ditemukan/i.test(t), `HTTP ${r.status()} "${t}"`);
  await p.close();
  await ctx.close();
}

await browser.close();
const gagal = hasil.filter((h) => !h.ok);
console.log(`\n${hasil.length - gagal.length}/${hasil.length} pemeriksaan lulus`);
process.exit(gagal.length ? 1 : 0);
