// ============================================================
// UJI: hasilkan xlsx ekspor persis seperti UI (mode latihan)
// dengan data produksi realistis, lalu simpan ke /tmp untuk
// divalidasi Python (openpyxl + zipfile + lxml).
// ============================================================
import { readFileSync, writeFileSync } from 'node:fs';

// ---- stub DOM agar exportXlsx jalan di Node/Bun ----
let captured: Uint8Array | null = null;
class FakeBlob {
  parts: unknown[];
  opts: unknown;
  constructor(parts: unknown[], opts: unknown) {
    this.parts = parts;
    this.opts = opts;
    const buf = parts[0] as Uint8Array;
    captured = new Uint8Array(buf); // salin
  }
}
(globalThis as any).Blob = FakeBlob;
// Pertahankan constructor URL asli (dipakai loader tsx); cukup tambahkan
// createObjectURL/revokeObjectURL agar exportXlsx tidak error di Node.
const URLAsli = globalThis.URL;
(globalThis as any).URL = class extends URLAsli {
  static createObjectURL() { return 'blob:fake'; }
  static revokeObjectURL() {}
};
(globalThis as any).document = {
  createElement: () => ({ click() {}, remove() {}, set href(v: any) {}, set download(v: any) {} }),
  body: { appendChild() {} },
};

const { exportXlsx } = await import('../../src/lib/export/xlsx.ts');

// ---- data persis produksi (latihan "Lathan Operasi Bilangan Bulat", 30 attempt) ----
const NAMA = [
  'Adinda Putri', 'Aisyah Nur Fadilah', 'Alex Saputra', 'Alfin Syahputra', 'Andini Rahma',
  'Anisa Wulandari', 'Apriliana', 'Aulia Safitri', 'Bayu Anggara', 'Berliana Putri',
  'Christoper', 'Dafa Alfarizi', 'Dinda Kurnia', 'Erik Saputra', 'Farel Ikhlas',
  'Febriyanti', 'Fitriani', 'Gita Ramadhani', 'Hendra Wijaya', 'Ika Puspita',
  'Indah Permatasari', 'Irfan Hakim', 'Jihan Aulia', 'Kartika Sari', 'Kevin Aditya',
  'Lestari', 'Mila Oktaviani', 'Nabila Zahra', 'Rizky Pratama', 'Siti Aminah',
];
const baris = NAMA.map((nama, i) => {
  const score = [100, 90, 80, 70, 60, 55][i % 6];
  return {
    sel: [i + 1, nama, '7B', i % 2 === 0 ? 2 : 1, score, score >= 70 ? 'Tuntas' : 'Belum Tuntas'],
  };
});

exportXlsx({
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
  baris,
  catatan: 'Rekap satu latihan — nilai dipakai: NILAI TERTINGGI. Diekspor 9 Okt 2026.',
  ttd: { label: 'Guru Mata Pelajaran', nama: 'Dian Lestari S.Pd', kota: 'Tanah Pinoh' },
  namaFile: 'uji-rekap',
  sheetName: 'Rekap Kelas 7B',
});

if (!captured) {
  console.error('GAGAL: blob tidak tertangkap');
  process.exit(1);
}
writeFileSync('/home/z/my-project/scripts/hasil/uji-rekap.xlsx', captured);
console.log('OK: /home/z/my-project/scripts/hasil/uji-rekap.xlsx', captured.length, 'bytes');
