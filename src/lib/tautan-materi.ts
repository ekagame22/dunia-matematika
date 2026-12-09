// ============================================================
// DUNIA MATEMATIKA — Tautan materi (v6.0)
// Setiap materi kini punya ALAMAT sendiri yang bisa dibagikan:
//   #/kelas/<7|8|9>/materi/<id>
// Dosen/guru cukup menyalin tautan dari halaman materi, siswa
// membukanya dan langsung mendarat di materi yang sama — muat
// ulang halaman juga aman karena perute membaca rute ini saat
// aplikasi dimuat.
// ============================================================

import type { KelasId } from '@/lib/content/types';

export type RuteMateri = { kelas: KelasId; id: string };

/** Rute hash untuk sebuah materi, mis. "#/kelas/7/materi/abc123" */
export function tautanMateri(kelas: KelasId, id: string): string {
  return `#/kelas/${kelas}/materi/${encodeURIComponent(id)}`;
}

/** Alamat lengkap yang bisa dibagikan (origin + jalur + hash) */
export function alamatLengkap(hash: string): string {
  if (typeof window === 'undefined') return hash;
  return `${window.location.origin}${window.location.pathname}${hash}`;
}

/**
 * Recognisi rute materi dari path hash (tanpa awalan "#/").
 * Mengembalikan null bila path bukan rute materi yang sah.
 */
export function parseRuteMateri(path: string): RuteMateri | null {
  // "kelas/7/materi/abc123" → ["kelas", "7", "materi", "abc123"]
  const bagian = path.split('/');
  if (bagian.length < 4 || bagian[0] !== 'kelas' || bagian[2] !== 'materi') return null;
  const kelasSeg = bagian[1];
  const kelas = kelasSeg === '7' ? 7 : kelasSeg === '8' ? 8 : kelasSeg === '9' ? 9 : null;
  if (!kelas) return null;
  let id = bagian.slice(3).join('/');
  try {
    id = decodeURIComponent(id);
  } catch {
    // id mengandung karakter escape tidak sah — biarkan apa adanya
  }
  return id ? { kelas, id } : null;
}
