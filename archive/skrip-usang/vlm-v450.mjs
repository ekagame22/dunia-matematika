// Verifikasi visual v4.5.0 — panel guru 2 kolom (laptop 1366/1920) &
// layar pengerjaan siswa HP-first (390). Auditor UI, jawab ringkas.
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'node:fs';

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error('usage: bun vlm-v450.mjs <png...>');
  process.exit(1);
}

const PROMPT =
  'Auditor UI web panel guru & layar ujian siswa (aplikasi matematika SMP Indonesia, desain flat 2D). ' +
  'Jawab RINGKAS (maks 8 baris) bahasa Indonesia untuk tangkapan layar ini: ' +
  '(1) DASHBOARD 1366px: apakah 4 kartu statistik tampil SEBARIS satu baris, dan dua panel grafik (Distribusi Nilai + Pengerjaan 7 Hari) tampil BERDAMPINGAN dua kolom (bukan bertumpuk)? ' +
  '(2) DAFTAR LATIHAN/MATERI: apakah kartu-kartu item tersusun GRID 2 kolom (kartu vertikal berdiri sendiri: judul di atas, kode akses & tombol aksi di badan kartu) — bukan baris panjang selebar layar? ' +
  '(3) FORM LATIHAN 1366px: apakah ada DUA kartu berdampingan (info dasar di kiri, pengaturan pengerjaan di kanan)? ' +
  '(4) FORM 1920px: apakah editor soal tersusun 2 KOLOM berdampingan? ' +
  '(5) PONSEL 390px layar pengerjaan: apakah daftar nomor soal berupa SATU BARIS chip yang bergulir mendatar (bukan kotak-kotak bertumpuk banyak baris), dan di BAWAH layar ada BILAH TOMBOL menempel (Sebelumnya/Selanjutnya/Kirim)? ' +
  '(6) Ada elemen tumpang tindih, terpotong, atau ruang kosong lebar yang sia-sia? ' +
  '(7) Akhiri "VERDICT: BAIK" atau "VERDICT: PERLU_PERBAIKAN".';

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
              { type: 'text', text: PROMPT },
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
