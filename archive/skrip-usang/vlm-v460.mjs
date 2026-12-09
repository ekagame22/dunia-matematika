// Verifikasi visual v4.6.0 — cek terarah per perubahan
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'node:fs';
import path from 'node:path';

const DIR = '/home/z/my-project/.shots-v460';

const PROMPTS = [
  ['01-dashboard.png', `Ini Dashboard panel guru (laptop 1366px). Verifikasi:
1. Kepala seksi: apakah ada UBIN IKON berukuran ~44px di kiri judul "Dashboard" dengan deskripsi kecil di bawah judul? Sebutkan warna ubinnya.
2. Apakah ada elemen tumpang tindih, terpotong, atau janggal? Jawab ringkas per nomor.`],
  ['02-generate.png', `Ini tab Generate AI panel guru (1366px). Verifikasi:
1. Kepala seksi "Buat dengan AI": apakah ada ubin ikon ~44px + judul cukup besar + deskripsi kecil?
2. Apakah form di bawahnya (Saya ingin membuat | Untuk Kelas berdampingan) tampak rapi tanpa tumpang tindih? Jawab ringkas.`],
  ['03-materi.png', `Ini tab Materi panel guru (1366px). Verifikasi:
1. Kepala seksi "Materi": apakah ada UBIN IKON (sebut warnanya) di kiri judul?
2. Kartu materi: ikon di kiri kartu berbentuk APA (buku/ponsel/pena/sparkle bintang)?
3. Ada masalah layout? Jawab ringkas.`],
  ['04-latihan.png', `Ini tab Latihan panel guru (1366px). Verifikasi:
1. Kepala seksi "Latihan & Ulangan": apakah ada UBIN IKON di kiri judul? Deskripsinya kini ±2 baris — apakah terasa ringkas?
2. Kartu daftar latihan & tombol aksi: rapi? Jawab ringkas.`],
  ['05-nilai.png', `Ini tab Nilai panel guru (1366px). Verifikasi:
1. Tabel: kolom "Latihan / Ulangan" — apakah judul latihan TAMPAK PENUH / hampir penuh (tidak terpotong "…")? Sebutkan teks judul yang terlihat.
2. Kolom-kolom tabel seimbang? Jawab ringkas.`],
  ['07-info-versi.png', `Ini seksi Informasi Website di Pengaturan panel guru (1366px). Verifikasi KRITIS:
1. Sebutkan SEMUA nomor versi yang tampil dalam daftar riwayat (v...).
2. Apakah ada versi 4.1.1, 4.1.0, 4.0.0, atau 3.17.0? (harus TIDAK ada)
3. Kartu versi TERBARU: apakah selebar penuh (menonjol dengan garis tepi hijau) dan sisanya berjajar 2 kolom?
4. Berapa jumlah kartu versi total? Jawab per nomor.`],
  ['08-beranda-1366.png', `Ini beranda (1366px). Verifikasi:
1. Daftar materi: nomor urut "01" dsb — apakah terlihat HALUS/sekunder (lebih kecil dari judul materi)?
2. Kartu belajar kanan: tab Kelas 7/8/9 sama lebar? Jawab ringkas.`],
  ['09-beranda-mobile.png', `Ini beranda di ponsel 390px. Verifikasi:
1. Apakah ada konten terpotong/melebihi layar (scroll horizontal)?
2. Tata letak satu kolom rapi? Jawab ringkas.`],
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
fs.writeFileSync('/home/z/my-project/.shots-v460/VERIF-VLM.md', out.join('\n---\n\n'));
console.log('SELESAI');
