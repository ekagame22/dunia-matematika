// ============================================================
// DUNIA MATEMATIKA — bersihkan data uji E2E "Siswa Uji" (v7.1.0):
// attempt + penghitung attemptState yang dibuat skrip
// uji-alur-kuis-v710.mjs saat verifikasi alur kuis baru.
// Jalankan: bun scripts/basisdata/bersihkan-siswa-uji-v710.mjs
// ============================================================
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import {
  getFirestore,
  collection,
  query,
  where,
  getDocs,
  doc,
  deleteDoc,
} from 'firebase/firestore';
import { readFileSync } from 'node:fs';

const cfgSrc = readFileSync(new URL('../../src/lib/firebase-config.ts', import.meta.url), 'utf-8');
const pick = (key) => {
  const m = cfgSrc.match(new RegExp(`${key}\\s*[:=]\\s*'([^']+)'`));
  return m ? m[1] : '';
};
const firebaseConfig = { apiKey: pick('apiKey'), authDomain: pick('authDomain'), projectId: pick('projectId') };
const GURU_EMAIL = pick('GURU_EMAIL');
const GURU_PASSWORD = 'dian070399';

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const db = getFirestore(app);

const NAMA_UJI = 'Siswa Uji';
const KELAS_NORM = '7A'; // normalizeStudentKelas → huruf besar (harus sama persis)
const NAMA_NORM = 'siswa uji';

async function main() {
  await signInWithEmailAndPassword(getAuth(app), GURU_EMAIL, GURU_PASSWORD);
  console.log('login guru OK');

  // v7.2.0 — juga hapus dokumen penghitung nama TANPA attempt (sisa uji
  // lama yang attempnya sudah dihapus tapi counter name-doc tertinggal)
  const latIdBilangan = 'V6kGfLFkBtl7mUxukiA5';
  const sisaNama = [`${latIdBilangan}__n_${NAMA_NORM}__${KELAS_NORM}`];
  for (const id of sisaNama) {
    await deleteDoc(doc(db, 'attemptState', id)).then(
      () => console.log('penghitung nama sisa dihapus:', id),
      (e) => console.log('penghitung nama sisa lewati:', id, e.code),
    );
  }

  const attQ = query(collection(db, 'attempts'), where('studentName', '==', NAMA_UJI));
  const attSnap = await getDocs(attQ);
  const latihanIds = new Set();
  const deviceIds = new Set();
  for (const d of attSnap.docs) {
    const v = d.data();
    latihanIds.add(v.latihanId);
    if (v.deviceId) deviceIds.add(v.deviceId);
    await deleteDoc(doc(db, 'attempts', d.id));
    console.log('attempt dihapus:', d.id, '— skor', v.score);
  }
  if (attSnap.empty) console.log('attempt uji tidak ditemukan (sudah bersih)');

  let hapusState = 0;
  for (const lat of latihanIds) {
    const nameId = `${lat}__n_${NAMA_NORM}__${KELAS_NORM}`;
    await deleteDoc(doc(db, 'attemptState', nameId)).then(
      () => { hapusState++; console.log('attemptState nama dihapus:', nameId); },
      (e) => console.log('attemptState nama lewati:', nameId, e.code),
    );
    for (const dev of deviceIds) {
      const devId = `${lat}__d_${dev}`.replace(/[/\\]/g, '');
      await deleteDoc(doc(db, 'attemptState', devId)).then(
        () => { hapusState++; console.log('attemptState perangkat dihapus:', devId); },
        (e) => console.log('attemptState perangkat lewati:', devId, e.code),
      );
    }
  }
  console.log(`selesai: ${attSnap.size} attempt, ${hapusState} penghitung dihapus`);
}

main().catch((e) => {
  console.error('gagal:', e?.message ?? e);
  process.exit(1);
});
