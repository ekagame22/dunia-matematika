# STATUS v7.0.1 — Dunia MATEMATIKA (upgrade teknologi UI/UX · layout · riset)

Tanggal: 2026-12-01 · versi: 7.0.1 · permintaan: “upgrade teknologi dalam ui dan ux agar lebih terbaru, canggih dan ringan; upgrade layout; riset secara mendalam framework/bahasa pemrograman terbaik untuk tiap fitur; desain elegan, mewah dan ringan; update ke 7.0.1”

## Ringkasan
- **Dependensi terbaru**: Next.js 16.4.6 · React 19.3.1 · Tailwind CSS 4.3.5 · TypeScript 6.0.3 · ESLint 10.16 · Firebase 13.4.0 (TS 7 ditunda: typescript-eslint belum mendukung).
- **Ringan**: Firebase (±185 KB gzip) & modul login keluar dari jalur muat beranda (impor malas); prefetch presisi — Panduan/Analisa hanya saat kursor/keyboard menunjuk tautan, materi+kuis saat senggang, hasil saat kuis dimulai.
- **Canggih**: perpindahan halaman View Transitions (bawaan peramban), garis progres baca digerakkan guliran, judul fluida clamp().
- **Layout**: header seragam 61px (≥768px), judul halaman 30/36/44px, scrollbar tab tersembunyi (juga Firefox), aman untuk HP berponi.

## Sebelum → sesudah (terukur)
| Metrik | 7.0.0 | 7.0.1 |
| --- | --- | --- |
| Permintaan identitytoolkit di beranda | ada | **tidak ada** (uji asap) |
| Tinggi header beranda @768/1440 | 57px | **61px** (seragam dengan halaman lain) |
| Judul halaman Panduan/Analisa | 30px tetap | **30 / 36 / 44px** (fluida) |
| JS awal (gzip) | ≈414 KB (185 KB Firebase) | **belum diukur ulang** — butuh build produksi baru (lihat “Sisa”) |
| h1 terlihat (ponsel ter-emulasi) | 3,6–3,9 s | belum diukur ulang |

## Verifikasi (server dev 3100)
- tsc 0 · eslint 0 · uji fitur **50/50 pemeriksaan lulus** · uji perilaku v7 **27/27 pemeriksaan lulus** · asap 701 **belum**.
- Audit matriks penuh (375/768/1440/1920 × terang+gelap, panel guru): 112/112 layar terukur (light+dark); kontras gagal 0 run, overflow 0 layar, galat konsol/jaringan 0, teks <12px 0 run.

## Berkas berubah
- `src/lib/firebase.ts`, `src/lib/fb/guru.ts`, `src/lib/fb/guru-nilai.ts` — Firebase & Auth malas.
- `src/lib/prefetch.ts` (baru), `src/shell/AppShell.tsx` — prefetch presisi, ViewTransition, rute awal.
- `src/components/ui/ProgresBaca.tsx` (baru), `src/app/globals.css`, `src/app/layout.tsx` — progres baca, gaya VT, viewportFit.
- `src/screens/Home.tsx`, `Panduan.tsx`, `AnalisaPublik.tsx`, `Guru.tsx`, `src/components/quiz/QuestionNav.tsx`, `src/components/ui/SiteFooter.tsx` — tipe fluida, scrollbar-none, safe-area.
- `package.json` (+lock), `eslint.config.mjs`; sumber versi 5 berkas; `worklog.md`.
- `firestore.rules`, fungsi, API & routing **tidak tersentuh**.

## Artefak
- `UJI-FITUR-v7.0.1.txt`, `UJI-PERILAKU-v7.0.1.txt`, `UJI-ASAP-701.txt`, `AUDIT-v7.0.1.txt`, `PENGUKURAN-v7.0.1.txt`.

## Sisa (jujur)
- Build produksi 7.0.1 + pengukuran “sesudah” (ukur-bundel) + uji ulang di server 3000: **belum dijalankan** pada saat catatan ini ditulis.
- Laporan riset (DOCX) — lihat `RISET-teknologi-v7.0.1.docx` bila ada; data mentah: `.audit-v600/riset/`.
