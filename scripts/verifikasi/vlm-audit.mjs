// Audit visual pra-refine: analisis tiap tangkapan layar dengan VLM
// Fokus: inkonsistensi layout, ruang kosong tak berfungsi, ketidakrataan
// spacing/ukuran kartu/tombol, hierarki, dan saran perbaikan konkret.
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'node:fs';
import path from 'node:path';

const DIR = '/home/z/my-project/.shots-audit';

const PROMPT = `Kamu auditor desain UI untuk web aplikasi pendidikan "Dunia Matematika" (desain flat 2D, tanpa bayangan). Ini tangkapan layar layar {LABEL} pada viewport {VP}.

Nilai layout halaman ini secara KRITIS dan JUJUR untuk tujuan REFINEMENT (bukan pujian). Laporkan dalam format ringkas:

1. STRUKTUR: [bagaimana konten tersusun — kolom/grid/kartu]
2. MASALAH (beri nomor, sebutkan SPESIFIK lokasi): [ruang kosong tak berfungsi / elemen terlalu lebar-sempit / spacing tidak rata / kartu-ukuran tidak konsisten / header-tombol tidak seragam antar seksi / teks terpotong / tumpang tindih / hierarki kabur]
3. PRIORITAS: [2-3 perbaikan paling berdampak untuk halaman ini]

Jika halaman ini sudah rapi-konsisten, tetap sebutkan 1-2 detail kecil yang bisa dipoles. Maksimal 180 kata.`;

const SHOTS = [
  ['02-guru-dashboard.png', 'Dashboard panel guru'],
  ['03-guru-generate.png', 'Generate AI panel guru'],
  ['04-guru-materi.png', 'Materi panel guru'],
  ['05-guru-latihan.png', 'Latihan panel guru'],
  ['06-guru-nilai.png', 'Nilai panel guru'],
  ['07-guru-analisa.png', 'Analisa Butir panel guru'],
  ['08-guru-statistik.png', 'Statistik panel guru'],
  ['09-guru-pengaturan.png', 'Pengaturan panel guru (ringkasan seksi)'],
  ['10-guru-info-versi.png', 'Pengaturan panel guru — seksi Informasi Website (riwayat versi)'],
  ['11-beranda-1366.png', 'Beranda (publik)'],
  ['12-panduan-1366.png', 'Panduan'],
  ['13-analisa-1366.png', 'Analisa Butir (alat publik)'],
  ['14-kelas7-1366.png', 'Hub kelas 7'],
  ['15-beranda-mobile.png', 'Beranda mobile'],
  ['16-kelas7-mobile.png', 'Hub kelas 7 mobile'],
];

const zai = await ZAI.create();
const out = [];

for (const [file, label] of SHOTS) {
  const p = path.join(DIR, file);
  if (!fs.existsSync(p)) { out.push(`### ${label} (${file})\n— FILE TIDAK ADA —\n`); continue; }
  const vp = file.includes('mobile') ? '390×844 (HP)' : '1366×768 (laptop)';
  const b64 = fs.readFileSync(p).toString('base64');
  try {
    const r = await zai.chat.completions.createVision({
      messages: [{
        role: 'user',
        content: [
          { type: 'text', text: PROMPT.replace('{LABEL}', label).replace('{VP}', vp) },
          { type: 'image_url', image_url: { url: `data:image/png;base64,${b64}` } },
        ],
      }],
      thinking: { type: 'disabled' },
    });
    const isi = r.choices[0]?.message?.content ?? '—(kosong)—';
    out.push(`### ${label} (${file})\n${isi}\n`);
    console.log(`OK  ${file}`);
  } catch (e) {
    out.push(`### ${label} (${file})\n— ERROR VLM: ${e.message} —\n`);
    console.log(`ERR ${file}: ${e.message}`);
  }
}

fs.writeFileSync('/home/z/my-project/.shots-audit/AUDIT-VLM.md', out.join('\n---\n\n'));
console.log('SELESAI → .shots-audit/AUDIT-VLM.md');
