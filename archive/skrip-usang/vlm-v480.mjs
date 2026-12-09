// Verifikasi visual v4.8.0 — Analisa Butir dua kolom (panduan + riwayat),
// Materi & Latihan desain baru, Statistik tanpa Grafik Nilai, Pengaturan
// 3 versi, analisa publik + panduan, tampilan mobile.
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'node:fs';
import path from 'node:path';

const DIR = '/home/z/my-project/.shots-v480';

const PROMPTS = [
  ['01-panel-nilai-setelah-login.png', `Ini layar panel guru tepat setelah login (laptop 1366px). Verifikasi:
1. Apakah yang tampil adalah tab NILAI (tabel/daftar rekap nilai) — BUKAN dashboard ringkasan?
2. Apakah di bar tab nav TIDAK ada lagi tombol "Dashboard" (urutannya kira-kira: Nilai · Generate AI · Materi · Latihan · Analisa Butir · Statistik · Pengaturan)?
3. Ada elemen rusak / terpotong? Jawab per nomor, ringkas.`],
  ['02-analisa-butir-dua-kolom.png', `Ini tab "Analisa Butir" panel guru (laptop 1366px). Verifikasi:
1. Apakah pemilih sumber berupa TIGA KARTU ber-ikon (Dari Latihan Web Ini · Unggah Template Excel · Input Langsung) — bukan deretan tombol teks?
2. Apakah ada DUA KOLOM: kiri panel sumber data (pemilih kelas/latihan), KANAN ada kartu "Panduan Penggunaan Analisa" + kartu "Riwayat Analisa"?
3. Kartu panduan: apakah berisi 4 langkah bernomor? Kartu riwayat: apakah tampak (kosong dengan penjelasan atau berisi entri)?
4. Ada tumpang tindih / terpotong? Jawab per nomor, ringkas.`],
  ['03-materi-baru.png', `Ini tab "Materi" panel guru (laptop 1366px). Verifikasi:
1. Apakah kepala halaman (ikon buku ungu + judul "Materi" + tombol) berada DI LUAR kartu — tidak membungkus seluruh halaman dalam satu kartu besar?
2. Apakah ada kartu filter kelas (7·8·9) dengan ringkasan jumlah materi di kanannya?
3. Kartu materi: tile ikon ungu gradien, judul tebal, chip status Tampil/Disembunyikan, baris aksi ikon di bawah — apakah rapi & konsisten?
4. Ada kartu "Materi Baru" bergaris putus di akhir grid? Ada yang rusak/terpotong? Jawab per nomor, ringkas.`],
  ['04-latihan-baru.png', `Ini tab "Latihan & Ulangan" panel guru (laptop 1366px). Verifikasi:
1. Apakah kepala halaman (ikon papan klip hijau + judul + tombol Latihan/Ulangan Baru) berada di luar kartu?
2. Kartu latihan: tile ikon gradien (hijau/violet), chip jenis, kode akses menonjol gelap, aksi ikon di footer — apakah rapi?
3. Ada yang bertumpuk / terpotong / janggal? Jawab per nomor, ringkas.`],
  ['05-statistik-tanpa-grafik.png', `Ini tab "Statistik" panel guru (laptop 1366px). Verifikasi:
1. Apakah seksi "Grafik Nilai" SUDAH TIDAK ADA (yang tersisa: Distribusi Nilai, Analisa per Kelas, Analisa per Siswa)?
2. Distribusi Nilai: apakah 4 batang (0-40 · 41-70 · 71-89 · 90-100) tampil tegas full lebar?
3. Ada elemen rusak / ruang janggal? Jawab per nomor, ringkas.`],
  ['06-pengaturan-3-versi.png', `Ini tab Pengaturan panel guru, bagian Informasi Website terbuka (1366px). Verifikasi:
1. Apakah daftar riwayat versi berisi TEPAT 3 versi (4.8.0 · 4.7.0 · 4.6.0)?
2. Apakah TIDAK ada tombol X / "Sembunyikan semua versi lama"?
3. Versi terbaru (4.8.0) tampil selebar penuh dengan kategori Fitur Baru / Perbaikan / Dihapus? Jawab per nomor, ringkas.`],
  ['07-analisa-publik-panduan.png', `Ini halaman publik "Analisa Butir Soal" tanpa login (1366px). Verifikasi:
1. Apakah ada kartu "Panduan Penggunaan Analisa Butir" di bawah panel input (berisi 4 langkah bernomor)?
2. Halaman tampak rapi tanpa elemen rusak? Jawab per nomor, ringkas.`],
  ['09-analisa-butir-mobile.png', `Ini tab "Analisa Butir" panel guru di ponsel (390px). Verifikasi:
1. Apakah ketiga kartu sumber tampil bertumpuk rapi (satu kolom) tanpa overflow horizontal?
2. Panduan & Riwayat berada di bawah panel sumber (bertumpuk)?
3. Ada teks terpotong / tombol bertumpuk / elemen keluar layar? Jawab per nomor, ringkas.`],
  ['10-materi-mobile.png', `Ini tab "Materi" panel guru di ponsel (390px). Verifikasi:
1. Kartu materi tampil satu kolom, tidak ada overflow horizontal?
2. Tombol aksi ikon di footer kartu: cukup muat & tidak terpotong?
3. Ada elemen bertumpuk aneh? Jawab per nomor, ringkas.`],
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
