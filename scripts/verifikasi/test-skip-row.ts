// ============================================================
// Uji v3.15.0 — baris Excel yang dilewati penulis file:
// bacaWorksheet kini mempertahankan nomor baris asli (padded),
// sehingga pesan galat parseTemplate menunjuk "baris 4" yang
// benar (kode lama menyalahkan "baris 3").
// Jalankan: bun scripts/verifikasi/test-skip-row.ts
// ============================================================
import { readFileSync } from 'node:fs';
import { bacaXlsx } from '../../src/lib/analisa/xlsx-read';
import { parseTemplate } from '../../src/lib/analisa/template';

async function main() {
  const buf = readFileSync(new URL('../fixtures/skip-row.xlsx', import.meta.url));
  const sheets = await bacaXlsx(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));

  const kunci = sheets.get('Kunci');
  if (!kunci) throw new Error('sheet Kunci tidak terbaca');
  const cek = [
    ['4 baris (1,2,slot-3,4)', kunci.length === 4],
    ['baris 3 = slot kosong pengganti', (kunci[2] ?? []).every((c) => c === null || c === '') || kunci[2].length === 0],
    ['baris 4 berisi sel XX', String(kunci[3]?.[1]).toUpperCase() === 'XX'],
  ];
  for (const [nama, ok] of cek) {
    if (!ok) throw new Error(`GAGAL: ${nama} (panjang=${kunci.length}, baris3=${JSON.stringify(kunci[2])}, baris4=${JSON.stringify(kunci[3])})`);
    console.log(`  ✓ ${nama}`);
  }

  // parse harus melempar galat yang menyebut BARIS 4 (bukan 3)
  let pesan = '';
  try {
    parseTemplate(sheets);
  } catch (e) {
    pesan = e instanceof Error ? e.message : String(e);
  }
  if (!pesan.includes('baris 4')) throw new Error(`GAGAL: pesan galat salah: "${pesan}"`);
  if (pesan.includes('baris 3')) throw new Error(`GAGAL: masih memakai nomor posisional: "${pesan}"`);
  console.log(`  ✓ pesan galat menunjuk baris yang benar: "${pesan}"`);

  console.log('\nSEMUA UJI SKIP-ROW LULUS ✓');
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
