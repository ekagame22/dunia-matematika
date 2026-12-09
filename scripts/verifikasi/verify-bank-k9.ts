// ============================================================
// Verifikasi bank soal kelas 9 (src/lib/content/bank/kelas9.ts)
// Cek: total 108 soal · 12 per topik · 4 mudah/4 sedang/4 sulit
// per topik · id unik & sesuai pola k9-<slug>-01..12 ·
// answerIndex 0–3 · options.length === 4 · options unik.
// Jalankan: npx tsx scripts/verify-bank-k9.ts
// ============================================================

import { BANK_KELAS_9 } from '../../src/lib/content/bank/kelas9';

type Cek = { nama: string; ok: boolean; detail: string };

const cek: Cek[] = [];
const topikList: string[] = [];
for (const b of BANK_KELAS_9) if (!topikList.includes(b.topik)) topikList.push(b.topik);

// 1) Total soal
cek.push({
  nama: 'Total soal = 108',
  ok: BANK_KELAS_9.length === 108,
  detail: `aktual: ${BANK_KELAS_9.length}`,
});

// 2) Jumlah topik = 9
cek.push({
  nama: 'Jumlah topik = 9',
  ok: topikList.length === 9,
  detail: `aktual: ${topikList.length} → ${topikList.join(' | ')}`,
});

// 3) 12 soal per topik + 4/4/4 per kesulitan
const topikSalah: string[] = [];
const distSalah: string[] = [];
for (const t of topikList) {
  const items = BANK_KELAS_9.filter((b) => b.topik === t);
  if (items.length !== 12) topikSalah.push(`${t}: ${items.length}`);
  const n = (d: string) => items.filter((b) => b.difficulty === d).length;
  if (n('mudah') !== 4 || n('sedang') !== 4 || n('sulit') !== 4)
    distSalah.push(`${t}: mudah=${n('mudah')} sedang=${n('sedang')} sulit=${n('sulit')}`);
}
cek.push({
  nama: '12 soal per topik',
  ok: topikSalah.length === 0,
  detail: topikSalah.length === 0 ? 'semua 9 topik berisi 12 soal' : topikSalah.join('; '),
});
cek.push({
  nama: 'Distribusi 4 mudah / 4 sedang / 4 sulit per topik',
  ok: distSalah.length === 0,
  detail: distSalah.length === 0 ? 'semua topik 4/4/4' : distSalah.join('; '),
});

// 4) Semua id unik
const idGanda = BANK_KELAS_9.map((b) => b.id).filter((id, i, arr) => arr.indexOf(id) !== i);
cek.push({
  nama: 'Semua id unik',
  ok: idGanda.length === 0,
  detail: idGanda.length === 0 ? `${new Set(BANK_KELAS_9.map((b) => b.id)).size} id unik` : `ganda: ${[...new Set(idGanda)].join(', ')}`,
});

// 5) Pola id k9-<slug>-01..12 dan urutan sesuai kesulitan (01–04 mudah, 05–08 sedang, 09–12 sulit)
const idSalah: string[] = [];
const urutanSalah: string[] = [];
for (const b of BANK_KELAS_9) {
  if (!/^k9-[a-z]+-(0[1-9]|1[0-2])$/.test(b.id)) {
    idSalah.push(b.id);
    continue;
  }
  const nomor = Number(b.id.slice(-2));
  const rentang =
    b.difficulty === 'mudah' ? nomor >= 1 && nomor <= 4
      : b.difficulty === 'sedang' ? nomor >= 5 && nomor <= 8
        : nomor >= 9 && nomor <= 12;
  if (!rentang) urutanSalah.push(`${b.id} berlabel ${b.difficulty}`);
}
cek.push({
  nama: 'Id sesuai pola k9-<slug>-01..12',
  ok: idSalah.length === 0,
  detail: idSalah.length === 0 ? 'pola terpenuhi' : idSalah.join(', '),
});
cek.push({
  nama: 'Nomor id cocok dengan kesulitan (01–04 mudah, 05–08 sedang, 09–12 sulit)',
  ok: urutanSalah.length === 0,
  detail: urutanSalah.length === 0 ? 'semua cocok' : urutanSalah.join('; '),
});

// 6) answerIndex 0–3 dan menunjuk opsi yang ada
const idxSalah = BANK_KELAS_9.filter(
  (b) => !Number.isInteger(b.answerIndex) || b.answerIndex < 0 || b.answerIndex > 3,
);
cek.push({
  nama: 'Semua answerIndex 0–3',
  ok: idxSalah.length === 0,
  detail: idxSalah.length === 0 ? 'semua valid' : idxSalah.map((b) => b.id).join(', '),
});

// 7) options.length === 4 dan semua opsi unik
const lenSalah = BANK_KELAS_9.filter((b) => b.options.length !== 4);
cek.push({
  nama: 'Semua options.length === 4',
  ok: lenSalah.length === 0,
  detail: lenSalah.length === 0 ? 'semua 4 opsi' : lenSalah.map((b) => b.id).join(', '),
});
const duplikat = BANK_KELAS_9.filter((b) => new Set(b.options).size !== b.options.length);
cek.push({
  nama: 'Semua opsi unik (tidak ada jawaban kembar)',
  ok: duplikat.length === 0,
  detail: duplikat.length === 0 ? 'semua opsi berbeda' : duplikat.map((b) => b.id).join(', '),
});

// Bonus: kelas 9, prompt & steps terisi
const bonus = BANK_KELAS_9.filter(
  (b) => b.kelas !== 9 || !b.prompt.trim() || b.steps.length < 1,
);
cek.push({
  nama: '[bonus] kelas 9, prompt & steps terisi',
  ok: bonus.length === 0,
  detail: bonus.length === 0 ? 'semua lengkap' : bonus.map((b) => b.id).join(', '),
});

// ---- Laporkan ----
console.log('=== VERIFIKASI BANK SOAL KELAS 9 ===\n');
console.log('Per topik:');
for (const t of topikList) {
  const items = BANK_KELAS_9.filter((b) => b.topik === t);
  const n = (d: string) => items.filter((b) => b.difficulty === d).length;
  console.log(
    `  ${t.padEnd(22)} total=${String(items.length).padStart(2)}  mudah=${n('mudah')}  sedang=${n('sedang')}  sulit=${n('sulit')}`,
  );
}
console.log(`\nTotal soal: ${BANK_KELAS_9.length}\n`);
let gagal = 0;
for (const c of cek) {
  if (!c.ok) gagal += 1;
  console.log(`${c.ok ? 'PASS' : 'FAIL'}  ${c.nama}${c.ok ? '' : ` → ${c.detail}`}`);
}
console.log(`\n${gagal === 0 ? 'SEMUA PENGECEKAN LULUS ✓' : `${gagal} pengecekan GAGAL ✗`}`);
process.exit(gagal === 0 ? 0 : 1);
