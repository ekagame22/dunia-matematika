// ============================================================
// Tanam 1 latihan uji di EMULATOR (jalankan saat emulator aktif)
// Dipakai untuk E2E: alur siswa → attempt → log reset.
// ============================================================
import { initializeApp, deleteApp } from 'firebase/app';
import { getFirestore, connectFirestoreEmulator, doc, setDoc, Timestamp } from 'firebase/firestore';
import {
  getAuth, connectAuthEmulator, signInWithEmailAndPassword,
} from 'firebase/auth';
import { firebaseConfig } from '../../src/lib/firebase-config.ts';

const app = initializeApp({ ...firebaseConfig, projectId: 'duniamatematika-100126' }, 'seed-test');
const db = getFirestore(app);
try { connectFirestoreEmulator(db, '127.0.0.1', 8080); } catch { /* sudah */ }
const auth = getAuth(app);
connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });

await signInWithEmailAndPassword(auth, 'guru@duniamatematika.id', 'dian070399');

const items = [
  { prompt: 'Hasil dari 12 + (-7) adalah …', options: ['5', '-5', '19', '-19'], answerIndex: 0, steps: ['12 + (-7) = 12 - 7 = 5'] },
  { prompt: 'Hasil dari (-9) × 4 adalah …', options: ['-36', '36', '-13', '13'], answerIndex: 0, steps: ['(-9) × 4 = -36'] },
];

await setDoc(doc(db, 'latihan', 'lat-uji-e2e'), {
  kelas: 7,
  title: 'Latihan Uji E2E Bilangan Bulat',
  target: 'umum',
  order: 0,
  published: true,
  difficulty: 'sedang',
  kind: 'latihan',
  accessCode: 'E2E1',
  timeLimit: 10,
  openAt: null,
  closeAt: null,
  briefing: null,
  items: JSON.stringify(items),
  createdAt: Timestamp.now(),
  updatedAt: Timestamp.now(),
});

console.log('OK — latihan uji ditanam (id: lat-uji-e2e, kode: E2E1)');
await deleteApp(app).catch(() => undefined);
