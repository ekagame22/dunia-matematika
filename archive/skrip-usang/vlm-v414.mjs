// ============================================================
// DUNIA MATEMATIKA — Audit visual VLM v4.14 (tangkapan uji-v414)
// Layar pengerjaan 3 zona (1440) · 2 kolom (1100) · ponsel (390)
// · layar hasil 2 kolom · dialog batas.
// ============================================================
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'node:fs';

const DIR = '/tmp';
const PROMPTS = [
  ['v414-quiz-1440.png', `Layar pengerjakan latihan desktop 1440px (3 zona: kartu soal kiri · pilihan jawaban tengah · panel Daftar Nomor kanan). Verifikasi:
1. Kartu soal di KIRI dan 4 tombol pilihan jawaban di TENGAH tampak berdampingan rapi (bukan menumpuk ke bawah)?
2. Panel "Daftar Nomor" menempel di KANAN dengan kisi nomor rapi?
3. Tombol Sebelumnya/Selanjutnya tampil rapi di bawah kartu soal?
4. Ada elemen terpotong/terlalu sempit/tumpang tindih? Jawab per nomor, ringkas.`],
  ['v414-quiz-1100.png', `Layar pengerjakan latihan lebar 1100px (2 kolom: soal+opsi menumpuk di kiri · Daftar Nomor di kanan). Verifikasi:
1. Panel "Daftar Nomor" di kanan terlihat rapi?
2. Kartu soal & opsi jawaban menumpuk vertikal di kolom kiri, proporsional?
3. Ada elemen terpotong? Jawab per nomor, ringkas.`],
  ['v414-quiz-390.png', `Layar pengerjakan latihan PONSEL 390px. Verifikasi:
1. Baris chip nomor soal bergulir mendatar di atas, chip besar nyaman jempol?
2. Kartu soal & tombol opsi lebar penuh, rapi?
3. Baris tombol Sebelumnya/Selanjutnya menempel di bawah layar?
4. Ada overflow horizontal / terpotong? Jawab per nomor, ringkas.`],
  ['v414-hasil-1440.png', `Layar hasil latihan desktop 1440px, 2 kolom. Verifikasi:
1. Panel NILAI AKHIR gelap di KIRI (angka 20/100, bar merah) & kotak status hijau + tombol aksi di KANAN berdampingan rapi?
2. Teks "Kesempatan pengerjaan tersisa: 1x lagi" & "Nilai terbaikmu: 20/100" terbaca jelas?
3. Tombol "Kerjakan Ulang (1x kesempatan lagi)" tampil mencolok?
4. Ada elemen terpotong/tidak seimbang? Jawab per nomor, ringkas.`],
  ['v414-hasil-2-1440.png', `Layar hasil latihan kedua desktop 1440px. Verifikasi:
1. Nilai 100/100 dengan judul TUNTAS!?
2. Teks "sudah terkirim ke gurumu" & "Nilai terbaikmu: 100/100" + "dari 2x percobaan" terbaca?
3. TIDAK ada tombol "Kerjakan Ulang" (kesempatan habis 2/2x)?
4. Ada elemen aneh? Jawab per nomor, ringkas.`],
  ['v414-batas-1440.png', `Dialog "Batas Pengerjaan Tercapai" desktop 1440px. Verifikasi:
1. Dialog terpusat rapi dengan judul & pesan yang jelas?
2. Tombol "Oke, Mengerti" tampil? Jawab ringkas.`],
];

const zai = await ZAI.create();
let baik = 0, total = 0;
for (const [file, prompt] of PROMPTS) {
  const p = `${DIR}/${file}`;
  if (!fs.existsSync(p)) { console.log(`### ${file}\n— FILE TIDAK ADA —`); continue; }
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
    console.log(`### ${file}\nVLM GAGAL: ${e.message}\n`);
  }
}
console.log(`\nVLM: ${baik}/${total} tangkapan dinilai bersih`);
