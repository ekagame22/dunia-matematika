// ============================================================
// DUNIA MATEMATIKA — Uji unit penamaan berkas ekspor (v4)
// Mengunci skema singkat & padat: slugFile, stempelTanggal,
// namaFileEkspor, dan nama berkas tiap jenis ekspor.
// Jalankan: bun scripts/verifikasi/test-naming.ts
// ============================================================
import { slugFile, stempelTanggal, namaFileEkspor, stempelTanggalAngka } from '../../src/lib/export/naming';

let gagal = 0;
function cek(nama: string, dapat: unknown, harap: unknown): void {
  const lulus = dapat === harap;
  if (!lulus) gagal++;
  console.log(`${lulus ? 'LULUS' : 'GAGAL'} — ${nama}`);
  if (!lulus) console.log(`        dapat : ${JSON.stringify(dapat)}\n        harap : ${JSON.stringify(harap)}`);
}

// ---- slugFile: spasi & karakter tidak aman → tanda hubung ----
cek('slugFile spasi→tanda hubung', slugFile('Latihan Operasi Bilangan Bulat'), 'Latihan-Operasi-Bilangan-Bulat');
cek('slugFile koma dibuang', slugFile('3 Kegiatan, semua'), '3-Kegiatan-semua');
cek('slugFile titik dua dilarang', slugFile('Contoh: Ulangan Bilangan Bulat'), 'Contoh-Ulangan-Bilangan-Bulat');
cek('slugFile tanda hubung ganda dirapatkan', slugFile('A  --  B'), 'A-B');
cek('slugFile pangkas maks', slugFile('J'.repeat(100), 64), 'J'.repeat(64));
cek('slugFile idempoten', slugFile(slugFile('X : Y , Z — W')), slugFile('X : Y , Z — W'));
cek('slugFile kosong → kosong', slugFile('   '), '');

// ---- stempel ----
const d = new Date();
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
cek('stempelTanggal', stempelTanggal(), `${BULAN[d.getMonth()]}${d.getDate()}`);
const pad = (n: number) => String(n).padStart(2, '0');
cek('stempelTanggalAngka', stempelTanggalAngka(), `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`);

// ---- namaFileEkspor: susunan <prefix>-<judul>[-<kelas>][-<stempel>] ----
cek('nilai siswa', namaFileEkspor('Nilai', 'Budi Saputra', { kelas: '7A', stempel: 'Okt24' }), 'Nilai-Budi-Saputra-7A-Okt24');
cek('analisa tanpa kelas/stempel', namaFileEkspor('Analisa', 'Contoh: Ulangan Bilangan Bulat'), 'Analisa-Contoh-Ulangan-Bilangan-Bulat');
cek('soal + kunci', namaFileEkspor('Soal-kunci', 'Latihan Operasi Bilangan Bulat'), 'Soal-kunci-Latihan-Operasi-Bilangan-Bulat');
cek('multi-kegiatan', namaFileEkspor('Nilai', '3-kegiatan', { kelas: 'semua', stempel: 'Okt24' }), 'Nilai-3-kegiatan-semua-Okt24');
cek('judul kosong dipaksa', namaFileEkspor('Nilai', '  '), 'Nilai');

// ---- skema lengkap per jenis ekspor (kunci regresi v4) ----
cek('E1 analisa xlsx/pdf', namaFileEkspor('Analisa', 'Ulangan Bilangan Bulat Bab 1'), 'Analisa-Ulangan-Bilangan-Bulat-Bab-1');
cek('E2 soal hanya soal', namaFileEkspor('Soal', 'Latihan 1 Bilangan Bulat'), 'Soal-Latihan-1-Bilangan-Bulat');
cek('E3 soal+kunci', namaFileEkspor('Soal-kunci', 'Latihan 1 Bilangan Bulat'), 'Soal-kunci-Latihan-1-Bilangan-Bulat');
cek('E4 nilai 1 latihan', namaFileEkspor('Nilai', 'Latihan 1 Bilangan Bulat', { kelas: '7', stempel: 'Okt24' }), 'Nilai-Latihan-1-Bilangan-Bulat-7-Okt24');
cek('E5 panjang dipangkas 64', slugFile(namaFileEkspor('Nilai', 'U'.repeat(90), { kelas: '7', stempel: 'Okt24' })).length <= 64, true);

console.log(gagal === 0 ? '\nSEMUA UJI NAMA BERKAS LULUS' : `\n${gagal} UJI GAGAL`);
process.exit(gagal === 0 ? 0 : 1);
