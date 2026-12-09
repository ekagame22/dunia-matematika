// Verifikasi visual v3.14.0 — 2D flat tanpa shadow, footer seragam,
// keterangan parameter sebelum analisa, dialog ekspor ringkas.
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'node:fs';

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error('usage: bun vlm-v3140.mjs <png...>');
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
                  'Auditor UI web edukasi matematika Indonesia (desain modern 2D flat). Jawab RINGKAS (maks 8 baris) bahasa Indonesia untuk tangkapan layar ini: ' +
                  '(1) Apakah masih terlihat BAYANGAN/shadow lembut di bawah kartu/tombol, ataukah semua elemen tampak DATAR (flat) dengan garis tepi jelas? ' +
                  '(2) Apakah ada footer minimalis (strip gradien tipis di atas + brand DUNIA MATEMATIKA + hak cipta © 2026)? ' +
                  '(3) Bila ini halaman analisa butir: apakah ada kartu lipat "Keterangan Parameter — baca sebelum analisa"? Sudah terbuka isinya? ' +
                  '(4) Bila ini dialog "Ekspor Soal": sebutkan teks yang tampil di dalam dialog. ' +
                  '(5) Ada elemen tumpang-tindih/terpotong/kontras buruk? ' +
                  '(6) Akhiri "VERDICT: BAIK" atau "VERDICT: PERLU_PERBAIKAN".',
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

void main();
