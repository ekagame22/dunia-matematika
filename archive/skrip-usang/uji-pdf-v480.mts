// Uji byte-level PDF analisa butir v4.8 — pastikan:
//   1. MediaBox LANDSKAP (841.89 x 595.28)
//   2. Teks identitas (nama sekolah · guru · label ttd) ada di stream
//   3. Ttd JPEG (data URL) ikut sebagai XObject DCTDecode
// Jalankan: bun scripts/verifikasi/uji-pdf-v480.mts
import { hitungAnalisa, type AnalisaInput } from '../../src/lib/analisa/butir';
import { buatAnalisaPdfDoc } from '../../src/lib/analisa/ekspor';
import { buildPdf } from '../../src/lib/export/pdf';

// --- input contoh: 2 PG + 1 esai, 5 siswa ---
const input: AnalisaInput = {
  judul: 'Uji Analisa v480',
  kelas: '7A',
  soal: [
    { no: 1, jenis: 'pg', kunci: 'A', jumlahOpsi: 4, skorMaks: 1 },
    { no: 2, jenis: 'pg', kunci: 'B', jumlahOpsi: 4, skorMaks: 1 },
    { no: 3, jenis: 'esai', kunci: '2', skorMaks: 2 },
  ],
  siswa: [
    { nama: 'Ams', kelas: '7A', jawaban: ['A', 'B', 2] },
    { nama: 'Bay', kelas: '7A', jawaban: ['A', 'B', 1] },
    { nama: 'Cin', kelas: '7A', jawaban: ['A', 'A', 2] },
    { nama: 'Dew', kelas: '7A', jawaban: ['A', 'C', 0] },
    { nama: 'Eka', kelas: '7A', jawaban: ['C', 'D', null] },
  ],
};

const hasil = hitungAnalisa(input);

// ttd JPEG 1x1 piksel (data URL minimal) untuk menguji XObject
const TTD_1PX =
  'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAABAAEDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD3+iiigD//2Q==';

const identitas = {
  namaSekolah: 'SMP Uji Coba',
  namaGuru: 'Bapak Guru Uji',
  kota: 'Bandung',
  ttdImage: TTD_1PX,
};

const bytes = buildPdf(buatAnalisaPdfDoc(hasil, identitas));
const latin = Buffer.from(bytes).toString('latin1');

/** dekode seluruh teks <hex> Tj jadi string untuk pencarian */
function dekodeTeks(pdf: string): string {
  let out = '';
  for (const m of pdf.matchAll(/<([0-9a-f]+)> Tj/g)) {
    out += Buffer.from(m[1], 'hex').toString('latin1');
  }
  return out;
}
const teks = dekodeTeks(latin);

let gagal = 0;
const cek = (nama: string, kondisi: boolean) => {
  console.log(`${kondisi ? 'OK ' : 'GAGAL'}  ${nama}`);
  if (!kondisi) gagal++;
};

cek('MediaBox lanskap 841.89 x 595.28', /\/MediaBox \[0 0 841\.89 595\.28\]/.test(latin));
cek('judul dokumen "ANALISA BUTIR SOAL"', teks.includes('ANALISA BUTIR SOAL'));
cek('nama sekolah di meta', teks.includes('SMP Uji Coba'));
cek('nama guru di meta', teks.includes('Bapak Guru Uji'));
cek('label tanda tangan "Guru Mata Pelajaran"', teks.includes('Guru Mata Pelajaran'));
cek('kota + tanggal ttd ("Bandung,")', teks.includes('Bandung,'));
cek('XObject ttd DCTDecode ada', /\/Filter \/DCTDecode/.test(latin));
cek('kolom Rekomendasi tercetak', teks.includes('Rekomendasi'));
cek('12 kolom (Kategori r ada)', teks.includes('Kategori r'));
cek('penjelasan bernomor "1. "', /\n?1\. /.test(teks.slice(teks.indexOf('Penjelasan Hasil Analisa'))));

console.log(gagal === 0 ? '\nSEMUA UJI LULUS ✓' : `\n${gagal} UJI GAGAL ✗`);
process.exit(gagal === 0 ? 0 : 1);
