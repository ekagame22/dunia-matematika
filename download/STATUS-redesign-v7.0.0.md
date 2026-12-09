# STATUS REDESIGN v7.0.0 — Dunia MATEMATIKA

Tanggal: 2026-12-01 · versi: 7.0.0 · permintaan: “perbaiki desain error — rombak desain, layout dari seluruh website agar lebih ramah pengguna dan lebih mudah dipahami”

## Cara kerja: ukur dulu, sunting kemudian
12 tangkapan layar dinilai model citra, lalu **tiap klaim diukur di DOM** (`scripts/redesign-v700/ukur-v7.mjs`, lebar 375px & 1440px). Hanya yang terbukti yang diubah.

| Temuan | Terbukti? | Sebelum → sesudah |
| --- | --- | --- |
| Lencana hero beranda pecah 2 baris di ponsel | Ya | 42px (2 baris) → **26px (1 baris)**, lebar 311px dari 328px tersedia |
| Panel “Cara Mengerjakan” menenggelamkan kartu latihan | Ya | 375px: **510px → 80px** (kartu latihan pertama naik 430px); 1440px: 281px → 64px. Tetap bisa dibuka (510px) |
| Kartu latihan/ulangan tanpa ajakan aksi | Ya | panah tipis pucat 20px → **pil “Mulai” 78×36px**; “Belum dibuka”/“Ditutup” untuk kartu yang tak bisa dikerjakan |
| Tab panel guru tersembunyi di ponsel | Ya | 375px: 4 dari 7 tab di luar layar → tab aktif **otomatis digulir masuk** + **gradasi petunjuk** di tepi kanan |
| Tombol panel guru terlalu kecil disentuh | Ya | tombol teks 16–21px → **lantai global 24×24px** (WCAG 2.5.8) |
| Lencana “Kode” hitam pekat menyerupai tombol | Ya (penilaian visual) | **emas** aksen brand, teks putih 4,95:1 |
| “Salin tautan” terpotong di 375px | **Tidak** — teks 76px utuh di dalam tombol 128px | tidak diubah |
| Daftar sub-materi tidak menempel saat menggulir | **Tidak** — `position: sticky`, 260px | tidak diubah |
| Kotak kode latihan meluber keluar kartu | **Tidak** — teks & kotak di dalam batas | tidak diubah |
| Kartu hero berongga / chip tak sama lebar | **Tidak** — isi = tinggi kartu; chip 190/208/195px | tidak diubah |

## Yang diubah (berkas)
- `src/screens/Kelas.tsx` — panel “Cara Mengerjakan” tertutup secara bawaan; pil aksi di kartu latihan & ulangan; lencana Kode emas.
- `src/screens/Home.tsx` — lencana hero satu baris di layar <640px.
- `src/screens/Guru.tsx` — gulir tab aktif + gradasi petunjuk (ref callback + ResizeObserver).
- `src/app/globals.css` — lantai target sentuh 24×24px untuk `main button` dan `[role=button]`.
- Sumber versi: `package.json`, `src/lib/versi-app.ts`, `src/lib/fb/app-settings.ts` (CHANGELOG 3 entri), `public/sw.js`, `public/versi.json`; `worklog.md`.
- `firestore.rules`, fungsi, API & routing **tidak tersentuh**.

## Verifikasi
- tsc 0 error · eslint 0 error · build produksi sukses · 5 sumber versi sinkron (`node scripts/verifikasi/cek-versi.mjs`).
- Uji fitur (`uji-v600-fitur.mjs`, bagian A–H): **50/50 pemeriksaan lulus**.
- Uji perilaku v7 (`uji-v7.mjs`, 27 pemeriksaan di 375px & 1440px): **27/27 pemeriksaan lulus**.
- Audit kontras/overflow/aksesibilitas: **77 layar terukur** — kontras gagal 1 run, overflow 0 layar, galat konsol/jaringan 0. 375px (light+dark): 28 layar terukur, kontras gagal 1 run, overflow 0 layar, galat konsol/jaringan 0, teks <12px 0 run; 768px (light): 14 layar terukur, kontras gagal 0 run, overflow 0 layar, galat konsol/jaringan 0, teks <12px 0 run; 1440px (light+dark): 28 layar terukur, kontras gagal 0 run, overflow 0 layar, galat konsol/jaringan 0, teks <12px 0 run; ulang panel guru 375px (dark): 7 layar terukur, kontras gagal 0 run, overflow 0 layar, galat konsol/jaringan 0, teks <12px 0 run
- Catatan jujur tentang 1 run kontras gagal: semuanya dari label “Ekspor” di tab Nilai panel guru (375px, mode gelap, 4,34:1) pada eksekusi audit paralel yang berat — tombol itu **masih nonaktif** (podoman, data belum selesai dimuat; WCAG mengecualikan kontrol nonaktif). Audit ulang panel guru 375px gelap tanpa beban paralel: 7 layar, 0 gagal; setelah data dimuat tombol aktif dengan warna rgb(219,227,238).

## Artefak
- `UJI-FITUR-v7.0.0.txt`, `UJI-PERILAKU-v7.0.0.txt`, `AUDIT-v7.0.0.txt`, `DESAIN-v7.0.0-pengukuran.txt` (hasil DOM sebelum & sesudah).

## Sisa yang belum dikerjakan (jujur)
- Usulan model citra yang **belum** ditangani karena di luar anggaran sesi ini dan tidak terbukti sebagai kesalahan: kartu stasiun Panduan yang tak sama tinggi & catatan tempel miring, keseimbangan kolom di Analisa, pembedaan kotak konten materi (rumus/contoh/konsep), metadata kartu materi di panel guru, serta layar pengerjaan soal & hasil (tidak disentuh).
- Lantai target sentuh memakai batas minimum 24px; ukuran ideal 44px hanya untuk aksi utama (sudah sejak v6.0).
- Audit diulang pada 375px, 768px, 1440px, ulang panel guru 375px setelah perubahan; lebar lain tidak diulang di sesi ini.
- Belum ada yang di-push (komit lokal di cabang `main`), sesuai kebiasaan rilis sebelumnya.
