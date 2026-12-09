// ============================================================
// DUNIA MATEMATIKA — Seed EMULATOR Firestore untuk uji v4.14
// Mengisi data minimum agar alur siswa penuh (hub kelas → gerbang
// → briefing → kerjakan → kirim → hasil → kerjakan ulang → batas)
// bisa diuji terhadap emulator TANPA menyentuh data produksi.
// Jalankan saat emulator hidup: node scripts/verifikasi/seed-emulator-v414.mjs
// ============================================================
import { initializeApp, deleteApp } from 'firebase/app';
import {
  getFirestore,
  connectFirestoreEmulator,
  doc,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';
import {
  getAuth,
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import { firebaseConfig } from '../../src/lib/firebase-config.ts';

const app = initializeApp({ ...firebaseConfig, projectId: 'duniamatematika-100126' }, 'seed-v414');
const db = getFirestore(app);
try {
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
} catch {
  /* sudah terhubung */
}
const auth = getAuth(app);
connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });

// login sebagai guru (rules menolak tulisan anonim) — buat bila belum ada
try {
  await createUserWithEmailAndPassword(auth, 'guru@duniamatematika.id', 'dian070399');
} catch {
  /* sudah pernah dibuat */
}
await signInWithEmailAndPassword(auth, 'guru@duniamatematika.id', 'dian070399');

/** 5 soal PG ringan — jawaban benar tersebar (A, C, B, D, A) */
const items = [
  { prompt: 'Hasil dari 12 + 15 adalah …', options: ['25', '27', '26', '28'], answerIndex: 1 },
  { prompt: 'Hasil dari 9 × 7 adalah …', options: ['56', '63', '64', '72'], answerIndex: 1 },
  { prompt: 'Nilai dari 45 − 18 adalah …', options: ['23', '26', '27', '37'], answerIndex: 2 },
  { prompt: 'Hasil dari 144 : 12 adalah …', options: ['10', '11', '12', '14'], answerIndex: 2 },
  { prompt: 'Bentuk sederhana dari 3 + 3 × 4 adalah …', options: ['15', '24', '12', '21'], answerIndex: 0 },
];

await setDoc(doc(db, 'appMeta', 'seed'), { seeded: true });
await setDoc(doc(db, 'kkm', '9'), { value: 70, updatedAt: serverTimestamp() });
await setDoc(doc(db, 'materi', 'm-uji-v414'), {
  kelas: 9,
  title: 'Materi Uji v4.14',
  order: 1,
  published: true,
  sections: JSON.stringify([{ judul: 'Ringkas', penjelasan: 'Materi dummy untuk uji alur.', html: '' }]),
  htmlFull: null,
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
});
await setDoc(doc(db, 'latihan', 'uji-kirim-v414'), {
  kelas: 9,
  title: 'Uji Kirim v4.14',
  target: 'umum',
  order: 1,
  published: true,
  kind: 'latihan',
  accessCode: null,
  timeLimit: null,
  openAt: null,
  closeAt: null,
  briefing: null,
  items: JSON.stringify(items),
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
});

console.log('OK: emulator di-seed (appMeta/seed · kkm/9 · materi uji · latihan "Uji Kirim v4.14" 5 soal)');
await deleteApp(app);
