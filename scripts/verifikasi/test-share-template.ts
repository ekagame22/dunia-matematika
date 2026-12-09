// Uji unit renderShareTemplate — berbagai skenario tepi
import { renderShareTemplate, varsDariInfo, DEFAULT_SHARE_TEMPLATE } from '../../src/lib/share-template';

const varsPenuh: Parameters<typeof renderShareTemplate>[1] = {
  jenis: 'ULANGAN',
  judul: 'Ulangan Bilangan Bulat',
  kelas: '8',
  soal: '20',
  maks: '1x',
  kode: 'ABCD',
  tautan: 'https://contoh.id/#/kelas/8?l=x1',
  waktu: 'Batas waktu 30 menit sejak mulai.',
  jadwal: 'Dibuka 8 Okt · ditutup 10 Okt.',
};

let gagal = 0;
function cek(nama: string, kondisi: boolean, detail?: string) {
  if (!kondisi) {
    gagal += 1;
    console.log(`GAGAL: ${nama}${detail ? ` — ${detail}` : ''}`);
  } else {
    console.log(`ok: ${nama}`);
  }
}

// 1. template kosong → pakai bawaan (lalu tetap dirender)
cek(
  'template kosong → bawaan',
  renderShareTemplate('', varsPenuh) === renderShareTemplate(DEFAULT_SHARE_TEMPLATE, varsPenuh),
);

// 2. semua placeholder terisi
const r2 = renderShareTemplate('J: {jenis} — {judul} kelas {kelas}', varsPenuh);
cek('placeholder terisi', r2 === 'J: ULANGAN — Ulangan Bilangan Bulat kelas 8', r2);

// 3. baris placeholder kosong dibuang, baris kosong asli dipertahankan
const tpl3 = 'A\n{kode}\n\nB\n{waktu}\n{jadwal}\nC';
const r3 = renderShareTemplate(tpl3, { ...varsPenuh, kode: '', waktu: '', jadwal: '' });
cek('baris kosong dibuang, baris asli tetap', r3 === 'A\n\nB\nC', JSON.stringify(r3));

// 4. baris campuran (teks + placeholder kosong) TETAP tampil
const r4 = renderShareTemplate('Catatan: {waktu}', { ...varsPenuh, waktu: '' });
cek('baris campuran tetap tampil', r4 === 'Catatan: ', JSON.stringify(r4));

// 5. token tak dikenal dibiarkan apa adanya
const r5 = renderShareTemplate('halo {foo} dan {bar}', varsPenuh);
cek('token tak dikenal utuh', r5 === 'halo {foo} dan {bar}', r5);

// 6. token berulang
const r6 = renderShareTemplate('{kelas}-{kelas}-{kelas}', { kelas: '9' });
cek('token berulang', r6 === '9-9-9', r6);

// 7. varsDariInfo — latihan tanpa kode/timer/jadwal
const v7 = varsDariInfo({
  kind: 'latihan',
  title: 'Latihan A',
  kelas: 7,
  count: 10,
  accessCode: undefined,
  timeLimit: null,
  openAt: null,
  closeAt: null,
  tautan: 'https://x.id',
});
cek(
  'varsDariInfo tanpa syarat',
  v7.kode === '' && v7.waktu === '' && v7.jadwal === '' && v7.maks === '2x',
);

// 8. varsDariInfo — ulangan + kode + timer + jadwal
const v8 = varsDariInfo({
  kind: 'ulangan',
  title: 'Ulangan B',
  kelas: 9,
  count: 5,
  accessCode: 'ZZZZ',
  timeLimit: 45,
  openAt: '2026-10-08T00:00:00Z',
  closeAt: '2026-10-10T00:00:00Z',
  tautan: 'https://y.id',
});
cek(
  'varsDariInfo dengan syarat',
  v8.kode === 'ZZZZ' && v8.maks === '1x' && v8.jenis === 'ULANGAN' && v8.waktu.includes('45') && v8.jadwal.includes('Dibuka'),
);

// 9. template bawaan + vars penuh → tidak menyisakan {…} yang dikenal
const r9 = renderShareTemplate(DEFAULT_SHARE_TEMPLATE, varsPenuh);
cek('bawaan terisi penuh', !r9.includes('{') && r9.includes('ABCD') && r9.includes('📚'), r9);

// 10. template bawaan + vars kosong semua → baris kode/waktu hilang,
//     sisa teks pengantar tetap utuh
type Vars = Parameters<typeof renderShareTemplate>[1];
const kosong: Vars = { jenis: '', judul: '', kelas: '', soal: '', maks: '', kode: '', tautan: '', waktu: '', jadwal: '' };
const r10 = renderShareTemplate(DEFAULT_SHARE_TEMPLATE, kosong);
cek(
  'bawaan vars kosong — baris label kode dibuang, teks diam tetap',
  !r10.includes('{kode}') && !r10.includes('Kode Akses') && r10.includes('Cara mengerjakan:') && r10.includes('Semangat Mengerjakan!'),
  JSON.stringify(r10),
);

// 10b. v3.1 — baris "• Kode Akses: *{kode}*" TANPA kode → dibuang
//      (bukan tertinggal "Kode Akses: **")
const r10b = renderShareTemplate(DEFAULT_SHARE_TEMPLATE, varsDariInfo({
  kind: 'ulangan',
  title: 'Ulangan Tanpa Kode',
  kelas: 7,
  count: 5,
  accessCode: undefined,
  timeLimit: null,
  openAt: null,
  closeAt: null,
  tautan: 'https://t.id',
}));
cek('v3.1 baris Kode Akses hilang tanpa kode', !r10b.includes('Kode Akses') && r10b.includes('Maksimal 1x pengerjaan'), JSON.stringify(r10b));

// 10c. v3.1 — latihan dengan kode → baris kode tampil polos
const r10c = renderShareTemplate(DEFAULT_SHARE_TEMPLATE, varsDariInfo({
  kind: 'latihan',
  title: 'Latihan Operasi Hitung',
  kelas: 7,
  count: 10,
  accessCode: 'KKYB',
  timeLimit: null,
  openAt: null,
  closeAt: null,
  tautan: 'https://t.id/#/kelas/7?l=abc',
}));
cek(
  'v3.1 baris kode tampil',
  r10c.includes('• Kode Akses: *KKYB*') && r10c.includes('📚 *LATIHAN MATEMATIKA — DUNIA MATEMATIKA* 📚') && r10c.includes('Maksimal 2x pengerjaan'),
  JSON.stringify(r10c),
);

// 11. v3.0 — maks/kode POLOS: {maks} hanya "2x"/"1x", {kode} hanya kode 4 karakter
const v11 = varsDariInfo({
  kind: 'latihan',
  title: 'Latihan C',
  kelas: 7,
  count: 8,
  accessCode: 'A7B2',
  timeLimit: null,
  openAt: null,
  closeAt: null,
  tautan: 'https://z.id',
});
cek('v3.0 maks polos', v11.maks === '2x' && !v11.maks.includes('pengerjaan'));
cek('v3.0 kode polos', v11.kode === 'A7B2' && !v11.kode.includes('Kode'));
const r11 = renderShareTemplate('maks {maks} · kode {kode}', v11);
cek('v3.0 render polos', r11 === 'maks 2x · kode A7B2', r11);

console.log(gagal === 0 ? '\nSEMUA LULUS' : `\n${gagal} UJI GAGAL`);
process.exit(gagal === 0 ? 0 : 1);
