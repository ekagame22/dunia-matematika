// E2E setup: buat latihan uji "layout fleksibel" dengan soal cerita
// panjang + jawaban panjang untuk verifikasi visual layout.
// Jalankan: node scripts/setup-flex-e2e.mjs

const BASE = 'http://localhost:3000';

const LONG_STORY = 'Pak Budi membuka warung kopi di tepi jalan raya setiap pagi. Pada hari Senin, ia menjual 45 cangkir kopi susu dan 38 cangkir kopi hitam dengan harga kopi susu Rp8.000 per cangkir dan kopi hitam Rp6.000 per cangkir. Pada hari Selasa, penjualan kopi susu turun sebanyak 12 cangkir dari hari Senin, sedangkan penjualan kopi hitam naik 9 cangkir. Pak Budi juga harus membayar sewa tempat Rp150.000 per hari dan biaya bahan baku sebesar 40% dari total penjualan setiap harinya. Jika hari Rabu ia hanya menjual 60 cangkir kopi susu saja dan tidak menjual kopi hitam sama sekali karena hujan deras sepanjang hari, maka berapakah selisih keuntungan bersih yang diperoleh Pak Budi pada hari Selasa dibandingkan dengan hari Rabu?';

const LONG_OPTS = [
  'Keuntungan hari Selasa lebih besar Rp126.000 dari hari Rabu karena penjualan dua jenis kopi menutup biaya sewa',
  'Keuntungan hari Rabu lebih besar Rp84.000 dari hari Selasa karena margin kopi susu lebih tinggi per cangkir',
  'Keuntungan kedua hari sama besar sehingga selisihnya Rp0 (nol rupiah)',
  'Keuntungan hari Selasa lebih besar Rp42.500 dari hari Rabu setelah dipotong seluruh biaya bahan baku',
];

const SHORT_Q = { prompt: '2⁴ × 2² = ?', options: ['2⁶', '2⁸', '4⁶', '8²'], answerIndex: 0, steps: ['Langkah penyelesaian'] };
const MED_Q = { prompt: 'Hasil dari 15 + (-27) - (-13) adalah…', options: ['-25', '1', '5', '25'], answerIndex: 0, steps: ['Langkah penyelesaian'] };
const LONG_Q = { prompt: 'Berapakah selisih keuntungan bersih Pak Budi pada hari Selasa dibandingkan hari Rabu? (perhatikan semua biaya)', context: LONG_STORY, options: LONG_OPTS, answerIndex: 1, steps: ['Langkah penyelesaian'] };

const items = [SHORT_Q, MED_Q, LONG_Q];

async function main() {
  // login guru
  const login = await fetch(`${BASE}/api/guru/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'guru', password: 'dian070399' }),
  }).then((r) => r.json());
  if (!login.ok) throw new Error('login gagal: ' + JSON.stringify(login));
  const token = login.token;
  console.log('login OK');

  // hapus latihan uji lama (jika ada) via GET data
  const data = await fetch(`${BASE}/api/guru/data?kelas=7`, {
    headers: { Authorization: `Bearer ${token}` },
  }).then((r) => r.json());
  const list = (data && (data.latihan || data.latihans)) || [];
  const old = list.find((l) => l.title === 'Uji Layout Fleksibel');
  if (old) {
    await fetch(`${BASE}/api/guru/latihan`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ id: old.id, kelas: 7 }),
    });
    console.log('latihan uji lama dihapus');
  }

  // ambid materi target
  const materi = 'cmu6e5ugv0000oif005431yva';

  // buat latihan uji
  const create = await fetch(`${BASE}/api/guru/latihan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      kelas: 7,
      title: 'Uji Layout Fleksibel',
      target: `custom:${materi}`,
      published: true,
      difficulty: 'sedang',
      kind: 'latihan',
      timeLimit: 30,
      items,
    }),
  }).then((r) => r.json());
  console.log('create:', JSON.stringify(create));
  if (!create.ok) throw new Error('gagal buat latihan');
  console.log('ACCESS CODE:', create.accessCode);
  console.log('ID:', create.id);
}

main().catch((e) => {
  console.error('ERR:', e.message);
  process.exit(1);
});
