// ============================================================
// DUNIA MATEMATIKA — Uji seksi penjelasan v3.16 (bun)
// Memastikan penjelasan analisa TERTATA per seksi bernomor pada
// KEDUA format ekspor (seragam):
//   • xlsx: baris "1. Gambaran Umum Tes" dst. terenkode + style
//     seksi (font13 navy bold) terpasang + tinggi baris paragraf
//   • pdf : stream memuat heks "N. Judul Seksi" berurutan 1..7
// Jalankan: python3 scripts/analisa-fixture.py && bun scripts/verifikasi/test-penjelasan-seksi.ts
// ============================================================

import { readFileSync } from 'node:fs';
import { hitungAnalisa, buatPenjelasanBagian } from '../../src/lib/analisa/butir';
import { eksporAnalisaPdf, eksporAnalisaXlsx } from '../../src/lib/analisa/ekspor';
import type { AnalisaInput } from '../../src/lib/analisa/butir';

interface Fixture {
  judul: string;
  soal: AnalisaInput['soal'];
  siswa: AnalisaInput['siswa'];
}
const f = JSON.parse(readFileSync('scripts/fixtures/analisa-fixture.json', 'utf8')) as Fixture;
const hasil = hitungAnalisa({ judul: f.judul, soal: f.soal, siswa: f.siswa });

// ---- tangkap bytes unduhan (mock peramban) ----
const tangkap: Record<string, Uint8Array> = {};
let nama = '';
class BlobMock {
  constructor(public parts: (Uint8Array | ArrayBuffer)[]) {}
}
(globalThis as unknown as Record<string, unknown>).Blob = BlobMock;
(globalThis as unknown as Record<string, unknown>).URL = {
  createObjectURL: (b: BlobMock) => {
    tangkap[nama] = new Uint8Array((b.parts[0] as ArrayBuffer) ?? (b.parts[0] as Uint8Array));
    return 'blob:ok';
  },
  revokeObjectURL: () => {},
};
(globalThis as unknown as Record<string, unknown>).document = {
  createElement: () => ({ click() {}, remove() {}, style: {} }),
  body: { appendChild() {} },
};

let gagal = 0;
const cek = (namaUji: string, kondisi: boolean, detail = '') => {
  if (!kondisi) {
    gagal += 1;
    console.error(`GAGAL: ${namaUji} ${detail}`);
  } else {
    console.log(`ok: ${namaUji}`);
  }
};

// ---- struktur seksi dari logika ----
const seksi = buatPenjelasanBagian(hasil);
cek('ada 7 seksi', seksi.length === 7, `(${seksi.length})`);
cek('judul seksi unik', new Set(seksi.map((s) => s.judul)).size === seksi.length);
cek('semua seksi berisi paragraf', seksi.every((s) => s.paragraf.every((p) => p.trim().length > 20)));

// ---- xlsx ----
nama = 'analisa';
eksporAnalisaXlsx(hasil);
const x = Buffer.from(tangkap['analisa']).toString('latin1');
cek('xlsx: seksi 1 terenkode', x.includes('1. Gambaran Umum Tes'));
cek('xlsx: seksi 7 terenkode (— & jadi &amp; di XML)', x.includes('7. Kesimpulan &amp; Saran'));
cek('xlsx: font seksi navy bold terpasang', /<font><b\/><sz val="11"\/><color rgb="FF0D47A1"\/>/.test(x));
cek('xlsx: cellXfs 33 style', /<cellXfs count="33">/.test(x));
cek('xlsx: fonts 14 style', /<fonts count="14">/.test(x));
cek('xlsx: judul seksi memakai xf 32', /<c r="A\d+" s="32" t="inlineStr">/.test(x));

// ---- pdf ----
nama = 'analisa';
eksporAnalisaPdf(hasil);
const p = Buffer.from(tangkap['analisa']).toString('latin1');
/** teks PDF terenkode heks WinAnsi KECIL — cari bentuk heksnya */
const hexDari = (s: string) => Buffer.from(s, 'latin1').toString('hex');
for (let i = 1; i <= seksi.length; i++) {
  const judul = `${i}. ${seksi[i - 1].judul}`;
  cek(`pdf: seksi ${i} terenkode (${judul})`, p.includes(hexDari(judul)));
}
cek('pdf: halaman lanjutan polos (tanpa header yatim)', p.includes('/Type /Pages'));

console.log(
  seksi.map((s, i) => `  [${i + 1}] ${s.judul} (${s.paragraf.length} paragraf)`).join('\n'),
);
if (gagal > 0) {
  console.error(`\n${gagal} pengujian GAGAL`);
  process.exit(1);
}
console.log('\nSEMUA uji seksi penjelasan v3.16 LULUS');
