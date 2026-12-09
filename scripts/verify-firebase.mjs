// ============================================================
// DUNIA MATEMATIKA — Cek kesiapan Firebase (Firestore + Auth)
// Jalankan: bun scripts/verify-firebase.mjs
// ( atau: FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 bun ... untuk emulator )
//
// Memeriksa:
//   1. Login guru (Firebase Auth) — akun guru@duniamatematika.id
//   2. Rules aktif — baca publik appMeta/seed
//   3. Struktur database — auto-seed bila masih kosong (idempoten)
//   4. Tulis-baca guru — materi tersimpan & terbaca
//   5. Tulis siswa (anonim) — attempt + visit diterima rules
// Keluar kode 0 = semua hijau.
// ============================================================

import { initializeApp, getApps } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  collection,
  getDocs,
  addDoc,
  serverTimestamp,
  connectFirestoreEmulator,
} from 'firebase/firestore';
import { readFileSync } from 'node:fs';

// ---------- konfigurasi (satu sumber: src/lib/firebase-config.ts) ----------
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

const seed = JSON.parse(readFileSync(new URL('../src/lib/fb/seed-data.json', import.meta.url), 'utf-8'));

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
// sambungkan EKSPLISIT ke emulator bila diminta — env var saja tidak
// cukup untuk SDK klien (butuh connectFirestoreEmulator)
if (process.env.FIRESTORE_EMULATOR_HOST) {
  try {
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
  } catch {
    // sudah terhubung — abaikan
  }
}

let fail = 0;
const ok = (label) => console.log(`  \x1b[32m✔\x1b[0m ${label}`);
const bad = (label, err) => {
  fail++;
  console.log(`  \x1b[31m✘\x1b[0m ${label}${err ? ` — ${err}` : ''}`);
};

console.log(`\nDUNIA MATEMATIKA — cek Firebase (proyek: ${firebaseConfig.projectId})\n`);
if (process.env.FIRESTORE_EMULATOR_HOST) {
  console.log(`  (mode emulator: ${process.env.FIRESTORE_EMULATOR_HOST})\n`);
}

// ---------- 1. login guru ----------
let guru = null;
try {
  const cred = await signInWithEmailAndPassword(auth, GURU_EMAIL, GURU_PASSWORD);
  guru = cred.user;
  ok(`Login guru: ${GURU_EMAIL}`);
} catch (e) {
  bad('Login guru', `${e.code ?? ''} ${e.message ?? e}`);
  console.log('\nLogin gagal — cek kredensial / provider Email-Password di console.');
  process.exit(1);
}

// ---------- 2. rules: baca publik ----------
let seeded = false;
try {
  const snap = await getDoc(doc(db, 'appMeta', 'seed'));
  seeded = snap.exists();
  ok('Rules aktif — Firestore bisa dibaca (publik)');
} catch (e) {
  bad('Rules aktif', `${e.code ?? ''} — tempel firestore.rules di Firebase Console lalu Publish (FIREBASE-SETUP.md)`);
  await signOut(auth).catch(() => {});
  process.exit(1);
}

// ---------- 3. auto-seed bila belum ----------
if (!seeded) {
  try {
    for (const m of seed.materi) {
      await setDoc(doc(db, 'materi', m.id), {
        kelas: m.kelas,
        title: m.title,
        order: m.order,
        published: m.published,
        sections: m.sections,
        htmlFull: m.htmlFull,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const l of seed.latihan) {
      await setDoc(doc(db, 'latihan', l.id), {
        kelas: l.kelas,
        title: l.title,
        target: l.target,
        order: l.order,
        published: l.published,
        difficulty: l.difficulty,
        kind: l.kind,
        accessCode: l.accessCode,
        timeLimit: l.timeLimit,
        openAt: l.openAt ?? null,
        closeAt: l.closeAt ?? null,
        briefing: l.briefing,
        items: l.items,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const k of seed.kkm) {
      await setDoc(doc(db, 'kkm', String(k.kelas)), { kelas: k.kelas, value: k.value, updatedAt: serverTimestamp() });
    }
    for (const v of seed.visits) {
      await addDoc(collection(db, 'visits'), {
        deviceId: v.deviceId,
        kelas: v.kelas,
        screen: v.screen,
        visitedAt: new Date(v.visitedAt),
      });
    }
    await setDoc(doc(db, 'appMeta', 'seed'), {
      version: seed.version,
      source: 'migrasi-sqlite',
      seededAt: serverTimestamp(),
    });
    ok(`Auto-seed: ${seed.materi.length} materi, ${seed.latihan.length} latihan, ${seed.visits.length} kunjungan, ${seed.kkm.length} KKM`);
  } catch (e) {
    bad('Auto-seed', `${e.code ?? ''} ${e.message ?? e}`);
  }
} else {
  ok('Struktur database sudah ada (seed dilewati — idempoten)');
}

// ---------- 4. tulis-baca guru ----------
try {
  const ref = doc(db, 'appMeta', 'verify-ping');
  await setDoc(ref, { at: serverTimestamp(), by: 'verify-firebase' });
  const back = await getDoc(ref);
  if (!back.exists()) throw new Error('dokumen tidak terbaca');
  await deleteDoc(ref);
  ok('Tulis & baca sebagai guru — rules mengizinkan');
} catch (e) {
  bad('Tulis sebagai guru', `${e.code ?? ''} ${e.message ?? e}`);
}

// ---------- 5. ringkasan konten ----------
try {
  const materi = await getDocs(collection(db, 'materi'));
  const latihan = await getDocs(collection(db, 'latihan'));
  const visits = await getDocs(collection(db, 'visits'));
  ok(`Konten cloud: ${materi.size} materi · ${latihan.size} latihan · ${visits.size} kunjungan`);
} catch (e) {
  bad('Ringkasan konten', `${e.code ?? ''}`);
}

await signOut(auth).catch(() => {});

// ---------- 6. jalur siswa (ANONIM — tanpa login) ----------
try {
  await signOut(auth);
  // siswa membaca materi (harus publik menurut rules)
  const materiId = seed.materi[0]?.id ?? 'ping';
  await getDoc(doc(db, 'materi', materiId));
  ok('Baca materi sebagai siswa (anonim) — rules publik OK');
  // siswa mencatat kunjungan (harus diterima rules)
  await addDoc(collection(db, 'visits'), {
    deviceId: 'verify-anon-ping',
    kelas: null,
    screen: null,
    visitedAt: serverTimestamp(),
  });
  ok('Tulis kunjungan siswa (anonim) — diterima rules');
} catch (e) {
  bad(
    'Jalur siswa (anonim)',
    `${e.code ?? ''} — rules yang sedang diterapkan MEMBLOKIR siswa tanpa login. ` +
      'Kemungkinan yang ditempel di console bukan file firestore.rules ini ' +
      '(mis. hanya "request.auth != null"). Salin-tempel SELURUH isi firestore.rules lalu Publish.',
  );
}

console.log(fail === 0 ? '\n✅ Semua hijau — Firebase siap dipakai.\n' : `\n❌ ${fail} masalah — lihat FIREBASE-SETUP.md.\n`);
process.exit(fail === 0 ? 0 : 1);
