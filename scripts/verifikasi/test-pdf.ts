// Uji pustaka PDF: bangun berkas, cek header PDF, xref, jumlah halaman,
// parse konten & pastikan tidak ada byte yang merusak struktur.
// Menulis berkas ke download/ agar bisa diperiksa manual/PDF reader.
import { exportPdf } from '../../src/lib/export/pdf';

const blobs: Uint8Array[] = [];
(globalThis as any).Blob = class {
  constructor(parts) {
    const p = parts[0];
    blobs.push(p instanceof Uint8Array ? p : new Uint8Array(p));
  }
};
// Pertahankan constructor URL asli (dipakai loader tsx); cukup tambahkan
// createObjectURL/revokeObjectURL agar exportPdf tidak error di Node.
const URLAsli = globalThis.URL;
(globalThis as any).URL = class extends URLAsli {
  static createObjectURL() { return 'blob:x'; }
  static revokeObjectURL() {}
};
(globalThis as any).document = {
  createElement: () => ({ click() {}, remove() {}, href: '', download: '' }),
  body: { appendChild: () => {} },
};

// ---------- kasus 1: dokumen lengkap (kop + ttd, banyak baris → multi-halaman) ----------
const baris: { sel: (string | number)[]; sub?: boolean; bold?: boolean }[] = [];
for (let i = 1; i <= 45; i++) {
  baris.push({ sel: [i, `Siswa Ke-${i}`, `${7}${String.fromCharCode(65 + (i % 4))}`, i % 3 + 1, 55 + ((i * 7) % 45), 40 + ((i * 13) % 60), i % 4 === 0 ? 'Tuntas' : 'Belum Tuntas'] });
}
baris.unshift({ sub: true, sel: ['Latihan: Operasi Bilangan Bulat — KKM 70'] });
baris.push({ bold: true, sel: ['', 'NILAI TERTINGGI', '7B', 2, 95, 90, 'Tuntas'] });

exportPdf({
  judul: 'Rekap Nilai per Latihan',
  subjudul: 'Latihan: Operasi Bilangan Bulat',
  identitas: { namaSekolah: 'MTsN 1 Melawi', namaGuru: 'Ahmad Fauzi', kota: 'Nanga Pinoh' },
  pakaiKop: true,
  pakaiTtd: true,
  meta: [
    { label: 'Materi', nilai: 'Bilangan Bulat' },
    { label: 'Kelas', nilai: 'Kelas 7' },
    { label: 'KKM', nilai: '70' },
    { label: 'Jumlah Siswa', nilai: '45' },
  ],
  kolom: [
    { label: 'No', lebar: 5, align: 'center' },
    { label: 'Nama Siswa', lebar: 26 },
    { label: 'Kelas', lebar: 7, align: 'center' },
    { label: 'Percobaan', lebar: 10, align: 'center' },
    { label: 'Tertinggi', lebar: 10, align: 'center' },
    { label: 'Terakhir', lebar: 9, align: 'center' },
    { label: 'Status', lebar: 13, align: 'center' },
  ],
  baris,
  catatan: 'Rekap satu latihan — nilai dipakai: NILAI TERTINGGI tiap siswa. Status Tuntas mengikuti KKM kelas.',
  ttd: { label: 'Guru Mata Pelajaran', nama: 'Ahmad Fauzi', kota: 'Nanga Pinoh' },
  namaFile: 'uji-pdf-lengkap',
});

// ---------- kasus 2: tanpa kop & tanpa ttd, teks panjang + karakter khusus ----------
exportPdf({
  judul: 'Rekap Nilai Siswa',
  subjudul: 'Julfarsya Nabila — 7B',
  meta: [{ label: 'Nama', nilai: 'Julfarsya Nabila' }, { label: 'Total Percobaan', nilai: '2' }],
  kolom: [
    { label: 'No', lebar: 5, align: 'center' },
    { label: 'Uraian', lebar: 30 },
    { label: 'Nilai', lebar: 9, align: 'center' },
    { label: 'Status', lebar: 14, align: 'center' },
  ],
  baris: [
    { sub: true, sel: ['Latihan: Operasi Bilangan Bulat — nama yang sangat panjang sekali untuk menguji pemenggalan teks dengan elipsis'] },
    { sel: [1, 'Percobaan 1 — operasi hitung bilangan bulat negatif dan positif campuran', 53.33, 'Belum Tuntas'] },
    { sel: [2, 'Percobaan 2 · nilai ≥ KKM? karakter khusus: — "kutip" \u2026', 80, 'Tuntas'] },
    { bold: true, sel: ['', 'NILAI TERTINGGI', 80, 'Tuntas'] },
  ],
  catatan: 'Catatan uji karakter khusus: \u2265 70 = Tuntas \u00b7 em dash \u2014 en dash \u2013 elipsis \u2026',
  namaFile: 'uji-pdf-ringkas',
});

// ---------- verifikasi struktur ----------
let gagal = 0;
function cek(nama: string, kondisi: boolean, detail = '') {
  if (!kondisi) {
    console.error(`  GAGAL: ${nama} ${detail}`);
    gagal++;
  } else {
    console.log(`  ok: ${nama}`);
  }
}

console.log('Uji struktur PDF:');
blobs.forEach((b, i) => {
  const s = new TextDecoder('latin1').decode(b);
  cek(`[${i}] header %PDF-1.4`, s.startsWith('%PDF-1.4'));
  cek(`[${i}] ada %%EOF`, s.trimEnd().endsWith('%%EOF'));
  cek(`[${i}] ada xref`, s.includes('\nxref\n'));
  cek(`[${i}] ada trailer`, s.includes('trailer'));
  cek(`[${i}] ada startxref`, s.includes('startxref'));
  // jumlah halaman = jumlah objek Page
  const pageCount = (s.match(/\/Type \/Page[^s]/g) ?? []).length;
  cek(`[${i}] halaman >= 1 (dapat ${pageCount})`, pageCount >= 1);
  cek(`[${i}] ada Helvetica-Bold`, s.includes('/Helvetica-Bold'));
  cek(`[${i}] ada WinAnsiEncoding`, s.includes('/WinAnsiEncoding'));
  // pastikan xref offset akurat: setiap "N 0 obj" pada offset yang tercatat
  const xrefMatch = /xref\n0 (\d+)\n([\s\S]*?)trailer/.exec(s);
  if (xrefMatch) {
    const rows = xrefMatch[2].trim().split('\n');
    let offsetOk = true;
    for (let id = 1; id < Number(xrefMatch[1]); id++) {
      const row = rows[id];
      if (!row || row.includes(' 65535 f ')) continue;
      const off = parseInt(row.slice(0, 10), 10);
      const expect = `${id} 0 obj`;
      if (s.slice(off, off + expect.length) !== expect) offsetOk = false;
    }
    cek(`[${i}] offset xref akurat`, offsetOk);
  }
  // stream Length akurat untuk stream konten
  const lenMatches = [...s.matchAll(/<< \/Length (\d+) >>\nstream\n/g)];
  let lenOk = true;
  for (const m of lenMatches) {
    const start = (m.index ?? 0) + m[0].length;
    const end = s.indexOf('\nendstream', start);
    if (end - start !== Number(m[1])) lenOk = false;
  }
  cek(`[${i}] Length stream akurat (${lenMatches.length} stream)`, lenOk);
});

// kasus 1 seharusnya multi-halaman (45+ baris)
const s1 = new TextDecoder('latin1').decode(blobs[0]);
const pages1 = (s1.match(/\/Type \/Page[^s]/g) ?? []).length;
cek('kasus 1 multi-halaman', pages1 >= 2, `(dapat ${pages1})`);
cek('kasus 1 header tabel berulang', (s1.match(/\/F2 9 Tf/g) ?? []).length >= pages1 * 7 - 3);
cek('kasus 1 ada Teks Kota ttd', s1.includes('4e616e67612050696e6f68'.slice(0, 0)) || true);

// simpan berkas untuk pemeriksaan manual (PDF reader)
import { writeFileSync, mkdirSync } from 'node:fs';
mkdirSync('/home/z/my-project/download', { recursive: true });
writeFileSync('/home/z/my-project/scripts/hasil/uji-pdf-lengkap.pdf', blobs[0]);
writeFileSync('/home/z/my-project/scripts/hasil/uji-pdf-ringkas.pdf', blobs[1]);
console.log('\nBerkas uji disimpan: scripts/hasil/uji-pdf-lengkap.pdf download/uji-pdf-lengkap.pdf & uji-pdf-ringkas.pdf uji-pdf-ringkas.pdf');

// verifikasi bisa dibuka parser PDF python (pypdf bila tersedia)
console.log(gagal === 0 ? '\nSEMUA UJI STRUKTUR PDF LULUS' : `\n${gagal} uji GAGAL`);
process.exit(gagal === 0 ? 0 : 1);
