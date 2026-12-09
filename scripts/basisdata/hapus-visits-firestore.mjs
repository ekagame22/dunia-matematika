// ============================================================
// DUNIA MATEMATIKA — Hapus data KUNJUNGAN (visits) dari Firestore
// (v3.2) Pelacakan kunjungan DIHAPUS dari aplikasi. Skrip ini
// membersihkan data lama di LAPISAN APLIKASI (baca → hapus dokumen
// lewat klien Firebase dengan hak guru) — database Firestore
// sendiri TIDAK disentuh/dihapus.
// Jalankan: bun scripts/hapus-visits-firestore.mjs
// ============================================================
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, collection, getDocs, writeBatch, connectFirestoreEmulator } from 'firebase/firestore';
import { readFileSync } from 'node:fs';

const cfgSrc = readFileSync(new URL('../src/lib/firebase-config.ts', import.meta.url), 'utf-8');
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
if (process.env.FIRESTORE_EMULATOR_HOST) {
  try { connectFirestoreEmulator(db, '127.0.0.1', 8080); } catch {}
}

// masuk sebagai guru — rules memberi guru hak hapus koleksi visits
await signInWithEmailAndPassword(auth, GURU_EMAIL, GURU_PASSWORD);

let snap;
try {
  snap = await getDocs(collection(db, 'visits'));
} catch (e) {
  if ((e?.code ?? '') === 'permission-denied') {
    console.error('AKSES DITOLAK: rules Firestore yang sedang aktif belum mengizinkan guru membaca visits.');
    console.error('Langkah: Firebase Console → Firestore Database → Rules → tempel isi firestore.rules');
    console.error('baru (berisi izin "read, delete: if isGuru()" untuk visits) → Publish, lalu jalankan ulang skrip ini.');
    process.exit(1);
  }
  throw e;
}
const total = snap.size;
console.log(`Dokumen kunjungan ditemukan: ${total}`);

if (total === 0) {
  console.log('Koleksi visits sudah bersih — tidak ada yang dihapus.');
  process.exit(0);
}

// hapus dalam batch 400 dokumen (batas aman writeBatch)
let dihapus = 0;
let batch = writeBatch(db);
let dalamBatch = 0;
for (const doc of snap.docs) {
  batch.delete(doc.ref);
  dalamBatch += 1;
  if (dalamBatch >= 400) {
    await batch.commit();
    dihapus += dalamBatch;
    console.log(`  … ${dihapus}/${total} dihapus`);
    batch = writeBatch(db);
    dalamBatch = 0;
  }
}
if (dalamBatch > 0) {
  await batch.commit();
  dihapus += dalamBatch;
}

// verifikasi akhir
const cek = await getDocs(collection(db, 'visits'));
console.log(`Selesai: ${dihapus} dokumen kunjungan dihapus (aplikasi berhenti melacak akses sejak v3.2).`);
console.log(`Verifikasi: sisa dokumen visits = ${cek.size}`);
