// Verifikasi visual v4.9.0 — FASE SKELETON (jaringan Firestore diblokir).
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'node:fs';
import path from 'node:path';

const DIR = '/home/z/my-project/.shots-v490';

const PROMPTS = [
  ['01-skeleton-beranda-desktop.png', `Ini beranda situs (laptop 1366px, jaringan data DIBLOKIR agar proses muat tampak). Pertanyaan:
1. Pada kartu belajar di kanan (bagian "Materi Kelas X"): apakah yang tampil adalah KERANGKA ABU-ABU BERDENYUT meniru daftar bernomor (beberapa baris blok abu tanpa teks), atau daftar judul materi asli, atau pesan error/kosong?
2. Sebutkan apa yang kamu lihat di bagian itu secara persis. Jawab ringkas.`],
  ['02-skeleton-kelas-desktop.png', `Ini halaman hub kelas (laptop 1366px, jaringan data DIBLOKIR). Pertanyaan:
1. Bagian MATERI: apakah tampil KERANGKA KARTU abu-abu (kotak tile abu + garis-garis placeholder tanpa teks) atau kartu materi asli berjudul?
2. Bagian LATIHAN (kiri bawah) dan ULANGAN (kanan bawah): apakah masing-masing menampilkan KERANGKA KARTU KELOMPOK (tile abu + 1-2 baris kartu abu) atau konten asli atau kosong?
3. Ada elemen aneh/tumpang tindih? Jawab per nomor, ringkas.`],
  ['tmp-a.png', `Tangkapan layar hub kelas segera setelah dibuka (±0,5 dtk, jaringan diblokir). Apakah terlihat KERANGKA ABU-ABU (skeleton) di bagian materi/latihan/ulangan, atau konten asli, atau kosong? Jawab ringkas.`],
  ['tmp-b.png', `Tangkapan layar hub kelas ±1,5 dtk setelah dibuka (jaringan diblokir). Apakah terlihat KERANGKA ABU-ABU (skeleton) atau konten asli? Jawab ringkas.`],
  ['tmp-c.png', `Tangkapan layar hub kelas ±3 dtk setelah dibuka (jaringan diblokir). Apakah terlihat KERANGKA ABU-ABU (skeleton), konten asli (kartu berjudul), atau pesan kosong? Jawab ringkas.`],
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
fs.writeFileSync(path.join(DIR, 'VERIF-SKELETON.md'), out.join('\n---\n\n'));
console.log('SELESAI');
