// ============================================================
// DUNIA MATEMATIKA — Data CONTOH analisa butir (v4.11)
// Satu sumber contoh untuk SEMUA tempat yang memamerkan/mengisi
// data contoh analisa butir soal:
//   • BerandaAnalisa — kartu "contoh & hasilnya" di halaman
//     panduan sebelum guru mulai (angka contoh dihitung dari
//     mesin NYA sehingga selalu konsisten dengan hasil asli),
//   • PanelCepat — tombol "Isi Contoh" (PG seragam & campuran),
//   • tab Analisa Butir panel guru & alat publik #/analisa —
//     tombol "Coba Data Contoh" (langsung tampil hasil).
// 4 soal PG (4 opsi) + 1 esai berskor 10 · 12 siswa — sebaran
// jawaban dirancang menghasilkan variasi kesukaran & daya pembeda
// yang bervariasi (tidak datar semua benar) supaya penjelasan
// contoh terasa nyata.
// ============================================================

import { hitungAnalisa, type AnalisaInput } from './butir';

export const CONTOH_JUDUL = 'Ulangan Bilangan Bulat';
export const CONTOH_KELAS = '7A';

/** [nama, jawaban 4 soal PG, skor esai (maks 10)] — kunci PG: B C A D.
 *  Sebaran dirancang VARIATIF supaya contoh mengajarkan:
 *  S1 mudah · S3 sedang · S2 SUKAR dengan daya pembeda NEGATIF
 *  (dijawab benar justru oleh siswa lemah — contoh soal yang
 *  perlu diganti), plus butir valid & reliabilitas tinggi. */
const CONTOH_SISWA: Array<{ nama: string; pg: [string, string, string, string]; esai: number }> = [
  { nama: 'Aisyah', pg: ['B', 'C', 'A', 'D'], esai: 9 },
  { nama: 'Bima', pg: ['B', 'D', 'A', 'D'], esai: 10 },
  { nama: 'Citra', pg: ['B', 'B', 'A', 'D'], esai: 8 },
  { nama: 'Dimas', pg: ['B', 'A', 'A', 'D'], esai: 9 },
  { nama: 'Eka', pg: ['B', 'B', 'A', 'D'], esai: 8 },
  { nama: 'Farhan', pg: ['B', 'A', 'A', 'C'], esai: 7 },
  { nama: 'Gita', pg: ['B', 'D', 'A', 'D'], esai: 6 },
  { nama: 'Hafiz', pg: ['B', 'B', 'A', 'C'], esai: 7 },
  { nama: 'Intan', pg: ['A', 'C', 'B', 'B'], esai: 4 },
  { nama: 'Joko', pg: ['C', 'C', 'B', 'D'], esai: 3 },
  { nama: 'Kirana', pg: ['A', 'B', 'C', 'D'], esai: 5 },
  { nama: 'Laila', pg: ['C', 'D', 'B', 'A'], esai: 2 },
];

/** identitas + kunci contoh (PG kunci B C A D · esai skor maks 10) */
export function buatContohInput(): AnalisaInput {
  return {
    judul: CONTOH_JUDUL,
    kelas: CONTOH_KELAS,
    soal: [
      { no: 1, jenis: 'pg', kunci: 'B', jumlahOpsi: 4, skorMaks: 1 },
      { no: 2, jenis: 'pg', kunci: 'C', jumlahOpsi: 4, skorMaks: 1 },
      { no: 3, jenis: 'pg', kunci: 'A', jumlahOpsi: 4, skorMaks: 1 },
      { no: 4, jenis: 'pg', kunci: 'D', jumlahOpsi: 4, skorMaks: 1 },
      { no: 5, jenis: 'esai', kunci: null, skorMaks: 10 },
    ],
    siswa: CONTOH_SISWA.map(({ nama, pg, esai }) => ({
      nama,
      kelas: CONTOH_KELAS,
      jawaban: [...pg, esai],
    })),
  };
}

/** hasil contoh SIAP PAKAI — dihitung mesin nyata + catatan contoh */
export function buatContohHasil() {
  const h = hitungAnalisa(buatContohInput());
  h.catatan.unshift(
    'Ini contoh data bawaan (5 soal · 12 siswa) — angka hasilnya dihitung mesin analisa yang sama dengan data aslimu nanti.',
  );
  return h;
}

/** teks siap-tempel untuk mode "Ketik Cepat" PG seragam 4 soal —
 *  v4.11: JAWABAN SAJA tanpa nama (nama otomatis "Siswa 1, 2, …"),
 *  blok rapat per baris — konsisten dengan data contoh lengkap
 *  (kolom PG-nya sama). */
export function buatContohTeksCepat(): { kunci: string; siswa: string } {
  return {
    kunci: 'BCAD',
    siswa: CONTOH_SISWA.map(({ pg }) => pg.join('')).join('\n'),
  };
}

/** teks siap-tempel untuk mode "Ketik Cepat" CAMPURAN (v4.11):
 *  pola 4 PG + 1 esai (PPPPE), kunci rapat satu karakter per soal
 *  (esai cukup "-"), jawaban siswa RAPAT TANPA SPASI (v4.15) —
 *  huruf PG menyatu + skor esai di akhir baris ("BCAD9"), dibaca
 *  parser mengikuti pola jenis; kolom PG & skor esai sama dengan
 *  data contoh lengkap, jadi hasil hitungnya identik. */
export function buatContohTeksCampuran(): { pola: string; kunci: string; siswa: string } {
  return {
    pola: 'PPPPE',
    kunci: 'BCAD-',
    siswa: CONTOH_SISWA.map(({ pg, esai }) => `${pg.join('')}${esai}`).join('\n'),
  };
}
