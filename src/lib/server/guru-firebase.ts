// ============================================================
// DUNIA MATEMATIKA — Autentikasi guru untuk route API server
// (VERSI FIREBASE — menggantikan sesi tabel GuruSession)
// Route yang tersisa di server (Generate AI) memverifikasi
// idToken Firebase Auth lewat Identity Toolkit REST memakai
// Web API key — TANPA Admin SDK / service account.
// Tulisan yang hanya boleh dilakukan guru tetap ditegakkan
// Firestore Security Rules (email akun guru dipatok di rules).
// ============================================================

import { FIREBASE_API_KEY, GURU_EMAIL } from '@/lib/firebase-config';

export interface GuruAuth {
  id: string;
  username: string;
}

/**
 * Ambil guru dari header Authorization: Bearer <idToken Firebase>.
 * idToken diverifikasi ke Identity Toolkit; hanya akun email guru
 * utama yang diakui (akun lain ditolak). null bila token tidak sah.
 */
export async function requireGuru(req: Request): Promise<GuruAuth | null> {
  const header = req.headers.get('authorization') ?? '';
  const token = header.replace(/^Bearer\s+/i, '').trim();
  if (!token) return null;
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${FIREBASE_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: token }),
        // token idToken kedaluwarsa (≈1 jam) — SDK klien selalu minta
        // yang segar lewat getIdToken() sebelum memanggil route ini
      },
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { users?: { localId?: string; email?: string }[] };
    const user = json.users?.[0];
    if (!user || user.email !== GURU_EMAIL) return null;
    return { id: user.localId ?? 'guru', username: 'guru' };
  } catch {
    return null;
  }
}

/** Balasan 401 standar */
export function unauthorized(): Response {
  return Response.json(
    { ok: false, error: 'Sesi guru berakhir — silakan login ulang' },
    { status: 401 },
  );
}
