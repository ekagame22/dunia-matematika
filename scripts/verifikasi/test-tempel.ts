// ============================================================
// DUNIA MATEMATIKA — Uji parser Ketik/Tempel Cepat (v4.11)
// Memastikan parseSiswaCepat & parseKunciCepat memahami semua
// format masukan guru: koma, titik koma, tab, spasi, rapat per
// huruf, desimal koma, tanda kosong, baris tanpa nama (nama
// otomatis "Siswa N" — format utama v4.11), jenis CAMPURAN per
// soal (pola PPPEE — PG + esai + BS + cocok), kunci campuran satu
// karakter per soal, dan menolak (dengan pesan) baris yang
// jumlahnya tak cocok.
// Jalankan: bun scripts/verifikasi/test-tempel.ts
// Keluar kode 0 = semua lolos.
// ============================================================

import { parseKunciCepat, parseSiswaCepat, normalToken } from '../../src/lib/analisa/tempel';
import type { SoalJenis } from '../../src/lib/analisa/butir';

let gagal = 0;
function cek(nama: string, dapat: unknown, harap: unknown): void {
  const a = JSON.stringify(dapat);
  const b = JSON.stringify(harap);
  if (a === b) console.log(`  OK  ${nama}`);
  else {
    gagal++;
    console.error(`  GAGAL ${nama}\n    dapat : ${a}\n    harap : ${b}`);
  }
}

console.log('── normalToken ──');
cek('PG huruf kecil', normalToken('b', 'pg'), 'B');
cek('PG kosong -', normalToken('-', 'pg'), '');
cek('PG x = kosong', normalToken('x', 'pg'), '');
cek('PG tak valid F', normalToken('F', 'pg'), null);
cek('BS benar', normalToken('benar', 'bs'), 'B');
cek('BS s', normalToken('s', 'bs'), 'S');
cek('esai desimal koma', normalToken('7,5', 'esai'), '7.5');
cek('esai tak valid', normalToken('abc', 'esai'), null);

console.log('── parseKunciCepat ──');
cek('kunci rapat BCAD', parseKunciCepat('BCAD', 4, 'pg').kunci, ['B', 'C', 'A', 'D']);
cek('kunci koma', parseKunciCepat('b, c, a, d', 4, 'pg').kunci, ['B', 'C', 'A', 'D']);
cek('kunci spasi', parseKunciCepat('B C A D', 4, 'pg').kunci, ['B', 'C', 'A', 'D']);
cek('kunci kosong', parseKunciCepat('', 4, 'pg').kunci, ['', '', '', '']);
cek('kunci salah panjang → galat', parseKunciCepat('BCA', 4, 'pg').galat !== null, true);
cek('kunci BS kata', parseKunciCepat('benar salah benar', 3, 'bs').kunci, ['B', 'S', 'B']);
cek('kunci BS rapat', parseKunciCepat('BSB', 3, 'bs').kunci, ['B', 'S', 'B']);

console.log('── parseSiswaCepat ──');
// koma + rapat
let r = parseSiswaCepat('Rina, BCAD\nDoni, BCAD', 4, 'pg');
cek('rapat: 2 baris sehat', [r.baris.length, r.galat], [2, null]);
cek('rapat: nama & jawaban', [r.baris[0].nama, r.baris[0].jawab], ['Rina', ['B', 'C', 'A', 'D']]);
// titik koma + spasi
r = parseSiswaCepat('Rina; B C A D\nDoni;B C A D', 4, 'pg');
cek('spasi: sehat', [r.baris.length, r.galat], [2, null]);
// koma terpisah
r = parseSiswaCepat('Rina, B, C, A, D', 4, 'pg');
cek('koma terpisah', r.baris[0].jawab, ['B', 'C', 'A', 'D']);
// esai desimal koma dengan pemisah titik koma
r = parseSiswaCepat('Rina; 7,5; 8; 10\nDoni; 6; 9; 8', 3, 'esai');
cek('esai desimal koma', [r.baris[0].jawab, r.galat], [['7.5', '8', '10'], null]);
// tanda kosong di tengah
r = parseSiswaCepat('Rina, B, -, A, D', 4, 'pg');
cek('tanda kosong - = tidak dijawab', r.baris[0].jawab, ['B', '', 'A', 'D']);
// tanpa nama → nama otomatis
r = parseSiswaCepat('BCAD\nACAD', 4, 'pg');
cek('tanpa nama: nama otomatis', [r.baris[0].nama, r.baris[1].nama], ['Siswa 1', 'Siswa 2']);
cek('tanpa nama: jawaban benar', r.baris[1].jawab, ['A', 'C', 'A', 'D']);
// jumlah tak cocok → masalah
r = parseSiswaCepat('Rina, BCA', 4, 'pg');
cek('jumlah tak cocok: ditandai', [r.baris[0].masalah !== null, r.galat !== null], [true, true]);
// token tak dikenali → masalah
r = parseSiswaCepat('Rina, B, Z, A, D', 4, 'pg');
cek('token tak dikenali: ditandai', [r.baris[0].jawab, r.baris[0].masalah !== null], [['B', '', 'A', 'D'], true]);
// baris kosong diabaikan
r = parseSiswaCepat('\n\nRina, BCAD\n\n', 4, 'pg');
cek('baris kosong diabaikan', r.baris.length, 1);
// 12 siswa format campuran
const banyak = parseSiswaCepat(
  ['Aisyah,BCAD', 'Bima; B C A D', 'Citra\tB C A D', 'Doni B C A D'].join('\n'),
  4,
  'pg',
);
cek('campuran format: semua sehat', [banyak.baris.length, banyak.galat], [4, null]);
cek('campuran format: Doni nama utuh', banyak.baris[3].nama, 'Doni');
// nama dua kata + spasi tunggal
const dua = parseSiswaCepat('Budi Santoso B C A D', 4, 'pg');
cek('nama dua kata (heuristik)', [dua.baris[0].nama, dua.baris[0].jawab, dua.baris[0].masalah], [
  'Budi Santoso',
  ['B', 'C', 'A', 'D'],
  null,
]);
// nama + blok rapat — "Rini BCAD"
const rapat = parseSiswaCepat('Rini BCAD', 4, 'pg');
cek('nama + blok rapat', [rapat.baris[0].nama, rapat.baris[0].jawab], ['Rini', ['B', 'C', 'A', 'D']]);
// esai: nama + skor spasi
const esaiSpasi = parseSiswaCepat('Rina 8 7 10\nBudi Santoso 9 8 6', 3, 'esai');
cek('esai nama+skor spasi', [esaiSpasi.baris[0].jawab, esaiSpasi.baris[1].nama, esaiSpasi.galat], [
  ['8', '7', '10'],
  'Budi Santoso',
  null,
]);
// blok rapat salah panjang → masalah
const salahPanjang = parseSiswaCepat('Rini BCA', 4, 'pg');
cek('rapat salah panjang: ditandai', salahPanjang.baris[0].masalah !== null, true);

console.log('── jawaban TANPA NAMA (format utama v4.11) ──');
// PG rapat tanpa nama
let tn = parseSiswaCepat('BCAD\nACAD\nBCAD', 4, 'pg');
cek('PG rapat tanpa nama: nama otomatis', [tn.baris.length, tn.baris[0].nama, tn.baris[2].nama, tn.galat], [
  3,
  'Siswa 1',
  'Siswa 3',
  null,
]);
// esai tanpa nama + desimal koma
 tn = parseSiswaCepat('8 7 10\n7,5 8 9\n6 9 8', 3, 'esai');
cek('esai tanpa nama: nama otomatis + desimal', [tn.baris[0].nama, tn.baris[1].jawab, tn.galat], [
  'Siswa 1',
  ['7.5', '8', '9'],
  null,
]);
// BS kata penuh tanpa nama
 tn = parseSiswaCepat('benar salah benar salah', 4, 'bs');
cek('BS kata tanpa nama', [tn.baris[0].nama, tn.baris[0].jawab], ['Siswa 1', ['B', 'S', 'B', 'S']]);

console.log('── jenis CAMPURAN per soal (pola PPPEE dsb.) ──');
const MIX: SoalJenis[] = ['pg', 'pg', 'pg', 'esai', 'esai'];
// jawaban tanpa nama, pemisah spasi
let m = parseSiswaCepat('B C A 8 9\nB C A 7,5 9\nB C A 6 8', 5, MIX);
cek('campuran tanpa nama: sehat', [m.baris.length, m.baris[0].nama, m.baris[0].jawab, m.galat], [
  3,
  'Siswa 1',
  ['B', 'C', 'A', '8', '9'],
  null,
]);
cek('campuran desimal koma (spasi)', m.baris[1].jawab, ['B', 'C', 'A', '7.5', '9']);
// dengan nama + titik koma
m = parseSiswaCepat('Bima; B; C; A; 8; 9', 5, MIX);
cek('campuran nama + titik koma', [m.baris[0].nama, m.baris[0].jawab], ['Bima', ['B', 'C', 'A', '8', '9']]);
// nama dua kata + heuristik token terakhir
m = parseSiswaCepat('Budi Santoso B C A 8 9', 5, MIX);
cek('campuran nama dua kata', [m.baris[0].nama, m.baris[0].jawab], ['Budi Santoso', ['B', 'C', 'A', '8', '9']]);
// nama satu kata
m = parseSiswaCepat('Bima B C A 8 9', 5, MIX);
cek('campuran nama satu kata', m.baris[0].nama, 'Bima');
// campuran + tanda kosong
m = parseSiswaCepat('B - A 8 -\nB C A - 9', 5, MIX);
cek('campuran tanda kosong', [m.baris[0].jawab, m.baris[0].masalah], [['B', '', 'A', '8', ''], null]);
// RAPAT ditolak bila ada esai (skor bisa >1 angka)
m = parseSiswaCepat('BCA89', 5, MIX);
cek('campuran rapat ditolak (ditandai)', m.baris[0].masalah !== null, true);
// rapat TETAP boleh bila campuran semua pg/bs (jawaban selalu 1 huruf)
m = parseSiswaCepat('Rini BSSD\nBSSD', 4, ['pg', 'bs', 'bs', 'pg']);
cek('campuran semua-dikotomus: rapat + nama', [m.baris[0].nama, m.baris[0].jawab], ['Rini', ['B', 'S', 'S', 'D']]);
cek('campuran semua-dikotomus: rapat tanpa nama', [m.baris[1].nama, m.baris[1].jawab], ['Siswa 2', ['B', 'S', 'S', 'D']]);
// campuran BS + PG + cocok + esai
m = parseSiswaCepat('B A 3 8\nS B 1 0', 4, ['bs', 'pg', 'cocok', 'esai']);
cek('campuran bs+pg+cocok+esai', [m.baris[0].jawab, m.baris[1].jawab, m.galat], [
  ['B', 'A', '3', '8'],
  ['S', 'B', '1', '0'],
  null,
]);
// jawaban tidak cocok jenisnya → ditandai
m = parseSiswaCepat('B Z A 8 9', 5, MIX);
cek('campuran token tak dikenali: ditandai', [m.baris[0].jawab, m.baris[0].masalah !== null], [
  ['B', '', 'A', '8', '9'],
  true,
]);

console.log('── kunci campuran (satu karakter per soal) ──');
cek('kunci campuran BCA--', parseKunciCepat('BCA--', 5, MIX).kunci, ['B', 'C', 'A', '', '']);
cek('kunci campuran tanpa galat', parseKunciCepat('BCA--', 5, MIX).galat, null);
cek('kunci campuran cocok angka', parseKunciCepat('B3A--', 5, ['pg', 'cocok', 'pg', 'esai', 'esai']).kunci, [
  'B',
  '3',
  'A',
  '',
  '',
]);
cek('kunci campuran salah panjang → galat', parseKunciCepat('BCA', 5, MIX).galat !== null, true);
cek('kunci campuran kosong non-esai → galat', parseKunciCepat('BC--9', 5, MIX).galat !== null, true);
cek('kunci campuran spasi dibersihkan', parseKunciCepat('B C A - -', 5, MIX).kunci, ['B', 'C', 'A', '', '']);
cek('kunci campuran kosong semua', parseKunciCepat('', 5, MIX).kunci, ['', '', '', '', '']);
// kunci cocok: angka
cek('normalToken cocok angka', normalToken('3', 'cocok'), '3');
cek('normalToken cocok tak valid', normalToken('x9', 'cocok'), null);

console.log('── v4.13: jawaban PG angka 1–5 → A–E ──');
cek('PG angka 1', normalToken('1', 'pg'), 'A');
cek('PG angka 5', normalToken('5', 'pg'), 'E');
cek('PG angka 6 tak valid', normalToken('6', 'pg'), null);
let na = parseSiswaCepat('1234\n2143', 4, 'pg');
cek('PG rapat angka', [na.baris[0].jawab, na.baris[1].jawab, na.galat], [
  ['A', 'B', 'C', 'D'],
  ['B', 'A', 'D', 'C'],
  null,
]);
na = parseSiswaCepat('1 2 3 4\n2 1 4 3', 4, 'pg');
cek('PG angka + spasi', na.baris[0].jawab, ['A', 'B', 'C', 'D']);
cek('kunci rapat angka', parseKunciCepat('1234', 4, 'pg').kunci, ['A', 'B', 'C', 'D']);

console.log('── v4.13: nomor baris Excel otomatis dibuang ──');
let nb = parseSiswaCepat('1. B C A D\n2. A C A D', 4, 'pg');
cek('nomor titik "1." dibuang', [nb.baris.length, nb.baris[0].jawab, nb.galat], [2, ['B', 'C', 'A', 'D'], null]);
nb = parseSiswaCepat('1) BCAD\n2) ACAD', 4, 'pg');
cek('nomor kurung "1)" dibuang', nb.baris[0].jawab, ['B', 'C', 'A', 'D']);
nb = parseSiswaCepat('1 - B S B\n2 - S B S', 3, 'bs');
cek('nomor strip "1 -" dibuang (BS)', nb.baris[0].jawab, ['B', 'S', 'B']);
nb = parseSiswaCepat('1. Budi B C A D\n2. Sari A C A D', 4, 'pg');
cek('nomor + nama + jawaban', [nb.baris[0].nama, nb.baris[0].jawab], ['Budi', ['B', 'C', 'A', 'D']]);
// skor desimal "1.5" TIDAK boleh terpotong sebagai nomor baris
nb = parseSiswaCepat('1.5 8 9\n7 8 9', 3, 'esai');
cek('desimal 1.5 utuh (bukan nomor baris)', [nb.baris[0].jawab, nb.galat], [['1.5', '8', '9'], null]);

console.log('── v4.13: normalisasi spasi aneh (NBSP/zero-width) ──');
const nbsp = parseSiswaCepat('B\u00A0C\u00A0A\u00A0D\nB\u200BCBAD'.replace('B\u200BCBAD', 'ACAD'), 4, 'pg');
cek('NBSP diperlakukan spasi', nbsp.baris[0].jawab, ['B', 'C', 'A', 'D']);

console.log('── v4.13: pesan masalah menyebut nomor baris ──');
const mb = parseSiswaCepat('B C A D\nB C A', 4, 'pg');
cek('pesan menyebut "Baris 2"', mb.baris[1].masalah?.startsWith('Baris 2:') ?? false, true);

console.log('── v4.13: DETEKSI JUMLAH SOAL OTOMATIS ──');
import { deteksiJumlahSoal } from '../../src/lib/analisa/tempel';
cek('deteksi: PG rapat tanpa nama', deteksiJumlahSoal('BCAD\nACAD\nBCAD', 'pg'), 4);
cek('deteksi: PG spasi + nama', deteksiJumlahSoal('Budi B C A D\nSari A C A D\nRini B C A D', 'pg'), 4);
cek('deteksi: nama + rapat', deteksiJumlahSoal('Rini BCAD\nDoni ACAD', 'pg'), 4);
cek('deteksi: esai desimal koma', deteksiJumlahSoal('8 7 10\n7,5 8 9\n6 9 8', 'esai'), 3);
cek('deteksi: BS kata penuh', deteksiJumlahSoal('benar salah benar\nsalah benar salah', 'bs'), 3);
cek('deteksi: dengan nomor baris', deteksiJumlahSoal('1. B C A D\n2. A C A D', 'pg'), 4);
cek('deteksi: campuran array → null', deteksiJumlahSoal('B C A 8 9', ['pg', 'pg', 'pg', 'esai', 'esai']), null);
cek('deteksi: teks kosong → null', deteksiJumlahSoal('', 'pg'), null);
cek('deteksi: sampah → null', deteksiJumlahSoal('qwertyuiop\nasdfghjkl', 'pg'), null);
// satu baris bermasalah di antara banyak baris sehat tetap terdeteksi (ambang 90%)
cek(
  'deteksi: 1 baris rusak dari 10 tetap terdeteksi',
  deteksiJumlahSoal('BCAD\nACAD\nBCAD\nzzzz\nBCAD\nACAD\nBCAD\nACAD\nBCAD\nACAD', 'pg'),
  4,
);

console.log('── v4.15: FORMAT RAPAT TANPA SPASI (format utama) ──');
// campuran rapat: huruf rapat + skor diakhiri ';' — pola PPPEE
let rp = parseSiswaCepat('BCA8;9\nBCA7,5;9\nBCA6;8', 5, MIX);
cek('campuran rapat: sehat tanpa nama', [rp.baris.length, rp.baris[0].nama, rp.baris[0].jawab, rp.galat], [
  3,
  'Siswa 1',
  ['B', 'C', 'A', '8', '9'],
  null,
]);
cek('campuran rapat: desimal koma', rp.baris[1].jawab, ['B', 'C', 'A', '7.5', '9']);
// skor multi-angka di AKHIR baris tanpa ';' — pola PPPPE
rp = parseSiswaCepat('BCAD10\nBCAD7,5', 5, ['pg', 'pg', 'pg', 'pg', 'esai']);
cek('campuran rapat: skor 2 angka di akhir', rp.baris[0].jawab, ['B', 'C', 'A', 'D', '10']);
cek('campuran rapat: desimal di akhir', rp.baris[1].jawab, ['B', 'C', 'A', 'D', '7.5']);
// campuran rapat + nama (spasi memisahkan nama dari blok jawaban)
rp = parseSiswaCepat('Budi BCA8;9\nSari Dewi BCA7;8', 5, MIX);
cek('campuran rapat + nama', [rp.baris[0].nama, rp.baris[1].nama, rp.baris[0].jawab], [
  'Budi',
  'Sari Dewi',
  ['B', 'C', 'A', '8', '9'],
]);
// campuran rapat + nama lewat titik koma
rp = parseSiswaCepat('Bima;BCA8;9', 5, MIX);
cek('campuran rapat: nama ; jawaban', [rp.baris[0].nama, rp.baris[0].jawab], ['Bima', ['B', 'C', 'A', '8', '9']]);
// pemisah ';' penuh juga terbaca sebagai rapat mengikuti pola
rp = parseSiswaCepat('B;C;A;8;9', 5, MIX);
cek('campuran rapat: ; penuh', rp.baris[0].jawab, ['B', 'C', 'A', '8', '9']);
// tanda kosong: pg '-' di tengah + esai '-' di akhir
rp = parseSiswaCepat('B-A8;-\nBCA-;9', 5, MIX);
cek('campuran rapat: tanda kosong', [rp.baris[0].jawab, rp.baris[1].jawab, rp.galat], [
  ['B', '', 'A', '8', ''],
  ['B', 'C', 'A', '', '9'],
  null,
]);
// pola bs + esai: huruf B/S rapat + skor
rp = parseSiswaCepat('SB8;9\nBS7;10', 4, ['bs', 'bs', 'esai', 'esai']);
cek('campuran bs+esai rapat', [rp.baris[0].jawab, rp.baris[1].jawab], [
  ['S', 'B', '8', '9'],
  ['B', 'S', '7', '10'],
]);
// skor nyambung tanpa ';' tetap DITOLAK (ambigu 89 = 8,9 atau 89?)
rp = parseSiswaCepat('BCA89', 5, MIX);
cek('campuran rapat: skor nyambung → ditandai', rp.baris[0].masalah !== null, true);
// esai seragam rapat ';' — format utama tanpa nama
rp = parseSiswaCepat('8;7,5;10\n6;9;8', 3, 'esai');
cek('esai rapat ;: tanpa nama', [rp.baris[0].nama, rp.baris[0].jawab, rp.galat], [
  'Siswa 1',
  ['8', '7.5', '10'],
  null,
]);
// esai rapat ';' + nama
rp = parseSiswaCepat('Rina;8;7,5;10\nDoni;6;9;8', 3, 'esai');
cek('esai rapat ;: nama ; skor', [rp.baris[0].nama, rp.baris[1].jawab], ['Rina', ['6', '9', '8']]);
// BS rapat tetap
rp = parseSiswaCepat('BSBSB\nSSBBB', 5, 'bs');
cek('BS rapat tanpa nama', [rp.baris[0].jawab, rp.baris[1].jawab, rp.galat], [
  ['B', 'S', 'B', 'S', 'B'],
  ['S', 'S', 'B', 'B', 'B'],
  null,
]);
// tempelan Excel (tab) TETAP diterima walau format utama rapat
rp = parseSiswaCepat('B\tC\tA\t8\t9\nB\tC\tA\t7,5\t9', 5, MIX);
cek('tempelan Excel tab tetap diterima', [rp.baris[0].jawab, rp.galat], [['B', 'C', 'A', '8', '9'], null]);
// format spasi LAMA tetap diterima (kompatibilitas)
rp = parseSiswaCepat('B C A 8 9', 5, MIX);
cek('format spasi lama tetap diterima', rp.baris[0].jawab, ['B', 'C', 'A', '8', '9']);

console.log(gagal === 0 ? '\nSEMUA LOLOS' : `\n${gagal} UJI GAGAL`);
process.exit(gagal === 0 ? 0 : 1);
