// ============================================================
// Bersihkan jejak uji E2E: 2 entri resetLog aksi 'kelas' untuk
// siswa uji (Agung Brilliant Nugraha) — dibuat saat pengujian
// ubah kelas 7C→7B→7C. Data siswa TIDAK diubah.
// ============================================================
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, collection, getDocs, query, where, deleteDoc, doc } from 'firebase/firestore';
import { readFileSync } from 'node:fs';

const cfgSrc = readFileSync(new URL('../src/lib/firebase-config.ts', import.meta.url), 'utf-8');
const pick = (key) => {
  const m = cfgSrc.match(new RegExp(`${key}\\s*[:=]\\s*'([^']+)'`));
  return m ? m[1] : '';
};
const app = initializeApp({ apiKey: pick('apiKey'), authDomain: pick('authDomain'), projectId: pick('projectId') });
const auth = getAuth(app);
const db = getFirestore(app);
await signInWithEmailAndPassword(auth, pick('GURU_EMAIL'), 'dian070399');

const snap = await getDocs(collection(db, 'resetLog'));
const target = snap.docs.filter((d) => d.data().action === 'kelas');
console.log('entri uji ditemukan:', target.length);
for (const d of target) {
  console.log('hapus:', d.id, '—', d.data().keterangan);
  await deleteDoc(doc(db, 'resetLog', d.id));
}
console.log('selesai — log bersih, data siswa utuh');
