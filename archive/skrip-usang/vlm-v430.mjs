// Verifikasi visual v4.3.0 — login dua panel, beranda dua kolom, mobile
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'node:fs';

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error('usage: bun vlm-v430.mjs <png...>');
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
                  'Auditor UI web pendidikan matematika Indonesia (desain 2D flat tanpa bayangan). Jawab RINGKAS (maks 8 baris) bahasa Indonesia untuk tangkapan layar ini: ' +
                  '(1) Bila ini halaman LOGIN desktop: apakah layoutnya DUA PANEL — kiri panel biru berisi logo+nama web+judul+kartu fitur, kanan form login (judul "Login Guru", input Username & Password, tombol Login)? Panel kiri terlihat rapi tanpa teks terpotong? ' +
                  '(2) Bila ini BERANDA desktop lebar: apakah ada DUA KOLOM — kiri teks judul besar DUNIA MATEMATIKA rata kiri, kanan kartu belajar berisi pilihan kelas 7/8/9 + tombol Masuk Kelas? ' +
                  '(3) Bila ini tampilan MOBILE: apakah layout satu kolom rapi tanpa elemen bertumpuk/terpotong? ' +
                  '(4) Ada elemen tumpang tindih, teks terpotong, atau kontras buruk? ' +
                  '(5) Akhiri "VERDICT: BAIK" atau "VERDICT: PERLU_PERBAIKAN".',
              },
              { type: 'image_url', image_url: { url: `data:image/png;base64,${b64}` } },
            ],
          },
        ],
      });
      const out = res.choices[0]?.message?.content ?? '(kosong)';
      console.log(`\n=== ${f.split('/').pop()} ===\n${out}`);
    } catch (e) {
      console.error(`GAGAL ${f}: ${e.message}`);
    }
  }
}

main();
