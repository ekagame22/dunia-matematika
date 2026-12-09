// ============================================================
// DUNIA MATEMATIKA — Uji pembaca .xlsx + parser template (bun)
// Rangkaian uji menyeluruh "Excel sungguhan":
//   1) mode "template": bangun template via generator web → tulis
//      ke fixtures/template-analisa.xlsx (lalu python mengisinya);
//   2) mode "verify": baca berkas hasil openpyxl (DEFLATE +
//      sharedStrings, seperti Excel asli) → parseTemplate →
//      bandingkan dengan fixture → hitungAnalisa → bandingkan
//      dengan ekspektasi numpy.
// Jalankan:
//   bun scripts/verifikasi/test-xlsx-read.ts template
//   python3 scripts/analisa-fill-template.py
//   bun scripts/verifikasi/test-xlsx-read.ts verify
// Keluar kode 0 = semua lulus.
// ============================================================

import { readFileSync, writeFileSync } from 'node:fs';
import { buatTemplateBytes, parseTemplate } from '../../src/lib/analisa/template';
import { bacaXlsx } from '../../src/lib/analisa/xlsx-read';
import { hitungAnalisa } from '../../src/lib/analisa/butir';
import type { AnalisaInput } from '../../src/lib/analisa/butir';

const mode = process.argv[2] ?? 'verify';
const FIX = new URL('../fixtures/', import.meta.url);
const pathTemplate = new URL('template-analisa.xlsx', FIX);
const pathTerisi = new URL('template-analisa-terisi.xlsx', FIX);

if (mode === 'template') {
  const bytes = buatTemplateBytes();
  writeFileSync(pathTemplate, bytes);
  console.log('✓ template tertulis:', pathTemplate.pathname, `(${bytes.length} byte)`);
  process.exit(0);
}

// ---------------- mode verify ----------------

let gagal = 0;
function cek(nama: string, kondisi: boolean, detail?: string) {
  if (kondisi) console.log(`  ✓ ${nama}`);
  else {
    gagal++;
    console.log(`  ✗ ${nama}${detail ? ' — ' + detail : ''}`);
  }
}

console.log('— baca berkas hasil openpyxl (deflate + sharedStrings) —');
const bytes = readFileSync(pathTerisi);
const sheets = await bacaXlsx(bytes.buffer as ArrayBuffer);
console.log('  sheet terbaca:', [...sheets.keys()].join(' · '));
cek('3 sheet terbaca', sheets.size === 3, String(sheets.size));
cek('ada sheet Petunjuk', [...sheets.keys()].some((k) => k.toLowerCase().includes('petunjuk')));
cek('ada sheet Kunci', [...sheets.keys()].some((k) => k.toLowerCase().includes('kunci')));
cek('ada sheet Jawaban Siswa', [...sheets.keys()].some((k) => k.toLowerCase().includes('jawaban')));

console.log('— parseTemplate —');
const fix = JSON.parse(readFileSync(new URL('analisa-fixture.json', FIX), 'utf-8')) as {
  judul: string;
  soal: AnalisaInput['soal'];
  siswa: AnalisaInput['siswa'];
  expected: { reliabilitas: number; butir: Array<{ no: number; p: number; dp: number; r: number | null; jumlahBenar: number }> };
};

const { soal, siswa } = parseTemplate(sheets);
cek('jumlah soal = 6', soal.length === 6, String(soal.length));
cek('jumlah siswa = 20', siswa.length === 20, String(siswa.length));
cek('jenis soal benar (PG,PG,PG,PG,BS,ESAI)', soal.map((s) => s.jenis).join(',') === 'pg,pg,pg,pg,bs,esai', soal.map((s) => s.jenis).join(','));
cek('kunci soal 1 = C', soal[0].kunci === 'C');
cek('kunci soal 5 = B (benar)', soal[4].kunci === 'B');
cek('skor maks esai = 5', soal[5].skorMaks === 5, String(soal[5].skorMaks));
cek('jumlah opsi soal 1 = 4', soal[0].jumlahOpsi === 4);

// data siswa identik dengan fixture (round-trip utuh)
let dataCocok = true;
for (let i = 0; i < siswa.length && dataCocok; i++) {
  const a = siswa[i];
  const b = fix.siswa[i];
  if (a.nama !== b.nama) dataCocok = false;
  for (let j = 0; j < b.jawaban.length; j++) {
    const x = a.jawaban[j] ?? null;
    const y = b.jawaban[j] ?? null;
    if (typeof y === 'number' && typeof x === 'number') {
      if (Math.abs(x - y) > 1e-9) dataCocok = false;
    } else if (x !== y) dataCocok = false;
  }
}
cek('seluruh jawaban siswa identik dengan fixture (round-trip)', dataCocok);

console.log('— hitungAnalisa dari data hasil impor = ekspektasi numpy —');
const h = hitungAnalisa({ judul: 'Impor uji', soal, siswa });
cek('alpha cocok', Math.abs((h.reliabilitas ?? 0) - fix.expected.reliabilitas) < 0.006, `${h.reliabilitas} vs ${fix.expected.reliabilitas}`);
for (let i = 0; i < fix.expected.butir.length; i++) {
  const b = h.butir[i];
  const e = fix.expected.butir[i];
  cek(
    `soal ${e.no}: P & D & r & benar cocok`,
    Math.abs(b.p - e.p) < 0.005 && Math.abs((b.dp ?? 0) - e.dp) < 0.005 && Math.abs((b.validitasR ?? 0) - (e.r ?? 0)) < 0.005 && b.jumlahBenar === e.jumlahBenar,
    `P ${b.p}/${e.p} D ${b.dp}/${e.dp} r ${b.validitasR}/${e.r}`,
  );
}

console.log('— template kosong harus memberi pesan ramah —');
{
  const t = readFileSync(pathTemplate);
  const sheetsT = await bacaXlsx(t.buffer as ArrayBuffer);
  let pesan = '';
  try {
    parseTemplate(sheetsT);
  } catch (e) {
    pesan = e instanceof Error ? e.message : '';
  }
  cek('template kosong → pesan "masih kosong"', /kosong/i.test(pesan), pesan);
}

console.log(gagal === 0 ? '\nSEMUA UJI XLSX LULUS ✓' : `\n${gagal} uji GAGAL ✗`);
process.exit(gagal === 0 ? 0 : 1);
