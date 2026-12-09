// ============================================================
// DUNIA MATEMATIKA — Update materi produksi lewat pipeline AI v2.9
// Meregenerasi materi "Bilangan Berpangkat" (Kelas 8) dengan prompt
// baru (penjelasan lebih dalam, rumus lebih lengkap, contoh menaik),
// diverifikasi AI pemeriksa, lalu ditulis ke Firestore SETELALU
// cadangan dokumen lama disimpan di db/backups/.
// Jalankan (server v2.9 harus berjalan di :3000):
//   bun scripts/update-materi.mjs
// ============================================================
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const cfgSrc = readFileSync(new URL('../src/lib/firebase-config.ts', import.meta.url), 'utf-8');
const pick = (key) => {
  const m = cfgSrc.match(new RegExp(`${key}\\s*[:=]\\s*'([^']+)'`));
  return m ? m[1] : '';
};
const firebaseConfig = {
  apiKey: pick('apiKey'),
  authDomain: pick('authDomain'),
  projectId: pick('projectId'),
};
const GURU_EMAIL = pick('GURU_EMAIL');
const GURU_PASSWORD = 'dian070399';

const MATERI_ID = 'i1qWxiClydNhAUDNrnUo';
const BASE = 'http://localhost:3000';
const NOTES = [
  'Pertahankan cakupan sub-materi sebelumnya: pengertian bilangan berpangkat, aturan perkalian, aturan pembagian, pangkat nol & pangkat negatif, pangkat pecahan & akar, serta kesalahan umum siswa.',
  'Perdalam penjelasan tiap sub-materi dan lengkapi daftar rumusnya.',
].join(' ');

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// ---------- 1. login guru ----------
await signInWithEmailAndPassword(auth, GURU_EMAIL, GURU_PASSWORD);
const token = await auth.currentUser.getIdToken();
console.log('✔ Login guru');

// ---------- 2. cadangkan dokumen lama ----------
const materiRef = doc(db, 'materi', MATERI_ID);
const oldSnap = await getDoc(materiRef);
if (!oldSnap.exists()) {
  console.error('✖ Materi tidak ditemukan:', MATERI_ID);
  process.exit(1);
}
mkdirSync(new URL('../db/backups/', import.meta.url), { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
writeFileSync(
  new URL(`../db/backups/materi-pangkat-${stamp}.json`, import.meta.url),
  JSON.stringify({ id: MATERI_ID, data: oldSnap.data() }, null, 2),
);
console.log('✔ Cadangan lama disimpan → db/backups/materi-pangkat-' + stamp + '.json');

// ---------- 3. mulai pekerjaan generate ----------
const startRes = await fetch(`${BASE}/api/guru/generate`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  body: JSON.stringify({ kind: 'materi', kelas: 8, topic: 'Bilangan Berpangkat', notes: NOTES }),
});
const startJson = await startRes.json();
if (!startJson.ok) {
  console.error('✖ Gagal memulai generate:', startJson.error);
  process.exit(1);
}
const jobId = startJson.jobId;
console.log('✔ Pekerjaan dimulai:', jobId, '— menunggu AI…');

// ---------- 4. polling sampai selesai ----------
let draft = null;
let lastStage = '';
for (let i = 0; i < 200; i++) {
  await new Promise((r) => setTimeout(r, 3000));
  const res = await fetch(`${BASE}/api/guru/generate?jobId=${encodeURIComponent(jobId)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const j = await res.json();
  if (!j.ok) {
    console.error('✖ Polling gagal:', j.error);
    process.exit(1);
  }
  if (j.status === 'running') {
    if (j.stage && j.stage !== lastStage) {
      console.log(`  … ${Math.round(j.progress)}% — ${j.stage}`);
      lastStage = j.stage;
    }
    continue;
  }
  if (j.status === 'error') {
    console.error('✖ Pekerjaan gagal:', j.error);
    process.exit(1);
  }
  draft = j.materi;
  break;
}
if (!draft) {
  console.error('✖ Waktu tunggu habis');
  process.exit(1);
}

// ---------- 5. validasi hasil ----------
const secs = draft.sections ?? [];
const totalRumus = secs.reduce((a, s) => a + (s.rumus ?? []).length, 0);
const totalContoh = secs.reduce((a, s) => a + (s.contoh ?? []).length, 0);
console.log(`✔ Draf selesai: ${secs.length} sub-materi · ${totalRumus} rumus · ${totalContoh} contoh`);
const minContohOk = secs.every((s) => (s.contoh ?? []).length >= 1) && totalContoh >= secs.length * 2 - 1;
if (secs.length < 5 || !minContohOk) {
  console.error('✖ Draf terlalu tipis — TIDAK menimpa materi lama (cadangan tetap ada)');
  process.exit(1);
}

// ---------- 6. tulis ke Firestore (pertahankan id, judul & kelas) ----------
await setDoc(
  materiRef,
  {
    title: oldSnap.data().title ?? 'Bilangan Berpangkat',
    kelas: 8,
    published: true,
    order: oldSnap.data().order ?? 2,
    sections: JSON.stringify(secs),
    htmlFull: '',
    updatedAt: serverTimestamp(),
  },
  { merge: true },
);
console.log('✔ Materi produksi diperbarui (id tetap:', MATERI_ID + ')');
process.exit(0);
