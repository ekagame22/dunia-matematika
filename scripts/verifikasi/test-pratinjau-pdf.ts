// ============================================================
// DUNIA MATEMATIKA — Uji pratinjau PDF v4.1 (bun)
// Memverifikasi 3 perubahan generator PDF:
//   1. ORIENTASI: analisa butir kini LANDSKAP (MediaBox 841,89×
//      595,28) — 12 kolom penuh termasuk Kategori r, pengecoh &
//      rekomendasi; lembar soal tetap potret.
//   2. SEL BERBALUT: teks panjang dibungkus ke baris tambahan —
//      kalimat uji panjang TIDAK digambar sebagai satu run hex
//      (tanda terpotong "…" pun tidak boleh ada).
//   3. KETERANGAN: catatan parameter panjang analisa PDF hilang,
//      diganti legenda singkat tanda * pengecoh.
// Jalankan: bun scripts/verifikasi/test-pratinjau-pdf.ts
// ============================================================

import { readFileSync, writeFileSync } from 'node:fs';
import { hitungAnalisa } from '../../src/lib/analisa/butir';
import { buatAnalisaPdfDoc, buatSoalPdfDoc } from '../../src/lib/analisa/ekspor';
import { buildPdf, type PdfDoc } from '../../src/lib/export/pdf';
import type { Latihan } from '../../src/lib/content/types';

let gagal = 0;
function cek(nama: string, kondisi: boolean, detail = '') {
  if (!kondisi) {
    gagal += 1;
    console.error(`GAGAL: ${nama} ${detail}`);
  } else {
    console.log(`ok: ${nama}`);
  }
}

/** apakah teks muncul sebagai heks WinAnsi di salah satu run <...> */
function hexAda(pdf: string, teksCari: string): boolean {
  const bytes: number[] = [];
  for (const ch of teksCari) bytes.push(ch.charCodeAt(0) <= 0xff ? ch.charCodeAt(0) : 63);
  const heks = bytes.map((b) => b.toString(16).padStart(2, '0')).join('');
  return pdf.includes(heks.toUpperCase()) || pdf.includes(heks);
}

/** apakah BYTE WinAnsi tertentu (mis. 0x85 = "…") muncul di run hex */
function hexPunyaByte(pdf: string, byte: number): boolean {
  const hx = byte.toString(16).padStart(2, '0').toUpperCase();
  for (const m of pdf.matchAll(/<([0-9A-Fa-f]+)>/g)) {
    const h = m[1].toUpperCase();
    if (h.length % 2 !== 0) continue;
    for (let i = 0; i + 1 < h.length; i += 2) if (h.slice(i, i + 2) === hx) return true;
  }
  return false;
}

// ---------- 1) analisa butir: LANDSKAP + 12 kolom ----------
const f = JSON.parse(readFileSync('scripts/fixtures/analisa-fixture.json', 'utf8')) as {
  judul: string;
  soal: Parameters<typeof hitungAnalisa>[0]['soal'];
  siswa: Parameters<typeof hitungAnalisa>[0]['siswa'];
};
const hasil = hitungAnalisa({ judul: f.judul, soal: f.soal, siswa: f.siswa });
const sA = Buffer.from(buildPdf(buatAnalisaPdfDoc(hasil))).toString('latin1');

cek('analisa: header %PDF-1.4', sA.startsWith('%PDF-1.4'));
cek('analisa: MediaBox LANDSKAP (841.89 × 595.28)', sA.includes('/MediaBox [0 0 841.89 595.28]'));
cek('analisa: kolom Kategori r ikut tercetak', hexAda(sA, 'Kategori r'));
cek('analisa: kolom Rekomendasi ikut tercetak', hexAda(sA, 'Rekomendasi'));
cek('analisa: header kolom pengecoh tercetak', hexAda(sA, 'Pengecoh'));
cek('analisa: keterangan parameter panjang lama HILANG', !hexAda(sA, 'Keterangan: P'));
cek('analisa: legenda singkat tanda * tetap ada', hexAda(sA, 'Tanda * pada kolom pengecoh'));
cek('analisa: penjelasan seksi tetap tercetak', hexAda(sA, 'Penjelasan Hasil Analisa'));
cek('analisa: struktur utuh (xref + EOF)', sA.includes('\nxref\n') && sA.trimEnd().endsWith('%%EOF'));

// baris multi-baris: pengecoh/rekomendasi panjang tidak boleh
// meninggalkan tanda elipsis (0x85) di tabel
cek('analisa: sel panjang TANPA terpotong "…"', !hexPunyaByte(sA, 0x85));

// ---------- 2) lembar soal: POTRET + opsi berbalut ----------
const latihan = {
  id: 'uji',
  kind: 'ulangan',
  title: 'Ulangan Bilangan Bulat',
  kelas: 7,
  published: true,
  order: 0,
  timeLimit: 40,
  accessCode: 'AB12',
  items: [
    {
      id: 'q1',
      prompt: 'Sebuah kapal selam berada pada kedalaman 120 meter di bawah permukaan laut lalu naik 45 meter, kemudian turun lagi 30 meter — pada kedalaman berapa kapal itu sekarang? Jelaskan urutan perhitungannya secara singkat dan tuliskan jawaban akhirnya.',
      options: ['105 meter di bawah permukaan laut', '95 meter di bawah permukaan laut', '135 meter di bawah permukaan laut', '75 meter di bawah permukaan laut'],
      answerIndex: 1,
    },
    {
      id: 'q2',
      prompt: 'Berapa hasil (−8) + (+3) × (−2)?',
      options: ['−22', '−14', '−2', '2'],
      answerIndex: 1,
    },
  ],
} as unknown as Latihan;

const sSK = Buffer.from(buildPdf(buatSoalPdfDoc(latihan, true))).toString('latin1');
const sSS = Buffer.from(buildPdf(buatSoalPdfDoc(latihan, false))).toString('latin1');

cek('soal: MediaBox POTRET tetap', sSK.includes('/MediaBox [0 0 595.28 841.89]'));
cek('soal+kunci: opsi D utuh terenkode (berbalut, bukan terpotong)', hexAda(sSK, '75 meter di bawah permukaan laut'));
cek('soal+kunci: kunci tercetak', hexAda(sSK, 'Kunci'));
cek('soal-saja: tanpa kata Kunci', !hexAda(sSS, 'Kunci'));
// soal panjang: kata terakhir kalimat panjang tetap tercetak
cek('soal: teks soal panjang utuh (kata akhir terenkode)', hexAda(sSK, 'jawaban akhirnya'));

// ---------- 3) sel berbalut: uji langsung generator ----------
const docUji: PdfDoc = {
  judul: 'Uji Sel Berbalut',
  kolom: [
    { label: 'No', lebar: 4, align: 'center' },
    { label: 'Uraian', lebar: 6 },
  ],
  baris: [
    {
      sel: [
        1,
        'kalimat panjang yang harus berbalut ke beberapa baris saat digambar ke halaman karena kolomnya memang sempit dan teksnya sengaja dibuat panjang sekali sampai benar-benar melewati batas maksimum kolomnya',
      ],
    },
  ],
  namaFile: 'uji-berbalut',
};
const sU = Buffer.from(buildPdf(docUji)).toString('latin1');
cek('berbalut: kalimat panjang TIDAK digambar satu run', !hexAda(sU, 'kalimat panjang yang harus berbalut ke beberapa baris saat digambar ke halaman'));
cek('berbalut: seluruh kata tetap tercetak', hexAda(sU, 'beberapa') && hexAda(sU, 'digambar') && hexAda(sU, 'halaman'));
cek('berbalut: tanpa tanda terpotong', !hexPunyaByte(sU, 0x85));

// simpan untuk inspeksi manual
writeFileSync('/tmp/uji-analisa-lanskap.pdf', buildPdf(buatAnalisaPdfDoc(hasil)));
console.log('\nBerkas inspeksi: /tmp/uji-analisa-lanskap.pdf');

if (gagal > 0) {
  console.error(`\n${gagal} pengujian GAGAL`);
  process.exit(1);
}
console.log('\nSEMUA uji pratinjau PDF v4.1 LULUS');
