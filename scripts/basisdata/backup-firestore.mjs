// ============================================================
// DUNIA MATEMATIKA — Backup penuh Firestore → JSON
// Jalankan: bun scripts/backup-firestore.mjs [nama-file-tanpa-ekstensi]
//
// Masuk sebagai guru (rules mengizinkan guru membaca semua koleksi),
// lalu menyalin SELURUH koleksi ke satu file JSON (backup aman,
// non-destruktif — hanya BACA, tidak pernah menulis ke Firestore).
// ============================================================
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, collection, getDocs, connectFirestoreEmulator } from 'firebase/firestore';
import { readFileSync, writeFileSync, mkdirSync, statSync } from 'node:fs';

const cfgSrc = readFileSync(new URL('../src/lib/firebase-config.ts', import.meta.url), 'utf-8');
const pick = (key) => {
  const m = cfgSrc.match(new RegExp(`${key}\\s*[:=]\\s*'([^']+)'`));
  return m ? m[1] : '';
};
const firebaseConfig = { apiKey: pick('apiKey'), authDomain: pick('authDomain'), projectId: pick('projectId') };
const GURU_EMAIL = pick('GURU_EMAIL');
const GURU_PASSWORD = 'dian070399';

// v4: hanya koleksi yang DIPAKAI web — visits (v3.2), kelasSettings
// (v3.11), dokumenGuru (v4) sudah dihapus fiturnya.
const KOLEKSI = ['materi', 'latihan', 'attempts', 'attemptState', 'kkm', 'resetLog', 'appMeta'];

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
if (process.env.FIRESTORE_EMULATOR_HOST) {
  try { connectFirestoreEmulator(db, '127.0.0.1', 8080); } catch {}
}

// masuk sebagai guru — rules mengizinkan guru membaca SEMUA koleksi
await signInWithEmailAndPassword(auth, GURU_EMAIL, GURU_PASSWORD);

const stripTs = (v) => (v && typeof v === 'object' && typeof v.toMillis === 'function' ? v.toMillis() : v);
const plain = (v) => {
  if (Array.isArray(v)) return v.map(plain);
  if (v && typeof v === 'object') {
    if (typeof v.toMillis === 'function') return { __ts: v.toMillis() };
    const out = {};
    for (const [k, val] of Object.entries(v)) out[k] = plain(val);
    return out;
  }
  return v;
};

const out = {};
const stats = [];
for (const name of KOLEKSI) {
  try {
    const snap = await getDocs(collection(db, name));
    const rows = [];
    snap.forEach((d) => rows.push({ __id: d.id, ...plain(d.data()) }));
    out[name] = rows;
    stats.push(`${name}: ${rows.length}`);
  } catch (e) {
    out[name] = { __error: e.code || String(e) };
    stats.push(`${name}: ERROR ${e.code || e.message}`);
  }
}

mkdirSync(new URL('../db/backups/', import.meta.url), { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const file = `db/backups/${process.argv[2] || 'firestore-' + stamp}.json`;
const abs = new URL('../' + file, import.meta.url).pathname;
writeFileSync(abs, JSON.stringify({ createdAt: new Date().toISOString(), collections: out }, null, 2));

console.log('=== BACKUP FIRESTORE BERHASIL ===');
console.log(stats.join(' · '));
console.log('File:', abs, `(${(statSync(abs).size / 1024).toFixed(1)} KB)`);
process.exit(0);
