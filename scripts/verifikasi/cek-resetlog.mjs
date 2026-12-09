// cek isi resetLog produksi (read-only)
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, collection, getDocs } from 'firebase/firestore';
import { readFileSync } from 'node:fs';
const cfgSrc = readFileSync(new URL('../src/lib/firebase-config.ts', import.meta.url), 'utf-8');
const pick = (key) => (cfgSrc.match(new RegExp(`${key}\\s*[:=]\\s*'([^']+)'`)) ?? [])[1] ?? '';
const app = initializeApp({ apiKey: pick('apiKey'), authDomain: pick('authDomain'), projectId: pick('projectId') });
const auth = getAuth(app);
const db = getFirestore(app);
await signInWithEmailAndPassword(auth, pick('GURU_EMAIL'), 'dian070399');
const snap = await getDocs(collection(db, 'resetLog'));
for (const d of snap.docs) {
  const v = d.data();
  console.log(d.id, '|', v.action, '|', v.studentName, '|', v.studentKelas, '|', String(v.keterangan ?? v.materi).slice(0, 80));
}
console.log('total:', snap.size);
