import ZAI from 'z-ai-web-dev-sdk';
import fs from 'node:fs';
const zai = await ZAI.create();
const b64 = fs.readFileSync('/home/z/my-project/.shots-v490/06-pengaturan-versi-desktop.png').toString('base64');
const r = await zai.chat.completions.createVision({
  messages: [{ role: 'user', content: [
    { type: 'text', text: `Tab Pengaturan panel guru (desktop), seksi "Informasi Website" SUDAH DIBUKA. Verifikasi:
1. Apakah tampil TEPAT 3 entri versi: 4.9.0 paling atas (judul memuat "Pemuatan halus berkerangka"), lalu 4.8.0, lalu 4.7.0 — TANPA 4.6.0?
2. Kartu/entri versi terbaru ditonjolkan (kartu unggulan/beraksen)?
3. Ada elemen rusak? Jawab per nomor, ringkas.` },
    { type: 'image_url', image_url: { url: `data:image/png;base64,${b64}` } },
  ]}],
  thinking: { type: 'disabled' },
});
fs.appendFileSync('/home/z/my-project/.shots-v490/VERIF-VLM.md', '\n---\n\n### 06-pengaturan-versi-desktop.png (ambil ulang, seksi dibuka)\n' + r.choices[0]?.message?.content + '\n');
console.log(r.choices[0]?.message?.content);
