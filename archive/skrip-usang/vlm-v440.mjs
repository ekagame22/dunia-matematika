// Verifikasi visual v4.4.0 — layar monitor terpakai penuh
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'node:fs';

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error('usage: bun vlm-v440.mjs <png...>');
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
                  'Auditor UI web pendidikan Indonesia. Konteks: situs baru dirombak agar LAYAR MONITOR TERPAKAI PENUH (konten melebar hampir sepanjang layar, tanpa pita sempit dengan ruang kosong besar di kiri-kanan). Jawab RINGKAS (maks 7 baris) bahasa Indonesia: ' +
                  '(1) Perkiraan persentase lebar layar yang terpakai konten utama (mis. "85%") — apakah masih ada margin kosong besar yang tidak berguna di kiri-kanan? ' +
                  '(2) Bila ini BERANDA: apakah ada 2 kolom (teks kiri + kartu belajar kanan) dan kartu "Analisa Butir Soal" di bawahnya ikut melebar? ' +
                  '(3) Bila ini PANDUAN: apakah kartu-kartu stasiun tersusun 2 kolom berdampingan? ' +
                  '(4) Bila ini HUB KELAS: berapa kolom kartu materi yang tampil (3 atau 4)? ' +
                  '(5) Bila ini MOBILE: apakah layout tetap satu kolom rapi tanpa elemen terpotong? ' +
                  '(6) Ada elemen tumpang tindih/terpotong/tidak seimbang? ' +
                  '(7) Akhiri "VERDICT: BAIK" atau "VERDICT: PERLU_PERBAIKAN".',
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
