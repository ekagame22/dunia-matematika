# STATUS REDESIGN v6.0.0 — Dunia Matematika

Tanggal: 2026-11-28 · versi: 6.0.0

## Yang sudah dikerjakan
1. **Desain & warna** — palet baru "Sapphire & Ink" (biru safir, tinta navy, aksen emas), gradien tombol utama lulus AA, permukaan ikut mode gelap, bayangan berlapis, sorotan fokus keyboard.
2. **Tipografi & hierarki** — skala 9 ukuran huruf, judul memakai font display, tidak ada teks di bawah 12px, tingkat judul diluruskan (h1 → h2 → h3).
3. **Komponen** — tombol, kolom isian, dialog, pemilih segmen, kartu statistik memakai satu bahasa visual; halaman status (404/error) dan tombol "Kembali ke atas".
4. **Fitur baru** — tombol aksi di hero beranda, pencarian judul materi lintas kelas (muncul otomatis di atas 6 materi), tautan materi yang bisa dibagikan + salin tautan + navigasi materi sebelumnya/berikutnya, ukuran huruf materi A−/A+.
5. **Bug diperbaiki** — judul tab browser tidak pernah berubah; teks tombol utama yang gelap di atas gradien (2,9:1); kursor panah pada tombol; pembulatan ukuran huruf A−/A+; luapan tab "Buat dengan AI" di ponsel; kontras chip Panduan, subjudul halaman kelas, dan navigasi panel guru; target sentuh tombol lihat-sandi.

## Hasil pengujian (dibaca otomatis dari berkas uji)
- Uji fitur di browser (uji-v600-fitur.mjs): 50/50 pemeriksaan lulus
- Audit layar (audit-v600.mjs): akhir-375: 28 layar terukur, kontras gagal 0 run, overflow 0 layar, galat konsol/jaringan 0, teks <12px 0

## Catatan
- Kotak pencarian materi di beranda baru tampil setelah daftar materi mencapai 6 judul (saat ini 3) — logikanya diuji dengan ambang diturunkan sementara, lalu dikembalikan.
- firestore.rules, fungsi, API, dan routing tidak diubah. Pengujian panel guru hanya navigasi (tanpa menyimpan/menghapus data).
