// ============================================================
// UJI v2: hasilkan xlsx via buildXlsxBytes murni (mode latihan
// & siswa) lalu simpan untuk divalidasi Python + LibreOffice.
// ============================================================
import { writeFileSync } from 'node:fs';
import { buildXlsxBytes } from '../../src/lib/export/xlsx.ts';

const NAMA = [
  'Adinda Putri', 'Aisyah Nur Fadilah', 'Alex Saputra', 'Alfin Syahputra', 'Andini Rahma',
  'Anisa Wulandari', 'Apriliana', 'Aulia Safitri', 'Bayu Anggara', 'Berliana Putri',
  'Christoper', 'Dafa Alfarizi', 'Dinda Kurnia', 'Erik Saputra', 'Farel Ikhlas',
  'Febriyanti', 'Fitriani', 'Gita Ramadhani', 'Hendra Wijaya', 'Ika Puspita',
  'Indah Permatasari', 'Irfan Hakim', 'Jihan Aulia', 'Kartika Sari', 'Kevin Aditya',
  'Lestari', 'Mila Oktaviani', 'Nabila Zahra', 'Rizky Pratama', 'Siti Aminah',
];

// ---- mode latihan (tabel polos + AutoFilter) ----
const barisLatihan = NAMA.map((nama, i) => {
  const score = [100, 90, 80, 70, 60, 55][i % 6];
  return {
    sel: [i + 1, nama, '7B', i % 2 === 0 ? 2 : 1, score, score >= 70 ? 'Tuntas' : 'Belum'],
  };
});
const docLatihan = {
  judul: 'Rekap Nilai Latihan/Ulangan',
  subjudul: 'Latihan: Lathan Operasi Bilangan Bulat',
  identitas: { namaSekolah: 'MTsN 1 Melawi', namaGuru: 'Dian Lestari S.Pd', kota: 'Tanah Pinoh' },
  pakaiKop: false,
  pakaiTtd: true,
  meta: [
    { label: 'Nama Kegiatan', nilai: 'Lathan Operasi Bilangan Bulat' },
    { label: 'Jenis', nilai: 'Latihan' },
    { label: 'Kelas', nilai: 'Kelas 7' },
    { label: 'KKM', nilai: '70' },
    { label: 'Jumlah Siswa', nilai: '30' },
  ],
  kolom: [
    { label: 'No', lebar: 5, align: 'center' },
    { label: 'Nama Siswa', lebar: 26 },
    { label: 'Kelas', lebar: 7, align: 'center' },
    { label: 'Percobaan', lebar: 11, align: 'center' },
    { label: 'Tertinggi', lebar: 12, align: 'center' },
    { label: 'Status', lebar: 16, align: 'center' },
  ],
  baris: barisLatihan,
  catatan: 'Rekap satu latihan — nilai dipakai: NILAI TERTINGGI. Diekspor 9 Okt 2026.',
  ttd: { label: 'Guru Mata Pelajaran', nama: 'Dian Lestari S.Pd', kota: 'Tanah Pinoh' },
  namaFile: 'uji-rekap-baru',
  sheetName: 'Rekap Kelas 7B',
};
writeFileSync('/home/z/my-project/scripts/hasil/uji-rekap-baru.xlsx', buildXlsxBytes(docLatihan));
console.log('OK latihan:', 'uji-rekap-baru.xlsx');

// ---- mode siswa (ada baris sub + bold → TANPA autofilter) ----
const barisSiswa: { sel: (string | number)[]; sub?: boolean; bold?: boolean }[] = [];
let no = 0;
for (let k = 0; k < 2; k++) {
  barisSiswa.push({ sub: true, sel: [`${k === 0 ? 'Latihan' : 'Ulangan'}: Paket ${k + 1}`] });
  for (let i = 0; i < 3; i++) {
    no += 1;
    const score = [100, 60, 45][i];
    barisSiswa.push({
      sel: [no, `Percobaan ${i + 1}`, score, `${8 - i}/10`, score >= 70 ? 'Tuntas' : 'Belum'],
    });
  }
  barisSiswa.push({ bold: true, sel: ['', 'NILAI TERTINGGI', 100, '', 'Tuntas'] });
}
const docSiswa = {
  ...docLatihan,
  judul: 'Rekap Nilai Siswa',
  subjudul: 'Adinda Putri',
  meta: [
    { label: 'Nama', nilai: 'Adinda Putri' },
    { label: 'Kelas', nilai: '7B' },
    { label: 'Total Percobaan', nilai: '6' },
  ],
  kolom: [
    { label: 'No', lebar: 5, align: 'center' },
    { label: 'Uraian', lebar: 26 },
    { label: 'Nilai', lebar: 9, align: 'center' },
    { label: 'Benar', lebar: 9, align: 'center' },
    { label: 'Status', lebar: 15, align: 'center' },
  ],
  baris: barisSiswa,
  namaFile: 'uji-rekap-siswa-baru',
  sheetName: 'Nilai 7B',
};
writeFileSync('/home/z/my-project/scripts/hasil/uji-rekap-siswa-baru.xlsx', buildXlsxBytes(docSiswa));
console.log('OK siswa:', 'uji-rekap-siswa-baru.xlsx');

// ---- mode dengan KOP aktif + judul sheet dengan apostrof ----
writeFileSync(
  '/home/z/my-project/scripts/hasil/uji-rekap-kop.xlsx',
  buildXlsxBytes({ ...docLatihan, pakaiKop: true, sheetName: "D'Nilai 7B" }),
);
console.log('OK kop:', 'uji-rekap-kop.xlsx');
