// Verifikasi visual v4.7.0 lanjutan — mobile + perbaikan empty state
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'node:fs';
import path from 'node:path';

const DIR = '/home/z/my-project/.shots-v470';

const PROMPTS = [
  ['08-kelas7-empty-fix.png', `Ini hub kelas siswa (laptop 1366px). seksi LATIHAN (kiri, ada kartu) dan ULANGAN (kanan) berdampingan. Verifikasi:
1. Apakah kolom ULANGAN yang kosong kini tampak DISAMPAIKAN — ada ubin ikon + judul "Belum ada ulangan" + petunjuk kecil dalam kartu putus-putus (bukan sekadar teks tipis melompong)?
2. Apakah komposisi dua kolom kini terasa seimbang & disengaja (wajar seperti aplikasi modern)? Jawab per nomor, ringkas.`],
  ['07-kelas7-mobile-after.png', `Ini hub kelas siswa di PONSEL 390px. Verifikasi:
1. Apakah seksi Latihan lalu Ulangan tampil BERTUMPUK satu kolom (bukan berdampingan sempit)?
2. Ada konten terpotong / tombol sulit disentuh / teks bertabrakan? Jawab per nomor, ringkas.`],
  ['06-beranda-mobile-after.png', `Ini beranda di PONSEL 390px. Verifikasi:
1. Apakah kartu "Analisa Butir Soal" dan "Panduan Belajar" tampil bertumpuk rapi satu kolom, ukuran nyaman?
2. Ada elemen terpotong / overflow? Jawab per nomor, ringkas.`],
];

const zai = await ZAI.create();
const out = [];
for (const [file, prompt] of PROMPTS) {
  const p = path.join(DIR, file);
  if (!fs.existsSync(p)) { out.push(`### ${file}\n— FILE TIDAK ADA —\n`); continue; }
  const b64 = fs.readFileSync(p).toString('base64');
  try {
    const r = await zai.chat.completions.createVision({
      messages: [{
        role: 'user',
        content: [
          { type: 'text', text: prompt },
          { type: 'image_url', image_url: { url: `data:image/png;base64,${b64}` } },
        ],
      }],
      thinking: { type: 'disabled' },
    });
    out.push(`### ${file}\n${r.choices[0]?.message?.content ?? '—'}\n`);
    console.log(`OK  ${file}`);
  } catch (e) {
    out.push(`### ${file}\n— ERROR: ${e.message} —\n`);
    console.log(`ERR ${file}`);
  }
}
fs.writeFileSync(path.join(DIR, 'VERIF-VLM-2.md'), out.join('\n---\n\n'));
console.log('SELESAI');
