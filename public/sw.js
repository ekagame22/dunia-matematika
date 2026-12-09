// ============================================================
// DUNIA MATEMATIKA — Service Worker (PWA v3.15.0)
// Tujuan: aplikasi BISA DIPASANG di layar utama HP & tetap
// terbuka (shell) saat internet putus sesaat.
//
// Strategi konservatif (aman untuk aplikasi data Firestore):
//   • NAVIGASI (dokumen HTML)  → network-first; gagal → cache,
//     lalu fallback shell '/' (aplikasi menangani status offline
//     sendiri lewat antarmuka cloud-nya — data tetap segar begitu
//     tersambung kembali).
//   • ASET STATIS (chunk _next/static, ikon, gambar, font)
//     → cache-first (nama berkas ber-hash — tak pernah berubah).
//   • KONTEN DATA → SDK Firestore langsung (cache IndexedDB
//     persisten — tahan offline, segar saat online).
//   • URL LAIN (Firestore/guru) → jaringan saja (privasi data guru).
//   • Permintaan non-GET tidak pernah disentuh.
// Cache diberi versi; SW baru membuang cache lama otomatis.
//
// v4.2.0 — SENTUHAN DESAIN: kilau tepi kartu (inset hairline), gradien hidup di CTA, watermark rumus a²+b²=c², sorotan teks biru & scrollbar-gutter stabil.
// v4.1.1 — TAWARAN PEMBARUAN OTOMATIS: halaman membandingkan versi
//   bundelnya dengan public/versi.json (mungkir semua kategori cache
//   SW — selalu lolos ke jaringan); versi beda → kartu "Muat Ulang".
//   Tab lama / PWA terpasang tidak lagi terkunci di bundel basi.
// v4.1.0 — PRATINJAU PDF & ANALISA LANSKAP: dialog pratinjau besar
//   sebelum unduh (analisa butir, rekap nilai, lembar soal); analisa
//   butir dicetak A4 LANDSKAP 12 kolom penuh; sel panjang berbalut
//   multi-baris; keterangan parameter analisa diringkas.
//
// v3.14.0 — DESAIN 2D MODERN: seluruh bayangan dihapus (kartu/
// tombol/pil/dialog kini datar dengan border tegas + gradien
// halus), footer minimalis seragam di semua halaman (strip
// gradien aksen), keterangan parameter analisa kini tampil
// SEBELUM analisa dijalankan (beranda + panel guru), dialog
// ekspor soal diringkas (2 keterangan dihapus), beberapa teks
// panjang dipersingkat.
// v3.13.0 — KEJELASAN HD: font dasar 16px + kerning aktif (teks
//   tajam di semua layar), isi materi 16px tinta gelap + paragraf
//   lapang, judul h2/h3 bertingkat tegas, teks pudar seluruh situs
//   digelapkan (deskripsi seksi, status, catatan kaki, hak cipta),
//   tab kelas non-aktif jelas hidup, badge & sidebar TOC diperkuat,
//   garis tepi kartu lebih tegas.
//
// v3.12.0 — Alat mandiri "Analisa Butir Soal" di beranda (#/analisa,
//   tanpa login — unggah template Excel ATAU input langsung di web,
//   ekspor Excel/PDF; mode input langsung juga hadir di panel guru
//   sebagai sumber ke-3), footer ringkas seragam halaman dalam,
//   riwayat versi dipangkas (3.11.0 ke atas).
//
// v3.11.0 — Ekspor tanpa kop sekolah (semua Excel/PDF), penjelasan
//   analisa naratif otomatis (tampil di web + ikut ekspor), pilihan
//   isi ekspor soal (Soal + Kunci / Hanya Soal), bagian Kelas &
//   Jumlah Siswa dihapus dari Pengaturan, tab Statistik & Analisa
//   kini bernama Statistik.
//
// v3.10.0 — Analisa Butir Soal: sumber web (attempts) + impor Excel
//   (pembaca .xlsx tanpa dependensi di tab guru — hanya dimuat saat
//   tab Analisa Butir dibuka, bobot siswa 0KB).
//
// v3.9.0 — prefetch adaptif layar lazy (di AppShell, bukan SW):
//   chunk materi/panduan/kuis/hasil/guru diunduh saat idle —
//   masuk cache-first SW begitu selesai, navigasi jadi instan.
//
// v3.8.1 — OPTIMALISASI INTERNET LAMBAT: precache dipangkas
//   (hanya manifest + favicon 12KB — ikon besar 548KB kini
//   di-cache SAAT DIPERLUKAN saja: pasang PWA / bookmark iOS),
//   semua ikon besar sudah dikompresi (86% lebih kecil).
// ============================================================

const VERSI = 'v7.2.0';
const CACHE_HALAMAN = `dm-halaman-${VERSI}`;
const CACHE_STATIS = `dm-statis-${VERSI}`;

/** aset inti — DIPANGKAS v3.8.1: hanya ikon tab + manifest (~13KB).
 *  Ikon besar (logo-512, maskable, apple-touch) TIDAK lagi dipaksa
 *  unduh saat pemasangan SW — penghematan besar di kunjungan
 *  pertama dengan internet lambat; ikon tetap di-cache otomatis
 *  begitu benar-benar diminta (pasang PWA / bookmark iOS). */
const ASET_INTI = [
  '/manifest.webmanifest',
  '/logo-64.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_STATIS);
      await cache.addAll(ASET_INTI).catch(() => undefined); // ikin gagal = tidak fatal
      // shell halaman utama — dipakai saat offline
      const cacheHalaman = await caches.open(CACHE_HALAMAN);
      await cacheHalaman.add('/').catch(() => undefined);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // buang cache versi lama
      const kunci = await caches.keys();
      await Promise.all(
        kunci.filter((k) => !k.endsWith(VERSI)).map((k) => caches.delete(k)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return; // POST nilai/dsb — jaringan saja

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // eksternal (Firestore dll.) — jaringan

  // ---- aset statis: cache-first ----
  const statis =
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/images/') ||
    ASET_INTI.includes(url.pathname) ||
    url.pathname.startsWith('/logo');
  if (statis) {
    event.respondWith(
      (async () => {
        const hit = await caches.match(req);
        if (hit) return hit;
        try {
          const res = await fetch(req);
          if (res.ok) {
            const cache = await caches.open(CACHE_STATIS);
            void cache.put(req, res.clone());
          }
          return res;
        } catch {
          return new Response('', { status: 504, statusText: 'Offline' });
        }
      })(),
    );
    return;
  }

  // ---- navigasi (dokumen): network-first → cache → shell ----
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
    event.respondWith(
      (async () => {
        try {
          const res = await fetch(req);
          if (res.ok && url.pathname === '/') {
            const cache = await caches.open(CACHE_HALAMAN);
            void cache.put('/', res.clone());
          }
          return res;
        } catch {
          const hit = await caches.match(req);
          if (hit) return hit;
          const shell = await caches.match('/');
          if (shell) return shell;
          return new Response(
            '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Dunia Matematika</title><p style="font-family:system-ui;padding:2rem;text-align:center">Tidak tersambung ke internet. Sambungkan koneksi lalu buka ulang halaman.</p>',
            { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
          );
        }
      })(),
    );
  }
  // URL lain (JSON dsb.) → biarkan lewat jaringan (default)
});
