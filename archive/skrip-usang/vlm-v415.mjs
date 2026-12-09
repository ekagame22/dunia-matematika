// ============================================================
// DUNIA MATEMATIKA — Audit visual VLM v4.15 (tangkapan uji-v415)
// Briefing 3 bagian (ucapan/peraturan/peringatan) · quiz 2 KOLOM
// (1024/1440/1920) · ponsel (390/320) · ketik cepat rapat · hasil.
// ============================================================
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'node:fs';

const DIR = '/tmp';
const PROMPTS = [
  ['v415-briefing-390.png', `Layar BRIEFING sebelum mengerjakan latihan, ponsel 390px (full page). Verifikasi:
1. Ada kotak UCAPAN hijau berisi "Semangat!" dengan ikon hati?
2. Ada kartu "PERATURAN PENGERJAAN" dengan daftar bernomor (1,2,3…)?
3. Ada kotak PERINGATAN kuning dengan ikon segitiga?
4. Tombol "Mulai Mengerjakan" di bilah bawah?
5. Ada elemen terpotong/terlalu sempit/tumpuk? Jawab per nomor, ringkas.`],
  ['v415-briefing-1440.png', `Layar BRIEFING desktop 1440px. Verifikasi:
1. Tiga bagian (ucapan hijau · peraturan bernomor · peringatan kuning) tampil berurutan rapi & proporsional?
2. Chip info (5 soal · 20 menit · KKM · kesempatan) tampil rapi?
3. Ada elemen terpotong/lebar berlebih? Jawab per nomor, ringkas.`],
  ['v415-quiz-1440.png', `Layar pengerjakan latihan desktop 1440px — TATA LETAK 2 KOLOM: kolom kiri berisi kartu soal lalu 4 opsi jawaban DI BAWAHNYA (menumpuk vertikal), kolom kanan panel "Daftar Nomor". Verifikasi:
1. Kartu soal dan opsi menumpuk VERTIKAL di kolom kiri (opsi TIDAK di kolom terpisah)?
2. Panel "Daftar Nomor" menempel di kanan dengan kisi nomor rapi?
3. Tombol Sebelumnya/Selanjutnya di bawah opsi?
4. Proporsi kolom seimbang, tanpa ruang kosong aneh / terpotong? Jawab per nomor, ringkas.`],
  ['v415-quiz-1024.png', `Layar pengerjakan latihan 1024px (2 kolom). Verifikasi:
1. Panel "Daftar Nomor" di kanan cukup lebar & nomor muat rapi?
2. Kartu soal + opsi menumpuk vertikal di kiri, proporsional?
3. Ada yang terpotong/sempit? Jawab per nomor, ringkas.`],
  ['v415-quiz-1920.png', `Layar pengerjakan latihan monitor lebar 1920px (2 kolom, konten dibatasi ~1440px di tengah). Verifikasi:
1. Konten tetap terpusat & nyaman dibaca (baris teks tidak terlalu panjang)?
2. Panel Daftar Nomor di kanan rapi?
3. Ada ruang kosong berlebihan yang mengganggu? Jawab per nomor, ringkas.`],
  ['v415-quiz-390.png', `Layar pengerjakan latihan PONSEL 390px. Verifikasi:
1. Baris chip nomor bergulir mendatar di atas, chip besar nyaman jempol?
2. Kartu soal & opsi lebar penuh rapi?
3. Baris tombol Sebelumnya/Selanjutnya menempel di bawah layar?
4. Ada overflow/terpotong? Jawab per nomor, ringkas.`],
  ['v415-quiz-320.png', `Layar pengerjakan latihan PONSEL SEMPIT 320px. Verifikasi:
1. Semua elemen muat tanpa overflow horizontal?
2. Teks soal & tombol opsi tetap terbaca? Jawab per nomor, ringkas.`],
  ['v415-ketik-cepat-hasil-1440.png', `Layar HASIL analisa butir dari Ketik Cepat, desktop 1440px. Verifikasi:
1. Panel hasil (ringkasan statistik, tabel butir) tampil rapi?
2. Tidak ada elemen rusak/NaN/undefined? Jawab per nomor, ringkas.`],
  ['v415-hasil-1440.png', `Layar hasil latihan desktop 1440px (2 kolom). Verifikasi:
1. Panel NILAI AKHIR gelap di kiri & kotak status hijau + tombol di kanan berdampingan rapi?
2. Teks kesempatan & nilai terbaik terbaca jelas? Jawab per nomor, ringkas.`],
];

const zai = await ZAI.create();
let baik = 0, total = 0;
for (const [file, prompt] of PROMPTS) {
  const p = `${DIR}/${file}`;
  if (!fs.existsSync(p)) { console.log(`### ${file}\n— FILE TIDAK ADA —\n`); continue; }
  const b64 = fs.readFileSync(p).toString('base64');
  try {
    const r = await zai.chat.completions.createVision({
      messages: [{ role: 'user', content: [
        { type: 'text', text: prompt },
        { type: 'image_url', image_url: { url: `data:image/png;base64,${b64}` } },
      ]}],
      thinking: { type: 'disabled' },
    });
    const jawab = r.choices[0]?.message?.content ?? '—';
    console.log(`### ${file}\n${jawab}\n`);
    total++;
    if (/terpotong|rusak|aneh|overlap|tumpang tindih|tidak rapi/i.test(jawab) && !/tidak ada|tanpa|tidak terlihat|aman|rapi/i.test(jawab.split('\n').pop() ?? '')) {
      console.log('  ⚠ perlu ditinjau\n');
    } else baik++;
  } catch (e) {
    console.log(`### ${file}\n— VLM GAGAL: ${e.message} —\n`);
  }
}
console.log(`\nVLM: ${baik}/${total} tangkapan dinilai BAIK`);
