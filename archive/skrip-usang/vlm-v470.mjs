// Verifikasi visual v4.7.0 — layout 2 kolom baru (beranda duo CTA,
// kelas duo latihan|ulangan, dashboard bento 2:1 + Panduan Cepat).
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'node:fs';
import path from 'node:path';

const DIR = '/home/z/my-project/.shots-v470';

const PROMPTS = [
  ['01-beranda-after.png', `Ini beranda (laptop 1366px). Verifikasi:
1. Di bawah hero (teks kiri + kartu belajar kanan): apakah ada DUA kartu pintasan BERSEBELAHAN (Analisa Butir Soal | Panduan Belajar) dengan ukuran hampir sama?
2. Kedua kartu: apakah anatominya seragam (ubin ikon berwarna, judul, lencana kecil, uraian, panah kanan)?
3. Ada tumpang tindih / terpotong / ruang kosong janggal? Jawab per nomor, ringkas.`],
  ['02-kelas7-after.png', `Ini hub kelas siswa (laptop 1366px). Verifikasi:
1. Setelah seksi MATERI: apakah seksi LATIHAN dan ULANGAN tampak BERSEBELAHAN dua kolom (kiri latihan, kanan ulangan)?
2. Apakah tinggi dua kolom itu seimbang / wajar (tidak ada satu kolom kosong melompong)?
3. Ada kartu terpotong / teks bertabrakan? Jawab per nomor, ringkas.`],
  ['03-dashboard-after.png', `Ini Dashboard panel guru (laptop 1366px). Verifikasi:
1. Apakah ada 4 kartu statistik sebaris, lalu 2 grafik berdampingan (Distribusi | Pengerjaan 7 hari)?
2. Di bawahnya: apakah tabel "Ringkasan per Kelas" berdampingan dengan kartu "Panduan Cepat" di KANAN (kartu berisi 3 butir: kode akses, timer & jadwal, statistik lengkap)?
3. Apakah komposisi itu rapi & seimbang (tabel ±2/3 lebar, kartu panduan ±1/3)? Jawab per nomor, ringkas.`],
  ['04-pengaturan-after.png', `Ini tab Pengaturan panel guru (1366px). Verifikasi:
1. Apakah halaman tampak utuh & rapi (tanpa regresi dari perubahan layout lain)?
2. Ada elemen rusak/terpotong? Jawab ringkas.`],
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
fs.writeFileSync(path.join(DIR, 'VERIF-VLM.md'), out.join('\n---\n\n'));
console.log('SELESAI');
