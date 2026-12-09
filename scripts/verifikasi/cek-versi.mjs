#!/usr/bin/env node
// ============================================================
// DUNIA MATEMATIKA — Cek sinkron versi di 5 tempat (R-12):
//   1. package.json                       "version"
//   2. src/lib/versi-app.ts               APP_VERSION (sumber utama)
//   3. src/lib/fb/app-settings.ts         re-export dari versi-app
//   4. public/sw.js                       const VERSI
//   5. public/versi.json                  { "versi": ... } — dipakai
//      tawaran "Muat Ulang" di AppShell (tab/PWA lama tahu ada
//      versi baru; selalu diambil dari jaringan, tak pernah di-cache)
// Dipasang sebagai prebuild — build GAGAL bila semuanya melenceng,
// sehingga rilis tidak mungkin lupa menaikkan versi (SW lama =
// shell & ikon versi lama terkunci di cache pengguna; versi.json
// lama = tawaran pembaruan tak pernah muncul).
// Jalankan manual: node scripts/verifikasi/cek-versi.mjs
// ============================================================
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
const vPkg = String(pkg.version);

const versiApp = readFileSync(new URL('../../src/lib/versi-app.ts', import.meta.url), 'utf8');
const mApp = versiApp.match(/APP_VERSION\s*=\s*'([^']+)'/);
const vApp = mApp ? mApp[1] : null;

// app-settings wajib RE-EXPORT dari versi-app (bukan mendefinisikan
// sendiri) supaya hanya ada satu tempat kebenaran.
const settings = readFileSync(new URL('../../src/lib/fb/app-settings.ts', import.meta.url), 'utf8');
const reEkspor = /import\s*\{[^}]*APP_VERSION[^}]*\}\s*from\s*'[^']*versi-app'[\s\S]*export\s*\{\s*APP_VERSION\s*\}/.test(settings);

const sw = readFileSync(new URL('../../public/sw.js', import.meta.url), 'utf8');
const mSw = sw.match(/const VERSI = 'v([^']+)'/);
const vSw = mSw ? mSw[1] : null;

let vJson = null;
try {
  vJson = String(JSON.parse(readFileSync(new URL('../../public/versi.json', import.meta.url), 'utf8')).versi);
} catch {
  vJson = null;
}

const hasil = [
  ['package.json', vPkg],
  ['src/lib/versi-app.ts (APP_VERSION)', vApp],
  ['src/lib/fb/app-settings.ts (re-export versi-app)', reEkspor ? vApp : '(BUKAN re-export!)'],
  ['public/sw.js (VERSI)', vSw],
  ['public/versi.json (versi)', vJson],
];

console.log('── Cek sinkron versi ──');
for (const [nama, v] of hasil) console.log(`  ${nama.padEnd(44)} ${v ?? '(tidak ditemukan!)'}`);

if (!vApp || !vSw || !vJson || !reEkspor || vPkg !== vApp || vPkg !== vSw || vPkg !== vJson) {
  console.error(`\nGAGAL: versi tidak sinkron (${vPkg} / ${vApp} / ${vSw} / ${vJson}${reEkspor ? '' : ' / app-settings bukan re-export'}).`);
  console.error('Naikkan SEMUA nilai ke versi yang sama sebelum build.');
  process.exit(1);
}
console.log(`\nOK: semua bertanda versi ${vPkg}.`);
