// Cek isi emulator: attempts + attemptState + resetLog (pasca E2E)
import { initializeApp, deleteApp } from 'firebase/app';
import { getFirestore, connectFirestoreEmulator, collection, getDocs } from 'firebase/firestore';
import { getAuth, connectAuthEmulator, signInWithEmailAndPassword } from 'firebase/auth';
import { firebaseConfig } from '../../src/lib/firebase-config.ts';

const app = initializeApp({ ...firebaseConfig, projectId: 'duniamatematika-100126' }, 'cek');
const db = getFirestore(app);
try { connectFirestoreEmulator(db, '127.0.0.1', 8080); } catch { /* sudah */ }
const auth = getAuth(app);
connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
await signInWithEmailAndPassword(auth, 'guru@duniamatematika.id', 'dian070399');

const attempts = await getDocs(collection(db, 'attempts'));
console.log('attempts:', attempts.size);
for (const d of attempts.docs) {
  const v = d.data();
  console.log('  -', v.studentName, v.studentKelas, 'score', v.score, `${v.correct}/${v.total}`, 'keys:', Object.keys(v).join(','));
}
const states = await getDocs(collection(db, 'attemptState'));
console.log('attemptState:', states.size);
for (const d of states.docs) {
  const v = d.data();
  console.log('  -', d.id, 'count', v.count, 'best', Math.round(v.best ?? -1));
}
const logs = await getDocs(collection(db, 'resetLog'));
console.log('resetLog:', logs.size);
for (const d of logs.docs) {
  const v = d.data();
  console.log('  -', JSON.stringify({ ...v, resetAt: String(v.resetAt?.toDate?.() ?? v.resetAt) }));
}
await deleteApp(app).catch(() => undefined);
