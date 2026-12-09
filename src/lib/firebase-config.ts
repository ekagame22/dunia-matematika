// ============================================================
// DUNIA MATEMATIKA — Konfigurasi Firebase (aman untuk klien & server)
// Sumber: Firebase Console → Project settings → Web app
// Konfigurasi ini MEMANG boleh berada di sisi klien — keamanan
// data dijaga oleh Firestore Security Rules (firestore.rules).
// ============================================================

export const firebaseConfig = {
  apiKey: 'AIzaSyBLm_cHpzrllUtgguThHU33PrcAbP83jjA',
  authDomain: 'duniamatematika-100126.firebaseapp.com',
  databaseURL:
    'https://duniamatematika-100126-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'duniamatematika-100126',
  storageBucket: 'duniamatematika-100126.firebasestorage.app',
  messagingSenderId: '210060661726',
  appId: '1:210060661726:web:68b6fc74bc45588c97034f',
  measurementId: 'G-0PJ6L5H3GV',
};

/** Web API key — dipakai server untuk verifikasi idToken guru
 *  (Identity Toolkit REST) tanpa Admin SDK. */
export const FIREBASE_API_KEY = firebaseConfig.apiKey;

/** Akun guru utama di Firebase Authentication (dibuat saat migrasi).
 *  Form login memakai USERNAME `guru` — dipetakan ke email ini.
 *  Firestore rules mengunci SEMUA tulisan hanya untuk email ini. */
export const GURU_EMAIL = 'guru@duniamatematika.id';
export const GURU_USERNAME = 'guru';

/** Domain email untuk pemetaan username → akun (bila nanti ditambah
 *  akun guru lain, username baru otomatis dipetakan ke domain ini). */
export const GURU_EMAIL_DOMAIN = 'duniamatematika.id';
