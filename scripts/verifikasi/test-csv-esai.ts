// ============================================================
// Uji v3.15.0 — validasi skor esai CSV kini sama tegas dengan
// XLSX: salah ketik ("delapan") melempar pesan ramah yang menyebut
// baris & soal (dulu diam-diam dihitung 0).
// Jalankan: bun scripts/verifikasi/test-csv-esai.ts
// ============================================================
import { parseCsvTemplate } from '../../src/lib/analisa/template';

// struktur CSV: baris 1 header (Nama/Kelas/S1..), 2 JENIS, 3 KUNCI, 4 SKOR MAKS, 5+ siswa
const CSV_SAH = [
  'Nama Siswa;Kelas;S1;S2',
  'JENIS;;PG;ESAI',
  'KUNCI;;A;',
  'SKOR MAKS;;1;10',
  'Budi;7A;A;8,5',
  'Siti;7A;B;7',
].join('\n');

const CSV_SALAH = [
  'Nama Siswa;Kelas;S1;S2',
  'JENIS;;PG;ESAI',
  'KUNCI;;A;',
  'SKOR MAKS;;1;10',
  'Budi;7A;A;delapan',
].join('\n');

// parseCsvTemplate menerima Baris[] (baris sudah dipilah kolom oleh bacaCsv)
const keBaris = (csv: string) => csv.split('\n').map((l) => l.split(';'));

// 1) skor esai sah (koma desimal) tetap terbaca
const sah = parseCsvTemplate(keBaris(CSV_SAH));
const jawabBudi = sah.siswa[0]?.jawaban[1];
if (jawabBudi !== 8.5) throw new Error(`GAGAL: skor esai sah dibaca ${JSON.stringify(jawabBudi)}, harus 8.5`);
console.log('  ✓ skor esai sah "8,5" terbaca 8.5');

// 2) salah ketik → galat eksplisit, bukan senyap-0
let pesan = '';
try {
  parseCsvTemplate(keBaris(CSV_SALAH));
} catch (e) {
  pesan = e instanceof Error ? e.message : String(e);
}
if (!/baris 5/i.test(pesan) || !/soal 2/i.test(pesan)) {
  throw new Error(`GAGAL: pesan galat tidak menyebut baris & soal: "${pesan}"`);
}
if (pesan.includes('delapan')) {
  // teks asli ikut disebut — bagus untuk guru
  console.log('  ✓ pesan menyebut baris, soal, dan isi sel');
} else {
  console.log('  ✓ pesan menyebut baris & soal');
}
console.log(`    "${pesan}"`);

console.log('\nSEMUA UJI ESAI CSV LULUS ✓');
