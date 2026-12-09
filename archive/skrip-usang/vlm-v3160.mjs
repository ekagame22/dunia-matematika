// Verifikasi visual v3.16.0 — dropdown kustom + penjelasan seksi tertata
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'node:fs';

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error('usage: bun vlm-v3160.mjs <png...>');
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
                  'Auditor UI web edukasi matematika Indonesia (desain 2D modern flat). Jawab RINGKAS (maks 8 baris) bahasa Indonesia untuk tangkapan layar ini: ' +
                  '(1) DROPDOWN TERBUKA: apakah ada panel dropdown kustom (bukan native) dengan daftar opsi + keterangan kecil di bawah tiap opsi, opsi terpilih bertanda centang hijau? Apakah panel rapi tanpa terpotong? ' +
                  '(2) KARTU PENJELASAN: apakah ada kartu "Penjelasan Hasil Analisa" berisi daftar bernomor 1-7 dengan judul seksi (Gambaran Umum Tes, Tingkat Kesukaran Soal, dst) dan paragraf di bawah tiap judul? Apakah tertata rapi & mudah dibaca? ' +
                  '(3) Ada elemen tumpang tindih / terpotong / kontras buruk? ' +
                  '(4) Akhiri "VERDICT: BAIK" atau "VERDICT: PERLU_PERBAIKAN".',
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
