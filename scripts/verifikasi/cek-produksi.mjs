// ============================================================
// Baca status produksi (read-only): appMeta/bagikan, identitas,
// jumlah resetLog, attempts, versi terpasang.
// ============================================================
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, getDoc, getDocs, collection } from 'firebase/firestore';
import { readFileSync } from 'node:fs';

const cfgSrc = readFileSync(new URL('../../src/lib/firebase-config.ts', import.meta.url), 'utf-8');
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

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

await signInWithEmailAndPassword(auth, GURU_EMAIL, GURU_PASSWORD);
console.log('login ok:', GURU_EMAIL);

const bagikan = await getDoc(doc(db, 'appMeta', 'bagikan'));
console.log('--- appMeta/bagikan ---');
if (bagikan.exists()) {
  const v = bagikan.data();
  console.log('exists:', true, '| updatedAt:', v.updatedAt?.toDate?.().toISOString?.() ?? '-');
  console.log('teks (awal 300 char):');
  console.log(String(v.teks ?? '').slice(0, 300));
} else {
  console.log('exists: FALSE — teks bagikan belum pernah disimpan ke server');
}

const ident = await getDoc(doc(db, 'appMeta', 'identitas'));
console.log('--- appMeta/identitas ---');
if (ident.exists()) console.log(JSON.stringify(ident.data(), null, 2).slice(0, 500));
else console.log('exists: FALSE');

const hidden = await getDoc(doc(db, 'appMeta', 'versiSembunyi'));
console.log('--- appMeta/versiSembunyi ---');
console.log(hidden.exists() ? JSON.stringify(hidden.data()) : 'exists: FALSE');

for (const name of ['resetLog', 'attempts', 'latihan', 'kelasSettings']) {
  const snap = await getDocs(collection(db, name));
  console.log(`count ${name}: ${snap.size}`);
}
