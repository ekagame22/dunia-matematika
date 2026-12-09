// ============================================================
// DUNIA MATEMATIKA — Utilitas nama berkas ekspor (BERSAMA)
// Dipakai oleh generator Excel (xlsx.ts), PDF (pdf.ts), ekspor
// analisa/soal/nilai, dan backup — supaya aturan penamaan hanya
// ada di SATU tempat.
//
// Aturan v4: nama berkas SINGKAT & PADAT —
//   • karakter tidak aman (+ koma/titik-koma) → tanda hubung
//   • spasi → tanda hubung (nama rapi di semua OS/pramban)
//   • tanda hubung ganda dirapatkan, dipangkas maks 64 karakter
//   • stempel tanggal singkat "Okt24" (bukan ISO panjang)
// ============================================================

/** Nama bulan Indonesia singkat — dipakai stempel nama berkas */
const BULAN_PENDEK = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

/** Stempel tanggal singkat untuk nama berkas — mis. "Okt24" */
export function stempelTanggal(): string {
  const d = new Date();
  return `${BULAN_PENDEK[d.getMonth()]}${d.getDate()}`;
}

/** Stempel tahun-bulan-tanggal padat tanpa pemisah — mis. "20261024" */
export function stempelTanggalAngka(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
}

/**
 * Slug nama berkas: hanya karakter aman + tanda hubung.
 * Idempoten — boleh dipanggil dua kali hasil tetap sama.
 */
export function slugFile(s: string, maks = 64): string {
  return s
    .replace(/[\\/:*?"<>|,;]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^[.\s-]+/, '')
    .slice(0, maks)
    .replace(/-+$/, '')
    .trim();
}

/**
 * Nama berkas ekspor seragam: "<prefix>-<judul>[-<kelas>][-<stempel>]".
 * Semua bagian digabung lalu dislug sekali — hasil singkat, padat,
 * dan konsisten antar jenis ekspor (nilai / analisa / soal).
 */
export function namaFileEkspor(prefix: string, judul: string, opsi?: { kelas?: string; stempel?: string }): string {
  const bagian = [prefix, judul, opsi?.kelas, opsi?.stempel].filter((b): b is string => Boolean(b && b.trim()));
  return slugFile(bagian.join('-'));
}
