// Verifikasi visual v3.3.0 — desain & animasi baru (beranda, hasil, kelas)
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'node:fs';

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error('usage: bun vlm-v330.mjs <png...>');
  process.exit(1);
}

async function main() {
  const ZAICtor = ZAI.default ?? ZAI;
  const zai = await ZAICtor.create();
  for (const f of files) {
    const b64 = fs.readFileSync(f).toString('base64');
    try {
      const res = await zai.chat.completions.createVision({
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text:
                  'Auditor UI web edukasi matematika Indonesia (desain modern). Jawab RINGKAS (maks 8 baris) bahasa Indonesia untuk tangkapan layar ini: ' +
                  '(1) Bila ini BERANDA: apakah ada navbar kaca semi-transparan, judul besar DUNIA MATEMATIKA dengan coretan biru di bawahnya, 3 chip kecil (Materi + rumus lengkap / Latihan & ulangan interaktif / Nilai otomatis untuk guru), dan daftar materi bernomor (01, 02, ...)? ' +
                  '(2) Bila ini LAYAR HASIL: apakah ada angka nilai besar dengan bar nilai terisi di bawahnya? Sebutkan warna angka & bar (merah/oren/hijau/emas?). ' +
                  '(3) Bila ini HUB KELAS: apakah ada kartu materi/latihan yang tertata rapi dengan header kelas? ' +
                  '(4) Apakah layout terlihat modern, bersih, segar? Ada elemen tumpang tindih/terpotong/kacau? ' +
                  '(5) Akhiri "VERDICT: BAIK" atau "VERDICT: PERLU_PERBAIKAN".',
              },
              { type: 'image_url', image_url: { url: `data:image/png;base64,${b64}` } },
            ],
          },
        ],
      });
      const out = res?.choices?.[0]?.message?.content ?? '(kosong)';
      console.log(`\n=== ${f} ===\n${out}`);
    } catch (e) {
      console.error(`GAGAL ${f}: ${e.message}`);
    }
  }
}

main();
