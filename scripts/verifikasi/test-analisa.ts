// ============================================================
// DUNIA MATEMATIKA — Uji mesin ANALISA BUTIR (bun)
// Membandingkan hasil hitungAnalisa() dengan nilai ekspektasi
// yang dihitung implementasi INDEPENDEN (numpy) di
// scripts/analisa-fixture.py. Jalankan:
//   python3 scripts/verifikasi/analisa-fixture.py && bun scripts/verifikasi/test-analisa.ts
// Keluar kode 0 = semua cocok.
// ============================================================

import { readFileSync } from 'node:fs';
import { hitungAnalisa, rTabel } from '../../src/lib/analisa/butir';
import type { AnalisaInput } from '../../src/lib/analisa/butir';

interface Fixture {
  judul: string;
  soal: AnalisaInput['soal'];
  siswa: AnalisaInput['siswa'];
  expected: {
    jumlahSiswa: number;
    jumlahSoal: number;
    ukuranKelompok: number;
    rTabel: number;
    reliabilitas: number;
    metode: string;
    butir: Array<{
      no: number;
      p: number;
      dp: number;
      r: number | null;
      kesukaran: string;
      dayaPembeda: string;
      jumlahBenar: number;
      pengecoh: Record<string, { jumlah: number; persen: number }>;
    }>;
  };
}

const path = new URL('../fixtures/analisa-fixture.json', import.meta.url);
const fix = JSON.parse(readFileSync(path, 'utf-8')) as Fixture;

let gagal = 0;
function cek(nama: string, kondisi: boolean, detail?: string) {
  if (kondisi) console.log(`  ✓ ${nama}`);
  else {
    gagal++;
    console.log(`  ✗ ${nama}${detail ? ' — ' + detail : ''}`);
  }
}
function dekat(a: number | null, b: number | null, tol = 0.005): boolean {
  if (a === null || b === null) return a === b;
  return Math.abs(a - b) <= tol;
}

console.log('— r-tabel product-moment (α=0,05) —');
cek('rTabel(10) = 0,632', Math.abs(rTabel(10)! - 0.632) < 0.001, String(rTabel(10)));
cek('rTabel(20) = 0,444', Math.abs(rTabel(20)! - 0.444) < 0.001, String(rTabel(20)));
cek('rTabel(25) = 0,396', Math.abs(rTabel(25)! - 0.396) < 0.001, String(rTabel(25)));
cek('rTabel(30) = 0,361', Math.abs(rTabel(30)! - 0.361) < 0.001, String(rTabel(30)));
cek('rTabel(50) = 0,279', Math.abs(rTabel(50)! - 0.279) < 0.002, String(rTabel(50)));
// N=100: nilai eksak t (df=98) = 0,197 — tabel buku mencetak 0,195 karena
// memakai aproksimasi normal (z=1,96); mesin memakai t eksak (lebih akurat).
cek('rTabel(100) = 0,197 (eksak t, df=98)', Math.abs(rTabel(100)! - 0.197) < 0.002, String(rTabel(100)));
cek('rTabel(3) = null (N terlalu kecil)', rTabel(3) === null);

console.log('— hitungAnalisa vs ekspektasi numpy —');
const h = hitungAnalisa({ judul: fix.judul, soal: fix.soal, siswa: fix.siswa });
const e = fix.expected;

cek('jumlah siswa', h.jumlahSiswa === e.jumlahSiswa, `${h.jumlahSiswa} vs ${e.jumlahSiswa}`);
cek('jumlah soal', h.jumlahSoal === e.jumlahSoal);
cek('ukuran kelompok 27%', h.ukuranKelompok === e.ukuranKelompok, `${h.ukuranKelompok} vs ${e.ukuranKelompok}`);
cek('r-tabel N=20', dekat(h.rTabel, e.rTabel), `${h.rTabel} vs ${e.rTabel}`);
cek('reliabilitas (alpha)', dekat(h.reliabilitas, e.reliabilitas), `${h.reliabilitas} vs ${e.reliabilitas}`);
cek('metode reliabilitas', h.reliabilitasMetode === e.metode, `${h.reliabilitasMetode} vs ${e.metode}`);
cek('kategori reliabilitas terisi', h.reliabilitasKategori.length > 0);

for (let i = 0; i < e.butir.length; i++) {
  const b = h.butir[i];
  const x = e.butir[i];
  const t = `soal ${x.no}`;
  cek(`${t}: P`, dekat(b.p, x.p), `${b.p} vs ${x.p}`);
  cek(`${t}: kesukaran`, b.kesukaran === x.kesukaran, `${b.kesukaran} vs ${x.kesukaran}`);
  cek(`${t}: D`, dekat(b.dp, x.dp), `${b.dp} vs ${x.dp}`);
  cek(`${t}: daya pembeda`, b.dayaPembeda === x.dayaPembeda, `${b.dayaPembeda} vs ${x.dayaPembeda}`);
  cek(`${t}: r butir-total`, dekat(b.validitasR, x.r), `${b.validitasR} vs ${x.r}`);
  cek(`${t}: jumlah benar`, b.jumlahBenar === x.jumlahBenar, `${b.jumlahBenar} vs ${x.jumlahBenar}`);
  if (Object.keys(x.pengecoh).length > 0) {
    for (const [label, d] of Object.entries(x.pengecoh)) {
      const o = b.pengecoh.find((z) => z.label === label);
      cek(
        `${t}: pengecoh ${label} = ${d.jumlah} (${d.persen}%)`,
        !!o && o.jumlah === d.jumlah && dekat(o.persen, d.persen, 0.11),
        o ? `${o.jumlah} (${o.persen}%)` : 'tidak ada',
      );
    }
    const kunciAda = b.pengecoh.find((o) => o.kunci);
    cek(`${t}: kunci ditandai`, !!kunciAda);
  }
}

// soal 4 sengaja daya pembeda NEGATIF — pastikan terdeteksi
cek('soal 4 terdeteksi NEGATIF', h.butir[3].dayaPembeda === 'Negatif', h.butir[3].dayaPembeda);
cek('soal 4 rekomendasi menyebut pemeriksaan', /periksa|ganti/i.test(h.butir[3].rekomendasi));

// jumlahValid cukup? hitung berapa butir valid
console.log(`\nRingkas: P=[${h.butir.map((b) => b.p).join(', ')}]`);
console.log(`Valid: ${h.butir.filter((b) => b.valid === true).length}/${h.butir.length} butir`);

console.log(gagal === 0 ? '\nSEMUA UJI LULUS ✓' : `\n${gagal} uji GAGAL ✗`);
process.exit(gagal === 0 ? 0 : 1);
