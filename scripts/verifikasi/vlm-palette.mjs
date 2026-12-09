// VLM: baca gambar palet warna pengguna secara detail
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'node:fs';

const f = process.argv[2];
if (!f) { console.error('usage: node vlm-palette.mjs <png>'); process.exit(1); }

async function main() {
  const ZAICtor = ZAI.default ?? ZAI;
  const zai = await ZAICtor.create();
  const b64 = fs.readFileSync(f).toString('base64');
  const res = await zai.chat.completions.createVision({
    messages: [{
      role: 'user',
      content: [
        { type: 'text', text: 'Describe this palette/color image precisely: (1) how many color swatches are there, from left to right; (2) the exact color of each swatch (name + estimate hex); (3) any visible text/labels/hex codes under each swatch — transcribe them EXACTLY character by character; (4) layout description. Answer in English, be terse and precise.' },
        { type: 'image_url', image_url: { url: `data:image/png;base64,${b64}` } },
      ],
    }],
    temperature: 0.1,
  });
  console.log(res.choices[0].message.content);
}
main().catch(e => { console.error(e.message); process.exit(1); });
