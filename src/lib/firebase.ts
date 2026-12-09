// ============================================================
// DUNIA MATEMATIKA — Inisialisasi Firebase (sisi klien)
// - App        : konfigurasi web (firebase-config.ts)
// - Auth       : login guru (Email/Password) — sesi persisten
//                otomatis di browser (IndexedDB)
// - Firestore  : DATABASE UTAMA (cloud) — materi, latihan, nilai,
//                statistik kunjungan. Cache lokal persisten supaya
//                materi tetap tampil saat offline.
// - Analytics  : aktif hanya bila browser mendukung
// ============================================================

import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  connectFirestoreEmulator,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import type { Auth } from 'firebase/auth';
import { firebaseConfig } from './firebase-config';

/** Aplikasi Firebase (aman dipanggil ulang saat HMR) */
export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

let authPromise: Promise<Auth> | null = null;
let authInstance: Auth | null = null;

/**
 * Autentikasi — login guru.
 * v7.0.1 — dimuat MALAS: getAuth() seketika meminta skrip eksternal
 * identitytoolkit dari Google dan menarik modul auth (±30 KB gzip) ke
 * bundel. Kini keduanya hanya terjadi saat guru benar-benar masuk halaman
 * login / mengubah sandi; siswa tidak pernah mengunduhnya.
 */
export function getAuthLazy(): Promise<Auth> {
  authPromise ??= import('firebase/auth').then((m) => (authInstance = m.getAuth(app)));
  return authPromise;
}

/** Instans auth bila modulnya sudah dimuat (null = belum) — untuk kode guru
 *  yang hanya berjalan setelah login. */
export function authSudahMuat(): Auth | null {
  return authInstance;
}

/**
 * Firestore — database utama.
 * Di browser: cache persisten (IndexedDB) supaya materi tetap tampil
 * saat jaringan sekolah terputus; multi-tab manager menjaga tab
 * ganda tetap sinkron. Di SSR Node: instans polos (tanpa cache).
 */
export const db =
  typeof window !== 'undefined'
    ? initializeFirestore(app, {
        localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
      })
    : getFirestore(app);

// Mode pengembangan: arahkan Firestore ke EMULATOR lokal
// (hanya aktif bila server dev dijalankan dengan
//  NEXT_PUBLIC_FIRESTORE_EMULATOR=1 — pengguna akhir tidak terpengaruh)
if (
  typeof window !== 'undefined' &&
  process.env.NEXT_PUBLIC_FIRESTORE_EMULATOR === '1'
) {
  try {
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
  } catch {
    // sudah terhubung (HMR) — abaikan
  }
}

// Analytics — dimuat malas, hanya di browser yang didukung.
// Kegagalan (blokir ekstensi, headless, dsb.) dibiarkan diam.
// v3.8.1 — OPTIMALISASI INTERNET LAMBAT: muat analytics hanya saat
// browser BENAR-BENAR idle (atau paling lambat 4 detik) — chunk
// analytics tidak lagi berebut bandwidth dengan materi/JS utama di
// jalur kritis pengguna internet lambat; hasil pengukuran tetap sama.
if (typeof window !== 'undefined') {
  const muatAnalytics = () => {
    void import('firebase/analytics')
      .then(({ getAnalytics, isSupported }) =>
        isSupported()
          .then((ok) => {
            if (ok) getAnalytics(app);
          })
          .catch(() => undefined),
      )
      .catch(() => undefined);
  };
  if (typeof (window as unknown as { requestIdleCallback?: unknown }).requestIdleCallback === 'function') {
    window.requestIdleCallback(muatAnalytics, { timeout: 4000 });
  } else {
    setTimeout(muatAnalytics, 3500);
  }
}
