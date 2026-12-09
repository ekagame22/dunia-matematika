# FIREBASE — Panduan Setup DUNIA MATEMATIKA

Web ini sudah terintegrasi penuh dengan **Firebase** milikmu
(`duniamatematika-100126`):

| Bagian | Status |
|---|---|
| **Firestore** (database utama) | ✅ terintegrasi — materi, latihan, nilai siswa, KKM |
| **Firebase Authentication** (login guru) | ✅ aktif — akun `guru` sudah dibuat |
| **Rules Firestore** | ⚠️ **perlu diperiksa — lihat bawah** |
| **Analytics** | ✅ aktif otomatis di browser yang didukung |

Login guru tetap seperti biasa: **username `guru` · password `dian070399`**
(di belakang layar dipetakan ke akun Firebase `guru@duniamatematika.id`).
Ganti password bisa dari panel guru → tab **Akun Guru**.

---

## ⚠️ LANGKAH PALING PENTING: rules harus PERSIS file `firestore.rules`

**Rules baru (lebih ketat) sudah terpasang di file `firestore.rules` —
bila kamu belum menerapkannya sejak 25 Sep 2026, tempel ulang sekali:**

1. Buka <https://console.firebase.google.com/project/duniamatematika-100126/firestore/rules>
2. Hapus seluruh isi editor, lalu **tempel SELURUH isi file `firestore.rules`**
   (ada di folder utama web ini — mulai dari `rules_version = '2';` sampai
   kurung tutup terakhir).
3. Klik **Publish**.
4. Cek: `bun scripts/verify-firebase.mjs` — baris terakhir harus
   **"✅ Semua hijau — Firebase siap dipakai."**
   (atau muat ulang panel guru → banner harus hijau "Firestore tersambung",
   lalu coba buka situs tanpa login — materi terbaru tampil).

Setelah rules benar, semua langsung berfungsi tanpa mengubah kode apa pun.

---

## Yang sudah dikerjakan otomatis

- **Struktur database dibangun otomatis (auto-seed)** — koleksi
  `materi`, `latihan`, `attempts`, `attemptState`, `kkm`,
  `resetLog`, `appMeta` — termasuk materi & statistik lama dari SQLite.
  Idempoten: dijalankan sekali saja lewat marker `appMeta/seed`.
- **Data permanen di cloud** — dulu tersimpan di file SQLite yang bisa
  ter-revert tiap web di-update (dulu ditambal backup JSON otomatis);
  sekarang update/restore web TIDAK menyentuh data sama sekali.
- **Mode darurat otomatis** — bila rules/offline bermasalah: siswa tetap
  belajar dari data cadangan lokal; hasil latihan masuk antrian dan
  terkirim otomatis saat tersambung.

## Verifikasi berkala

- `bun scripts/verify-firebase.mjs` — cek rules, struktur, login guru,
  dan jalur siswa (anonim). Hijau semua = siap.
- Banner status Firestore di panel guru (atas konten):
  hijau = cloud aktif · kuning = belum tersambung + tombol
  "Sambungkan ulang".

## Cadangan lama (arsip, tidak dipakai aplikasi)

- `db/custom.db` — SQLite lama (sumber migrasi).
- `db/backups/content-latest.json` — snapshot JSON lama.

## Catatan keamanan

- Web API key Firebase memang boleh publik (standar Firebase) —
  keamanan data dijaga **rules** di atas. (Opsional, lebih rapat lagi:
  Google Cloud Console → Credentials → batasi API key ke domain web
  ini + layanan Identity Toolkit/Firestore.)
- Hanya email `guru@duniamatematika.id` yang boleh menulis —
  akun baru yang mendaftar sendiri tidak mendapat hak tulis.
- Nilai siswa (koleksi `attempts`) hanya bisa dibaca guru.
- Batas pengerjaan (latihan 2×/ulangan 1×) ditegakkan lewat penghitung
  `attemptState` + rules anti-rollback: hitungan tidak bisa dikurangi
  siswa, identitas penghitung (latihan/nama/kelas) tidak bisa ditukar.
- Rules baru juga memvalidasi bentuk data kiriman siswa: field
  terpatok, `correct` tidak boleh melebihi `total`, nilai 0–100,
  jumlah soal 1–25, ukuran teks dibatasi — mencegah kiriman
  sampah/manipulasi bentuk data.
- **Log reset** (`resetLog`): setiap atur-ulang kesempatan DAN setiap
  penghapusan satu nilai tercatat — siapa siswanya, kelas, di
  latihan/ulangan mana, kapan, dan akun guru yang melakukannya.

---

## PEMBARUAN RULES v2.4.0 (WAJIB — fitur baru tidak akan berfungsi tanpa ini)

Versi aplikasi **2.4.0** menambahkan 2 koleksi baru + 1 field baru. Rules di
Firebase Console **harus ditempel ulang** dengan isi terbaru `firestore.rules`:

1. Firebase Console → Firestore Database → **Rules**
2. Hapus seluruh isi → tempel **seluruh isi file `firestore.rules`** (proyek) → **Publish**

Perubahan pada rules:

| Koleksi | Perubahan | Dipakai untuk |
|---|---|---|
| `kelasSettings` | **ARSI P (v4)** — fitur "kelas & jumlah siswa" dihapus sejak v3.11; web TIDAK memakai koleksi ini lagi — **aman dihapus dari Firestore** untuk merapikan penyimpanan | (tidak dipakai) |
| `dokumenGuru` | **ARSI P (v4)** — fitur Dokumen sudah lama dihapus dan koleksi ini keluar dari daftar backup; bila masih ada di Firestore, **aman dihapus** | (tidak dipakai) |
| `attemptState` | field `chances` ditambah guru (siswa TETAP tidak boleh mengubahnya) | Fitur "Beri Kesempatan Ulang" — batas pengerjaan naik tanpa hapus riwayat |

Catatan (v2.5.0): tanda tangan guru kini tersimpan di `appMeta/identitas`
(field `ttdImage`) — rules `appMeta` yang sudah berjalan cukup, **tanpa
pembaruan rules tambahan**.

Tanpa update rules: tab **Pengaturan → Kelas** akan gagal menyimpan (muncul
pesan error), dan "Beri Kesempatan Ulang" tidak membuka gerbang siswa.
Semua fitur lama tetap aman.

## Pembersihan data kunjungan lama (v3.2 — sekali saja)

Pelacakan kunjungan (koleksi `visits`) DIHAPUS dari aplikasi sejak v3.2 —
web tidak lagi mencatat perangkat yang mengakses. Setelah rules baru
dipublikasikan, jalankan sekali untuk menghapus sisa data lama:

```bash
bun scripts/hapus-visits-firestore.mjs   # hapus dokumen visits di Firestore
python3 scripts/hapus-visits-sqlite.py   # bersihkan tabel kunjungan lokal (jika ada)
```

Rules baru mengizinkan guru membaca/menghapus koleksi `visits` (pembersihan)
namun MENOLAK pembuatan baru — pelacakan tidak akan jalan lagi.

## Backup berkala

- **Manual (panel guru):** Pengaturan → Backup & Restore → "Backup Sekarang"
  (mengunduh JSON seluruh data — nilai siswa ikut tersimpan).
- **Skrip (terminal):** `bun scripts/backup-firestore.mjs nama-backup`
  — file tersimpan di `db/backups/`.
