// Verifikasi visual v4.10 — beranda panduan analisa + input ketik cepat.
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'node:fs';

const DIR = '/tmp/render';

const PROMPTS = [
  ['publik-beranda-desktop.png', `Beranda alat publik Analisa Butir desktop 1366px. Verifikasi:
1. Hero "Periksa Kualitas Soal Ulanganmu" tampil rapi di atas?
2. Bagian "Apa itu Analisa Butir Soal?" + 3 kartu manfaat kecil sejajar rapi?
3. "Cara Penggunaan — 4 langkah" tampil sebagai kartu bernomor, grid 2 kolom rapi?
4. "Contoh Nyata": dua kartu berdampingan (Data yang diinput | Hasil analisanya) dengan tabel & chip berwarna rapi?
5. Ada elemen terpotong/tumpang tindih/aneh? Jawab per nomor, ringkas.`],
  ['publik-hasil-contoh.png', `Hasil analisa dari data contoh, desktop. Verifikasi:
1. Kartu ringkasan hasil (rata-rata, reliabilitas, dsb.) tampil rapi?
2. Tabel butir bertitle NO/JENIS/KUNCI/P/KESUKARAN/D/DAYA PEMBEDA tampil dengan chip berwarna per baris?
3. Ada elemen rusak/kosong? Jawab per nomor, ringkas.`],
  ['publik-input-cepat.png', `Mode "Ketik Cepat" input analisa desktop setelah klik Isi Contoh. Verifikasi:
1. Tab "Ketik Cepat | Tabel Rinci" tampil dengan Ketik Cepat aktif?
2. Langkah 2: 3 kartu bentuk soal (Pilihan Ganda aktif), stepper jumlah soal, input kunci dengan chip huruf B C A D berwarna hijau?
3. Langkah 3: textarea berisi 12 baris siswa + PRATINJAU tabel berwarna (hijau benar / merah salah) + chip "siswa terbaca" & "semua baris sehat"?
4. Tombol "Hitung Analisa Butir" tampil jelas? Jawab per nomor, ringkas.`],
  ['publik-beranda-mobile.png', `Beranda alat analisa ponsel 390px. Verifikasi:
1. Hero & bagian panduan bertumpuk SATU KOLOM rapi (tidak ada grid 2 kolom yang menyesakkan)?
2. Kartu langkah & contoh tidak terpotong, tabel bisa digulir?
3. Ada overflow horizontal? Jawab per nomor, ringkas.`],
  ['publik-input-cepat-mobile.png', `Mode Ketik Cepat ponsel 390px dengan contoh terisi. Verifikasi:
1. Tab, kartu bentuk soal, stepper, input kunci & textarea bertumpuk rapi satu kolom?
2. Pratinjau tabel jawaban berwarna tampil & bisa digulir mendatar (kolom nama menempel)?
3. Tombol besar nyaman ditekan? Ada overflow/terpotong? Jawab per nomor, ringkas.`],
  ['publik-input-cepat-mobile-dark.png', `Mode Ketik Cepat ponsel MODE GELAP. Verifikasi:
1. Latar gelap nyaman, teks & chip berwarna tetap terbaca jelas (hijau/merah chip jawaban)?
2. Border kartu & input terlihat, tidak ada area hitam pekat tak terbaca? Jawab ringkas.`],
  ['guru-analisa-beranda.png', `Tab "Analisa Butir" panel guru desktop 1366px (beranda panduan). Verifikasi:
1. Kepala tab (ikon + judul "Analisa Butir Soal") tampil di atas?
2. Beranda panduan: Apa itu · Cara Penggunaan 4 langkah · Contoh Nyata (2 kartu) · 5 parameter tampil rapi memenuhi lebar?
3. Bagian CTA "Mulai Analisa" & "Coba Data Contoh" tampil menonjol + kartu Riwayat Analisa di bawahnya?
4. Ada elemen terpotong? Jawab per nomor, ringkas.`],
  ['guru-analisa-input.png', `Tab Analisa Butir panel guru setelah klik Mulai Analisa, desktop. Verifikasi:
1. Tombol "Panduan" (kembali) tampil di kepala kanan?
2. TIGA kartu sumber data (Dari Latihan Web Ini aktif hijau · Unggah Template Excel · Input Langsung di Web) tampil sejajar?
3. Panel kelas 7/8/9 + dropdown latihan + tombol Analisa tampil rapi?
4. Kolom kanan (aside): kartu Panduan Penggunaan + Riwayat Analisa? Jawab per nomor, ringkas.`],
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
fs.writeFileSync(`${DIR}/VERIF-VLM-v410.md`, out.join('\n---\n\n'));
console.log('SELESAI');
