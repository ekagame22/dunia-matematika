// ============================================================
// DUNIA MATEMATIKA — Kelas (sisi klien)
// Kelas TERBUKA UNTUK UMUM: siswa memilih kelasnya dan langsung
// masuk — tanpa kode. Gerbang kode hanya muncul saat siswa
// hendak MENGERJAKAN latihan/ulangan (kode akses 4 karakter
// per latihan, dari guru). Kelas yang dipilih diingat lokal.
// ============================================================

import type { KelasContent, KelasId } from '@/lib/content/types';

const KEY = 'materi-mtk-kelas-v1';

/** Kelas tersimpan di perangkat ini (tanpa kode — kelas terbuka) */
export function getStoredKelas(): { kelas: KelasId } | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { kelas?: unknown };
    if (parsed.kelas !== 7 && parsed.kelas !== 8 && parsed.kelas !== 9) return null;
    return { kelas: parsed.kelas };
  } catch {
    return null;
  }
}

export function storeKelas(kelas: KelasId): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ kelas }));
  } catch {
    // penyimpanan tidak tersedia — cukup untuk sesi ini
  }
}


/** Daftar materi guru untuk satu kelas.
 *  v7.0.1 — lapisan Firestore diambil malas (tidak ikut bundel halaman
 *  pertama; fungsi lokal getStoredKelas/storeKelas tetap ringan). */
export async function fetchKelasContent(kelas: KelasId): Promise<KelasContent> {
  try {
    const { getKelasContent } = await import('@/lib/fb/data');
    return await getKelasContent(kelas);
  } catch {
    return { materi: [] };
  }
}
