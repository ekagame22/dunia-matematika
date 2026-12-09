// ============================================================
// UJI PDF v2.11: status berwarna (hijau Tuntas / merah Belum)
// + verifikasi byte %PDF dan struktur dasar.
// ============================================================
import { writeFileSync } from 'node:fs';

let captured: Uint8Array | null = null;
class FakeBlob {
  constructor(parts: unknown[]) {
    captured = new Uint8Array(parts[0] as Uint8Array);
  }
}
(globalThis as any).Blob = FakeBlob;
// Pertahankan constructor URL asli (dipakai loader tsx); cukup tambahkan
// createObjectURL/revokeObjectURL agar exportPdf tidak error di Node.
const URLAsli = globalThis.URL;
(globalThis as any).URL = class extends URLAsli {
  static createObjectURL() { return 'blob:fake'; }
  static revokeObjectURL() {}
};
(globalThis as any).document = {
  createElement: () => ({ click() {}, remove() {}, set href(v: any) {}, set download(v: any) {} }),
  body: { appendChild() {} },
};

const { exportPdf } = await import('../../src/lib/export/pdf.ts');

exportPdf({
  judul: 'Rekap Nilai Latihan',
  subjudul: 'Latihan: Lathan Operasi Bilangan Bulat',
  identitas: { namaSekolah: 'MTsN 1 Melawi', namaGuru: 'Dian Lestari S.Pd', kota: 'Tanah Pinoh' },
  pakaiKop: false,
  pakaiTtd: true,
  meta: [
    { label: 'Nama Kegiatan', nilai: 'Lathan Operasi Bilangan Bulat' },
    { label: 'Kelas', nilai: 'Kelas 7' },
    { label: 'KKM', nilai: '70' },
  ],
  kolom: [
    { label: 'No', lebar: 5, align: 'center' },
    { label: 'Nama Siswa', lebar: 26 },
    { label: 'Kelas', lebar: 7, align: 'center' },
    { label: 'Tertinggi', lebar: 12, align: 'center' },
    { label: 'Status', lebar: 16, align: 'center' },
  ],
  baris: Array.from({ length: 30 }, (_, i) => ({
    sel: [i + 1, `Siswa ${i + 1}`, '7B', [100, 90, 80, 70, 60, 55][i % 6], i % 6 < 3 ? 'Tuntas' : 'Belum'],
  })),
  catatan: 'Uji status berwarna.',
  ttd: { label: 'Guru Mata Pelajaran', nama: 'Dian Lestari S.Pd', kota: 'Tanah Pinoh' },
  namaFile: 'uji-pdf-baru',
});

if (!captured) {
  console.error('GAGAL: blob tidak tertangkap');
  process.exit(1);
}
writeFileSync('/home/z/my-project/scripts/hasil/uji-pdf-baru.pdf', captured);
const head = new TextDecoder().decode(captured.slice(0, 8));
console.log('OK uji-pdf-baru.pdf', captured.length, 'bytes | header:', JSON.stringify(head));
// cek warna status muncul di stream (rg hijau 0.11 0.48 0.24 / merah 0.78 0.16 0.16)
const txt = new TextDecoder().decode(captured);
console.log('hijau status ada:', txt.includes('0.110 0.480 0.240'));
console.log('merah status ada:', txt.includes('0.780 0.160 0.160'));
