// ============================================================
// DUNIA MATEMATIKA — Mesin ANALISA BUTIR SOAL (murni, tanpa DOM)
// Dipakai tab "Analisa Butir" panel guru. Sumber data:
//   1) pengerjaan latihan/ulangan di web ini (jawaban per soal
//      tersimpan lengkap di attempts), atau
//   2) ulangan lain yang diinput guru lewat template Excel
//      (pilihan ganda / benar-salah / mencocokkan / esai — boleh
//      kombinasi).
//
// PARAMETER (mengikuti praktik analisa butir klasik yang diajarkan
// di pengukuran hasil belajar, rujukan Arikunto):
//   • Tingkat Kesukaran P = proporsi skor maksimum yang diraih
//     peserta; PG/BS/cocok = proporsi yang BENAR. Kategori:
//     P ≥ 0,71 Mudah · 0,30–0,70 Sedang · < 0,30 Sukar.
//   • Daya Pembeda D = (pKelompok Atas − pKelompok Bawah) dari
//     kelompok 27% skor tertinggi & 27% terendah. Kategori:
//     ≥ 0,61 Sangat Baik · 0,41–0,60 Baik · 0,21–0,40 Cukup ·
//     0,00–0,20 Rendah · < 0 Negatif (soal jelek — periksa ulang).
//   • Validitas butir = korelasi skor butir terhadap skor total
//     (point-biserial untuk butir benar/salah). Butir dianggap
//     VALID bila r ≥ r-tabel (α=0,05, N = jumlah siswa). Nilai
//     r-tabel dihitung dari t-tabel: r = t/√(t²+df), df = N−2 —
//     mereproduksi tepat tabel r product-moment yang dipakai guru.
//   • Reliabilitas = KR-20 (semua butir benar/salah) atau
//     Cronbach's Alpha (ada butir esai berskor) — alpha identik
//     secara matematis dengan KR-20 untuk butir dikotomus.
//   • Efektivitas pengecoh = persentase peserta yang memilih tiap
//     opsi; pengecoh EFEKTIF bila dipilih ≥ 5% peserta.
// Semua fungsi murni — mudah diuji dengan skrip bun/node.
// ============================================================

export type SoalJenis = 'pg' | 'bs' | 'cocok' | 'esai';

export const JENIS_LABEL: Record<SoalJenis, string> = {
  pg: 'Pilihan Ganda',
  bs: 'Benar–Salah',
  cocok: 'Mencocokkan',
  esai: 'Esai',
};

/** definisi satu butir soal (masukan analisa) */
export interface SoalDef {
  /** nomor soal (1-based — untuk tampilan) */
  no: number;
  jenis: SoalJenis;
  /** PG: 'A'..'E' · BS: 'B'|'S' · COCOK: '1'.. · ESAI: null */
  kunci: string | null;
  /** jumlah opsi (PG) — untuk analisa pengecoh */
  jumlahOpsi?: number;
  /** skor maksimum butir (default 1; esai bisa > 1) */
  skorMaks: number;
  /** potongan teks soal — untuk tampilan/ekspor (opsional) */
  teks?: string;
}

/** jawaban satu peserta — array sejajar dengan daftar soal */
export interface SiswaJawaban {
  nama: string;
  kelas?: string;
  /** PG 'A'.. · BS 'B'|'S' · COCOK '1'.. · ESAI skor angka · null = tidak dijawab */
  jawaban: (string | number | null)[];
}

export interface AnalisaInput {
  judul: string;
  kelas?: string;
  soal: SoalDef[];
  siswa: SiswaJawaban[];
}

// ---------------- hasil ----------------

export interface OpsiStat {
  label: string;
  jumlah: number;
  persen: number;
  /** true bila opsi ini kunci jawaban */
  kunci: boolean;
  /** efektif sebagai pengecoh (dipilih ≥ 5%) */
  efektif: boolean;
}

export type Kesukaran = 'Mudah' | 'Sedang' | 'Sukar';
export type DayaPembeda = 'Sangat Baik' | 'Baik' | 'Cukup' | 'Rendah' | 'Negatif';

export interface ButirHasil {
  no: number;
  jenis: SoalJenis;
  /** kunci tampilan ('A', 'B', '2', '—') */
  kunciTampil: string;
  skorMaks: number;
  /** jumlah peserta yang benar (butir dikotomus) / skor penuh (esai) */
  jumlahBenar: number;
  /** rata-rata skor butir (mentah) */
  rataSkor: number;
  /** tingkat kesukaran 0..1 */
  p: number;
  kesukaran: Kesukaran;
  /** daya pembeda −1..1 (null bila kelompok kosong) */
  dp: number | null;
  dayaPembeda: DayaPembeda;
  /** korelasi butir-total; null bila tak terdefinisi (butir seragam/N kecil) */
  validitasR: number | null;
  /** kategori kuat lemah korelasi ('—' bila tak terhitung) */
  kategoriValiditas: string;
  /** valid vs r-tabel; null = tak dapat dinilai (N < 4) */
  valid: boolean | null;
  /** % peserta yang tidak menjawab */
  persenTidakDijawab: number;
  /** rincian opsi — hanya untuk Pilihan Ganda */
  pengecoh: OpsiStat[];
  /** saran singkat untuk butir ini */
  rekomendasi: string;
}

export interface AnalisaHasil {
  input: AnalisaInput;
  jumlahSiswa: number;
  jumlahSoal: number;
  skorMaksTotal: number;
  /** rata-rata skor total (mentah) */
  rataRata: number;
  /** rata-rata sebagai persen dari skor maksimum */
  rataPersen: number;
  /** simpangan baku skor total (populasi) */
  sigma: number;
  /** KR-20 / Cronbach's Alpha; null bila tak terhitung (soal < 2 / variasi 0) */
  reliabilitas: number | null;
  reliabilitasMetode: 'KR-20' | "Cronbach's Alpha" | null;
  reliabilitasKategori: string;
  /** nilai kritis r product-moment untuk N peserta (α=0,05) */
  rTabel: number | null;
  /** ukuran kelompok atas/bawah (27%) */
  ukuranKelompok: number;
  butir: ButirHasil[];
  /** catatan/peringatan untuk guru (mis. jumlah peserta kecil) */
  catatan: string[];
}

// ---------------- t-tabel (dua arah α = 0,05) ----------------
// df 1..30 satu-satu; 31..120 diinterpolasi dari titik 30/40/60/80/100/120;
// > 120 memakai limit normal 1,96.

const T_TABLE: Array<[number, number]> = [
  [1, 12.706], [2, 4.303], [3, 3.182], [4, 2.776], [5, 2.571],
  [6, 2.447], [7, 2.365], [8, 2.306], [9, 2.262], [10, 2.228],
  [11, 2.201], [12, 2.179], [13, 2.16], [14, 2.145], [15, 2.131],
  [16, 2.12], [17, 2.11], [18, 2.101], [19, 2.093], [20, 2.086],
  [21, 2.08], [22, 2.074], [23, 2.069], [24, 2.064], [25, 2.06],
  [26, 2.056], [27, 2.052], [28, 2.048], [29, 2.045], [30, 2.042],
  [40, 2.021], [60, 2.0], [80, 1.99], [100, 1.984], [120, 1.98],
];

function tKritis(df: number): number {
  if (df < 1) return NaN;
  // v3.15.0: df 120 tetap memakai tabel (1,98) — dulu `>=` membuat entri
  // [120, 1,98] mati & N=122 langsung lompat ke 1,96 (r-tabel terlalu ketat)
  if (df > 120) return 1.96;
  for (let i = 0; i < T_TABLE.length; i++) {
    const [d, t] = T_TABLE[i];
    if (df === d) return t;
    if (df < d) {
      const [dp, tp] = T_TABLE[Math.max(0, i - 1)];
      return tp + ((t - tp) * (df - dp)) / (d - dp);
    }
  }
  return 1.96;
}

/**
 * r-tabel product-moment (α=0,05) untuk N peserta:
 * r = t/√(t²+df) dengan df = N−2 — persis angka yang tercantum di
 * tabel r buku pengukuran (N=10→0,632 · 20→0,444 · 30→0,374 dst).
 */
export function rTabel(n: number): number | null {
  if (n < 4) return null;
  const df = n - 2;
  const t = tKritis(df);
  if (!Number.isFinite(t)) return null;
  return bulat(t / Math.sqrt(t * t + df), 3);
}

// ---------------- utilitas ----------------

function bulat(v: number, dig = 3): number {
  const f = 10 ** dig;
  return Math.round(v * f) / f;
}

function mean(a: number[]): number {
  return a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
}

/** varians populasi (÷N) — dipakai konsisten di semua rumus */
function varians(a: number[], mu?: number): number {
  if (a.length === 0) return 0;
  const m = mu ?? mean(a);
  return mean(a.map((v) => (v - m) * (v - m)));
}

/** korelasi Pearson; null bila salah satu sisi tanpa variasi (nilai MENTAH — pembulatan di lapisan tampilan) */
function korelasi(x: number[], y: number[]): number | null {
  const n = Math.min(x.length, y.length);
  if (n < 3) return null;
  let sx = 0, sy = 0, sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) {
    sx += x[i]; sy += y[i];
    sxy += x[i] * y[i];
    sxx += x[i] * x[i];
    syy += y[i] * y[i];
  }
  const cov = sxy / n - (sx / n) * (sy / n);
  const vx = sxx / n - (sx / n) ** 2;
  const vy = syy / n - (sy / n) ** 2;
  if (vx <= 0 || vy <= 0) return null;
  const r = cov / Math.sqrt(vx * vy);
  return Math.max(-1, Math.min(1, r));
}

// ---------------- normalisasi jawaban ----------------

/** huruf opsi PG: 'a' → 'A'; angka 1 → 'A' */
function normOpsi(v: string | number | null): string | null {
  if (v === null || v === undefined || v === '') return null;
  const s = String(v).trim().toUpperCase();
  if (/^[A-Z]$/.test(s)) return s;
  const n = Number(s);
  if (Number.isInteger(n) && n >= 1 && n <= 9) return String.fromCharCode(64 + n);
  return s || null;
}

/** jawaban benar-salah: benar/T/true → 'B'; salah/F/false → 'S' */
function normBS(v: string | number | null): 'B' | 'S' | null {
  if (v === null || v === undefined || v === '') return null;
  const s = String(v).trim().toUpperCase();
  if (['B', 'BENAR', 'T', 'TRUE', 'Y', 'YA'].includes(s)) return 'B';
  if (['S', 'SALAH', 'F', 'FALSE', 'N', 'TIDAK'].includes(s)) return 'S';
  return null;
}

/** skor butir satu peserta (0 .. skorMaks) */
function skorButir(def: SoalDef, jawab: string | number | null): number {
  const maks = def.skorMaks > 0 ? def.skorMaks : 1;
  if (def.jenis === 'esai') {
    const v = typeof jawab === 'number' ? jawab : Number(String(jawab ?? '').replace(',', '.'));
    if (!Number.isFinite(v) || v <= 0) return 0;
    return Math.min(maks, v);
  }
  if (jawab === null || jawab === undefined || jawab === '') return 0; // tidak dijawab = salah
  switch (def.jenis) {
    case 'pg': {
      const k = normOpsi(def.kunci);
      return k !== null && normOpsi(jawab) === k ? maks : 0;
    }
    case 'bs': {
      const k = def.kunci === 'B' || def.kunci === 'S' ? def.kunci : normBS(def.kunci);
      const j = normBS(jawab);
      return k !== null && j === k ? maks : 0;
    }
    case 'cocok': {
      const k = String(def.kunci ?? '').trim();
      const j = String(jawab).trim();
      return k !== '' && j !== '' && Number(j) === Number(k) ? maks : 0;
    }
  }
  return 0;
}

// ---------------- kategori ----------------

export function kategoriKesukaran(p: number): Kesukaran {
  if (p >= 0.71) return 'Mudah';
  if (p >= 0.3) return 'Sedang';
  return 'Sukar';
}

export function kategoriDayaPembeda(dp: number | null): DayaPembeda {
  if (dp === null) return 'Rendah';
  if (dp < 0) return 'Negatif';
  if (dp <= 0.2) return 'Rendah';
  if (dp <= 0.4) return 'Cukup';
  if (dp <= 0.6) return 'Baik';
  return 'Sangat Baik';
}

export function kategoriValiditas(r: number | null): string {
  if (r === null) return '—';
  const a = Math.abs(r);
  if (a >= 0.8) return 'Sangat Kuat';
  if (a >= 0.6) return 'Kuat';
  if (a >= 0.4) return 'Sedang';
  if (a >= 0.2) return 'Lemah';
  return 'Sangat Lemah';
}

/** kategori reliabilitas (skala 5 jenjang Arikunto) */
export function kategoriReliabilitas(r: number): string {
  if (r >= 0.8) return 'Sangat Tinggi';
  if (r >= 0.61) return 'Tinggi';
  if (r >= 0.41) return 'Cukup';
  if (r >= 0.21) return 'Rendah';
  return 'Sangat Rendah';
}

// ---------------- mesin utama ----------------

export function hitungAnalisa(input: AnalisaInput): AnalisaHasil {
  const { soal, siswa } = input;
  const n = siswa.length;
  const k = soal.length;
  const catatan: string[] = [];

  // skor per peserta per butir (matriks [peserta][butir]) + skor total
  const matriks: number[][] = [];
  const totalSiswa: number[] = [];
  const tidakDijawab: number[][] = [];
  for (const s of siswa) {
    const baris: number[] = [];
    const td: number[] = [];
    for (let i = 0; i < k; i++) {
      const jawab = s.jawaban[i] ?? null;
      baris.push(skorButir(soal[i], jawab));
      td.push(jawab === null || jawab === '' ? 1 : 0);
    }
    matriks.push(baris);
    tidakDijawab.push(td);
    totalSiswa.push(baris.reduce((x, y) => x + y, 0));
  }

  const skorMaksTotal = soal.reduce((a, s) => a + (s.skorMaks > 0 ? s.skorMaks : 1), 0);
  const rataRata = mean(totalSiswa);
  const sigma = Math.sqrt(varians(totalSiswa));

  // kelompok atas & bawah — 27% klasik (urut skor total menurun)
  const ukuranKelompok = Math.max(1, Math.round(0.27 * n));
  const urutan = totalSiswa.map((t, i) => [t, i] as const).sort((a, b) => b[0] - a[0]);
  const idxAtas = urutan.slice(0, ukuranKelompok).map((x) => x[1]);
  const idxBawah = urutan.slice(Math.max(0, n - ukuranKelompok)).map((x) => x[1]);

  const rt = rTabel(n);
  if (n === 0) catatan.push('Belum ada data jawaban siswa.');
  if (n > 0 && n < 4) catatan.push('Jumlah peserta < 4 — validitas statistik (r vs r-tabel) belum bermakna.');
  else if (n >= 4 && n < 11) {
    catatan.push(`Jumlah peserta kecil (${n} orang) — kelompok atas/bawah hanya ${ukuranKelompok} siswa; hasil bersifat indikatif.`);
  }

  // ---------------- per butir ----------------
  const butir: ButirHasil[] = soal.map((def, i) => {
    const skorButirSiswa = matriks.map((baris) => baris[i]);
    const maks = def.skorMaks > 0 ? def.skorMaks : 1;
    const rawP = mean(skorButirSiswa) / maks;
    const p = bulat(rawP);

    // daya pembeda: proporsi kelompok atas − bawah (dinormalkan skor maks).
    // KLASIFIKASI MEMAKAI NILAI MENTAH — pembulatan hanya untuk tampilan
    // (menghindari nilai tepat di ambang batas tergolong keliru).
    const pAtas = idxAtas.length ? mean(idxAtas.map((x) => skorButirSiswa[x])) / maks : 0;
    const pBawah = idxBawah.length ? mean(idxBawah.map((x) => skorButirSiswa[x])) / maks : 0;
    const rawDp = idxAtas.length && idxBawah.length ? pAtas - pBawah : null;
    const dp = rawDp === null ? null : bulat(rawDp, 3);

    // validitas: korelasi butir-total (total MEMASUKKAN butir — praktik standar)
    const validitasR = korelasi(skorButirSiswa, totalSiswa);
    const valid = validitasR === null ? null : rt === null ? null : validitasR >= rt;

    const jumlahBenar = skorButirSiswa.filter((v) => v >= maks - 1e-9).length;
    const persenTidakDijawab = bulat(mean(tidakDijawab.map((t) => t[i])) * 100, 1);

    // pengecoh — hanya untuk pilihan ganda
    const pengecoh: OpsiStat[] = [];
    if (def.jenis === 'pg') {
      const jumlahOpsi = Math.min(8, Math.max(2, def.jumlahOpsi ?? 4));
      const kunci = normOpsi(def.kunci) ?? '?';
      const hitungOpsi = new Map<string, number>();
      for (const s of siswa) {
        const j = normOpsi(s.jawaban[i] ?? null);
        const label = j === null ? '–' : j;
        hitungOpsi.set(label, (hitungOpsi.get(label) ?? 0) + 1);
      }
      for (let o = 0; o < jumlahOpsi; o++) {
        const label = String.fromCharCode(65 + o);
        const jumlah = hitungOpsi.get(label) ?? 0;
        const persen = n ? bulat((jumlah / n) * 100, 1) : 0;
        const kunciOpsi = label === kunci;
        pengecoh.push({ label, jumlah, persen, kunci: kunciOpsi, efektif: !kunciOpsi && persen >= 5 });
      }
      const takJawab = hitungOpsi.get('–') ?? 0;
      if (takJawab > 0) {
        pengecoh.push({
          label: 'Tidak dijawab',
          jumlah: takJawab,
          persen: n ? bulat((takJawab / n) * 100, 1) : 0,
          kunci: false,
          efektif: false,
        });
      }
    }

    const dayaPembeda = kategoriDayaPembeda(rawDp);

    // rekomendasi ringkas (v4.3) — frasa AKSI-DULU maksimal ±6 kata per
    // poin, dipisah ' · ' : guru memindai saran sekilas tanpa membaca
    // paragraf panjang (versi naratif lengkap ada di seksi penjelasan)
    const bagian: string[] = [];
    if (dayaPembeda === 'Negatif') {
      bagian.push('Periksa kunci & redaksi');
    } else if (dayaPembeda === 'Rendah') {
      bagian.push('Revisi pengecoh / naikkan jenjang');
    } else if (dayaPembeda === 'Cukup') {
      bagian.push('Layak — perbaiki sedikit');
    } else {
      bagian.push('Pertahankan');
    }
    if (p < 0.3) bagian.push('Sukar — bahas ulang');
    else if (p >= 0.71) bagian.push('Mudah — cocok pemanasan');
    const pengecohLemah = pengecoh.filter((o) => !o.kunci && o.label !== 'Tidak dijawab' && !o.efektif);
    if (pengecohLemah.length > 0) {
      bagian.push(`Ganti pengecoh ${pengecohLemah.map((o) => o.label).join(', ')}`);
    }
    if (valid === false) bagian.push('Belum valid (r < r-tabel)');

    return {
      no: def.no,
      jenis: def.jenis,
      kunciTampil: def.jenis === 'esai' ? '—' : String(def.kunci ?? '—').toUpperCase(),
      skorMaks: maks,
      jumlahBenar,
      rataSkor: bulat(mean(skorButirSiswa), 2),
      p,
      kesukaran: kategoriKesukaran(rawP),
      dp,
      dayaPembeda,
      validitasR: validitasR === null ? null : bulat(validitasR, 3),
      kategoriValiditas: kategoriValiditas(validitasR),
      valid,
      persenTidakDijawab,
      pengecoh,
      rekomendasi: bagian.join(' · '),
    };
  });

  // ---------------- reliabilitas ----------------
  // KR-20 (semua butir dikotomus) = k/(k−1) · (1 − Σpᵢqᵢ/σ²ₜ)
  // Cronbach's Alpha (ada esai) = k/(k−1) · (1 − Σσ²ᵢ/σ²ₜ)
  // (keduanya identik untuk butir dikotomus — label dipilih sesuai bentuk soal)
  let reliabilitas: number | null = null;
  let reliabilitasMetode: AnalisaHasil['reliabilitasMetode'] = null;
  const semuaDikotomus = soal.every((s) => s.jenis !== 'esai');
  if (k >= 2 && n >= 2 && sigma > 0) {
    if (semuaDikotomus) {
      let sumPQ = 0;
      for (let i = 0; i < k; i++) {
        const rawP = mean(matriks.map((baris) => baris[i]));
        sumPQ += rawP * (1 - rawP);
      }
      reliabilitas = bulat((k / (k - 1)) * (1 - sumPQ / (sigma * sigma)), 3);
      reliabilitasMetode = 'KR-20';
    } else {
      let sumVarButir = 0;
      for (let i = 0; i < k; i++) sumVarButir += varians(matriks.map((baris) => baris[i]));
      reliabilitas = bulat((k / (k - 1)) * (1 - sumVarButir / (sigma * sigma)), 3);
      reliabilitasMetode = "Cronbach's Alpha";
    }
  } else if (n > 0) {
    catatan.push('Reliabilitas belum dapat dihitung (perlu minimal 2 soal dan variasi skor antar siswa).');
  }

  return {
    input,
    jumlahSiswa: n,
    jumlahSoal: k,
    skorMaksTotal,
    rataRata: bulat(rataRata, 2),
    rataPersen: skorMaksTotal > 0 ? bulat((rataRata / skorMaksTotal) * 100, 1) : 0,
    sigma: bulat(sigma, 2),
    reliabilitas,
    reliabilitasMetode,
    reliabilitasKategori: reliabilitas === null ? '—' : kategoriReliabilitas(reliabilitas),
    rTabel: rt,
    ukuranKelompok,
    butir,
    catatan,
  };
}

// ---------------- penjelasan naratif (v3.11 → v3.16 TERTATA) ----------------

/** format desimal gaya Indonesia (0,65) — tanpa library */
function fmtId(v: number, dig = 2): string {
  if (!Number.isFinite(v)) return '—';
  return v.toFixed(dig).replace('.', ',');
}

/** satu seksi penjelasan — judul + paragraf isinya (v3.16) */
export interface BagianPenjelasan {
  judul: string;
  paragraf: string[];
}

/**
 * Tafsiran naratif otomatis dari hasil analisa — TERTATA dalam seksi
 * bernama (v3.16) agar mudah dipahami & dibaca: gambaran umum,
 * kesukaran, daya pembeda, validitas, reliabilitas, pengecoh, dan
 * kesimpulan. Dipakai kartu "Penjelasan Hasil Analisa" (komponen
 * HasilAnalisa) DAN ekspor Excel/PDF (seksi bernomor — seragam
 * antar format). Murni & deterministik: data sama selalu
 * menghasilkan teks sama.
 */
export function buatPenjelasanBagian(h: AnalisaHasil): BagianPenjelasan[] {
  const { butir, jumlahSiswa: n, jumlahSoal: k } = h;
  if (n === 0 || k === 0) {
    return [
      {
        judul: 'Gambaran Umum Tes',
        paragraf: [
          'Belum ada data jawaban siswa yang dapat dianalisa — pilih latihan yang sudah dikerjakan atau unggah berkas Excel yang sudah terisi.',
        ],
      },
    ];
  }

  const noStr = (arr: number[]) => arr.join(', ');
  const bagian: BagianPenjelasan[] = [];

  // ---- seksi 1 · gambaran umum tes ----
  const cv = h.skorMaksTotal > 0 ? h.sigma / h.skorMaksTotal : 0;
  bagian.push({
    judul: 'Gambaran Umum Tes',
    paragraf: [
      `Tes ini terdiri dari ${k} butir soal yang dikerjakan oleh ${n} siswa. Rata-rata skor keseluruhan mencapai ${fmtId(h.rataPersen, 1)}% dari skor maksimum — kemampuan umum peserta tergolong ${
        h.rataPersen >= 71 ? 'baik: sebagian besar materi sudah dikuasai' : h.rataPersen >= 41 ? 'sedang: sebagian materi sudah dikuasai' : 'masih rendah: sebagian besar materi perlu dibahas ulang'
      }. Sebaran nilai antar siswa tergolong ${cv >= 0.2 ? 'cukup beragam' : 'relatif seragam'} (simpangan baku ${fmtId(h.sigma)}).`,
    ],
  });

  // ---- seksi 2 · tingkat kesukaran ----
  const cMudah = butir.filter((b) => b.kesukaran === 'Mudah');
  const cSedang = butir.filter((b) => b.kesukaran === 'Sedang');
  const cSukar = butir.filter((b) => b.kesukaran === 'Sukar');
  let tafsirSukar: string;
  if (cSedang.length >= Math.ceil(k / 2)) tafsirSukar = 'komposisi ini seimbang dan sesuai untuk mengukur capaian belajar';
  else if (cMudah.length > cSukar.length) tafsirSukar = 'tes condong mudah — cocok sebagai latihan pemanasan, tetapi kurang menantang untuk membedakan kemampuan siswa';
  else tafsirSukar = 'tes condong sukar — berikan pembahasan menyeluruh agar siswa belajar dari kesalahannya';
  bagian.push({
    judul: 'Tingkat Kesukaran Soal',
    paragraf: [
      `Dari segi tingkat kesukaran, ${cMudah.length} butir mudah, ${cSedang.length} butir sedang, dan ${cSukar.length} butir sukar — ${tafsirSukar}${
        cSukar.length > 0 ? ` (soal paling sukar: no. ${noStr(cSukar.map((b) => b.no))})` : ''
      }.`,
    ],
  });

  // ---- seksi 3 · daya pembeda (termasuk peringatan negatif) ----
  const dSangat = butir.filter((b) => b.dayaPembeda === 'Sangat Baik' || b.dayaPembeda === 'Baik');
  const dCukup = butir.filter((b) => b.dayaPembeda === 'Cukup');
  const dRendah = butir.filter((b) => b.dayaPembeda === 'Rendah');
  const dNegatif = butir.filter((b) => b.dayaPembeda === 'Negatif');
  const bagianDaya: string[] = [];
  bagianDaya.push(`${dSangat.length} butir berdaya pembeda baik/sangat baik dan layak dipertahankan`);
  if (dCukup.length > 0) bagianDaya.push(`${dCukup.length} butir cukup (masih layak dipakai dengan perbaikan kecil)`);
  if (dRendah.length > 0) bagianDaya.push(`${dRendah.length} butir rendah (no. ${noStr(dRendah.map((b) => b.no))}) sebaiknya direvisi pengecohnya`);
  const paragrafDaya = [`Dari segi daya pembeda, ${bagianDaya.join(', ')}.`];
  if (dNegatif.length > 0) {
    paragrafDaya.push(
      `Perhatian: daya pembeda NEGATIF ditemukan pada soal no. ${noStr(dNegatif.map((b) => b.no))} — siswa pandai justru menjawab salah. Hal ini biasanya disebabkan kunci jawaban yang keliru atau redaksi yang menyesatkan; periksa ulang butir tersebut sebelum dipakai lagi.`,
    );
  }
  bagian.push({ judul: 'Daya Pembeda', paragraf: paragrafDaya });

  // ---- seksi 4 · validitas butir ----
  if (h.rTabel === null) {
    bagian.push({
      judul: 'Validitas Butir',
      paragraf: ['Validitas statistik tiap butir belum dapat dinilai — diperlukan minimal 4 peserta agar korelasi butir-total bermakna.'],
    });
  } else {
    const dinilai = butir.filter((b) => b.valid !== null);
    const valid = dinilai.filter((b) => b.valid);
    const takValid = dinilai.filter((b) => !b.valid);
    bagian.push({
      judul: 'Validitas Butir',
      paragraf: [
        `Dari ${dinilai.length} butir yang dapat dinilai, ${valid.length} butir dinyatakan VALID (r ≥ r-tabel ${fmtId(h.rTabel, 3)})${
          takValid.length > 0
            ? `, sedangkan ${takValid.length} butir belum valid (no. ${noStr(takValid.map((b) => b.no))}). Butir yang belum valid mengukur hal yang berbeda dari keseluruhan tes — perbaiki atau ganti sebelum tes dipakai ulang`
            : ' — seluruh butir mengukur hal yang sama dengan keseluruhan tes'
        }.`,
      ],
    });
  }

  // ---- seksi 5 · reliabilitas ----
  if (h.reliabilitas === null) {
    bagian.push({
      judul: 'Reliabilitas Tes',
      paragraf: ['Reliabilitas tes belum dapat dihitung — diperlukan minimal 2 soal dan variasi skor antar siswa.'],
    });
  } else {
    const r = h.reliabilitas;
    const tafsirRel =
      r >= 0.8
        ? 'hasil tes sangat konsisten bila diulang — kualitas tes sebagai alat ukur sangat baik'
        : r >= 0.61
          ? 'hasil tes cukup konsisten dan layak dijadikan dasar penilaian'
          : r >= 0.41
            ? 'konsistensi cukup — pertimbangkan menambah jumlah soal agar hasil makin stabil'
            : r >= 0.21
              ? 'konsistensi rendah — hasil sebaiknya tidak dijadikan satu-satunya dasar penilaian; tambah soal dan perbaiki butir yang lemah'
              : 'konsistensi sangat rendah — hasil tes perlu ditafsirkan dengan hati-hati';
    bagian.push({
      judul: 'Reliabilitas Tes',
      paragraf: [`Reliabilitas tes (${h.reliabilitasMetode}) sebesar ${fmtId(r, 3)} (${h.reliabilitasKategori}) — ${tafsirRel}.`],
    });
  }

  // ---- seksi 6 · efektivitas pengecoh ----
  const pg = butir.filter((b) => b.jenis === 'pg');
  if (pg.length > 0) {
    const lemah: { no: number; label: string }[] = [];
    for (const b of pg) {
      for (const o of b.pengecoh) {
        if (!o.kunci && o.label !== 'Tidak dijawab' && !o.efektif) lemah.push({ no: b.no, label: o.label });
      }
    }
    if (lemah.length === 0) {
      bagian.push({
        judul: 'Efektivitas Pengecoh',
        paragraf: ['Seluruh pengecoh pilihan ganda bekerja efektif (dipilih ≥ 5% peserta) — opsi jawaban berhasil menggoda siswa yang belum menguasai materi.'],
      });
    } else {
      const perSoal = new Map<number, string[]>();
      for (const l of lemah) perSoal.set(l.no, [...(perSoal.get(l.no) ?? []), l.label]);
      const rincian = [...perSoal.entries()].map(([no, labels]) => `no. ${no} (${labels.join('/')})`).join(', ');
      bagian.push({
        judul: 'Efektivitas Pengecoh',
        paragraf: [
          `Terdapat ${lemah.length} opsi pengecoh yang dipilih kurang dari 5% peserta — soal ${rincian}. Opsi yang nyaris tidak pernah dipilih tidak berfungsi menggoda; pertimbangkan menggantinya agar lebih menarik bagi siswa yang belum paham.`,
        ],
      });
    }
  }

  // ---- seksi 7 · kesimpulan & saran ----
  const perluRevisi = butir.filter((b) => b.dayaPembeda === 'Negatif' || b.dayaPembeda === 'Rendah' || b.valid === false);
  if (perluRevisi.length === 0) {
    bagian.push({
      judul: 'Kesimpulan & Saran',
      paragraf: ['Secara keseluruhan, seluruh butir menunjukkan kualitas yang baik — tes layak dipertahankan dan dipakai kembali untuk penilaian berikutnya.'],
    });
  } else {
    bagian.push({
      judul: 'Kesimpulan & Saran',
      paragraf: [
        `Secara keseluruhan, ${perluRevisi.length} dari ${k} butir disarankan untuk diperbaiki atau diganti (no. ${noStr(perluRevisi.map((b) => b.no))}) sebelum tes digunakan kembali; butir lainnya sudah layak dipakai.`,
      ],
    });
  }

  return bagian;
}

/**
 * Varian datar: semua paragraf berurutan tanpa judul seksi — dipakai
 * skrip uji otomatis (scripts/verifikasi/test-penjelasan.ts) & kompatibilitas
 * pemanggil lama. Tampilan web + ekspor memakai buatPenjelasanBagian.
 */
export function buatPenjelasan(h: AnalisaHasil): string[] {
  return buatPenjelasanBagian(h).flatMap((b) => b.paragraf);
}
