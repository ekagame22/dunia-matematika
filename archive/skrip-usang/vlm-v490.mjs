// Verifikasi visual final v4.9.0 — regresi kondisi termuat + mobile + dark + kuis.
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'node:fs';

const DIR = '/home/z/my-project/.shots-v490';

const PROMPTS = [
  ['03-beranda-desktop.png', `Beranda desktop 1366px. Verifikasi:
1. Navbar atas: apakah tombol ikon (bulan/panduan) dan tombol Login tampak PROPORSIONAL & rapi (tidak terlalu besar/jelek, tidak terpotong)?
2. Hero kiri + kartu belajar kanan masih berdampingan rapi?
3. Dua kartu pintasan (Analisa Butir | Panduan Belajar) di bawah masih seimbang?
4. Ada elemen rusak/terpotong? Jawab per nomor, ringkas.`],
  ['04-kelas-desktop.png', `Hub kelas desktop 1366px (data termuat). Verifikasi:
1. Bagian MATERI: kartu materi tampil normal (tile berwarna + judul + ikon), grid rapi?
2. LATIHAN (kiri) dan ULANGAN (kanan) masih berdampingan dua kolom rapi?
3. Ada kartu/teks terpotong? Jawab per nomor, ringkas.`],
  ['05-panel-nilai-desktop.png', `Panel guru tab Nilai desktop 1366px. Verifikasi:
1. 4 kartu ringkasan (Siswa/Percobaan/Tuntas/Baris) tampil sebaris rapi?
2. Tabel rekap nilai tampil dengan banyak baris data & kepala kolom rapi?
3. Ada sisa blok abu-abu skeleton yang menggantung / elemen rusak? Jawab per nomor, ringkas.`],
  ['06-pengaturan-versi-desktop.png', `Tab Pengaturan panel guru. Verifikasi:
1. Bagian Informasi Website: apakah tampil TEPAT 3 entri versi (4.9.0 paling atas dengan judul "Pemuatan halus berkerangka...", lalu 4.8.0, lalu 4.7.0) — TANPA versi 4.6.0?
2. Kartu versi terbaru ditonjolkan (kartu unggulan)? Jawab ringkas.`],
  ['07-beranda-mobile.png', `Beranda ponsel 390px. Verifikasi:
1. Navbar: tombol ikon & Login berukuran NYAMAN DITEKAN (besar, ±48px) tanpa merusak tata letak?
2. Kartu belajar: tab kelas 7/8/9 + tombol Masuk Kelas + daftar materi tampil rapi bertumpuk?
3. Ada overflow horizontal / elemen terpotong? Jawab per nomor, ringkas.`],
  ['08-kelas-mobile.png', `Hub kelas ponsel 390px. Verifikasi:
1. Header: tombol kembali & bulan/sun berukuran besar nyaman ditekan?
2. Kartu materi & seksi latihan/ulangan bertumpuk rapi (satu kolom)?
3. Ada overflow/terpotong? Jawab per nomor, ringkas.`],
  ['10-kelas9-dark-mobile.png', `Hub Kelas 9 ponsel 390px MODE GELAP. Verifikasi:
1. Latar gelap nyaman, teks kontras jelas, kartu & border terlihat rapi?
2. Ada elemen yang jadi tak terbaca/hitam pekat di mode gelap? Jawab ringkas.`],
  ['11-quiz-mobile-chip48.png', `Layar pengerjaan latihan ponsel 390px. Verifikasi:
1. Deret chip nomor soal 1-15 yang bergulir mendatar: apakah chipnya BESAR & nyaman ditekan jempol (±48px, tidak mungil)?
2. Kartu soal & tombol opsi jawaban besar dan jelas?
3. Ada overflow/terpotong? Jawab per nomor, ringkas.`],
  ['12-quiz-mobile-feedback.png', `Layar pengerjaan latihan ponsel setelah menjawab 1 soal. Verifikasi:
1. Apakah satu opsi jawaban tampak TERSELEKSI/BERWARNA (mis. biru/hijau) sebagai umpan balik instan?
2. Chip "1/15 terjawab" / hitungan terjawab bertambah? Jawab ringkas.`],
];

const zai = await ZAI.create();
const out = [];
for (const [file, prompt] of PROMPTS) {
  const p = `${DIR}/${file}`;
  if (!fs.existsSync(p)) { out.push(`### ${file}\n— FILE TIDAK ADA —\n`); continue; }
  const b64 = fs.readFileSync(p).toString('base64');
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
fs.writeFileSync(`${DIR}/VERIF-VLM.md`, out.join('\n---\n\n'));
console.log('SELESAI');
