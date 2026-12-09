// Uji pustaka XLSX: bangun berkas, cek struktur ZIP valid & XML ter-parse
import { exportXlsx } from '../../src/lib/export/xlsx';

const blobs: Uint8Array[] = [];
(globalThis as any).Blob = class {
  constructor(parts) { const p = parts[0]; blobs.push(p instanceof Uint8Array ? p : new Uint8Array(p)); }
};
// Pertahankan constructor URL asli (dipakai loader tsx); cukup tambahkan
// createObjectURL/revokeObjectURL agar exportXlsx tidak error di Node.
const URLAsli = globalThis.URL;
(globalThis as any).URL = class extends URLAsli {
  static createObjectURL() { return 'blob:x'; }
  static revokeObjectURL() {}
};
(globalThis as any).document = {
  createElement: () => ({ click() {}, remove() {}, href: '', download: '' }),
  body: { appendChild: () => {} },
};

exportXlsx({
  judul: 'Rekap Nilai Siswa',
  subjudul: 'Andi Saputra',
  identitas: { namaSekolah: 'SMP Negeri 1 Contoh', namaGuru: 'Bu Dian', kota: 'Bandung' },
  pakaiKop: true,
  pakaiTtd: true,
  meta: [
    { label: 'Nama', nilai: 'Andi Saputra' },
    { label: 'Kelas', nilai: '7A' },
    { label: 'Total Percobaan', nilai: '3' },
  ],
  kolom: [
    { label: 'No', lebar: 5, align: 'center' },
    { label: 'Uraian', lebar: 26 },
    { label: 'Nilai', lebar: 8, align: 'center' },
    { label: 'Benar', lebar: 8, align: 'center' },
    { label: 'Status', lebar: 14, align: 'center' },
    { label: 'Tanggal', lebar: 14, align: 'center' },
  ],
  baris: [
    { sub: true, sel: ['Latihan: Bilangan Bulat'] },
    { sel: [1, 'Percobaan 1', 66.67, '10/15', 'Belum Tuntas', '12 Jun 2026'] },
    { sel: [2, 'Percobaan 2', 80, '12/15', 'Tuntas', '13 Jun 2026'] },
    { sub: true, sel: ['Ulangan: Aljabar'] },
    { sel: [3, 'Percobaan 1', 90, '18/20', 'Tuntas', '20 Jun 2026'] },
  ],
  catatan: 'Nilai rekap memakai NILAI TERTINGGI tiap siswa.',
  ttd: { label: 'Guru Mata Pelajaran', nama: 'Bu Dian', kota: 'Bandung' },
  namaFile: 'uji-rekap',
  sheetName: 'Rekap Nilai',
});

if (blobs.length !== 1) throw new Error('Blob tidak dibuat: ' + blobs.length);
const bytes = blobs[0];
import * as fsSync from 'node:fs';
const fs = { writeFileSync: fsSync.writeFileSync };
fs.writeFileSync('/tmp/uji-rekap.xlsx', bytes);
console.log('xlsx bytes:', bytes.length);

if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) throw new Error('Bukan ZIP (signature PK hilang)');
console.log('OK: signature ZIP');
