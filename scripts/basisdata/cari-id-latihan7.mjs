// Cari ID latihan "Latihan Operasi Bilangan Bulat" (kelas 7) — READ-ONLY.
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, collection, getDocs } from 'firebase/firestore';
import { readFileSync } from 'node:fs';

const cfgSrc = readFileSync(new URL('../../src/lib/firebase-config.ts', import.meta.url), 'utf8');
const pick = (key) => {
  const m = cfgSrc.match(new RegExp(`${key}\\s*[:=]\\s*'([^']+)'`));
  return m ? m[1] : '';
};
const firebaseConfig = { apiKey: pick('apiKey'), authDomain: pick('authDomain'), projectId: pick('projectId') };
const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
await signInWithEmailAndPassword(getAuth(app), pick('GURU_EMAIL'), 'dian070399');
const snap = await getDocs(collection(getFirestore(app), 'latihan'));
for (const d of snap.docs) {
  if ((d.data().kelas ?? '') === '7') console.log(d.id, '|', d.data().title);
}
