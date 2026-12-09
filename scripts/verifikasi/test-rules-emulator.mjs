// ============================================================
// UJI ATURAN FIRESTORE (emulator) — verifikasi rules diperketat
// Meniru PERSIS bentuk tulisan aplikasi (siswa anonim + guru):
//  · siswa: visit, attempt, attemptState (create + update naik)
//  · penolakan: count turun, identitas diubah, field sampah,
//    correct > total, baca attempts anonim, akun palsu menulis
//  · guru: materi write, baca attempts, rebuild attemptState,
//    resetLog write
// Jalankan saat emulator berjalan: node scripts/test-rules-emulator.mjs
// ============================================================

import { initializeApp, deleteApp } from 'firebase/app';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import {
  getAuth,
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { firebaseConfig } from '../../src/lib/firebase-config.ts';

const app = initializeApp({ ...firebaseConfig, projectId: 'duniamatematika-100126' }, 'rules-test');
const db = getFirestore(app);
try {
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
} catch {
  // sudah terhubung — abaikan
}
const auth = getAuth(app);
connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });

let pass = 0;
let fail = 0;
const t = (name, err, expectAllowed) => {
  const allowed = !err;
  const ok = allowed === expectAllowed;
  if (ok) pass += 1;
  else fail += 1;
  console.log(
    `${ok ? '  ✔' : '  ✘ GAGAL'} ${name}${ok ? '' : ` — ${err?.code ?? err?.message ?? 'tertolak'}`}`,
  );
};

const {
  collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc,
  addDoc, Timestamp,
} = await import('firebase/firestore');

try {
  // ---------- SISWA ANONIM ----------
  console.log('\n— Siswa anonim (bentuk tulisan persis aplikasi) —');

  await addDoc(collection(db, 'visits'), {
    deviceId: 'dev-abc1234567890',
    kelas: null,
    screen: 'home',
    visitedAt: Timestamp.fromDate(new Date()),
  }).then(() => t('visit create', null, true), (e) => t('visit create', e, true));

  await addDoc(collection(db, 'attempts'), {
    latihanId: 'lat-test',
    studentName: 'Andi Pratama',
    studentKelas: '7B',
    deviceId: 'dev-abc1234567890',
    score: 80,
    correct: 4,
    total: 5,
    durationMin: 7,
    answers: JSON.stringify([{ outcome: 'correct', chosen: 'A', correct: 'A', points: 20 }]),
    finishedAt: Timestamp.fromDate(new Date()),
  }).then(() => t('attempt create (siswa kirim nilai)', null, true), (e) => t('attempt create (siswa kirim nilai)', e, true));

  const stateId = 'lat-test__n_andi pratama__7b';
  await setDoc(doc(db, 'attemptState', stateId), {
    latihanId: 'lat-test',
    count: 1,
    best: 80,
    updatedAt: Timestamp.fromDate(new Date()),
    scope: 'name',
    name: 'andi pratama',
    kelas: '7b',
  }).then(() => t('attemptState create (hitungan baru)', null, true), (e) => t('attemptState create (hitungan baru)', e, true));

  await updateDoc(doc(db, 'attemptState', stateId), {
    count: 2, best: 88, updatedAt: Timestamp.fromDate(new Date()),
  }).then(() => t('attemptState update naik (2x pengerjaan)', null, true), (e) => t('attemptState update naik (2x pengerjaan)', e, true));

  await updateDoc(doc(db, 'attemptState', stateId), {
    count: 0, best: 100, updatedAt: Timestamp.fromDate(new Date()),
  }).then(() => t('attemptState count TURUN → ditolak', null, false), (e) => t('attemptState count TURUN → ditolak', e, false));

  await updateDoc(doc(db, 'attemptState', stateId), {
    count: 3, best: 90, name: 'siswa lain', updatedAt: Timestamp.fromDate(new Date()),
  }).then(() => t('attemptState ubah NAMA → ditolak', null, false), (e) => t('attemptState ubah NAMA → ditolak', e, false));

  await updateDoc(doc(db, 'attemptState', stateId), {
    count: 3, best: 90, updatedAt: Timestamp.fromDate(new Date()), hack: true,
  }).then(() => t('attemptState tambah field asing → ditolak', null, false), (e) => t('attemptState tambah field asing → ditolak', e, false));

  await addDoc(collection(db, 'attempts'), {
    latihanId: 'lat-test', studentName: 'Manipulasi', studentKelas: '7B', deviceId: null,
    score: 100, correct: 5, total: 5, durationMin: null, answers: '[]',
    finishedAt: Timestamp.fromDate(new Date()), tampered: true,
  }).then(() => t('attempt dengan field asing → ditolak', null, false), (e) => t('attempt dengan field asing → ditolak', e, false));

  await addDoc(collection(db, 'attempts'), {
    latihanId: 'lat-test', studentName: 'Manipulasi', studentKelas: '7B', deviceId: null,
    score: 100, correct: 9, total: 5, durationMin: null, answers: '[]',
    finishedAt: Timestamp.fromDate(new Date()),
  }).then(() => t('attempt correct > total → ditolak', null, false), (e) => t('attempt correct > total → ditolak', e, false));

  await getDocs(collection(db, 'attemptState'))
    .then(() => t('baca attemptState (batas pengerjaan) anonim — ok', null, true))
    .catch((e) => t('baca attemptState (batas pengerjaan) anonim — ok', e, true));
  await getDocs(collection(db, 'attempts'))
    .then((s) => t('baca attempts (nilai siswa) anonim → ditolak', s, false))
    .catch((e) => t('baca attempts (nilai siswa) anonim → ditolak', e, false));

  await getDoc(doc(db, 'appMeta', 'seed'))
    .then((s) => t('baca appMeta (probe cloud) anonim — ok', null, true))
    .catch((e) => t('baca appMeta (probe cloud) anonim — ok', e, true));

  // ---------- GURU ----------
  console.log('\n— Guru (email dipatok) —');
  try { await createUserWithEmailAndPassword(auth, 'guru@duniamatematika.id', 'dian070399'); } catch { /* sudah ada */ }
  await signInWithEmailAndPassword(auth, 'guru@duniamatematika.id', 'dian070399');

  await setDoc(doc(db, 'materi', 'm-test'), {
    title: 'Materi Uji', kelas: 7, published: true,
  }).then(() => t('guru menulis materi', null, true), (e) => t('guru menulis materi', e, true));

  await getDocs(collection(db, 'attempts'))
    .then(() => t('guru membaca nilai siswa', null, true))
    .catch((e) => t('guru membaca nilai siswa', e, true));

  await updateDoc(doc(db, 'attemptState', stateId), {
    count: 0, best: 0, updatedAt: Timestamp.fromDate(new Date()),
  }).then(() => t('guru rebuild attemptState (count boleh turun)', null, true), (e) => t('guru rebuild attemptState (count boleh turun)', e, true));

  await setDoc(doc(collection(db, 'resetLog')), {
    studentName: 'Andi Pratama', studentKelas: '7B', materi: 'Latihan: X',
    deletedCount: 1, action: 'reset', guruEmail: 'guru@duniamatematika.id',
    resetAt: Timestamp.fromDate(new Date()),
  }).then(() => t('guru menulis log reset', null, true), (e) => t('guru menulis log reset', e, true));

  // ---------- AKUN PALSU ----------
  console.log('\n— Akun lain (bukan guru) —');
  try { await createUserWithEmailAndPassword(auth, 'penyusup@example.com', 'rahasia123'); } catch { /* sudah ada */ }
  await signOut(auth);
  await signInWithEmailAndPassword(auth, 'penyusup@example.com', 'rahasia123');
  await setDoc(doc(db, 'materi', 'm-test'), { title: 'Diretas', kelas: 7, published: true })
    .then(() => t('akun lain menulis materi → ditolak', null, false))
    .catch((e) => t('akun lain menulis materi → ditolak', e, false));
  await getDocs(collection(db, 'attempts'))
    .then((s) => t('akun lain membaca nilai → ditolak', s, false))
    .catch((e) => t('akun lain membaca nilai → ditolak', e, false));

  // ---------- bersih-bersih (guru) ----------
  await signOut(auth);
  await signInWithEmailAndPassword(auth, 'guru@duniamatematika.id', 'dian070399');
  await deleteDoc(doc(db, 'materi', 'm-test')).catch(() => undefined);

  console.log(`\n${fail === 0 ? '✅ SEMUA LULUS' : '❌ ADA KEGAGALAN'} — ${pass} lulus · ${fail} gagal`);
} finally {
  await deleteApp(app).catch(() => undefined);
  process.exit(fail === 0 ? 0 : 1);
}
