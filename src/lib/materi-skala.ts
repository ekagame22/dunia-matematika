// ============================================================
// DUNIA MATEMATIKA — Ukuran huruf materi (v6.0)
// Siswa (dan guru) bisa memperbesar / memperkecil huruf isi
// materi langsung dari halaman materi. Skala tersimpan di
// perangkat, jadi pilihan ini ikut terpakai di materi lain.
//   • 87,5% … 137,5% (langkah 6,25% = tepat 1px pada huruf 16px)
//   · diterapkan lewat variabel CSS --materi-skala yang dibaca
//     kelas .materi-html (font-size: calc(16px * skala))
// ============================================================

export const SKALA_KEY = 'materi-mtk-skala-v1';
export const SKALA_MIN = 0.875;
export const SKALA_MAKS = 1.375;
export const SKALA_LANGKAH = 0.0625;

// Skala dihitung dalam SATUAN LANGKAH bilangan bulat (1 langkah = 1/16).
// Kelipatan 1/16 tepat tersimpan di bilangan pecahan biner, sehingga
// "100% → 112,5% → 100%" tidak menyisakan galat. (Versi awal menjumlah
// 0,0625 lalu membulatkan ke 3 desimal: 1 + 0,0625 jadi 1,063, label
// tercetak "112,6%", dan tombol A− tidak pernah nonaktif di batas
// minimum.)
const LANGKAH_MIN = Math.round(SKALA_MIN / SKALA_LANGKAH); // 14 → 87,5%
const LANGKAH_MAKS = Math.round(SKALA_MAKS / SKALA_LANGKAH); // 22 → 137,5%
const keLangkah = (skala: number) => Math.min(LANGKAH_MAKS, Math.max(LANGKAH_MIN, Math.round(skala / SKALA_LANGKAH)));
const keSkala = (langkah: number) => langkah * SKALA_LANGKAH;

/** Skala tersimpan di perangkat — 1 (ukuran normal) bila belum pernah diatur */
export function muatSkala(): number {
  try {
    const v = Number(localStorage.getItem(SKALA_KEY));
    if (Number.isFinite(v) && v >= SKALA_MIN && v <= SKALA_MAKS) return keSkala(keLangkah(v));
  } catch {
    // penyimpanan tidak tersedia — pakai ukuran normal
  }
  return 1;
}

export function simpanSkala(skala: number): void {
  try {
    if (skala === 1) localStorage.removeItem(SKALA_KEY);
    else localStorage.setItem(SKALA_KEY, String(skala));
  } catch {
    // penyimpanan tidak tersedia — cukup berlaku untuk sesi ini
  }
}

/** Geser skala satu langkah (−1 = perkecil, +1 = perbesar), tetap di dalam batas */
export function geserSkala(skala: number, arah: -1 | 1): number {
  return keSkala(keLangkah(skala) + arah);
}

/** Apakah tombol arah itu masih bisa ditekan (belum di batas)? */
export function bisaGeser(skala: number, arah: -1 | 1): boolean {
  const langkah = keLangkah(skala);
  return arah < 0 ? langkah > LANGKAH_MIN : langkah < LANGKAH_MAKS;
}

/** Label persen untuk pembaca layar, mis. "112,5%" */
export function labelSkala(skala: number): string {
  return `${(skala * 100).toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`;
}
