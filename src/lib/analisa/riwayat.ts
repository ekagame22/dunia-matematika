// ============================================================
// DUNIA MATEMATIKA — Riwayat Analisa Butir (v4.8)
// Penyimpanan LOKAL (localStorage) untuk hasil analisa butir soal
// di tab "Analisa Butir" panel guru:
//   • tiap analisa selesai (web / impor template / input langsung)
//     otomatis tercatat — judul, waktu, ringkasan + HASIL LENGKAP
//     sehingga bisa dibuka kembali tanpa menghitung ulang;
//   • daftar terbaru selalu di depan, maksimal MAX entri;
//   • perubahan diumumkan lewat event 'analisa-riwayat' agar
//     komponen daftar ikut segar tanpa muat ulang halaman.
// Mengapa localStorage (bukan Firestore): riwayat kerja bersifat
// pribadi per perangkat guru dan TIDAK menuntut koleksi baru di
// server (aturan proyek: firestore.rules tak diubah).
// ============================================================

import type { AnalisaHasil } from './butir';

export type SumberRiwayat = 'web' | 'impor' | 'langsung';

export interface RiwayatAnalisa {
  id: string;
  /** waktu analisa dibuat (epoch ms) */
  waktu: number;
  sumber: SumberRiwayat;
  /** judul latihan / nama berkas / judul isian */
  judul: string;
  kelas?: string;
  jumlahSiswa: number;
  jumlahSoal: number;
  reliabilitas: number | null;
  /** hasil lengkap — dipakai ulang saat entri dibuka kembali */
  hasil: AnalisaHasil;
}

const KEY = 'materi-mtk-analisa-riwayat-v1';
export const MAX_RIWAYAT = 20;
const EVENT = 'analisa-riwayat';

/** id unik sederhana — waktu + angka acak cukup untuk daftar lokal */
function buatId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function umumkan(): void {
  window.dispatchEvent(new CustomEvent(EVENT));
}

/** muat daftar riwayat (terbaru dulu) — bentuk rusak diabaikan */
export function muatRiwayat(): RiwayatAnalisa[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const bersih: RiwayatAnalisa[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const r = item as Partial<RiwayatAnalisa>;
      // validasi bentuk minimal — hasil harus punya tabel butir
      if (
        typeof r.id === 'string' &&
        typeof r.waktu === 'number' &&
        (r.sumber === 'web' || r.sumber === 'impor' || r.sumber === 'langsung') &&
        typeof r.judul === 'string' &&
        typeof r.jumlahSiswa === 'number' &&
        typeof r.jumlahSoal === 'number' &&
        r.hasil &&
        Array.isArray((r.hasil as AnalisaHasil).butir)
      ) {
        bersih.push({
          id: r.id,
          waktu: r.waktu,
          sumber: r.sumber,
          judul: r.judul,
          kelas: typeof r.kelas === 'string' ? r.kelas : undefined,
          jumlahSiswa: r.jumlahSiswa,
          jumlahSoal: r.jumlahSoal,
          reliabilitas: typeof r.reliabilitas === 'number' ? r.reliabilitas : null,
          hasil: r.hasil,
        });
      }
    }
    return bersih.slice(0, MAX_RIWAYAT);
  } catch {
    return [];
  }
}

/** catat satu hasil analisa — entri baru di depan, pangkas ke MAX */
export function catatRiwayat(
  sumber: SumberRiwayat,
  judul: string,
  hasil: AnalisaHasil,
  kelas?: string,
): void {
  try {
    const daftar = muatRiwayat();
    // hindari duplikasi beruntun: analisa ulang sumber & judul sama
    // dalam 2 detik menimpa entri sebelumnya
    const sekarang = Date.now();
    const tanpaDuplikat = daftar.filter(
      (r) => !(r.sumber === sumber && r.judul === judul && sekarang - r.waktu < 2000),
    );
    const entri: RiwayatAnalisa = {
      id: buatId(),
      waktu: sekarang,
      sumber,
      judul,
      kelas,
      jumlahSiswa: hasil.jumlahSiswa,
      jumlahSoal: hasil.jumlahSoal,
      reliabilitas: hasil.reliabilitas,
      hasil,
    };
    localStorage.setItem(KEY, JSON.stringify([entri, ...tanpaDuplikat].slice(0, MAX_RIWAYAT)));
    umumkan();
  } catch {
    // penyimpanan penuh / tidak tersedia — riwayat opsional, biarkan lewat
  }
}

/** hapus satu entri berdasarkan id */
export function hapusRiwayat(id: string): void {
  try {
    const daftar = muatRiwayat().filter((r) => r.id !== id);
    localStorage.setItem(KEY, JSON.stringify(daftar));
    umumkan();
  } catch {
    // abaikan
  }
}

/** hapus seluruh riwayat */
export function hapusSemuaRiwayat(): void {
  try {
    localStorage.removeItem(KEY);
    umumkan();
  } catch {
    // abaikan
  }
}

/** berlangganan perubahan riwayat — mengembalikan fungsi berhenti */
export function onRiwayatChange(cb: () => void): () => void {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}
