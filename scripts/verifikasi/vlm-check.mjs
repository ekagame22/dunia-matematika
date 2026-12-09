// Analisis tangkapan layar DUNIA MATEMATIKA (audit UX Task 15) via VLM
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'node:fs';

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error('usage: node vlm-check.mjs <png...>');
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
                  'Kamu auditor desain UI/UX untuk web belajar matematika SMP Indonesia (light mode dominan, font tebal, sudut membulat). Nilai tangkapan layar ini secara RINGKAS (maks 6 baris) dalam bahasa Indonesia: ' +
                  '(1) apakah ada elemen yang tumpang tindih/terpotong/tidak rapi; ' +
                  '(2) apakah tombol memiliki lebar/tinggi yang konsisten dan rapi; ' +
                  '(3) apakah hierarki informasi jelas & intuitif; ' +
                  '(4) sebutkan 1-3 masalah desain konkret paling penting (kalau ada) beserta lokasinya; ' +
                  '(5) akhiri dengan "VERDICT: BAIK" bila tidak ada masalah serius, atau "VERDICT: PERLU_PERBAIKAN".',
              },
              { type: 'image_url', image_url: { url: `data:image/png;base64,${b64}` } },
            ],
          },
        ],
        thinking: { type: 'disabled' },
      });
      const text = res?.choices?.[0]?.message?.content ?? '(kosong)';
      console.log(`\n===== ${f.split('/').pop()} =====\n${text}`);
    } catch (e) {
      console.error(`GAGAL ${f}:`, e.message);
    }
  }
}

void main();
