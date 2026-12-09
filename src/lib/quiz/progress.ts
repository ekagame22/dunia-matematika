// ============================================================
// DUNIA MATEMATIKA — Preferensi pengguna (localStorage)
// Penanda preferensi tersimpan — dipakai AppShell untuk tahu
// bahwa preferensi lokal sudah dimuat setelah hidrasi.
// (Preferensi suara dihapus bersama komponen game.)
// ============================================================

const KEY = 'materi-mtk-v2';
const LEGACY_KEYS = ['lift-bilangan-v1', 'materi-mtk-v1'];

export interface Progress {
  /** penanda bahwa preferensi pernah disimpan di perangkat ini */
  saved?: boolean;
}

export const DEFAULT_PROGRESS: Progress = {};

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(KEY) ?? LEGACY_KEYS.map((k) => localStorage.getItem(k)).find(Boolean);
    if (!raw) return structuredClone(DEFAULT_PROGRESS);
    JSON.parse(raw); // validasi bentuk — cukup tahu preferensi ada
    return { saved: true };
  } catch {
    return structuredClone(DEFAULT_PROGRESS);
  }
}

