// ============================================================
// DUNIA MATEMATIKA — Parser "Ketik / Tempel Cepat" (v4.11 → v4.15)
// Fungsi MURNI untuk mode input analisa butir paling cepat:
// guru menempel jawaban siswa dari Excel/notes (satu baris per
// siswa) atau mengetik langsung — tanpa klik dropdown per sel.
// Dipisah dari komponen supaya mudah diuji (skrip verifikasi).
//
// JENIS SOAL: seragam ('pg' | 'bs' | 'esai') ATAU CAMPURAN per
// soal (array, mis. ['pg','pg','pg','esai','esai'] — v4.11).
//
// v4.15 — FORMAT RAPAT TANPA SPASI sebagai format UTAMA yang
//   diajarkan (permintaan guru: "jangan pakai spasi"):
//   • PG "BCAD" · BS "BSBSB" (sudah ada);
//   • esai "8;7,5;10" — skor dipisah ';' (koma dipakai desimal);
//   • CAMPURAN "BCA8;9" — huruf rapat + skor diakhiri ';' atau
//     akhir baris, dibaca mengikuti POLA jenis soal; pemisah
//     lainnya (spasi/koma/titik koma/tab dari tempelan Excel)
//     TETAP diterima — parser memilih otomatis yang cocok.
//
// v4.13 — PARSER LEBIH PINTAR:
//   • NOMOR BARIS dari Excel otomatis dibuang ("1. B C A D" /
//     "2) BCAD" / "3 - B S B") — artefak tempelan paling umum;
//   • jawaban PG boleh ANGKA 1–5 (dibaca A–E) — "1234" = ABCD;
//   • spasi tak-pecah (NBSP) & karakter tak-terlihat dinormalisasi;
//   • DETEKSI JUMLAH SOAL OTOMATIS dari data yang ditempel —
//     stepper "Jumlah soal" terisi sendiri sebelum disentuh;
//   • pesan masalah menyebut NOMOR BARIS + jumlah token nyata.
//
// FORMAT BARIS (satu siswa per baris):
//   [Nama <pemisah>] jawaban…
//   Nama OPSSIONAL — cukup jawaban saja, nama otomatis "Siswa N"
//   (v4.11: ini format utama yang diajarkan placeholder).
//   pemisah nama→jawaban: koma · titik koma · garis tegak |
//   tab · atau 2+ spasi.
//   Bila tidak ada pemisah sama sekali → seluruh baris dianggap
//   jawaban (nama tetap "Siswa N").
// FORMAT JAWABAN (dipilih otomatis yang cocok dengan jumlah soal):
//   1. dipisah ; | atau tab      → "B;C;A;8;9"  (tempelan Excel)
//   2. dipisah koma              → "B,C,A,8"
//   3. dipisah spasi             → "B C A 8 9"
//   4. RAPAT — FORMAT UTAMA v4.15, tanpa spasi:
//      · semua pg/bs  → "BCAD" / "BSBSB" (satu huruf per soal)
//      · campuran     → "BCA8;9" mengikuti pola jenis (huruf
//        rapat; skor esai/cocok diakhiri ';' atau akhir baris —
//        batas eksplisit membuat skor multi-angka "10" aman)
//      · esai seragam → "8;7,5;10" (dilewati strategi 1 di atas)
//   Skor esai boleh desimal dengan koma ("7,5") — aman walau baris
//   TANPA NAMA, karena kandidat "tanpa nama" didahulukan sebelum
//   memotong batas nama (v4.11).
// Tanda kosong: -  ·  *  ×  x  (dianggap tidak dijawab).
// ============================================================

import type { SoalJenis } from './butir';

const KOSONG = new Set(['-', '–', '—', '*', '×', 'x', 'X', '.', '?']);

/** huruf opsi untuk jawaban PG berupa angka (1=A … 5=E) */
const ANGKA_KE_HURUF: Record<string, string> = { '1': 'A', '2': 'B', '3': 'C', '4': 'D', '5': 'E' };

/** normalisasi artefak tempel: NBSP, zero-width, BOM → spasi */
function normalSpasi(s: string): string {
  return s.replace(/[\u00A0\u200B\u200C\u200D\uFEFF]/g, ' ');
}

/** buang NOMOR BARIS di depan (artefak tempelan Excel/Word):
 *  "1. B C A D" · "2) BCAD" · "3 - B S B".
 *  HANYA bila angka diikuti penanda eksplisit ( . ) - ) lalu
 *  spasi — skor desimal "1.5" TIDAK tersentung karena tak ada
 *  spasi setelah titiknya. */
function buangNomorBaris(line: string): string {
  return line.replace(/^\s*\d{1,3}\s*[.)\u2013-]\s+/, '');
}

/** jenis masukan: seragam (satu jenis utk semua soal) atau
 *  campuran (satu jenis per soal — panjang = jumlah soal) */
export type JenisMasukan = SoalJenis | SoalJenis[];

/** jenis untuk posisi soal ke-i */
function jenisDi(jenis: JenisMasukan, i: number): SoalJenis {
  return Array.isArray(jenis) ? (jenis[i] ?? 'pg') : jenis;
}

/** true bila SEMUA soal berjenis pg/bs (jawaban selalu 1 huruf) —
 *  hanya dalam kasus ini blok rapat "BCAD" boleh dipakai */
function semuaDikotomus(jenis: JenisMasukan, jumlahSoal: number): boolean {
  if (!Array.isArray(jenis)) return jenis === 'pg' || jenis === 'bs';
  return jenis.slice(0, jumlahSoal).every((j) => j === 'pg' || j === 'bs');
}

/** normalisasi satu token jawaban → string final ('' = tidak dijawab) · null = tidak valid */
export function normalToken(token: string, jenis: SoalJenis): string | null {
  const t = token.trim();
  if (t === '' || KOSONG.has(t)) return '';
  if (jenis === 'pg') {
    const huruf = t.toUpperCase();
    if (/^[A-E]$/.test(huruf)) return huruf;
    // v4.13: jawaban angka 1–5 dibaca A–E (data dari sistem angka)
    if (ANGKA_KE_HURUF[t]) return ANGKA_KE_HURUF[t];
    return null;
  }
  if (jenis === 'bs') {
    const b = t.toLowerCase();
    if (b === 'b' || b === 'benar') return 'B';
    if (b === 's' || b === 'salah') return 'S';
    return null;
  }
  // cocok / esai → angka (koma desimal diterima)
  const n = Number(t.replace(',', '.'));
  return Number.isFinite(n) ? String(n) : null;
}

/** cari batas nama↔jawaban: indeks pemisah PERTAMA (, ; | tab) atau 2+ spasi */
function batasNama(baris: string): number {
  const m = baris.match(/[,;|\t]|\s{2,}/);
  return m ? (m.index ?? -1) : -1;
}

/** baris TANPA pemisah eksplisit — heuristik: token terakhir = jawaban
 *  (blok rapat "BCAD" bila semua soal pg/bs, atau N jawaban terpisah),
 *  token di depan = nama (opsional). Lebih aman daripada menebak nama
 *  di tengah, karena nama boleh berapa kata pun ("Budi Santoso BCAD"
 *  → nama "Budi Santoso"). */
function tanpaPemisah(
  baris: string,
  jumlahSoal: number,
  jenis: JenisMasukan,
): { nama: string; token: string[] | null } {
  const tokens = baris.split(/\s+/).filter(Boolean);

  // kasus A: token terakhir = blok rapat per huruf — "BCAD"
  // (hanya bila SEMUA soal pg/bs — jawaban selalu 1 huruf)
  if (semuaDikotomus(jenis, jumlahSoal) && tokens.length >= 2) {
    const rapat = tokens[tokens.length - 1];
    if (rapat.length === jumlahSoal) {
      const pecah = rapat.split('');
      if (pecah.every((h, i) => normalToken(h, jenisDi(jenis, i)) !== null)) {
        return { nama: tokens.slice(0, -1).join(' '), token: pecah };
      }
    }
  }

  // kasus A2 (v4.15): token terakhir = blok rapat CAMPURAN —
  // "Budi BCA8;9" → nama "Budi", jawaban mengikuti pola jenis
  if (Array.isArray(jenis) && tokens.length >= 2) {
    const pecah = pecahRapatPola(tokens[tokens.length - 1], jenis, jumlahSoal);
    if (pecah) return { nama: tokens.slice(0, -1).join(' '), token: pecah };
  }

  // kasus A3 (v4.15): token terakhir = blok skor rapat ';' —
  // "Rina 8;7,5;10" → nama "Rina", skor terpisah titik koma
  if (tokens.length >= 2) {
    const pecah = tokens[tokens.length - 1].split(';').map((t) => t.trim());
    if (
      pecah.length === jumlahSoal &&
      pecah.every((t, i) => normalToken(t, jenisDi(jenis, i)) !== null)
    ) {
      return { nama: tokens.slice(0, -1).join(' '), token: pecah };
    }
  }

  // kasus B: N token terakhir = jawaban terpisah — "Budi A B 8 9"
  if (tokens.length > jumlahSoal) {
    const kandidat = tokens.slice(-jumlahSoal);
    if (kandidat.every((t, i) => normalToken(t, jenisDi(jenis, i)) !== null)) {
      return { nama: tokens.slice(0, -jumlahSoal).join(' '), token: kandidat };
    }
  }

  // kasus C: seluruh baris dianggap jawaban (nama otomatis "Siswa N")
  return { nama: '', token: pecahJawaban(baris, jumlahSoal, jenis) };
}

/** konsumsi satu token SKOR (esai/cocok) mulai posisi i: angka
 *  (desimal koma/titik diterima) sampai pemisah ';' / batas
 *  angka, ATAU satu penanda kosong (- * × x). null bila bukan
 *  angka/penanda kosong. Pemisah ',' TIDAK mengakhiri angka
 *  karena koma adalah desimal Indonesia ("7,5"). */
function ambilSkor(s: string, i: number): { tok: string; lanjut: number } | null {
  let j = i;
  while (j < s.length && /[0-9.,]/.test(s[j])) j++;
  if (j > i) return { tok: s.slice(i, j), lanjut: j };
  const ch = s[i];
  if (ch !== undefined && '-–—*×xX?'.includes(ch)) return { tok: ch, lanjut: i + 1 };
  return null;
}

/** v4.15 — pecah blok RAPAT TANPA SPASI mengikuti POLA jenis soal
 *  (mode Campuran): pg/bs menyumbang SATU karakter, skor esai/cocok
 *  diakhiri ';' / batas angka / akhir baris. Contoh pola PPPEE:
 *  "BCA8;9" → [B,C,A,8,9] · "BCAD10" → [B,C,A,D,10] · "B-A7,5;9" →
 *  [B,'',A,7.5,9]. Pemisah ';' boleh juga muncul di mana pun
 *  ("B;C;A;8;9" tetap terbaca). null bila tidak cocok pola. */
function pecahRapatPola(bagian: string, jenis: SoalJenis[], jumlahSoal: number): string[] | null {
  const s = bagian.replace(/\s+/g, '');
  if (!s) return null;
  const out: string[] = [];
  let i = 0;
  const skipPemisah = () => {
    while (i < s.length && (s[i] === ';' || s[i] === '|')) i++;
  };
  for (let n = 0; n < jumlahSoal; n++) {
    const j = jenis[n] ?? 'pg';
    skipPemisah();
    if (j === 'esai' || j === 'cocok') {
      const r = ambilSkor(s, i);
      if (!r) return null;
      const t = normalToken(r.tok, j);
      if (t === null) return null;
      out.push(t);
      i = r.lanjut;
    } else {
      const ch = s[i];
      if (ch === undefined) return null;
      const t = normalToken(ch, j);
      if (t === null) return null;
      out.push(t);
      i++;
    }
  }
  skipPemisah();
  return i >= s.length ? out : null;
}

/** pecah bagian jawaban memakai strategi yang cocok dengan jumlah soal.
 *  token kosong di TENGAH dipertahankan (= tidak dijawab); kosong di
 *  awal/akhir dibuang (artefak split). */
function pecahJawaban(bagian: string, jumlahSoal: number, jenis: JenisMasukan): string[] | null {
  const strategi: Array<() => string[]> = [
    () => bagian.split(/[;|\t]/),
    () => bagian.split(','),
    () => bagian.split(/\s+/),
  ];
  for (const s of strategi) {
    const mentah = s().map((t) => t.trim());
    // buang kosong di awal/akhir, pertahankan kosong di tengah
    let a = 0;
    let b = mentah.length;
    while (a < b && mentah[a] === '') a++;
    while (b > a && mentah[b - 1] === '') b--;
    const token = mentah.slice(a, b);
    if (token.length === jumlahSoal) return token;
  }
  // rapat per huruf — hanya bila semua soal pg/bs: "BCAD" / "BSB"
  if (semuaDikotomus(jenis, jumlahSoal)) {
    const rapat = bagian.replace(/[\s,;|]/g, '');
    if (rapat.length === jumlahSoal) return rapat.split('');
  }
  // v4.15: rapat CAMPURAN mengikuti pola jenis — "BCA8;9" / "BCAD10"
  if (Array.isArray(jenis)) {
    return pecahRapatPola(bagian, jenis, jumlahSoal);
  }
  return null;
}

export interface BarisSiswaParse {
  nama: string;
  /** jawaban ternormalisasi per soal ('' = tidak dijawab) */
  jawab: string[];
  /** null = baris sehat · string = pesan masalah untuk baris ini */
  masalah: string | null;
}

export interface HasilParseSiswa {
  baris: BarisSiswaParse[];
  /** pesan galat umum (baris kosong dsb.) — kosong bila sehat */
  galat: string | null;
}

/**
 * Parse banyak baris jawaban siswa sekaligus.
 * Baris bermasalah TETAP dimasukkan (jawaban terbaik yang bisa
 * dipahami) + ditandai supaya guru tahu mana yang harus dicek.
 */
export function parseSiswaCepat(teks: string, jumlahSoal: number, jenis: JenisMasukan): HasilParseSiswa {
  const baris: BarisSiswaParse[] = [];
  const masalahPerBaris: string[] = [];
  const lines = teks.split(/\r?\n/);
  let otomatis = 0;

  for (const mentah of lines) {
    // v4.13: buang artefak tempel — NBSP/zero-width & nomor baris
    const line = buangNomorBaris(normalSpasi(mentah)).trim();
    if (!line) continue;
    otomatis += 1;

    // KANDIDAT 1 (v4.11 — didahulukan): seluruh baris = jawaban,
    // TANPA nama. Didahulukan supaya desimal koma ("7,5 8 9") tidak
    // terpotong jadi nama "7" + jawaban "5 8 9". Hanya diterima bila
    // jumlah token pas DAN semuanya valid untuk jenisnya.
    const k1 = pecahJawaban(line, jumlahSoal, jenis);
    const k1Valid =
      k1 !== null && k1.every((t, i) => normalToken(t, jenisDi(jenis, i)) !== null);

    let nama: string;
    let token: string[] | null;
    if (k1Valid) {
      nama = '';
      token = k1;
    } else {
      // KANDIDAT 2: potong batas nama ↔ jawaban (pemisah eksplisit
      // atau heuristik token-terakhir), lalu parse sisanya.
      const batas = batasNama(line);
      if (batas > 0) {
        nama = line.slice(0, batas).trim();
        const bagianJawab = line.slice(batas).replace(/^[,;|\t\s]+/, '');
        token = pecahJawaban(bagianJawab, jumlahSoal, jenis);
        // v4.15: pemisah ';' PERTAMA bisa jadi bagian dari blok
        // jawaban rapat ("Budi BCA8;9" — ';' pemisah skor esai) →
        // bila potongan ini gagal, coba heuristik token-terakhir
        // pada baris utuh (nama dipisah SPASI dari blok jawaban).
        if (!token) {
          const heur = tanpaPemisah(line, jumlahSoal, jenis);
          if (heur.token) {
            nama = heur.nama;
            token = heur.token;
          }
        }
      } else {
        const heur = tanpaPemisah(line, jumlahSoal, jenis);
        nama = heur.nama;
        token = heur.token;
      }
    }

    if (!token) {
      // v4.13: pesan menyebut baris + jumlah token nyata — guru
      // langsung tahu baris mana yang harus diperbaiki
      const kira = line.split(/[,;|\t\s]+/).filter(Boolean).length;
      baris.push({
        nama: nama || `Siswa ${otomatis}`,
        jawab: Array.from({ length: jumlahSoal }, () => ''),
        masalah: `Baris ${otomatis}: jumlah jawaban tidak cocok — butuh ${jumlahSoal}, terbaca ${kira}. Periksa pemisah / isi baris ini.`,
      });
      masalahPerBaris.push(`baris ${otomatis}`);
      continue;
    }

    const jawab: string[] = [];
    let tokenSalah = false;
    for (let i = 0; i < token.length; i++) {
      const n = normalToken(token[i], jenisDi(jenis, i));
      if (n === null) tokenSalah = true;
      jawab.push(n ?? '');
    }
    // rapat per huruf: token terlanjur dipecah per karakter — validasi
    // ulang per karakter sudah benar; cukup tandai bila ada yang tak valid
    baris.push({
      nama: nama || `Siswa ${otomatis}`,
      jawab,
      masalah: tokenSalah ? `Baris ${otomatis}: ada jawaban yang tidak dikenali (dianggap kosong) — periksa penulisannya` : null,
    });
    if (tokenSalah) masalahPerBaris.push(`baris ${otomatis}`);
  }

  const galat =
    baris.length === 0
      ? null
      : masalahPerBaris.length > 0
        ? `${masalahPerBaris.length} baris perlu diperiksa: ${masalahPerBaris.slice(0, 5).join(', ')}${masalahPerBaris.length > 5 ? '…' : ''}`
        : null;

  return { baris, galat };
}

/** v4.13 — DETEKSI JUMLAH SOAL OTOMATIS dari teks jawaban yang
 *  ditempel. Cara kerja: coba parse dengan n = besar→kecil; n yang
 *  membuat ≥ 90% baris sehat adalah jawabannya (dipilih n TERBESAR
 *  supaya nama di depan tidak ikut dihitung sebagai jawaban).
 *  Mengembalikan null bila belum bisa dipastikan — stepper tetap
 *  dikendalikan manual oleh guru.
 *  Hanya untuk jenis SERAGAM (pg/bs/esai); campuran mengikuti
 *  panjang pola PPPEE. */
export function deteksiJumlahSoal(teks: string, jenis: JenisMasukan, maks = 50): number | null {
  if (Array.isArray(jenis)) return null; // campuran: ikuti pola
  const jumlahBaris = teks.split(/\r?\n/).filter((l) => l.trim()).length;
  if (jumlahBaris === 0) return null;
  for (let n = maks; n >= 1; n--) {
    const { baris } = parseSiswaCepat(teks, n, jenis);
    if (baris.length === 0) continue;
    const sehat = baris.filter((r) => !r.masalah).length;
    if (sehat > 0 && sehat / baris.length >= 0.9) return n;
  }
  return null;
}

export interface HasilParseKunci {
  /** kunci per soal ('' = belum terisi) */
  kunci: string[];
  galat: string | null;
}

/**
 * Parse kunci jawaban cepat.
 * SERAGAM: "BCAD", "B, C, A, D", "B C A D" (PG) atau "B S B" /
 * "benar salah benar" (BS).
 * CAMPURAN (v4.11 — jenis berupa array): satu karakter per soal,
 * soal esai cukup "-" (tanpa kunci), mis. pola PPPEE → "BCA--".
 */
export function parseKunciCepat(teks: string, jumlahSoal: number, jenis: JenisMasukan): HasilParseKunci {
  // ---- mode campuran: satu karakter per soal, esai dilewati ----
  if (Array.isArray(jenis)) {
    const bersih = teks.replace(/[\s,;|]/g, '');
    if (bersih === '') return { kunci: Array.from({ length: jumlahSoal }, () => ''), galat: null };

    let galat: string | null = null;
    if (bersih.length !== jumlahSoal) {
      galat = `kunci berisi ${bersih.length} karakter — harus ${jumlahSoal} (satu per soal, soal esai cukup "-")`;
    }
    const kunci: string[] = [];
    for (let i = 0; i < jumlahSoal; i++) {
      const j = jenis[i] ?? 'pg';
      // esai tidak butuh kunci — karakter apa pun di posisinya diabaikan
      kunci.push(j === 'esai' ? '' : (normalToken(bersih[i] ?? '', j) ?? ''));
    }
    const kosongNonEsai = kunci.some((k, i) => k === '' && (jenis[i] ?? 'pg') !== 'esai');
    if (!galat && kosongNonEsai) {
      galat = 'ada kunci yang kosong/tak dikenali (PG: A–E · B/S: B atau S · cocok: angka 1–9 · esai: cukup "-")';
    }
    return { kunci, galat };
  }

  // ---- mode seragam (logika lama) ----
  const bersih = teks.replace(/[\s,;|]/g, '');
  if (bersih === '') return { kunci: Array.from({ length: jumlahSoal }, () => ''), galat: null };

  // bentuk per token ("benar salah benar") — ganti ke huruf lalu rapatkan
  const mapToken = (t: string): string => {
    if (jenis === 'bs') {
      const b = t.toLowerCase();
      if (b === 'benar') return 'B';
      if (b === 'salah') return 'S';
    }
    return t.toUpperCase();
  };

  const kunci: string[] = [];
  let galat: string | null = null;

  if (jenis === 'bs' && /benar|salah/i.test(teks)) {
    // token kata penuh — pecah per spasi/koma/titik koma
    const token = teks.split(/[\s,;|]+/).filter(Boolean).map(mapToken);
    if (token.length !== jumlahSoal) galat = `kunci berisi ${token.length} butir — harus ${jumlahSoal}`;
    for (let i = 0; i < jumlahSoal; i++) kunci.push(token[i] ?? '');
  } else {
    if (bersih.length !== jumlahSoal) galat = `kunci berisi ${bersih.length} huruf — harus ${jumlahSoal}`;
    for (let i = 0; i < jumlahSoal; i++) {
      const n = normalToken(bersih[i] ?? '', jenis);
      kunci.push(n ?? '');
    }
  }

  const adaInvalid = kunci.some((k) => k === '');
  if (!galat && adaInvalid) galat = 'ada huruf kunci yang tidak dikenali (PG: A–E · BS: B/S)';

  return { kunci, galat };
}
