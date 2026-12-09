// ============================================================
// DUNIA MATEMATIKA — Autentikasi guru via Firebase Authentication
// - Login form tetap memakai USERNAME (`guru`) + password —
//   dipetakan ke akun Firebase email guru@duniamatematika.id
// - Sesi persisten otomatis di browser (IndexedDB) — bertahan
//   walau web di-update/deploy ulang
// - Ganti password: re-autentikasi lalu updatePassword
// v7.0.1 — modul firebase/auth diambil MALAS (lihat getAuthLazy di
// ../firebase): hanya dimuat saat layar guru benar-benar dipakai.
// ============================================================

import type * as AuthMod from 'firebase/auth';
import { app, getAuthLazy } from '../firebase';
import {
  GURU_EMAIL,
  GURU_EMAIL_DOMAIN,
  GURU_USERNAME,
} from '../firebase-config';

/** Kunci localStorage sesi guru (dibaca lib/guru.ts untuk badge
 *  "Mode Guru aktif" di tampilan siswa — tetap kompatibel) */
const GURU_KEY = 'materi-mtk-guru-v1';

let modulAuth: Promise<typeof AuthMod> | null = null;
const api = () => (modulAuth ??= import('firebase/auth'));

/** Map username login → email akun Firebase */
function guruEmailFromUsername(username: string): string {
  const u = username.trim().toLowerCase();
  if (u.includes('@')) return u;
  if (u === GURU_USERNAME) return GURU_EMAIL;
  return `${u}@${GURU_EMAIL_DOMAIN}`;
}

function persistClientSession(user: AuthMod.User): void {
  try {
    // token di sini hanya penanda UI siswa (bukan kredensial) —
    // kebenaran sesi sepenuhnya dipegang Firebase Auth
    localStorage.setItem(GURU_KEY, JSON.stringify({ token: user.uid, username: GURU_USERNAME }));
  } catch {
    // penyimpanan tidak tersedia — abaikan
  }
}

function clearClientSession(): void {
  try {
    localStorage.removeItem(GURU_KEY);
  } catch {
    // abaikan
  }
}

/** Pesan error Firebase Auth → bahasa Indonesia yang ramah */
function friendlyAuthError(err: { code?: string }): string {
  const code = err?.code ?? '';
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found' ||
    code === 'auth/invalid-login-credentials'
  ) {
    return 'Username atau password salah';
  }
  if (code === 'auth/too-many-requests') {
    return 'Terlalu banyak percobaan gagal — tunggu sebentar lalu coba lagi.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Tidak dapat terhubung ke server. Periksa koneksi internet lalu coba lagi.';
  }
  if (code === 'auth/invalid-email') return 'Username tidak valid.';
  if (code === 'auth/user-disabled') return 'Akun guru dinonaktifkan.';
  return 'Login gagal — coba lagi.';
}

export interface GuruLoginResult {
  ok: boolean;
  username?: string;
  error?: string;
}

/** Login guru — username `guru` + password (Firebase Auth) */
export async function signInGuru(username: string, password: string): Promise<GuruLoginResult> {
  try {
    const [{ signInWithEmailAndPassword }, auth] = await Promise.all([api(), getAuthLazy()]);
    const cred = await signInWithEmailAndPassword(auth, guruEmailFromUsername(username), password);
    persistClientSession(cred.user);
    return { ok: true, username: GURU_USERNAME };
  } catch (err) {
    return { ok: false, error: friendlyAuthError(err as { code?: string }) };
  }
}

/** Logout guru — hapus sesi Firebase + penanda UI siswa */
export async function signOutGuru(): Promise<void> {
  clearClientSession();
  try {
    const [{ signOut }, auth] = await Promise.all([api(), getAuthLazy()]);
    await signOut(auth);
  } catch {
    // sesi sudah tidak ada — anggap selesai
  }
}

/**
 * Pantau sesi guru (Firebase Auth). Callback dipanggil dengan
 * username (`'guru'`) saat login tersimpan dipulihkan / login baru,
 * atau null setelah logout. Mengembalikan fungsi berhenti langganan.
 * v7.0.1: langganan dipasang begitu modul auth selesai dimuat —
 * fungsi berhenti tetap bisa dipanggil sebelum itu (aman diabaikan).
 */
export function watchGuruAuth(cb: (username: string | null) => void): () => void {
  let berhenti: (() => void) | null = null;
  let batal = false;
  void Promise.all([api(), getAuthLazy()])
    .then(([{ onAuthStateChanged }, auth]) => {
      if (batal) return;
      berhenti = onAuthStateChanged(auth, (user) => {
        if (user && user.email === GURU_EMAIL) {
          persistClientSession(user);
          cb(GURU_USERNAME);
        } else if (user) {
          // akun lain (bukan guru) — tidak boleh membuka panel guru
          clearClientSession();
          cb(null);
        } else {
          clearClientSession();
          cb(null);
        }
      });
    })
    .catch(() => {
      if (!batal) cb(null);
    });
  return () => {
    batal = true;
    berhenti?.();
  };
}

/** idToken Firebase segar untuk panggilan API server (generate AI) */
export async function getGuruIdToken(): Promise<string | null> {
  const user = (await getAuthLazy()).currentUser;
  if (!user) return null;
  try {
    return await user.getIdToken();
  } catch {
    return null;
  }
}

export interface GuruPasswordResult {
  ok: boolean;
  error?: string;
}

/** Ganti password guru: verifikasi password lama (re-autentikasi)
 *  lalu pasang password baru. */
export async function changeGuruPassword(
  oldPassword: string,
  newPassword: string,
): Promise<GuruPasswordResult> {
  const auth = await getAuthLazy();
  const user = auth.currentUser;
  if (!user || !user.email) {
    return { ok: false, error: 'Sesi sudah berakhir — silakan login ulang.' };
  }
  try {
    const { EmailAuthProvider, reauthenticateWithCredential, updatePassword } = await api();
    const cred = EmailAuthProvider.credential(user.email, oldPassword);
    await reauthenticateWithCredential(user, cred);
    await updatePassword(user, newPassword);
    return { ok: true };
  } catch (err) {
    const code = (err as { code?: string })?.code ?? '';
    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/invalid-login-credentials'
    ) {
      return { ok: false, error: 'Password lama salah' };
    }
    if (code === 'auth/weak-password') {
      return { ok: false, error: 'Password baru minimal 6 karakter' };
    }
    if (code === 'auth/network-request-failed') {
      return { ok: false, error: 'Tidak dapat terhubung — periksa koneksi internet.' };
    }
    return { ok: false, error: 'Gagal mengganti password — coba lagi.' };
  }
}
