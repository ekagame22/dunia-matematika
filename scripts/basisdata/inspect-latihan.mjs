// Inspeksi materi produksi — daftar judul, struktur & tanggal (read-only)
// Jalankan: bun scripts/inspect-materi.mjs
// (pola autentikasi sama dengan verify-firebase.mjs: login guru via Auth)
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, collection, getDocs } from 'firebase/firestore';
import { readFileSync } from 'node:fs';

const cfgSrc = readFileSync(new URL('../src/lib/firebase-config.ts', import.meta.url), 'utf-8');
const pick = (key) => {
  const m = cfgSrc.match(new RegExp(`${key}\\s*[:=]\\s*'([^']+)'`));
  return m ? m[1] : '';
};
const firebaseConfig = {
  apiKey: pick('apiKey'),
  authDomain: pick('authDomain'),
  projectId: pick('projectId'),
};
const GURU_EMAIL = pick('GURU_EMAIL');
const GURU_PASSWORD = 'dian070399';

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);
await signInWithEmailAndPassword(auth, GURU_EMAIL, GURU_PASSWORD);
const db = getFirestore(app);

const snap = await getDocs(collection(db, 'materi'));
const lat = await getDocs(collection(db, 'latihan'));
for (const d of lat.docs) {
  const l = d.data();
  console.log('LATIHAN ID:', d.id, '| title:', l.title, '| kode:', l.accessCode, '| published:', l.published);
}
for (const d of snap.docs) {
  const m = d.data();
  const secs = typeof m.sections === 'string' ? JSON.parse(m.sections || '[]') : m.sections || [];
  console.log('ID:', d.id);
  console.log('Kelas:', m.kelas, '| Judul:', m.title, '| published:', m.published);
  console.log('Sub-materi:', secs.length, '|', secs.map((s) => s.judul).join(' | '));
  console.log('htmlFull len:', (m.htmlFull || '').length);
  for (const s of secs) {
    console.log(`  · [${s.judul}] penjelasan=${(s.penjelasan||'').length} karakter, rumus=${(s.rumus||[]).length}, contoh=${(s.contoh||[]).length}`);
  }
  console.log('updatedAt:', m.updatedAt?.toDate?.()?.toISOString?.() ?? String(m.updatedAt));
  console.log('---');
}
process.exit(0);
