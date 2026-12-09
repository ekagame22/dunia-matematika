<div align="center">

<img src="public/og-image.png" alt="Dunia Matematika — Belajar Matematika SMP Kelas 7, 8, 9" width="860"/>

# 🧮 Dunia Matematika

**Platform belajar matematika interaktif untuk siswa SMP kelas 7–9 — lengkap dengan Panel Guru.**

Materi ringkas, latihan & ulangan dengan pembahasan otomatis, nilai terkumpul,
analisa butir soal, sampai ekspor rapor Excel & PDF — semuanya dalam satu PWA ringan.

<p>
<a href="https://dunia-matematika-fqmt.zai-ai.site"><b>🌐 Buka situs live →</b></a>&nbsp;&nbsp;·&nbsp;&nbsp;
<a href="#-mulai-cepat">Jalankan lokal</a>&nbsp;&nbsp;·&nbsp;&nbsp;
<a href="#-panel-guru">Panel Guru</a>&nbsp;&nbsp;·&nbsp;&nbsp;
<a href="#-struktur-proyek">Struktur</a>
</p>

[![versi](https://img.shields.io/badge/versi-7.2.0-1976d2?style=flat-square)](public/versi.json)
[![Next.js](https://img.shields.io/badge/Next.js-16.4-black?style=flat-square&logo=nextdotjs)](package.json)
[![React](https://img.shields.io/badge/React-19.3-61dafb?style=flat-square&logo=react)](package.json)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178c6?style=flat-square&logo=typescript)](package.json)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4.3-38bdf8?style=flat-square&logo=tailwindcss)](package.json)
[![Firebase](https://img.shields.io/badge/Firebase-13.4-ffa000?style=flat-square&logo=firebase)](package.json)
[![PWA](https://img.shields.io/badge/PWA-siap--instal-a144ff?style=flat-square&logo=pwa)](public/manifest.webmanifest)
[![uji fitur](https://img.shields.io/badge/uji%20fitur-50%2F50%20lulus-brightgreen?style=flat-square)](download/UJI-FITUR-v7.2.0.txt)
[![audit layar](https://img.shields.io/badge/audit%20layar-56%2F56%20bersih-brightgreen?style=flat-square)](download/UJI-FITUR-v7.2.0.txt)

</div>

---

## ✨ Untuk Siswa

| | |
|---|---|
| 📚 **Materi per kelas** | Rangkaian materi kelas 7, 8, 9 — ringkas, terbaca bertahap, dengan contoh & gambar kontekstual |
| ✏️ **Latihan & ulangan** | Kerjakan gaya ujian: jawab semua bebas, ubah kapan pun, kirim sekali — nilai & pembahasan langsung muncul (kunci jawaban tidak dibocorkan) |
| 🏆 **Hasil & prestasi** | Nilai, akurasi, streak, predikat — plus confetti meriah saat lulus |
| 🌗 **Mode gelap** | Otomatis mengikuti sistem, tersimpan per perangkat |
| 📳 **PWA** | Bisa di-*install* ke beranda layar utama seperti aplikasi native |

## 👩‍🏫 Panel Guru

| | |
|---|---|
| 🔐 **Login khusus guru** | Akses terpisah dari siswa, tanpa mengganggu ruang belajar |
| 📊 **Monitoring real-time** | Aktivitas & progres kelas terlihat langsung dari Firestore |
| 📝 **Nilai otomatis** | Nilai latihan/ulangan terkumpul sendiri, siap diekspor ke **Excel** dan **PDF** |
| 🧪 **Analisa butir soal** | Impor hasil ujian (template XLSX), hitung indeks kesulitan & diskriminasi, ekspor laporan |
| 🤖 **Generate AI** | Buat materi & paket soal selaras isi materi — pengecoh dari miskonsepsi nyata, terverifikasi hitungan ganda (butuh kredensial `z-ai-web-dev-sdk` — opsional) |
| 🔗 **Bagikan latihan** | Tautan materi siap-sebar lengkap dengan **QR code** |

---

## 📸 Tampilan

Semua tangkapan diambil dari [situs live](https://dunia-matematika-fqmt.zai-ai.site) (v7.2.0).

| Beranda | Hub kelas | Panel Guru |
|:---:|:---:|:---:|
| ![Beranda](docs/tangkapan/beranda.png) | ![Kelas 7](docs/tangkapan/kelas-7.png) | ![Login Guru](docs/tangkapan/panel-guru.png) |

**Layar hasil ujian (baru v7.2.0)** — nilai + ringkasan + pembahasan kartu per soal (tanpa membocorkan kunci jawaban):

![Layar hasil](docs/tangkapan/hasil-v720.png)

Desain "Sapphire & Ink": palet sapphire/emas, latar seni geometri **berbeda tiap halaman** (prisma, sinus bersilang, jaring heksagon, medali) — menutup seluruh layar di semua halaman, SVG inline 1,5–3 KB, digambar sekali di layer GPU, nol repaint saat menggulir.

---

## 🛠 Teknologi

| Lapisan | Pilihan |
|---|---|
| Framework | Next.js 16 (App Router, output `standalone`, Turbopack) |
| UI | React 19.3 · Tailwind CSS 4 · Radix UI · Phosphor Icons · View Transitions |
| Bahasa | TypeScript (ketat, `tsc --noEmit` bersih) |
| Data | Firebase Firestore (client SDK v13, *lazy-load*) |
| Ekspor | SheetJS-style XLSX + PDF (pustaka murni, tanpa binari) |
| Kualitas | ESLint bersih · 50 uji fitur · 27 uji perilaku · 26 uji ASAP · audit 56 layar (kontras WCAG, overflow, galat konsol) |
| PWA | Service worker + manifest, versi tersinkron di 5 sumber |

## 🚀 Mulai Cepat

```bash
npm install          # atau: bun install
npm run dev          # server dev → http://localhost:3000

npm run build        # build produksi (standalone) — prebuild otomatis cek versi 5 sumber
npm run start        # server produksi → http://localhost:3000
```

Perintah pendukung:

```bash
npm run lint                       # ESLint
npm run db:push                    # migrasi Prisma → SQLite lokal
npm run fb:verify                  # verifikasi koneksi & struktur Firestore
node scripts/verifikasi/cek-versi.mjs   # sinkron versi 5 sumber (package.json, versi-app, CHANGELOG, sw.js, versi.json)
```

> **`.env`** — hanya berisi `DATABASE_URL` (opsional; dipakai skrip basisdata lokal). Runtime aplikasi murni Firebase, jadi situs tetap jalan tanpa `.env`. Jangan pernah commit `.env`.

## 📁 Struktur Proyek

```
src/
├── app/               # App Router: layout, globals.css, API route (/api/guru/generate)
├── shell/AppShell.tsx # router SPA ber-hash (#/kelas/7, #/guru, #/analisa, #/panduan …)
├── screens/          # 12 layar: Home, Kelas, Quiz, Result, Panduan, AnalisaPublik,
│   │                 # CustomMateri, TidakDitemukan + 7 layar Panel Guru
│   └── guru/          # Nilai, Monitoring, Analisa, Latihan, Materi, Generate, Pengaturan
├── components/        # ui/ (button, dialog, SeniPrisma …), quiz/, materi/, analisa/, guru/
└── lib/               # firebase, quiz engine, analisa butir, ekspor xlsx/pdf, qr, prefetch
public/                # PWA (manifest, sw.js, versi.json), logo, gambar materi
scripts/               # uji & otomatisasi: verifikasi/ · basisdata/ · e2e/ · aset/ · tema/
db/                    # SQLite lokal + backup Firestore (JSON)
download/              # catatan uji per versi (UJI-FITUR, AUDIT, PENGUKURAN …)
```

## 🌍 Deployment

Situs live saat ini: **https://dunia-matematika-fqmt.zai-ai.site** — Next.js standalone di cloud (Node 24, port 3000, health check 200, 1.528 file, 23 MB terkompresi).

Paket siap-pakai untuk server Linux mana pun: `download/dunia-matematika-stage.tgz` → ekstrak, `bash start.sh`, selesai. Panduan lengkap: [download/PANDUAN-DEPLOY.md](download/PANDUAN-DEPLOY.md).

Setup Firebase (wajib agar data tersimpan ke proyek Anda sendiri): [FIREBASE-SETUP.md](FIREBASE-SETUP.md).

## 📜 Riwayat & Verifikasi

- [worklog.md](worklog.md) — catatan pengembangan lengkap Task 1 → 30 (permainan awal → platform penuh)
- Rilis terbaru: **v7.2.0** — layar hasil dirawat (layout baru + pembahasan kartu per soal), KKM sekolah satu angka untuk semua kelas, latar seni SVG layar penuh seragam, titik progres netral saat ujian, pratinjau PDF diperbaiki, alur analisa butir langsung ke layar kerja
- Arsip uji per versi ada di `download/` (fitur, perilaku, audit kontras, pengukuran bundel)

<div align="center">

**Dibuat dengan 🧠 + ❤️ untuk guru & siswa matematika Indonesia.**

</div>
