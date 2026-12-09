// ============================================================
// DUNIA MATEMATIKA — Bersihkan data uji hasil audit v3.14.1:
//   • materi "Uji Sanitasi Keamanan" (payload uji XSS — kelas 9)
//   • attempt "Siswa Uji Audit" + penghitung attemptState-nya
// Dijalankan dengan hak guru (login klien) — pola sama dengan
// hapus-visits-firestore.mjs.
// Jalankan: bun scripts/basisdata/bersihkan-data-uji-audit.mjs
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
const auth = getAuth(app);
const db = getFirestore(app);

const NAMA_UJI = 'Siswa Uji Audit';
const MATERI_UJI = 'Uji Sanitasi Keamanan';

async function main() {
  await signInWithEmailAndPassword(getAuth(app), GURU_EMAIL, GURU_PASSWORD);
  console.log('login guru OK —', GURU_EMAIL);

  // ---------- 1) hapus materi uji ----------
  const materiQ = query(collection(db, 'materi'), where('title', '==', MATERI_UJI));
  const materiSnap = await getDocs(materiQ);
  for (const d of materiSnap.docs) {
    await deleteDoc(doc(db, 'materi', d.id));
    console.log('materi uji dihapus:', d.id, MATERI_UJI);
  }
  if (materiSnap.empty) console.log('materi uji tidak ditemukan (sudah bersih)');

  // ---------- 2) hapus attempt siswa uji ----------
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

  // ---------- 3) hapus penghitung attemptState siswa uji ----------
  const kelasNorm = '7C';
  const namaNorm = 'siswa uji audit';
  let hapusState = 0;
  for (const lat of latihanIds) {
    const nameId = `${lat}__n_${namaNorm}__${kelasNorm}`;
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
  // perangkat lama (sesi audit pertama) — cari lewat query scope device milik latihan tsb
  if (latihanIds.size > 0 && deviceIds.size === 0) {
    console.log('tidak ada deviceId tersimpan pada attempt — penghitung perangkat tak bisa dilacak; cek manual bila perlu');
  }
  console.log(`selesai: ${materiSnap.size} materi, ${attSnap.size} attempt, ${hapusState} penghitung dihapus`);
}

main()
  .catch((e) => {
    console.error('GAGAL:', e);
    process.exit(1);
  })
  .finally(() => auth.signOut().catch(() => undefined));
