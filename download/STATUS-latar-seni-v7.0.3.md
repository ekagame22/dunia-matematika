# STATUS v7.0.3 — Dunia MATEMATIKA (latar seni per halaman)

Tanggal: 2026-12-08 · versi: 7.0.3 · permintaan: "background SVG di semua bagian website, panel guru juga, beda tiap halaman kalau bisa, jangan sampai mempengaruhi performa — tetap lancar, no lag, no error, background keren dan ornamen keren, cantik"

## Motif khas per halaman (semua SVG inline HD · statis · aria-hidden)

| Halaman | Motif | Filosofi |
| --- | --- | --- |
| **Panel Guru** | Jaring heksagon + node emas | "sel saraf pendidik" — guru menghubungkan pengetahuan |
| **Kuis / Latihan** | Dua gelombang sinus bersilang + sumbu koordinat + titik potong x₁·x₂ | grafik fungsi — inti matematika SMP |
| **Hasil** | Sinar pencapaian + medali segi-enam emas + bintang | perayaan hasil belajar |
| **Materi** | Sudut siku + busur derajat θ + garis bantu konstruksi | buku geometri klasik — tenang untuk membaca |
| **404** | Tiga kubus isometrik + "?" gradien + jalur putus-putus | "tersesat di ruang" |
| Beranda / Kelas / Panduan / Analisa | seni PRISMA v7.0.2 (prisma, serpihan, ornamen) | tetap |

## Bukti performa tidak berubah
- **FPS identik dengan baseline 7.0.2** (diukur headless, sebelum vs sesudah: beranda 43=43, kelas 56=56, lainnya selisih ≤2 = noise).
- **0 long task** > 50ms di semua halaman · **0 permintaan gambar** (semua vektor inline) · HTML hanya bertambah ±2–4 KB.
- Rahasianya kelas `.seni-latar`: motif dipromosikan ke layer GPU sendiri (translateZ(0) + contain:strict) — digambar sekali lalu di-cache; menggulir tidak pernah menggambar ulang.
- Nol animasi berulang; mode gelap otomatis dirapatkan 45% (satu aturan CSS).

## Verifikasi
- tsc 0 · eslint 0 · uji fitur **50/50** · uji perilaku v7 **27/27** · asap **26/26**.
- Peta layout: **0 perubahan tinggi header** vs 7.0.2 (16 halaman) — dekorasi murni latar, tidak menggeser konten.
- Audit matriks 56 layar (375/1440 × terang/gelap): **0 overflow · 0 gagal kontras** (setelah perbaikan tombol disabled gelap 4,32→4,77:1) · 0 error konsol.

## Berkas berubah
- `src/components/ui/SeniPrisma.tsx` (+6 komponen latar) · `src/app/globals.css` (.seni-latar) · `Guru.tsx`, `QuizGameplay.tsx`, `Result.tsx`, `CustomMateri.tsx`, `TidakDitemukan.tsx` · `button.tsx` (kontras disabled gelap) · 5 sumber versi · `worklog.md`.
- `firestore.rules`, fungsi, API & routing **tidak tersentuh**.
