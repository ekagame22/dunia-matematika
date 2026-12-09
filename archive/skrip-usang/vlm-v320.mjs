// Verifikasi visual v3.2.0 — dashboard distribusi (oren + emas polos) & beranda
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'node:fs';

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error('usage: bun vlm-v320.mjs <png...>');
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
                  'Auditor UI web guru matematika Indonesia. Jawab RINGKAS (maks 8 baris) bahasa Indonesia untuk tangkapan layar ini: ' +
                  '(1) Bila ada seksi DISTRIBUSI NILAI: berapa bar yang tampil, dan sebutkan warna tiap bar URUT ATAS-BAWAH (merah/oren/hijau/emas?) — apakah bar ke-2 tampak OREN (bukan kuning) dan bar terakhir EMAS TENANG tanpa kilau bergerak? ' +
                  '(2) Apakah ada seksi "Rekap Pengunjung Web" (seharusnya TIDAK ada)? ' +
                  '(3) Bila ini navbar beranda: apakah hanya ada logo + ikon tema + ikon buku (TANPA tombol Login)? ' +
                  '(4) Ada elemen tumpang tindih/terpotong/tidak rapi? ' +
                  '(5) Akhiri "VERDICT: BAIK" atau "VERDICT: PERLU_PERBAIKAN".',
              },
              { type: 'image_url', image_url: { url: `data:image/png;base64,${b64}` } },
            ],
          },
        ],
      });
      console.log(`\n=== ${f} ===`);
      console.log(res.choices[0]?.message?.content ?? '(no content)');
    } catch (e) {
      console.log(`\n=== ${f} === VLM GAGAL: ${e.message}`);
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
