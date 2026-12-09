# PROMPT LENGKAP — MEMBANGUN "DUNIA MATEMATIKA"

> Prompt ini ditulis untuk AI coding assistant / developer untuk membangun ulang
> aplikasi web DUNIA MATEMATIKA dari nol, mencakup 4 sisi: DESAIN, FUNGSI, FITUR, TEKNOLOGI.
> Salin seluruh isi di bawah garis sebagai satu prompt utuh.

---

Bangun aplikasi web edukasi bernama **DUNIA MATEMATIKA** (tagline: *"Belajar, Berlatih, Berprestasi!"*) — platform belajar + latihan + ulangan matematika untuk siswa & guru SMP Indonesia (Kelas 7, 8, 9). Aplikasi berbahasa Indonesia penuh, ringan, bisa dipasang di layar utama HP (PWA), tanpa registrasi untuk siswa, dan memiliki panel khusus guru. Target: sekolah Indonesia dengan internet terbatas — performa dan ketahanan offline adalah kebutuhan kelas satu.

## 1. DESAIN

### 1.1 Identitas visual
- Palet **"Biru Material"** (4 jangkar): `#E3F2FD` (50, es) · `#90CAF9` (200, langit) · `#2196F3` (500, biru utama) · `#0D47A1` (800, navy). Kontras teks putih ≥ 4.6:1 pada 600+.
- Aksen **emas** `#FFC000` (skala amber 50–950) hanya untuk semantik: tingkat kesulitan sedang, topik pangkat, highlight prestasi.
- Netral abu tinta (skala slate) untuk teks & permukaan; **emas TIDAK pernah berkilau/animasi** — emas polos datar.
- Latar mode terang: `--color-page: #f6fafd`, surface putih, inset `#edf4fb` (putih kebiruan segar & ringan).
- Dark mode penuh (toggle tema di navbar, tersimpan preferensi).
- Radius dasar `0.75rem`. Ikon: **Phosphor Icons** (import per-ikon untuk tree-shaking).

### 1.2 Trik palet monokrom
Seluruh kode komponen memakai kelas Tailwind `emerald-*` / `amber-*` / `slate-*`, TAPI skala warna tersebut **DITIMPA** di `@theme` globals.css menjadi biru material / emas / netral. Ganti palet seluruh aplikasi sekali jalan tanpa menyentuh ratusan file.

### 1.3 Bahasa warna nilai (konsisten di semua UI)
- 0–40 = **merah**, 41–70 = **oren**, 71–90 = **hijau**, 90–100 = **emas polos** (tanpa shimmer/kilau).
- Dipakai di: kartu hasil siswa (angka + bar nilai), grafik distribusi dashboard guru, tabel monitoring.

### 1.4 Sistem gerak "selevel Apple" (WAJIB — ini identitas produk)
Semua animasi hanya properti GPU (transform / opacity / filter), didefinisikan sebagai token CSS:
- `--ease-apple: cubic-bezier(0.32,0.72,0,1)` — interaksi (tekan tombol, indikator tab, lipat panel)
- `--ease-out-apple: cubic-bezier(0.16,1,0.3,1)` — kemunculan konten (geser masuk lalu meluncur tenang)
- `--ease-in-apple: cubic-bezier(0.4,0,1,1)` — keluar (mempercepat)
- `--ease-spring: cubic-bezier(0.34,1.28,0.5,1)` — pegas lembut, overshoot sangat kecil
- Durasi: masuk konten 280ms · keluar 190ms · transisi layar 380ms (`--dur-screen`)
- **Transisi layar** `.anim-screen` (fade + naik 10px + blur 6px → jernih) di-REmount tiap pindah layar — satu bahasa gerak seragam untuk semua navigasi.
- **Beranda**: hero koreografi bertingkat stagger (badge → judul → sub → chip, jeda 55ms per langkah, maks 8 langkah); coretan SVG bawah judul MENGGAMBAR SENDIRI (`stroke-dashoffset 230→0`, delay 340ms); latar aurora 2 lapis "bernapas" drift 26s/32s arah berlawanan; simbol matematika melayang tempo 8.5/10.5/12.5s; daftar materi gaya editorial bernomor mono `01·02·03`.
- **Navbar kaca** `.glass-nav`: `backdrop-filter: blur(18px) saturate(1.7)` + garis rambut biru + inset kilau. PENTING bug minifier: simpan nilai filter di CSS var `--glass-bf` lalu pakai `backdrop-filter: var(--glass-bf)` untuk kedua prefix — aman dari dedup minifier.
- **Tombol** `.btn-shine`: sapuan kilau diagonal saat hover saja (mati di HP).
- **Momen hasil**: nilai BERHITUNG NAIK (rAF, ease-out-cubic, 900ms) dari 0, angka & bar berubah warna per tingkat, bar terisi mengikuti hitungan (role="progressbar"), panel muncul `.anim-pop-spring`, confetti SEKALI saat status TUNTAS.
- Dialog: masuk fade+zoom-95+slide-up 280ms ease-out-apple; keluar fade+zoom-95+slide-down 190ms ease-in-apple.
- Kartu: hover-lift + border berwarna saat aktif; kartu selesai/tertutup tetap datar `cursor-not-allowed`.
- `prefers-reduced-motion`: SEMUA kelas gerak dimatikan (delay 0, filter none, animasi display none) — aksesibilitas wajib.
- `html { scroll-behavior: smooth }`.
- Header panel guru **pintar hide-on-scroll**: turun >8px & y>160 → sembunyikan (translate -100%, 300ms); naik >8px → muncul; nav tab ikut naik ke top-0.

### 1.5 Responsif
- Mobile-first; uji wajib lebar 390px **tanpa overflow horizontal** (scrollWidth == 390).
- Tabel data guru → **kartu bertumpuk** < 640px (tanpa gulir horizontal): kepala kartu ketuk-untuk-buka, chip jenis, grid statistik, bar persen, rincian terlipat.
- Tipografi data: 12.5–15px di tabel/kartu data (bukan 12px), sel lega `py-3`.

## 2. FUNGSI (alur pengguna)

### 2.1 Siswa (tanpa akun)
1. **Beranda**: pilih kelas (7/8/9) → hub kelas.
2. **Hub kelas**: kartu MATERI (baca pelajaran) + kartu LATIHAN/ULANGAN (kerjakan soal). Kartu terkunci bila sudah mencapai batas maksimal pengerjaan atau jadwal belum buka/sudah tutup.
3. **Gerbang pengerjaan** (ala Google Form): masukkan **kode akses 4 karakter** (huruf besar otomatis) bila guru memasang kode; tampil info jumlah soal, batas pengerjaan, timer, KKM. Saat mengetik kode, field **kode kelas terkunci** (tidak bisa diubah saat cek latihan).
4. **Pengerjaan**: soal pilihan ganda, navigasi antar soal, tandai soal, auto-save progres (suspend/resume). Timer bila diatur (menit). Maksimal pengerjaan: latihan 2x, ulangan 1x (dapat diatur guru).
5. **Hasil**: nilai besar hitung naik + bar berwarna tingkat + rincian benar/salah + pembahasan. Status TUNTAS bila ≥ KKM.
6. **Riwayat** nilai pribadi per latihan.

### 2.2 Guru (login Firebase Auth email+password)
Akses via tombol Login di navbar → panel guru dengan tab:
- **Dashboard**: statistik ringkas (siswa mengerjakan, pengerjaan, tuntas), grafik bar "Pengerjaan 7 Hari Terakhir", grafik distribusi nilai 4 tingkat warna (merah/oren/hijau/emas), Ringkasan per Kelas (tabel desktop / kartu HP).
- **Materi**: kelola materi pelajaran per kelas + **generate draf via AI**.
- **Latihan & Ulangan**: buat dari bank soal (18 topik × 36 soal = 648 soal) atau **generate via AI**, atur kode akses, maks pengerjaan, timer, jadwal buka/tutup, KKM per kelas (default 70).
- **Bagikan**: generate pesan WhatsApp siap kirim (template teks ber-placeholder `{jenis}{judul}{kelas}{soal}{maks}{kode}{tautan}` — `{maks}` hanya "2x", `{kode}` hanya 4 karakter polos; baris dengan placeholder kosong dibuang otomatis) + **QR code**.
- **Monitoring**: siapa sudah/belum mengerjakan per rombel, status tuntas, analisis butir soal.
- **Nilai**: rekap nilai + **export Excel (xlsx)** per latihan.
- **Pengaturan**: info website + **riwayat versi/changelog**, teks bagikan kustom, backup/restore JSON, kunci latihan (buka tutup manual).
- **Generate AI 2 tahap**: POST job → polling status; pipeline: AI menulis draf → AI kedua **memverifikasi hitungan matematika** → guru meninjau/mengedit → simpan. Guru WAJIB login (idToken Firebase diverifikasi server).

### 2.3 Panduan
Halaman panduan penggunaan untuk siswa & guru (cara pakai, alur, FAQ).

## 3. FITUR (daftar wajib)

1. **PWA penuh**: manifest (name "Dunia Matematika — Belajar Matematika SMP", display standalone, theme_color #2196F3, ikon 192/512 + maskable + apple-touch) + **service worker**: navigasi network-first → cache → fallback shell `/`; aset statis `/_next/static` cache-first (nama ber-hash); Firestore/API eksternal jaringan saja; non-GET tak disentuh; cache berversi (`dm-halaman-v{VERSI}`) — SW baru membuang cache lama.
2. **Sinkronisasi Firestore** dengan **antrian offline**: tulisan tertunda disimpan localStorage, dikirim ulang saat online (flush otomatis). Indikator status cloud: "Sudah terhubung ke Firestore dan aman".
3. **Zero-tracking privacy**: TIDAK ada statistik pengunjung/perangkat apa pun.
4. **Keamanan**: Firebase Auth untuk guru (brute-force protection bawaan Google); **firestore.rules** ketat — siswa hanya boleh baca meta latihan & tulis attempt miliknya; koleksi kunci (kkm, kelasSettings) hanya guru; rules menolak create koleksi pelacakan.
5. **Security headers** semua rute: `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `Cross-Origin-Opener-Policy: same-origin`.
6. **AI generation** via z-ai-web-dev-sdk (server-side route /api/guru/generate): draf materi/latihan/sub-materi/contoh soal selektif, dengan verifikasi hitungan oleh AI pemeriksa kedua; zod memvalidasi semua input; jsonrepair untuk AI output.
7. **Export xlsx** nilai (build manual stylesheet XML — pastikan styles.xml valid, karakter `&` `<` di-escape, semua tag tertutup).
8. **Backup/restore**: unduh seluruh koleksi → JSON; restore mode timpa/gabung (nilai & riwayat siswa TIDAK PERNAH ditimpa).
9. **QR code** latihan (dibuat klien, tanpa layanan eksternal).
10. **Changelog in-app** (riwayat versi dengan kategori: fitur baru / perbaikan / dihapus).
11. **Seed data**: contoh konten awal untuk demo (tanpa data pelacakan).
12. **Hash routing** (`#/kelas/7`, `#/guru`, …) — tombol back browser didukung; scroll position dipulihkan.
13. **Sanitize HTML** untuk konten materi (anti-XSS).
14. **Lazy-load** semua screen guru & layar berat (React.lazy).

## 4. TEKNOLOGI & ARSITEKTUR

### 4.1 Stack
- **Next.js 16 (App Router, output: "standalone")** + **React 19** + **TypeScript** (strict untuk file baru)
- **Tailwind CSS 4** (`@theme` inline + override skala warna) + **tw-animate-css**
- **shadcn/ui** ala Radix (dialog, alert-dialog, label, slot) + **class-variance-authority** + **clsx** + **tailwind-merge**
- **@phosphor-icons/react** (optimizePackageImports)
- **firebase ^12** (Auth + Firestore + Analytics opsional)
- **z-ai-web-dev-sdk** (AI generate + verifikasi)
- **zod ^4** (validasi schema server)
- **sharp** (optimasi gambar next/image)
- Build: `next build && cp -r .next/static .next/standalone/.next/ && cp -r public .next/standalone/` → jalankan `node .next/standalone/server.js` (RAM ±145MB, siap <100ms)
- Reverse proxy **Caddy** (:81 → :3000, header Host/X-Forwarded-For/X-Real-IP diteruskan)

### 4.2 Struktur folder
```
src/
  app/            → layout.tsx, page.tsx, globals.css (design system + 10 util animasi)
  app/api/        → route.ts (root) + api/guru/generate/route.ts (SATU-satunya API AI)
  shell/          → AppShell.tsx (router hash + tema + induk seluruh layar)
  screens/        → Home, Kelas, Materi, MateriTopic, LevelSelect, Gameplay,
  │                 QuizGameplay, Result, Panduan, CustomMateri, Guru/
  screens/guru/   → Dashboard, MateriManager, LatihanManager, QuizManager,
  │                 BankSoalManager, GenerateManager, MonitoringManager,
  │                 NilaiManager, DokumenManager, LockManager, PengaturanKelas,
  │                 PengaturanManager, AkunGuru, BankPickerDialog
  components/     → game/ (soal, opsi, HUD, gerbang) · guru/ (CloudStatus,
  │                 ShareLatihan, KelasTabs, ExportNilai) · materi/ · quiz/ · ui/
  lib/            → content/bank (bank soal 648) · content/types (zod) · fb/ (semua
  │                 Firestore: data, queue, backup, guru-*, seed, app-settings,
  │                 kelas-settings) · share-template · qr · export · sanitize-html
```

### 4.3 Firestore (koleksi)
`materi` · `latihan` · `attempts` (pengerjaan siswa) · `attemptState` (suspend/resume) · `kkm` · `resetLog` · `appMeta` — (v4: `kelasSettings` & `dokumenGuru` sudah tidak dipakai dan aman dihapus dari Firestore; `visits` dihapus sejak v3.2)
— **TIDAK ADA koleksi pengunjung/visits** (privacy by design).

### 4.4 Aturan kualitas
- `eslint` 0 error; build 0 warning; tsc bersih untuk file yang diubah.
- Semua tombol ikon-tanpa-teks wajib `aria-label`.
- Progress bar nilai `role="progressbar"`.
- Tidak ada overflow horizontal di 390px.
- Konsol browser: 0 error halaman.
- Konten teks semantik berbahasa Indonesia; komentar kode berbahasa Indonesia menjelaskan "mengapa".
- Aplikasi harus tetap berfungsi (mode lokal) saat Firestore belum dikonfigurasi — data contoh lokal sebagai fallback.

## 5. KRITERIA "SELESAI"
Deploy → buka beranda → ganti tema → masuk kelas 7 → baca materi → kerjakan latihan berkode → lihat hasil hitung-naik berwarna → login guru → dashboard distribusi 4 warna → buat latihan → bagikan (teks WhatsApp + QR) → export nilai xlsx terbuka tanpa error → cabut internet → shell tetap terbuka → sambung kembali → data tersinkron. Semua transisi layar halus 380ms, konsol bersih, HP 390px rapi.
