// Evaluasi kandidat gambar materi dari internet via VLM
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'node:fs';

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error('usage: node vlm-img-pick.mjs <jpg...>');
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
                  'Gambar ini kandidat ilustrasi untuk materi matematika SMP Indonesia. Jawab SINGKAT (maks 3 baris) dalam bahasa Indonesia: ' +
                  '(1) apa isinya; ' +
                  '(2) apakah layak dipakai di web belajar (tidak ada watermark teks berlebih, tidak low-quality, tidak menyesatkan, konten pantas & netral budaya)? ' +
                  '(3) satu baris caption usulan dalam Bahasa Indonesia. ' +
                  'Akhiri dengan "LAYAK" atau "TIDAK".',
              },
              { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${b64}` } },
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
