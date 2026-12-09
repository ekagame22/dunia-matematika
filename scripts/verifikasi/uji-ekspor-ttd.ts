// ============================================================
// DUNIA MATEMATIKA — Uji ekspor TANPA blok tanda tangan (v4.13)
// Memastikan dokumen PDF analisa butir TIDAK lagi memuat blok
// tanda tangan (nama guru · kota · tanggal di kanan bawah) tetapi
// tetap memuat judul, meta, tabel, dan penjelasan. Berhasil →
// tulis juga berkas Excel analisa ke /tmp untuk diverifikasi
// python (zipfile) oleh pemanggil.
// Jalankan: bun scripts/verifikasi/uji-ekspor-ttd.ts
// ============================================================

import { writeFileSync } from 'node:fs';
import { buatContohHasil } from '../../src/lib/analisa/contoh';
import { buatAnalisaPdfDoc } from '../../src/lib/analisa/ekspor';
import { buildPdf } from '../../src/lib/export/pdf';
import { buildXlsxBytes } from '../../src/lib/export/xlsx';

let gagal = 0;
function cek(nama: string, kondisi: boolean): void {
  if (kondisi) console.log(`  OK  ${nama}`);
  else {
    gagal++;
    console.error(`  GAGAL ${nama}`);
  }
}

const identitas = { namaSekolah: 'SMP Negeri 1 Uji', namaGuru: 'Bu Guru Uji', kota: 'Kotabaru' };
const hasil = buatContohHasil();

// ---------- PDF ----------
const pdfBytes = buildPdf(buatAnalisaPdfDoc(hasil, identitas));
const pdfStr = Buffer.from(pdfBytes).toString('latin1');

// dekode seluruh string <hex> Tj dari stream konten → teks dokumen
const teksPdf = (pdfStr.match(/<([0-9A-Fa-f]+)>\s*Tj/g) ?? [])
  .map((m) => Buffer.from(m.match(/<([0-9A-Fa-f]+)>/)![1], 'hex').toString('latin1'))
  .join('\n');

console.log('── PDF analisa (lanskap) ──');
// judul dokumen ditulis HURUF KAPITAL (generator .toUpperCase())
cek('judul dokumen tetap ada', teksPdf.toUpperCase().includes('ANALISA BUTIR SOAL'));
cek('nama sekolah tetap di meta', teksPdf.includes('SMP Negeri 1 Uji'));
cek('nama guru tetap di meta', teksPdf.includes('Bu Guru Uji'));
cek('BLOK TTD: "Guru Mata Pelajaran" TIDAK ada', !teksPdf.includes('Guru Mata Pelajaran'));
cek('BLOK TTD: kota+tanggal TIDAK ada', !teksPdf.includes('Kotabaru,'));
cek('penjelasan hasil tetap ada', teksPdf.includes('Penjelasan Hasil Analisa'));
cek('nomor halaman tetap ada', teksPdf.includes('Halaman 1 dari'));
cek('tidak ada XObject gambar (bekas ttd) di Resources', !pdfStr.includes('/XObject'));
writeFileSync('/tmp/uji-analisa-v413.pdf', pdfBytes);

// ---------- Excel ----------
const xlsxBytes = buildXlsxBytes({
  judul: 'Analisa Butir Soal',
  subjudul: hasil.input.judul,
  identitas,
  meta: [
    { label: 'Sumber', nilai: hasil.input.judul },
    { label: 'Guru', nilai: identitas.namaGuru },
  ],
  kolom: [
    { label: 'No', lebar: 5, align: 'center' },
    { label: 'Jenis', lebar: 14 },
    { label: 'Kunci', lebar: 6, align: 'center' },
  ],
  baris: hasil.butir.map((b) => ({ sel: [b.no, 'PG', b.kunciTampil] })),
  penjelasan: { judul: 'Penjelasan Hasil Analisa', seksi: [{ judul: 'Ringkas', paragraf: ['Isi penjelasan.'] }] },
  catatan: 'Catatan uji.',
  namaFile: 'uji-analisa',
  sheetName: 'Analisa Butir',
});
console.log('── Excel analisa ──');
cek('berkas xlsx dihasilkan (≠ kosong)', xlsxBytes.length > 1000);
writeFileSync('/tmp/uji-analisa-v413.xlsx', xlsxBytes);
console.log('  (berkas Excel ditulis ke /tmp/uji-analisa-v413.xlsx — verifikasi XML oleh python)');

console.log(gagal === 0 ? '\nSEMUA LOLOS' : `\n${gagal} UJI GAGAL`);
process.exit(gagal === 0 ? 0 : 1);
