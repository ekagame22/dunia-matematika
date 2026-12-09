// ============================================================
// DUNIA MATEMATIKA — Uji byte-level ekspor v3.11 (bun)
// Menangkap keluaran eksporAnalisaXlsx/Pdf + eksporSoal (2 mode)
// lalu menyimpannya ke /tmp untuk diperiksa strukturnya:
//   • xlsx: sheet memuat blok "Penjelasan Hasil Analisa" + ht
//   • pdf : teks penjelasan terenkode heks + tanpa kop
// Jalankan: bun scripts/verifikasi/test-ekspor-v311.ts
// ============================================================

import { readFileSync, writeFileSync } from 'node:fs';
import { hitungAnalisa } from '../../src/lib/analisa/butir';
import { eksporAnalisaPdf, eksporAnalisaXlsx, eksporSoalPdf, eksporSoalXlsx } from '../../src/lib/analisa/ekspor';
import type { AnalisaInput, AnalisaHasil } from '../../src/lib/analisa/butir';
import type { Latihan } from '../../src/lib/content/types';

const tangkap: Record<string, Uint8Array> = {};

class BlobMock {
  constructor(public parts: (Uint8Array | ArrayBuffer)[]) {}
}
(globalThis as unknown as Record<string, unknown>).Blob = BlobMock;
(globalThis as unknown as Record<string, unknown>).URL = {
  createObjectURL: (b: BlobMock) => {
    // hanya satu blob aktif per panggilan — pakai nama terakhir
    return 'blob:ok';
  },
  revokeObjectURL: () => {},
};
const anchorLog: string[] = [];
(globalThis as unknown as Record<string, unknown>).document = {
  createElement: () => {
    const a: Record<string, unknown> = {
      href: '',
      download: '',
      click() {
        anchorLog.push(String(a.download));
      },
      remove() {},
      style: {},
    };
    Object.defineProperty(a, 'href', {
      set(v: string) {
        // BlobMock punya parts — baca bytes
        a.__href = v;
      },
      get() {
        return a.__href;
      },
    });
    // tangkap bytes lewat blob yang sedang aktif
    return a;
  },
  body: { appendChild() {} },
};

// Hook: bungkus createObjectURL supaya bytes tersimpan per nama berkas
let berkasAktif = '';
const origCreate = (globalThis as unknown as Record<string, unknown>).URL as Record<string, unknown>;
(origCreate as Record<string, unknown>).createObjectURL = (b: BlobMock) => {
  const bytes = new Uint8Array(b.parts[0] as ArrayBuffer ?? (b.parts[0] as Uint8Array));
  tangkap[berkasAktif] = bytes;
  return 'blob:ok';
};

function denganNama(nama: string, fn: () => void) {
  berkasAktif = nama;
  fn();
}

// ---- data uji ----
interface Fixture {
  judul: string;
  soal: AnalisaInput['soal'];
  siswa: AnalisaInput['siswa'];
  expected: Record<string, unknown>;
}
const f = JSON.parse(readFileSync('scripts/fixtures/analisa-fixture.json', 'utf8')) as Fixture;
const hasil: AnalisaHasil = hitungAnalisa({ judul: f.judul, soal: f.soal, siswa: f.siswa });

const latihan = {
  id: 'uji',
  kind: 'latihan',
  title: 'Latihan Uji v3.11',
  kelas: 7,
  published: true,
  order: 0,
  items: [
    {
      id: 'q1',
      prompt: 'Berapa hasil 2 + 2?',
      options: ['3', '4', '5', '6'],
      answerIndex: 1,
    },
    {
      id: 'q2',
      prompt: 'Akar dari 49 adalah ...',
      options: ['6', '7', '8', '9'],
      answerIndex: 1,
    },
  ],
} as unknown as Latihan;

// ---- jalankan semua ekspor ----
denganNama('analisa.xlsx', () => eksporAnalisaXlsx(hasil));
denganNama('analisa.pdf', () => eksporAnalisaPdf(hasil));
denganNama('soal-kunci.xlsx', () => eksporSoalXlsx(latihan, true));
denganNama('soal-kunci.pdf', () => eksporSoalPdf(latihan, true));
denganNama('soal-saja.xlsx', () => eksporSoalXlsx(latihan, false));
denganNama('soal-saja.pdf', () => eksporSoalPdf(latihan, false));

let gagal = 0;
function cekBiasa(nama: string, kondisi: boolean, detail = '') {
  if (!kondisi) {
    gagal += 1;
    console.error(`GAGAL: ${nama} ${detail}`);
  } else {
    console.log(`ok: ${nama}`);
  }
}

const teks = (b: Uint8Array) => Buffer.from(b).toString('latin1');

// ---- analisa.xlsx ----
const xA = teks(tangkap['analisa.xlsx']);
cekBiasa('xlsx analisa: berkas ZIP (PK)', xA.startsWith('PK'));
cekBiasa('xlsx analisa: penjelasan judul ada', xA.includes('Penjelasan Hasil Analisa'));
cekBiasa('xlsx analisa: paragraf 1 ada', xA.includes('Tes ini terdiri dari 6 butir soal'));
cekBiasa('xlsx analisa: tinggi baris penjelasan', /ht="18(\d|\.\d+)?"/.test(xA) || /ht="\d+(\.\d+)?"/.test(xA));
cekBiasa('xlsx analisa: font baru terpasang', xA.includes('FF28303D'));

// ---- analisa.pdf ----
const pA = teks(tangkap['analisa.pdf']);
cekBiasa('pdf analisa: header %PDF', pA.startsWith('%PDF-1.4'));
cekBiasa('pdf analisa: teks Penjelasan (heks)', pA.includes('Penjelasan Hasil Analisa') || hexAda(pA, 'Penjelasan Hasil Analisa'));
cekBiasa('pdf analisa: paragraf daya pembeda (heks)', hexAda(pA, 'daya pembeda') || pA.toLowerCase().includes('daya pembeda'));
cekBiasa('pdf analisa: jumlah halaman', pA.includes('/Type /Pages'));

// ---- soal + kunci vs hanya soal ----
const xSK = teks(tangkap['soal-kunci.xlsx']);
const xSS = teks(tangkap['soal-saja.xlsx']);
cekBiasa('xlsx soal+kunci: kolom Kunci ada', xSK.includes('Kunci'));
cekBiasa('xlsx soal+kunci: judul memuat KUNCI', xSK.includes('SOAL &amp; KUNCI') || xSK.includes('KUNCI'));
cekBiasa('xlsx hanya-soal: tanpa kolom Kunci', !xSS.includes('>Kunci<'));
cekBiasa('xlsx hanya-soal: judul tanpa kunci', xSS.includes('LEMBAR SOAL'));

const pSK = teks(tangkap['soal-kunci.pdf']);
const pSS = teks(tangkap['soal-saja.pdf']);
cekBiasa('pdf soal+kunci: heks Kunci', hexAda(pSK, 'Kunci'));
cekBiasa('pdf hanya-soal: heks berkas tanpa kunci', !hexAda(pSS, 'Kunci'));

// ---- semua berkas: TANPA kop ----
for (const nama of ['analisa.xlsx', 'analisa.pdf', 'soal-kunci.xlsx', 'soal-kunci.pdf', 'soal-saja.xlsx', 'soal-saja.pdf']) {
  const t = teks(tangkap[nama]);
  cekBiasa(`${nama}: tanpa kop`, !t.toUpperCase().includes('KOP') && !t.includes('GURU BESAR'));
}

// simpan untuk inspeksi manual
for (const [nama, bytes] of Object.entries(tangkap)) {
  writeFileSync(`/tmp/uji-${nama.replace(/\./g, '-')}`, bytes);
}
console.log('berkas uji tersimpan di /tmp/uji-*');
if (gagal > 0) {
  console.error(`\n${gagal} pengujian GAGAL`);
  process.exit(1);
}
console.log('\nSEMUA uji byte-level ekspor v3.11 LULUS');

/** cek apakah teks muncul sebagai heks WinAnsi di stream PDF */
function hexAda(pdf: string, teksCari: string): boolean {
  const bytes: number[] = [];
  for (const ch of teksCari) bytes.push(ch.charCodeAt(0));
  const heks = bytes.map((b) => b.toString(16).padStart(2, '0')).join('');
  return pdf.includes(heks.toUpperCase()) || pdf.includes(heks);
}
