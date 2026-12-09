// ============================================================
// DUNIA MATEMATIKA — Generator berkas Excel (.xlsx) TANPA
// dependensi. Membangun Office Open XML (workbook + worksheet +
// styles + docProps) lalu mengemasnya sebagai ZIP (metode STORE +
// CRC32) murni TypeScript — berkas hasil dibuka Excel / Google
// Sheets / LibreOffice. Dipakai: Ekspor Rekap Nilai (per siswa /
// materi / latihan) — menggantikan alur cetak PDF (window.print).
// Angka disimpan sebagai NUMBER asli (bisa diurutkan/dihitung
// ulang di Excel); teks sebagai inline string.
//
// DESAIN (v3.0 — kompatibilitas Excel diperketat):
//   • struktur XML mengikuti TEPAT pola yang ditulis Excel &
//     openpyxl (teruji): sel kosong ditulis <c r s/> (bukan
//     string kosong), AutoFilter disertai definedName
//     _FilterDatabase tersembunyi, pane beku diikuti <selection>,
//     sheetPr memuat pageSetUpPr fitToPage, workbook memuat
//     bookViews + calcPr, docProps core/app disertakan.
//   • ANAKAN <border> WAJIB berurut left→right→top→bottom→
//     diagonal (skema CT_Border). Versi lama menulis <bottom>
//     lebih dulu — Excel desktop menolak styles.xml & membuang
//     seluruh style → tampilan "seperti digambar" + dialog
//     perbaikan. openpyxl/LibreOffice toleran sehingga lolos uji
//     lama; kini urutan skema dipatuhi persis.
//   • blok judul profesional: judul besar navy + garis tebal
//     pemisah + subjudul + meta rapi berlabel
//   • header tabel: solid navy, teks putih tebal, tinggi baris
//     nyaman, wrap, beku (freeze) + AutoFilter
//   • sel data: border tipis lembut, zebra biru es, vertikal
//     tengah, kolom Status berwarna (hijau tuntas / MERAH belum)
//   • baris penekanan (NILAI TERTINGGI) berlatar biru + tebal
//   • lebar kolom dihitung OTOMATIS dari isi terpanjang
//   • cetak: A4 fit-to-width + header tabel diulang tiap halaman
// ============================================================

import { slugFile } from './naming';

export interface ExportIdentitas {
  namaSekolah: string;
  namaGuru: string;
  kota: string;
}

export interface XlsxKolom {
  label: string;
  /** lebar kolom minimum (perkiraan jumlah karakter) */
  lebar?: number;
  align?: 'left' | 'center' | 'right';
}

export interface XlsxBaris {
  /** isi sel — number disimpan sebagai angka Excel asli */
  sel: (string | number)[];
  /** baris judul kelompok (bold + latar lembut, menyatu selebar tabel) */
  sub?: boolean;
  /** baris penekanan (bold — mis. NILAI TERTINGGI) */
  bold?: boolean;
}

export interface XlsxDoc {
  /** judul utama (baris besar di atas tabel) */
  judul: string;
  /** subjudul / target rekap */
  subjudul?: string;
  identitas?: ExportIdentitas;
  /** info ringkas label→nilai di bawah judul */
  meta?: { label: string; nilai: string }[];
  kolom: XlsxKolom[];
  baris: XlsxBaris[];
  /**
   * Blok penjelasan naratif — tampil DI BAWAH tabel (v3.11; seksi
   * bernomor v3.16 — susunan SERAGAM dengan PDF & tampilan web).
   */
  penjelasan?: {
    judul?: string;
    /** seksi tertata: judul + paragraf (v3.16 — dipakai analisa butir) */
    seksi?: { judul: string; paragraf: string[] }[];
    /** varian datar tanpa judul seksi (kompatibilitas pemanggil lama) */
    paragraf?: string[];
  };
  catatan?: string;
  /** nama berkas unduhan (tanpa ekstensi) */
  namaFile: string;
  /** nama tab sheet (maks 31 karakter) */
  sheetName?: string;
}

// ---------- CRC32 (tabel standar IEEE) ----------

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? (0xedb88320 ^ (c >>> 1)) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

// ---------- ZIP (metode STORE — tanpa kompresi, ukuran kecil saja) ----------

interface ZipEntry {
  name: string;
  data: Uint8Array;
}

function buildZip(entries: ZipEntry[]): Uint8Array {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;

  const u16 = (v: number) => {
    const b = new Uint8Array(2);
    new DataView(b.buffer).setUint16(0, v, true);
    return b;
  };
  const u32 = (v: number) => {
    const b = new Uint8Array(4);
    new DataView(b.buffer).setUint32(0, v, true);
    return b;
  };
  const cat = (arrs: Uint8Array[]) => {
    let n = 0;
    for (const a of arrs) n += a.length;
    const out = new Uint8Array(n);
    let p = 0;
    for (const a of arrs) {
      out.set(a, p);
      p += a.length;
    }
    return out;
  };

  for (const e of entries) {
    const name = enc.encode(e.name);
    const crc = crc32(e.data);
    // tanggal DOS tetap (Excel tidak memedulikan stempel zip)
    const local = cat([
      u32(0x04034b50),
      u16(20), // version needed
      u16(0x0800), // flag: nama UTF-8
      u16(0), // method STORE
      u16(0), u16(0x21), // time 00:00:00 · date 1980-01-01
      u32(crc),
      u32(e.data.length),
      u32(e.data.length),
      u16(name.length),
      u16(0), // extra len
      name,
      e.data,
    ]);
    parts.push(local);
    central.push(
      cat([
        u32(0x02014b50),
        u16(20), u16(20), // version made by / needed
        u16(0x0800), u16(0),
        u16(0), u16(0x21), // time 00:00:00 · date 1980-01-01
        u32(crc),
        u32(e.data.length),
        u32(e.data.length),
        u16(name.length),
        u16(0), u16(0), // extra / comment
        u16(0), u16(0), u32(0), // disk / internal / external attrs
        u32(offset),
        name,
      ]),
    );
    offset += local.length;
  }

  const cdSize = central.reduce((n, a) => n + a.length, 0);
  const eocd = cat([
    u32(0x06054b50),
    u16(0), u16(0),
    u16(entries.length), u16(entries.length),
    u32(cdSize),
    u32(offset),
    u16(0),
  ]);
  return cat([...parts, ...central, eocd]);
}

// ---------- XML util ----------

const XESC = (s: string): string =>
  String(s ?? '')
    // v3.14.1: karakter kontrol XML 1.0 ilegal dibuang — nama/teks yang
    // memuatnya membuat Excel menolak berkas (dialog "perbaiki berkas")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function xml(body: string): Uint8Array {
  // body sudah mengandung deklarasi <?xml?> sendiri — encode apa adanya
  return new TextEncoder().encode(body);
}

const colName = (i: number): string => {
  let s = '';
  let n = i;
  while (n >= 0) {
    s = String.fromCharCode(65 + (n % 26)) + s;
    n = Math.floor(n / 26) - 1;
  }
  return s;
};

// ---------- styles ----------
// font: 0 body · 1 bold · 2 judul navy 15 · 3 subjudul abu ·
//  4 catatan italic · 5 header putih · 6 underline (TIDAK TERPAKAI —
//  ttd dihapus v4.13) ·
//  7 kop sekolah 13 navy (TIDAK TERPAKAI — kop dihapus v3.11) ·
//  8 status tuntas hijau · 9 status belum MERAH ·
//  10 meta label · 11 meta nilai · 12 body gelap 10,5 (penjelasan) ·
//  13 seksi penjelasan bold 11 navy (v3.16)
// fill: 0 none · 1 gray125 · 2 header navy · 3 kelompok biru es ·
//  4 zebra · 5 baris penekanan
// border: 0 none · 1 tipis lembut · 2 hair bottom (meta) · 3 medium bottom navy
//
// xf (cellXfs):
//  0 default
//  1 judul (font2, center)
//  2 subjudul (font3, center)
//  3 kop nama (TIDAK TERPAKAI — kop dihapus v3.11)
//  4 kop kota (TIDAK TERPAKAI — kop dihapus v3.11)
//  5 garis pembatas judul (border3, kosong)
//  6 meta label (font10, right)
//  7 meta nilai (font11, left)
//  8 header (font5, fill2, border1, center, wrap)
//  9 body kiri (font0, border1)
// 10 body kiri zebra (fill4)
// 11 body tengah (font0, border1, center)
// 12 body tengah zebra (fill4, center)
// 13 body kanan (font0, border1, right)
// 14 body kanan zebra (fill4, right)
// 15 bold kiri (font1, border1)
// 16 bold kiri zebra (font1, fill4, border1)
// 17 bold tengah (font1, border1, center)
// 18 bold tengah zebra (font1, fill4, border1, center)
// 19 penekanan kiri (font1, fill5, border1)
// 20 penekanan tengah (font1, fill5, border1, center)
// 21 kelompok sub (font1, fill3, border1, left)
// 22 catatan (font4, wrap)
// 23–25 (TIDAK TERPAKAI — blok tanda tangan dihapus v4.13)
// 26 status tuntas (font8, border1, center)
// 27 status tuntas zebra (font8, fill4, border1, center)
// 28 status belum (font9, border1, center)
// 29 status belum zebra (font9, fill4, border1, center)
// 30 penjelasan judul (font1, left) ← v3.11
// 31 penjelasan paragraf (font12, wrap, top) ← v3.11
// 32 penjelasan seksi judul "N. Judul" (font13, left) ← v3.16

const STYLES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="14">
<font><sz val="10.5"/><color rgb="FF3F4A5A"/><name val="Calibri"/></font>
<font><b/><sz val="10.5"/><color rgb="FF1F2937"/><name val="Calibri"/></font>
<font><b/><sz val="15"/><color rgb="FF0D47A1"/><name val="Calibri"/></font>
<font><sz val="11.5"/><color rgb="FF5B6B7E"/><name val="Calibri"/></font>
<font><i/><sz val="9.5"/><color rgb="FF7A8698"/><name val="Calibri"/></font>
<font><b/><sz val="10.5"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
<font><b/><u val="single"/><sz val="10.5"/><color rgb="FF1F2937"/><name val="Calibri"/></font>
<font><b/><sz val="13"/><color rgb="FF0D47A1"/><name val="Calibri"/></font>
<font><b/><sz val="10.5"/><color rgb="FF1B7A3D"/><name val="Calibri"/></font>
<font><b/><sz val="10.5"/><color rgb="FFC62828"/><name val="Calibri"/></font>
<font><b/><sz val="10.5"/><color rgb="FF3F4A5A"/><name val="Calibri"/></font>
<font><sz val="10.5"/><color rgb="FF1F2937"/><name val="Calibri"/></font>
<font><sz val="10"/><color rgb="FF28303D"/><name val="Calibri"/></font>
<font><b/><sz val="11"/><color rgb="FF0D47A1"/><name val="Calibri"/></font>
</fonts>
<fills count="6">
<fill><patternFill patternType="none"/></fill>
<fill><patternFill patternType="gray125"/></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FF0D47A1"/><bgColor indexed="64"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFE3F2FD"/><bgColor indexed="64"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFF4F8FC"/><bgColor indexed="64"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFDCE9F7"/><bgColor indexed="64"/></patternFill></fill>
</fills>
<borders count="4">
<border><left/><right/><top/><bottom/><diagonal/></border>
<border><left style="thin"><color rgb="FFC9D9EC"/></left><right style="thin"><color rgb="FFC9D9EC"/></right><top style="thin"><color rgb="FFC9D9EC"/></top><bottom style="thin"><color rgb="FFC9D9EC"/></bottom><diagonal/></border>
<border><left/><right/><top/><bottom style="hair"><color rgb="FFE1EAF4"/></bottom><diagonal/></border>
<border><left/><right/><top/><bottom style="medium"><color rgb="FF0D47A1"/></bottom><diagonal/></border>
</borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="33">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="7" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="3" fillId="0" borderId="2" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="3" xfId="0" applyBorder="1"/>
<xf numFmtId="0" fontId="10" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
<xf numFmtId="0" fontId="11" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
<xf numFmtId="0" fontId="5" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="0" fillId="4" borderId="1" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="0" fillId="4" borderId="1" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
<xf numFmtId="0" fontId="0" fillId="4" borderId="1" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
<xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="1" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="1" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="1" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="1" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="1" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="left" vertical="top" wrapText="1"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
<xf numFmtId="0" fontId="6" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
<xf numFmtId="0" fontId="8" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="8" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="9" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="9" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
<xf numFmtId="0" fontId="12" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="left" vertical="top" wrapText="1"/></xf>
<xf numFmtId="0" fontId="13" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

// ---------- susun worksheet ----------

interface BarisSpec {
  /** [indeks kolom 0-based] → { v, s } */
  cells: Map<number, { v: string | number; s: number }>;
  /** merge selebar tabel (judul, catatan, kelompok) */
  merge?: boolean;
  /** kosong (spasi antarseksi dsb.) */
  blank?: boolean;
  /** tinggi baris (pt) — opsional */
  ht?: number;
}

/** "Belum" / "Belum Tuntas" → belum; "Tuntas" → tuntas */
function statusTuntasTeks(v: string): boolean {
  return /tuntas/i.test(v) && !/belum/i.test(v);
}

function buildWorksheet(doc: XlsxDoc): {
  xml: string;
  sheetName: string;
  headerRowIdx: number;
  lastCol: string;
  filterRef: string | null;
} {
  const nCols = Math.max(doc.kolom.length, 1);
  const lastCol = colName(nCols - 1);
  const rows: BarisSpec[] = [];
  const merges: { from: number; to: number }[] = [];

  const push = (cells: [number, string | number, number][], merge = false, ht?: number) => {
    rows.push({ cells: new Map(cells.map(([c, v, s]) => [c, { v, s }])), merge, ht });
    if (merge) merges.push({ from: rows.length, to: rows.length });
  };
  /** baris "garis" — semua kolom diberi border bawah navy supaya garisnya menyatu selebar tabel */
  const pushRule = () => {
    rows.push({
      cells: new Map(doc.kolom.map((_, i) => [i, { v: '', s: 5 }])),
      merge: true,
      ht: 4,
    });
    merges.push({ from: rows.length, to: rows.length });
  };
  const pushBlank = () => rows.push({ cells: new Map(), blank: true });

  /** indeks kolom yang memakai warna status (kolom berlabel "Status") */
  const statusColIdx = doc.kolom.findIndex((k) => /status/i.test(k.label));

  // ---- judul & subjudul + garis pemisah ----
  push([[0, doc.judul.toUpperCase(), 1]], true, 22);
  if (doc.subjudul) push([[0, doc.subjudul, 2]], true);
  pushRule(); // garis navy tebal selebar tabel

  // ---- meta ----
  if (doc.meta?.length) {
    pushBlank();
    for (const m of doc.meta) {
      rows.push({ cells: new Map([[0, { v: `${m.label}`, s: 6 }], [1, { v: `: ${m.nilai}`, s: 7 }]]) });
    }
  }

  // ---- header tabel ----
  pushBlank();
  const headerRowIdx = rows.length + 1; // 1-based
  push(
    doc.kolom.map((k, i) => [i, k.label, 8] as [number, string, number]),
    false,
    22.5,
  );

  // ---- data (zebra bergantian · baris bold berlatar penekanan) ----
  const dataStart = rows.length + 1;
  let dataEnd = dataStart - 1;
  let dataIndex = 0;
  for (const b of doc.baris) {
    if (b.sub) {
      push([[0, String(b.sel[0] ?? ''), 21]], true, 18);
    } else {
      dataIndex += 1;
      const zebra = dataIndex % 2 === 1; // baris pertama, ketiga, … diberi latar lembut
      push(
        b.sel.map((v, i) => {
          const align = doc.kolom[i]?.align ?? (typeof v === 'number' ? 'center' : 'left');
          // kolom Status → warna teks otomatis (hijau tuntas / MERAH belum)
          if (i === statusColIdx && typeof v === 'string') {
            if (statusTuntasTeks(v)) return [i, v, zebra ? 27 : 26] as [number, string | number, number];
            return [i, v, zebra ? 29 : 28] as [number, string | number, number];
          }
          if (b.bold) {
            if (i === statusColIdx) return [i, v, 20] as [number, string | number, number];
            return [i, v, align === 'center' ? 20 : 19] as [number, string | number, number];
          }
          if (align === 'center') return [i, v, zebra ? 12 : 11] as [number, string | number, number];
          if (align === 'right') return [i, v, zebra ? 14 : 13] as [number, string | number, number];
          return [i, v, zebra ? 10 : 9] as [number, string | number, number];
        }),
      );
    }
    dataEnd = rows.length;
  }

  // ---- penjelasan naratif (v3.11 → v3.16: seksi bernomor — di bawah tabel, di atas catatan) ----
  const pj = doc.penjelasan;
  if (pj && (pj.seksi?.length || pj.paragraf?.length)) {
    // estimasi lebar baris tergabung (karakter per baris) dari lebar
    // kolom — merge tidak bisa auto-fit di Excel, jadi tinggi baris
    // dihitung manual agar teks wrap tidak terpotong
    const lebarPerkiraan = Math.max(
      40,
      Math.floor(
        doc.kolom.reduce((a, k) => a + Math.max(6, Math.min(46, k.lebar ?? 8)), 0) * 0.85,
      ),
    );
    const paragrafTinggi = (p: string) =>
      Math.max(1, Math.ceil(p.length / lebarPerkiraan)) * 13.5 + 5;
    pushBlank();
    push([[0, pj.judul ?? 'Penjelasan Hasil Analisa', 30]], true, 17);
    if (pj.seksi?.length) {
      // v3.16: tiap seksi diberi judul bernomor "1. …" (nava tebal) —
      // susunan SERAGAM dengan ekspor PDF & kartu penjelasan di web
      pj.seksi.forEach((s, i) => {
        push([[0, `${i + 1}. ${s.judul}`, 32]], true, 16);
        for (const p of s.paragraf) push([[0, p, 31]], true, paragrafTinggi(p));
      });
    } else {
      for (const p of pj.paragraf ?? []) push([[0, p, 31]], true, paragrafTinggi(p));
    }
  }

  // ---- catatan ----
  if (doc.catatan) {
    pushBlank();
    push([[0, doc.catatan, 22]], true);
  }

  // ---- lebar kolom: dihitung OTOMATIS dari isi terpanjang ----
  const widthMax = new Array(nCols).fill(0) as number[];
  doc.kolom.forEach((k, i) => {
    widthMax[i] = Math.max(widthMax[i], String(k.label ?? '').length + 2);
  });
  for (const b of doc.baris) {
    if (b.sub) continue; // baris kelompok melebar selebar tabel — tidak mengikat kolom
    b.sel.forEach((v, i) => {
      if (i >= nCols) return;
      const len = String(v ?? '').length;
      widthMax[i] = Math.max(widthMax[i], len);
    });
  }
  const widths = doc.kolom.map((k, i) => {
    const min = Math.max(6, Math.min(10, k.lebar ?? 8));
    const auto = Math.max(min, Math.min(46, widthMax[i] + 3));
    // kolom nama/uraian diberi ruang bernapas namun tetap dibatasi
    const isLongText = (k.align ?? 'left') === 'left' && auto > 34;
    return Math.round(isLongText ? 34 : auto);
  });
  const colsXml = widths
    .map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`)
    .join('');

  // ---- serialisasi baris → XML ----
  // SEL KOSONG ditulis <c r s/> (bukan string kosong) — persis pola
  // Excel/openpyxl; string kosong pada t="inlineStr" adalah pemicu
  // klasik dialog "perbaikan berkas" di Excel desktop.
  const bodyXml: string[] = [];
  rows.forEach((r, idx) => {
    const rn = idx + 1;
    const htAttr = r.ht ? ` ht="${r.ht}" customHeight="1"` : '';
    if (r.blank || r.cells.size === 0) {
      bodyXml.push(`<row r="${rn}"${htAttr}/>`);
      return;
    }
    const cs: string[] = [];
    for (const [ci, cell] of [...r.cells.entries()].sort((a, b) => a[0] - b[0])) {
      const ref = `${colName(ci)}${rn}`;
      if (typeof cell.v === 'number' && Number.isFinite(cell.v)) {
        cs.push(`<c r="${ref}" s="${cell.s}"><v>${cell.v}</v></c>`);
      } else if (String(cell.v ?? '') === '') {
        cs.push(`<c r="${ref}" s="${cell.s}"/>`);
      } else {
        cs.push(`<c r="${ref}" s="${cell.s}" t="inlineStr"><is><t xml:space="preserve">${XESC(String(cell.v))}</t></is></c>`);
      }
    }
    bodyXml.push(`<row r="${rn}"${htAttr}>${cs.join('')}</row>`);
  });

  const totalRows = rows.length;
  const mergeXml =
    merges.length > 0
      ? `<mergeCells count="${merges.length}">${merges.map((m) => `<mergeCell ref="A${m.from}:${lastCol}${m.from}"/>`).join('')}</mergeCells>`
      : '';

  // autofilter hanya bila tabel polos (tanpa baris kelompok) — filter Excel aman
  const adaSub = doc.baris.some((b) => b.sub);
  const filterRef = !adaSub && dataEnd >= dataStart ? `A${headerRowIdx}:${lastCol}${dataEnd}` : null;
  const filterXml = filterRef ? `<autoFilter ref="${filterRef}"/>` : '';

  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<sheetPr><tabColor rgb="FF1565C0"/><outlinePr summaryBelow="1" summaryRight="1"/><pageSetUpPr fitToPage="1"/></sheetPr>
<dimension ref="A1:${lastCol}${Math.max(totalRows, 1)}"/>
<sheetViews><sheetView workbookViewId="0" tabSelected="1"><pane ySplit="${headerRowIdx}" topLeftCell="A${headerRowIdx + 1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A${headerRowIdx + 1}" sqref="A${headerRowIdx + 1}"/></sheetView></sheetViews>
<sheetFormatPr baseColWidth="8" defaultRowHeight="15"/>
<cols>${colsXml}</cols>
<sheetData>${bodyXml.join('')}</sheetData>
${filterXml}${mergeXml}
<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/>
<pageSetup paperSize="9" orientation="portrait" fitToWidth="1" fitToHeight="0"/>
</worksheet>`;

  return {
    xml: sheet,
    sheetName: sanitizeSheetName(doc.sheetName ?? 'Rekap Nilai'),
    headerRowIdx,
    lastCol,
    filterRef,
  };
}

/** nama tab sheet aman: maks 31 karakter tanpa karakter terlarang */
function sanitizeSheetName(s: string): string {
  return s.slice(0, 31).replace(/[\[\]:*?/\\]/g, ' ').trim() || 'Rekap Nilai';
}

/** sanitasi nama berkas — v4: slug padat bersama (lihat export/naming.ts) */
function safeFileName(s: string): string {
  return slugFile(s);
}

/** stempel waktu ISO (dipakai docProps dibuat/diubah) */
function isoSekarang(): string {
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
}

/**
 * Bangun byte .xlsx murni (tanpa DOM) — bisa dipanggil dari skrip
 * uji Node/Bun. `exportXlsx` hanya membungkusnya jadi unduhan.
 */
export function buildXlsxBytes(doc: XlsxDoc): Uint8Array {
  const { xml: sheetXml, sheetName, headerRowIdx, filterRef } = buildWorksheet(doc);

  // ---- definedNames: Print_Titles (header diulang tiap halaman cetak)
  // + _FilterDatabase (pendamping AutoFilter — selalu ditulis Excel) ----
  const sheetQuoted = `'${sheetName.replace(/'/g, "''")}'`;
  const definedNames: string[] = [];
  if (filterRef) {
    // filterRef bentuk "A11:F41" → absolut "$A$11:$F$41" (gaya Excel)
    const absolut = filterRef.replace(/([A-Z]+)(\d+)/g, '$$$1$$$2');
    definedNames.push(
      `<definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">${sheetQuoted}!${absolut}</definedName>`,
    );
  }
  definedNames.push(`<definedName name="_xlnm.Print_Titles" localSheetId="0">${sheetQuoted}!$${headerRowIdx}:$${headerRowIdx}</definedName>`);

  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>
</Types>`;

  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>
</Relationships>`;

  // workbook memuat bookViews + calcPr — pola yang selalu ditulis Excel
  const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<workbookPr/>
<bookViews><workbookView visibility="visible" minimized="0" showHorizontalScroll="1" showVerticalScroll="1" showSheetTabs="1" tabRatio="600" firstSheet="0" activeTab="0" autoFilterDateGrouping="1"/></bookViews>
<sheets><sheet name="${XESC(sheetName)}" sheetId="1" r:id="rId1"/></sheets>
<definedNames>${definedNames.join('')}</definedNames>
<calcPr calcId="124519" fullCalcOnLoad="1"/>
</workbook>`;

  const workbookRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  // ---- docProps: metadata dasar (identik pola openpyxl — selalu disertakan Excel) ----
  const iso = isoSekarang();
  const coreProps = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
<dcterms:created xsi:type="dcterms:W3CDTF">${iso}</dcterms:created>
<dc:creator>Dunia Matematika</dc:creator>
<cp:lastModifiedBy>Dunia Matematika</cp:lastModifiedBy>
<dcterms:modified xsi:type="dcterms:W3CDTF">${iso}</dcterms:modified>
<dc:title>${XESC(doc.judul)}</dc:title>
</cp:coreProperties>`;

  const appProps = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Dunia Matematika</Application></Properties>`;

  return buildZip([
    { name: '[Content_Types].xml', data: xml(contentTypes) },
    { name: '_rels/.rels', data: xml(rels) },
    { name: 'docProps/core.xml', data: xml(coreProps) },
    { name: 'docProps/app.xml', data: xml(appProps) },
    { name: 'xl/workbook.xml', data: xml(workbook) },
    { name: 'xl/_rels/workbook.xml.rels', data: xml(workbookRels) },
    { name: 'xl/styles.xml', data: xml(STYLES_XML) },
    { name: 'xl/worksheets/sheet1.xml', data: xml(sheetXml) },
  ]);
}

/** Bangun .xlsx dari dokumen rekap lalu UNDUH otomatis di browser. */
export function exportXlsx(doc: XlsxDoc): void {
  const zip = buildXlsxBytes(doc);
  const blob = new Blob([zip.buffer as ArrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeFileName(doc.namaFile)}.xlsx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

// ============================================================
// MULTI-SHEET (v3.10) — dipakai TEMPLATE Excel "Analisa Butir"
// (sheet Petunjuk + Kunci + Jawaban Siswa dalam satu berkas).
// Jalur satu-sheet di atas TIDAK diubah — ekspor Nilai tetap
// menghasilkan byte yang sama persis seperti sebelumnya.
// ============================================================

/** Bangun .xlsx berisi beberapa sheet (satu XlsxDoc = satu sheet). */
export function buildXlsxBytesMulti(docs: Array<XlsxDoc>): Uint8Array {
  if (!docs.length) throw new Error('Minimal satu sheet diperlukan.');

  const sheets = docs.map((d) => buildWorksheet(d));
  // nama sheet unik (Excel menolak duplikat) + hanya sheet pertama yang terpilih
  const dipakai = new Set<string>();
  const unik = sheets.map((s, i) => {
    let nama = s.sheetName;
    while (dipakai.has(nama.toLowerCase())) nama = `${nama.slice(0, 28)} ${i + 1}`;
    dipakai.add(nama.toLowerCase());
    return nama;
  });

  const sheetEntries = sheets.map((s, i) => {
    const isi = i === 0 ? s.xml : s.xml.replace('tabSelected="1"', '');
    return { name: `xl/worksheets/sheet${i + 1}.xml`, data: xml(`${isi}`) };
  });

  const overrides = sheets
    .map(
      (_, i) =>
        `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
    )
    .join('');
  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
${overrides}
<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>
</Types>`;

  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>
</Relationships>`;

  const sheetTags = sheets
    .map((_, i) => `<sheet name="${XESC(unik[i])}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
    .join('');
  const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<workbookPr/>
<bookViews><workbookView visibility="visible" minimized="0" showHorizontalScroll="1" showVerticalScroll="1" showSheetTabs="1" tabRatio="600" firstSheet="0" activeTab="0" autoFilterDateGrouping="1"/></bookViews>
<sheets>${sheetTags}</sheets>
<calcPr calcId="124519" fullCalcOnLoad="1"/>
</workbook>`;

  const relTags = sheets
    .map(
      (_, i) =>
        `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`,
    )
    .join('');
  const workbookRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
${relTags}
<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  const iso = isoSekarang();
  const coreProps = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
<dcterms:created xsi:type="dcterms:W3CDTF">${iso}</dcterms:created>
<dc:creator>Dunia Matematika</dc:creator>
<cp:lastModifiedBy>Dunia Matematika</cp:lastModifiedBy>
<dcterms:modified xsi:type="dcterms:W3CDTF">${iso}</dcterms:modified>
<dc:title>${XESC(docs[0]?.judul ?? 'Template')}</dc:title>
</cp:coreProperties>`;
  const appProps = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Dunia Matematika</Application></Properties>`;

  return buildZip([
    { name: '[Content_Types].xml', data: xml(contentTypes) },
    { name: '_rels/.rels', data: xml(rels) },
    { name: 'docProps/core.xml', data: xml(coreProps) },
    { name: 'docProps/app.xml', data: xml(appProps) },
    { name: 'xl/workbook.xml', data: xml(workbook) },
    { name: 'xl/_rels/workbook.xml.rels', data: xml(workbookRels) },
    { name: 'xl/styles.xml', data: xml(STYLES_XML) },
    ...sheetEntries,
  ]);
}

/** Bangun .xlsx multi-sheet lalu UNDUH otomatis di browser. */
export function exportXlsxMulti(docs: Array<XlsxDoc>, namaFile: string): void {
  const zip = buildXlsxBytesMulti(docs);
  const blob = new Blob([zip.buffer as ArrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeFileName(namaFile)}.xlsx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
