// ============================================================
// UJI ENCODER QR: enkode teks → simpan matriks (baris '0'/'1')
// → Python (PIL + cv2) merender PNG & MEMINDAI kembali — hasil
// scan harus SAMA dengan masukan (round-trip).
// ============================================================
import { writeFileSync } from 'node:fs';
import { encodeQr } from '../../src/lib/qr.ts';

const kasus: { label: string; teks: string }[] = [
  { label: 'hello', teks: 'HELLO WORLD' },
  { label: 'url', teks: 'https://duniamatematika.id/#/kelas/7?l=abc123' },
  { label: 'url-panjang', teks: 'https://preview-12345678.space-z.ai/#/kelas/8?l=9z8y7x6w5v' },
  { label: 'teks-100', teks: 'A'.repeat(100) },
  { label: 'teks-212', teks: 'B'.repeat(212) }, // kapasitas maksimum v10-M
  { label: 'utf8', teks: 'Nilai-Kelas-7B-Okt9- café naïve 中文' },
];

let gagal = 0;
const hasil: { label: string; size: number }[] = [];
for (const k of kasus) {
  const qr = encodeQr(k.teks);
  if (!qr) {
    console.log(`GAGAL: ${k.label} — tidak bisa dienkode`);
    gagal++;
    continue;
  }
  // simpan matriks per baris untuk Python
  const baris: string[] = [];
  for (let y = 0; y < qr.size; y++) {
    let s = '';
    for (let x = 0; x < qr.size; x++) s += qr.dark[y * qr.size + x] ? '1' : '0';
    baris.push(s);
  }
  const berkas = `/home/z/my-project/scripts/hasil/qr-matriks-${k.label}.txt`;
  writeFileSync(berkas, JSON.stringify({ label: k.label, teks: k.teks, size: qr.size, baris }));
  hasil.push({ label: k.label, size: qr.size });
  console.log(`ok dibuat: ${k.label} (v? size=${qr.size})`);
}

// teks >213 karakter (kapasitas v10-M mode byte) → null (penolakan yang benar)
const kepanjangan = encodeQr('C'.repeat(214));
console.log(kepanjangan === null ? 'ok: 214 karakter ditolak (null)' : 'GAGAL: 214 karakter harus null');
if (kepanjangan !== null) gagal++;

writeFileSync('/home/z/my-project/scripts/hasil/qr-hasil.json', JSON.stringify(hasil));
process.exit(gagal === 0 ? 0 : 1);
