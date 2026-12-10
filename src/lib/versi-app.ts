// ============================================================
// DUNIA MATEMATIKA — Versi bundel aplikasi (sumber kebenaran)
// DIPISAH dari fb/app-settings.ts: komponen akar (AppShell) perlu
// tahu versinya untuk membandingkan dengan versi server, tetapi
// TIDAK BOLEH menarik modul Firestore + cache + share-template ke
// chunk awal siswa. app-settings mengimpor ulang nilai ini jadi
// riwayat versi di panel guru tetap satu sumber yang sama.
// Sinkron dengan: package.json · public/sw.js · public/versi.json
// (dicek otomatis scripts/verifikasi/cek-versi.mjs saat prebuild —
// build GAGAL bila melenceng).
// ============================================================

export const APP_VERSION = '7.3.0';
