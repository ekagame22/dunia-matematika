// Verifikasi visual v3.17.0 — pemuatan cepat: panel guru + hub mobile + gelap
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'node:fs';

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error('usage: bun vlm-v3170.mjs <png...>');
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
                  'Auditor UI web edukasi matematika Indonesia (desain 2D modern flat). Jawab RINGKAS (maks 6 baris) bahasa Indonesia untuk tangkapan layar ini: ' +
                  '(1) Apakah halaman tampil UTUH & terisi data (bukan kosong / loading / skeleton yang tertinggal)? ' +
                  '(2) Ada elemen tumpang tindih, terpotong, atau kontras buruk? ' +
                  '(3) Sebutkan bagian utama yang terlihat. ' +
                  '(4) Akhiri "VERDICT: BAIK" atau "VERDICT: PERLU_PERBAIKAN".',
              },
              { type: 'image_url', image_url: { url: `data:image/png;base64,${b64}` } },
            ],
          },
        ],
      });
      console.log(`\n=== ${f} ===`);
      console.log(res.choices[0]?.message?.content ?? '(kosong)');
    } catch (e) {
      console.error(`GAGAL ${f}:`, e?.message ?? e);
    }
  }
}
main();
