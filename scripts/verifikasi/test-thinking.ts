// Uji coba: apakah thinking mode meningkatkan akurasi hitungan soal?
import ZAI from 'z-ai-web-dev-sdk';

const system = [
  'Kamu pembuat soal matematika SMP Indonesia yang sangat teliti.',
  'Cara kerja WAJIB: (1) hitung jawaban benar lebih dulu, (2) buat 3 pengecoh dari kesalahan umum, (3) susun JSON. answerIndex HARUS menunjuk opsi yang nilainya sama dengan hasil hitunganmu.',
  'steps harus menampilkan perhitungan eksplisit dan berujung pada nilai options[answerIndex].',
  'Kembalikan JSON saja: {"items":[{"prompt":"...","context":"","options":["a","b","c","d"],"answerIndex":0,"steps":["..."]}]}',
].join('\n');

const user = 'Buat 3 soal KPK/FPB cerita untuk kelas 7. Kembalikan JSON saja.';

async function run(thinking: string) {
  const zai = await ZAI.create();
  const t0 = Date.now();
  const completion = await zai.chat.completions.create({
    messages: [
      { role: 'assistant', content: system },
      { role: 'user', content: user },
    ],
    thinking: { type: thinking },
  });
  const content = completion.choices[0]?.message?.content ?? '';
  console.log(`\n===== thinking: ${thinking} (${((Date.now() - t0) / 1000).toFixed(1)}s) =====`);
  try {
    const m = content.match(/\{[\s\S]*\}/);
    const json = JSON.parse(m ? m[0] : content);
    for (const it of json.items) {
      console.log(`prompt: ${it.prompt.slice(0, 80)}`);
      console.log(`  benar: ${it.options[it.answerIndex]} | steps: ${it.steps.join(' / ').slice(0, 150)}`);
    }
  } catch {
    console.log('GAGAL parse:', content.slice(0, 300));
  }
}

await run('disabled');
await run('enabled');
