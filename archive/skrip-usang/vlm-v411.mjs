// Verifikasi visual v4.11 — ketik cepat campuran + alur singkat.
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'node:fs';

const DIR = '/tmp/render';

const PROMPTS = [
  ['v411-publik-input-cepat.png', `Layar input analisa desktop setelah tombol Mulai Analisa. Verifikasi:
1. SATU baris tab berisi TIGA pilihan: "Ketik Cepat" | "Tabel Rinci" | "Unggah Excel" (Ketik Cepat aktif) — bukan dua baris pilihan bertingkat?
2. Kartu jenis soal: 4 kartu (Pilihan Ganda aktif · Benar–Salah · Esai · Campuran)?
3. Baris identitas ramping (Nama ulangan + Kelas) di atas, LANGKAH 1 "Kunci Jawaban", LANGKAH 2 "Jawaban Siswa"?
4. Ada elemen terpotong/tumpang tindih? Jawab per nomor, ringkas.`],
  ['v411-hasil-campuran.png', `Hasil analisa data campuran (3 PG + 2 esai) desktop. Verifikasi:
1. Kartu ringkasan (jumlah siswa 5, rata-rata, reliabilitas Cronbach's Alpha) tampil?
2. Tabel butir: kolom JENIS menampilkan campuran PG dan Esai dengan benar, kunci PG terlihat?
3. Catatan "Data diinput langsung di web — 5 soal · 5 siswa" ada?
4. Ada elemen rusak/kosong? Jawab per nomor, ringkas.`],
  ['v411-mobile-campuran.png', `Mode Ketik Cepat CAMPURAN di ponsel 390px (contoh terisi: pola PPPPE, kunci BCAD-). Verifikasi:
1. Input "Pola jenis soal" berisi PPPPE + chip berwarna per soal (1·PG 2·PG 3·PG 4·esai 5·esai) tampil rapi?
2. Kunci rapat BCAD- dengan chip umpan balik (huruf + chip E biru utk esai)?
3. Pratinjau tabel jawaban: 12 baris Siswa 1..12 (TANPA nama asli), kepala kolom S1-S5 dengan label jenis di bawahnya, chip "12 siswa terbaca · semua baris sehat"?
4. Tumpuk rapi satu kolom tanpa terpotong? Jawab per nomor, ringkas.`],
  ['v411-mobile-campuran-dark.png', `Mode Ketik Cepat CAMPURAN ponsel MODE GELAP. Verifikasi:
1. Latar gelap nyaman, chip pola berwarna (hijau PG · biru esai) & chip kunci tetap terbaca?
2. Border kartu & input terlihat, tidak ada area hitam pekat tak terbaca? Jawab ringkas.`],
  ['v411-mobile-beranda.png', `Beranda analisa ponsel 390px. Verifikasi:
1. Hero + "Cara Penggunaan — 3 langkah" (3 kartu bernomor, terakhir lebar penuh)?
2. Contoh nyata & parameter bertumpuk satu kolom rapi?
3. Ada overflow/terpotong? Jawab per nomor, ringkas.`],
  ['v411-guru-input-ssr.png', `Layar INPUT tab Analisa Butir panel guru desktop (render statis). Verifikasi:
1. Kartu terlipat "Dari latihan web ini" dengan chip "otomatis" tampil ringkas di atas (belum terbuka)?
2. Di bawahnya: SATU baris 3 tab "Ketik Cepat | Tabel Rinci | Unggah Excel" + panel Ketik Cepat (kartu Langkah 1 & 2)?
3. Kolom kanan: kartu Riwayat Analisa (aside)?
4. TIDAK ada lagi 3 kartu sumber ber-ikon besar? Jawab per nomor, ringkas.`],
  ['v411-guru-beranda-ssr.png', `Beranda panduan tab Analisa Butir panel guru desktop. Verifikasi:
1. Bagian Apa itu + 3 kartu manfaat, Cara Penggunaan 3 langkah, Contoh Nyata, 5 parameter tampil rapi?
2. Ada elemen terpotong? Jawab ringkas.`],
];

const zai = await ZAI.create();
let gagal = 0;
for (const [nama, prompt] of PROMPTS) {
  const path = `${DIR}/${nama}`;
  if (!fs.existsSync(path)) {
    console.log(`?? ${nama} — TIDAK ADA`);
    gagal++;
    continue;
  }
  const res = await zai.chat.completions.create({
    messages: [
      { role: 'user', content: [{ type: 'image_url', image_url: { url: `data:image/png;base64,${fs.readFileSync(path).toString('base64')}` } }, { type: 'text', text: prompt }] },
    ],
  });
  const jawab = res.choices[0]?.message?.content ?? '(kosong)';
  const buruk = /tidak ada|rusak|terpotong|aneh|tumpang tindih|overflow/i.test(jawab) && !/tidak ada (overflow|elemen rusak|yang terpotong)/i.test(jawab);
  if (buruk) gagal++;
  console.log(`\n=== ${nama} ${buruk ? '⚠ PERIKSA' : '✓'} ===\n${jawab}`);
}
console.log(`\n${gagal === 0 ? 'SEMUA BAGUS' : `${gagal} PERLU DIPERIKSA`}`);
