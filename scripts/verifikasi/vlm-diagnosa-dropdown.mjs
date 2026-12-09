// Diagnosa posisi dropdown v3.16 — apakah panel "terlalu jauh" dari pemicunya?
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'node:fs';

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error('usage: bun vlm-diagnosa-dropdown.mjs <png...>');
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
                  'Auditor UI. Perhatikan PANEL DROPDOWN yang terbuka pada tangkapan layar ini. Jawab sangat spesifik dalam bahasa Indonesia: ' +
                  '(1) Di mana posisi panel dropdown relatif terhadap tombol pemicunya? Ukur kira-kira dalam piksel: jarak vertikal antara tepi bawah tombol pemicu dan tepi atas panel — apakah MENEMPEL (0-6px), AGAK JAUH (7-20px), atau SANGAT JAUH (>20px)? ' +
                  '(2) Apakah lebar panel sama dengan lebar tombol pemicu, lebih lebar, atau lebih sempit? Seberapa jauh offset horizontalnya? ' +
                  '(3) Apakah panel tampak "melayang" di posisi aneh (misal di tengah layar, jauh dari tombol, menutupi elemen lain yang tidak relevan)? ' +
                  '(4) Sebutkan elemen apa yang berada tepat di belakang/dekat panel. ' +
                  '(5) Akhiri dengan "MASALAH: <ringkas>" atau "MASALAH: TIDAK_ADA".',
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
