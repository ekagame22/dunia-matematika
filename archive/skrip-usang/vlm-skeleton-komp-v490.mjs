// Verifikasi visual komponen Skeleton v4.9 (render komponen asli + CSS produksi).
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'node:fs';

const DIR = '/home/z/my-project/.shots-v490';
const PROMPTS = [
  ['09-skeleton-komponen-full.png', `Halaman ini memperlihatkan 8 komponen KERANGKA MUAT (skeleton) aplikasi, bernomor 1-8. Setiap komponen seharusnya menampilkan BLOK ABU-ABU BERDENYUT yang meniru tata letak konten asli (bukan halaman rusak/kosong). Verifikasi per nomor:
1. No.1 (kisi kartu materi): apakah tampil beberapa kartu bersampingan berisi tile abu persegi + garis-garis abu, tanpa teks?
2. No.2 & 3 (kelompok latihan/ulangan): apakah tampil kartu berbingkai berisi kepala (tile kecil + garis) dan 2 / 1 baris kartu di dalamnya?
3. No.4 (daftar editorial): apakah tampil baris-baris dengan blok nomor kecil + garis judul lebar?
4. No.5 (isi materi): apakah tampil SIDEBAR daftar isi di kiri (baris tile kecil) + kartu besar berisi kepala, paragraf, kotak rumus berbingkai biru muda, dan kartu contoh soal?
5. No.6 (baris latihan): apakah tampil 2 baris kartu berisi tile + garis + blok tombol di kanan?
6. No.7 (rekap nilai): apakah tampil 4 kartu statistik sebaris + tabel dengan kepala dan 4 baris?
7. No.8 (riwayat): apakah tampil 2 entri kecil berisi chip pil + garis?
8. Ada yang tampak RUSAK (elemen tanpa styling, teks mentah, tumpang tindih, blok hitam)? Jawab per nomor, ringkas.`],
];

const zai = await ZAI.create();
const out = [];
for (const [file, prompt] of PROMPTS) {
  const b64 = fs.readFileSync(`${DIR}/${file}`).toString('base64');
  try {
    const r = await zai.chat.completions.createVision({
      messages: [{ role: 'user', content: [
        { type: 'text', text: prompt },
        { type: 'image_url', image_url: { url: `data:image/png;base64,${b64}` } },
      ]}],
      thinking: { type: 'disabled' },
    });
    out.push(`### ${file}\n${r.choices[0]?.message?.content ?? '—'}\n`);
    console.log(`OK  ${file}`);
  } catch (e) {
    out.push(`### ${file}\n— ERROR: ${e.message} —\n`);
    console.log(`ERR ${file}`);
  }
}
fs.writeFileSync(`${DIR}/VERIF-SKELETON-KOMPONEN.md`, out.join('\n'));
console.log('SELESAI');
