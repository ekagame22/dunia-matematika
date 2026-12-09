// ============================================================
// UJI mekanisme "hapus percobaan = kesempatan terbuka kembali"
// Produksi (Firestore sungguhan). Alur:
// 1. Tanam 2 attempt untuk siswa uji "Zz Uji Slot" pada latihan
//    sungguhan milik Julfarsya + bangun attemptState (count=2)
// 2. (UI guru menghapus 1 attempt — dilakukan lewat browser)
// 3. Skrip ini (mode 'cek') memverifikasi: attempt tersisa 1,
//    attemptState count=1 → siswa bisa mengerjakan 1x lagi
// 4. mode 'bersih': hapus semua jejak siswa uji
// ============================================================
import { initializeApp, deleteApp } from 'firebase/app';
import { getFirestore, collection, getDocs, query, where, doc, setDoc, deleteDoc, writeBatch, serverTimestamp, Timestamp } from 'firebase/firestore';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { firebaseConfig } from '../../src/lib/firebase-config.ts';

const MODE = process.argv[2] ?? 'tanam'; // tanam | cek | bersih
const NAMA = 'zz uji slot';
const KELAS = '7Z';

const app = initializeApp({ ...firebaseConfig, projectId: 'duniamatematika-100126' }, 'uji-slot');
const db = getFirestore(app);
const auth = getAuth(app);
await signInWithEmailAndPassword(auth, 'guru@duniamatematika.id', 'dian070399');

// cari latihan target (punya attempt Julfarsya)
const latihanSnap = await getDocs(collection(db, 'latihan'));
let targetId = '';
for (const d of latihanSnap.docs) {
  const att = await getDocs(query(collection(db, 'attempts'), where('latihanId', '==', d.id)));
  if (att.size > 0) {
    targetId = d.id;
    break;
  }
}
if (!targetId) throw new Error('tidak ada latihan dengan attempt');
console.log('latihan target:', targetId);

const attemptKey = `${NAMA}__${KELAS}`;
const jawaban = JSON.stringify([{ outcome: 'correct', chosen: 'A', correct: 'A', points: 10 }]);

if (MODE === 'tanam') {
  for (let i = 1; i <= 2; i++) {
    await setDoc(doc(db, 'attempts', `uji-slot-${i}`), {
      latihanId: targetId,
      studentName: NAMA,
      studentKelas: KELAS,
      deviceId: 'uji-device-slot',
      score: 50 + i,
      correct: 8,
      total: 15,
      durationMin: 5,
      answers: jawaban,
      finishedAt: Timestamp.now(),
    });
  }
  await setDoc(doc(db, 'attemptState', `${targetId}__n_${attemptKey}`), {
    latihanId: targetId,
    scope: 'name',
    name: NAMA,
    kelas: KELAS,
    count: 2,
    best: 52,
    updatedAt: serverTimestamp(),
  });
  await setDoc(doc(db, 'attemptState', `${targetId}__d_uji-device-slot`), {
    latihanId: targetId,
    scope: 'device',
    count: 2,
    best: 52,
    updatedAt: serverTimestamp(),
  });
  console.log('TANAM OK: 2 attempt + attemptState(count=2) untuk', NAMA);
} else if (MODE === 'cek') {
  const att = (await getDocs(query(collection(db, 'attempts'), where('studentName', '==', NAMA)))).docs.map((d) => d.id);
  const stateSnap = await getDocs(query(collection(db, 'attemptState'), where('latihanId', '==', targetId)));
  let nameCount = null;
  let devCount = null;
  for (const d of stateSnap.docs) {
    const v = d.data();
    if (v.scope === 'name' && v.name === NAMA) nameCount = v.count;
    if (v.scope === 'device' && v.count !== undefined && d.id.endsWith('uji-device-slot')) devCount = v.count;
  }
  console.log('attempt tersisa:', att, att.length);
  console.log('attemptState name count:', nameCount, '· device count:', devCount);
  const logSnap = await getDocs(query(collection(db, 'resetLog'), where('studentName', '==', NAMA)));
  console.log('resetLog tercatat:', logSnap.size, logSnap.docs.map((d) => d.data().action));
} else if (MODE === 'bersih') {
  const att = (await getDocs(query(collection(db, 'attempts'), where('studentName', '==', NAMA)))).docs;
  const batch = writeBatch(db);
  for (const d of att) batch.delete(d.ref);
  batch.delete(doc(db, 'attemptState', `${targetId}__n_${attemptKey}`));
  batch.delete(doc(db, 'attemptState', `${targetId}__d_uji-device-slot`));
  const logs = (await getDocs(query(collection(db, 'resetLog'), where('studentName', '==', NAMA)))).docs;
  for (const d of logs) batch.delete(d.ref);
  await batch.commit();
  console.log('BERSIH OK: attempt + attemptState + resetLog siswa uji dihapus');
}

await deleteApp(app).catch(() => undefined);
