// VLM: penilaian estetika akhir beranda terbaru
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'node:fs';

async function main() {
  const ZAICtor = ZAI.default ?? ZAI;
  const zai = await ZAICtor.create();
  const b64 = fs.readFileSync(process.argv[2]).toString('base64');
  const res = await zai.chat.completions.createVision({
    messages: [{
      role: 'user',
      content: [
        { type: 'text', text: 'Nilai desain beranda web belajar matematika SMP ini secara keseluruhan (maks 5 baris, bahasa Indonesia): (1) apakah terasa FRESH, MODERN, dan MENARIK bagi siswa SMP? (2) apakah palet biru monokromatik (biru muda → biru cerah → navy) konsisten dan harmonis? (3) apakah logo di pojok kiri atas tampak bagus dan sesuai? (4) sebutkan 1-2 saran perbaikan kecil bila ada. (5) Akhiri dengan "SKOR: X/10".' },
        { type: 'image_url', image_url: { url: `data:image/png;base64,${b64}` } },
      ],
    }],
    temperature: 0.2,
  });
  console.log(res.choices[0].message.content);
}
main().catch(e => { console.error(e.message); process.exit(1); });
