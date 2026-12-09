// ============================================================
// DUNIA MATEMATIKA — Konstanta pesan galat cloud (BERSAMA)
// v4: dipisah dari guru-data.ts — app-settings.ts (jalur SISWA)
// tidak lagi menarik seluruh modul guru (yang membawa skema zod)
// hanya demi satu string pesan.
// ============================================================

/** Pesan galat bila guru mencoba menyimpan saat rules belum aktif */
export const CLOUD_OFFLINE_ERROR =
  'Data belum bisa disimpan — Firestore belum tersambung. ' +
  'Ikuti langkah singkat di FIREBASE-SETUP.md (tempel rules di Firebase Console), ' +
  'lalu tekan "Sambungkan ulang" dan simpan kembali.';
