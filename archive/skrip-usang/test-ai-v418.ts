// Uji unit v4.18 — logika AI lebih pintar TANPA memanggil model:
//  1. dedupeQuizItems: soal kembar (sama struktur walau beda angka) dibuang
//  2. quizMessages: menyertakan arahan tingkat kesulitan yang benar
//  3. quizTopupMessages: membawa daftar soal lama + jumlah kurang
import {
  quizMessages,
  quizTopupMessages,
  dedupeQuizItems,
  type QuizDraftCore,
} from '@/lib/server/ai';

let gagal = 0;
function cek(nama: string, kondisi: boolean, detail = '') {
  if (kondisi) console.log(`LULUS  ${nama}`);
  else {
    gagal++;
    console.log(`GAGAL  ${nama} ${detail}`);
  }
}

// ---- 1. dedupeQuizItems ----
const draft: QuizDraftCore = {
  title: 'Uji',
  items: [
    { prompt: 'Berapa hasil 12 + 30?', context: undefined, options: ['42', '43', '44', '45'], answerIndex: 0, steps: ['12 + 30 = 42'] },
    { prompt: 'Berapa hasil 15 + 30?', context: undefined, options: ['45', '46', '47', '48'], answerIndex: 0, steps: ['15 + 30 = 45'] }, // kembar struktural (beda angka)
    { prompt: 'Ibu membeli 5 kg tepung. Berapa gram?', context: 'Ibu membeli 5 kg tepung.', options: ['5000', '500', '50', '5'], answerIndex: 0, steps: ['5 × 1000 = 5000'] },
    { prompt: 'berapa  hasil  12+30 ?', context: undefined, options: ['42', '43', '44', '45'], answerIndex: 0, steps: ['12 + 30 = 42'] }, // kembar persis (spasi/kasus beda)
  ],
};
dedupeQuizItems(draft);
cek('dedupe membuang kembar struktural (12+30 vs 15+30)', draft.items.length === 2, `→ ${draft.items.length} item`);
cek('dedupe mempertahankan soal berbeda struktur', draft.items.some((i) => i.prompt.includes('tepung')));

// ---- 2. quizMessages memuat arahan kesulitan ----
const mRingan = quizMessages(7, 'Bilangan Bulat', 5, undefined, 'ringan');
const teksRingan = mRingan.map((m) => m.content).join('\n');
cek('quizMessages ringan memuat arahan RINGAN', teksRingan.includes('TINGKAT KESULITAN RINGAN'));
cek('quizMessages meminta TEPAT jumlah soal', teksRingan.includes('TEPAT 5 soal'));

const mMenantang = quizMessages(9, 'Peluang', 10, 'fokus soal cerita', 'menantang');
const teksMenantang = mMenantang.map((m) => m.content).join('\n');
cek('quizMessages menantang memuat HOTS', teksMenantang.includes('MENANTANG (HOTS)'));
cek('quizMessages meneruskan permintaan guru', teksMenantang.includes('fokus soal cerita'));

const mDefault = quizMessages(8, 'Pythagoras', 8);
cek('quizMessages default = seimbang', mDefault.map((m) => m.content).join('\n').includes('TINGKAT SEIMBANG'));

// ---- 3. quizTopupMessages ----
const topup = quizTopupMessages(7, 'Bilangan Bulat', 3, ['Soal A', 'Soal B'], 'menantang');
const teksTopup = topup.map((m) => m.content).join('\n');
cek('topup meminta TEPAT 3 soal baru', teksTopup.includes('TEPAT 3 soal BARU'));
cek('topup membawa daftar soal lama', teksTopup.includes('Soal A') && teksTopup.includes('Soal B'));
cek('topup membawa kesulitan', teksTopup.includes('MENANTANG (HOTS)'));

console.log(gagal === 0 ? '\nSEMUA LULUS' : `\n${gagal} GAGAL`);
process.exit(gagal === 0 ? 0 : 1);
