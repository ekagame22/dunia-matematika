// ============================================================
// DUNIA MATEMATIKA — Deteksi sesi guru (sisi klien)
// Token sesi guru disimpan Guru.tsx di localStorage; helper ini
// dipakai tampilan siswa untuk:
//   1. badge "Mode Guru aktif" (guru memantau tampilan siswa), dan
//   2. tombol masuk kelas TANPA kode kelas bagi guru yang login.
// ============================================================

/** Kunci localStorage sesi guru — diekspor supaya shell bisa
 *  mendengarkan perubahannya (sinkron login/logout antar tab). */
export const GURU_KEY = 'materi-mtk-guru-v1';

export interface GuruClientSession {
  token: string;
  username: string;
}

/** Sesi guru tersimpan di perangkat ini (belum divalidasi ke server — cukup untuk indikator) */
export function getGuruSession(): GuruClientSession | null {
  try {
    const raw = localStorage.getItem(GURU_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GuruClientSession>;
    if (typeof parsed.token !== 'string' || typeof parsed.username !== 'string') return null;
    if (!parsed.token || !parsed.username) return null;
    return { token: parsed.token, username: parsed.username };
  } catch {
    return null;
  }
}
