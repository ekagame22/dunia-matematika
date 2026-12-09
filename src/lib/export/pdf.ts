// ============================================================
// DUNIA MATEMATIKA — Generator berkas PDF TANPA dependensi.
// Membangun struktur PDF 1.4 murni TypeScript (objek + xref +
// stream) dengan font bawaan Helvetica (WinAnsiEncoding) —
// teks Indonesia sepenuhnya didukung. Dipakai: Ekspor Rekap
// Nilai, Analisa Butir & Lembar Soal (berdampingan Excel).
// Fitur layout:
//   • judul & subjudul terpusat · info meta label: nilai
//     (v3.11: kop sekolah DIHAPUS — dokumen langsung dari judul)
//   • TABEL dengan header berlatar, zebra, garis halus,
//     perataan kolom, pemenggalan halaman otomatis (header
//     tabel diulang di tiap halaman)
//   • ORIENTASI (v4.1): dokumen bisa POTRET (bawaan) atau
//     LANDSKAP A4 — analisa butir memakai lanskap agar 12
//     kolom (termasuk pengecoh & rekomendasi) ikut tercetak
//   • SEL BERBALUT BANYAK BARIS (v4.1): teks panjang (teks
//     soal, pengecoh, rekomendasi) dibungkus ke baris tambahan
//     alih-alih terpotong "…" — tinggi baris mengikuti sel
//     tertinggi, pemenggalan halaman tetap akurat
//   • PENJELASAN naratif di bawah tabel (v3.11 — analisa butir)
//   • catatan kecil
//   • nomor halaman "Halaman X dari Y" di kaki
//
// v4.1: buildPdf diekspor + unduhPdfBytes — dialog PRATINJAU
// (src/components/ui/PratinjauPdf.tsx) membangun byte sekali,
// menampilkannya di iframe, lalu mengunduh/cetak byte yang sama.
// v4.13: blok TANDA TANGAN (nama guru · kota · tanggal di kanan
//   bawah) & gambar ttd DIHAPUS dari dokumen — permintaan guru.
// ============================================================

import type { ExportIdentitas } from './xlsx';
import { slugFile } from './naming';

export type PdfAlign = 'left' | 'center' | 'right';

export interface PdfKolom {
  label: string;
  /** bobot lebar kolom (proporsi, bukan satuan tetap) */
  lebar?: number;
  align?: PdfAlign;
}

export interface PdfBaris {
  /** isi sel — number diformat rapi (koma desimal id-ID) */
  sel: (string | number)[];
  /** baris judul kelompok (bold + latar lembut, selebar tabel) */
  sub?: boolean;
  /** baris penekanan (bold — mis. NILAI TERTINGGI) */
  bold?: boolean;
}

export type PdfOrientasi = 'potret' | 'lanskap';

export interface PdfDoc {
  judul: string;
  subjudul?: string;
  identitas?: ExportIdentitas;
  /** v4.1: orientasi kertas — lanskap dipakai analisa butir (12 kolom) */
  orientasi?: PdfOrientasi;
  meta?: { label: string; nilai: string }[];
  kolom: PdfKolom[];
  baris: PdfBaris[];
  /**
   * Blok penjelasan naratif — tampil DI BAWAH tabel (v3.11; seksi
   * bernomor v3.16 — susunan SERAGAM dengan Excel & tampilan web).
   */
  penjelasan?: {
    judul?: string;
    /** seksi tertata: judul + paragraf (v3.16 — dipakai analisa butir) */
    seksi?: { judul: string; paragraf: string[] }[];
    /** varian datar tanpa judul seksi (kompatibilitas pemanggil lama) */
    paragraf?: string[];
  };
  catatan?: string;
  namaFile: string;
}

// ---------- ukuran kertas A4 (pt) & margin ----------
// v4.1: lebar/tinggi halaman mengikuti ORIENTASI dokumen —
// potret (bawaan) atau lanskap; ditetapkan lokal di buildPdf
// supaya seluruh geometri (tabel, ttd, MediaBox) ikut menyesuaikan.

const A4_W = 595.28;
const A4_H = 841.89;
const MARGIN_X = 42;
const MARGIN_TOP = 46;
const MARGIN_BOTTOM = 52;

/** tinggi baris dasar (satu baris teks) — dipakai baris sub/bold */
const ROW_H = 17;
/** jarak antarbaris tambahan saat sel berbalut banyak baris (v4.1) */
const LH_ROW = 11.2;
const PAD = 5;

// ---------- palet (RGB 0..1) ----------

const INK = 0.13; // teks utama — hampir hitam
const GRAY = 0.45; // teks sekunder
const LIGHT = 0.62; // teks kecil
const HEADER_BG: [number, number, number] = [0.08, 0.39, 0.75]; // biru sekolah #1565C0
const HEADER_LINE: [number, number, number] = [0.08, 0.39, 0.75];
const ROW_LINE: [number, number, number] = [0.8, 0.84, 0.88]; // #CBD5E1
const ZEBRA: [number, number, number] = [0.965, 0.976, 0.985]; // #F5F9FC
const SUB_BG: [number, number, number] = [0.9, 0.95, 0.99]; // #E6F2FB
const BOLD_BG: [number, number, number] = [0.89, 0.95, 0.99]; // #E3F2FD
const WHITE: [number, number, number] = [1, 1, 1];

// ---------- lebar glyph Helvetica / Helvetica-Bold ----------
// Tabel AFM standar untuk karakter 32..126 (spasi..~).

const HELV_W = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278,
  556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
  1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
  333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556,
  556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584,
];

const HELV_BOLD_W = [
  278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278,
  556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611,
  975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556,
  333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611,
  611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584,
];

/** lebar khusus karakter WinAnsi umum (kode 128..255) — [helv, bold] */
const SPECIAL_W: Record<number, [number, number]> = {
  0x85: [1000, 1000], // ellipsis
  0x91: [222, 278], // quote kiri
  0x92: [222, 278], // quote kanan
  0x93: [333, 500],
  0x94: [333, 500],
  0x95: [350, 350], // bullet
  0x96: [556, 556], // en dash
  0x97: [1000, 1000], // em dash
  0xa0: [278, 278],
  0xb0: [400, 400], // degree
  0xb7: [220, 278], // middle dot
  0xd7: [584, 584], // multiplication
};

/** transliterasi karakter yang tidak ada di WinAnsi → bentuk aman */
const TRANSLIT: Record<string, string> = {
  '\u2265': '>=',
  '\u2264': '<=',
  '\u00d7': 'x',
  '\u2212': '-',
  '\u2011': '-',
  '\u2009': ' ',
  '\u200b': '',
  '\u2192': '->',
  '\u2713': 'v',
  '\u2714': 'v',
  '\u221a': 'akar',
  '\u2032': "'",
};

/** Encode string ke byte WinAnsi + hitung lebar teks (unit 1/1000 em). */
function winAnsi(s: string): { bytes: number[]; width: number } {
  const bytes: number[] = [];
  let width = 0;
  for (const ch of s) {
    let code = -1;
    if (TRANSLIT[ch] !== undefined) {
      // transliterasi dulu lalu proses ulang karakter hasilnya
      for (const t of TRANSLIT[ch]) {
        const c = t.charCodeAt(0);
        bytes.push(c);
        width += HELV_W[c - 32] ?? 556;
      }
      continue;
    }
    const cp = ch.codePointAt(0) ?? 63;
    if (cp >= 32 && cp <= 126) code = cp;
    else {
      // peta Unicode → WinAnsi untuk karakter yang umum dipakai
      switch (cp) {
        case 0x2018: code = 0x91; break;
        case 0x2019: code = 0x92; break;
        case 0x201c: code = 0x93; break;
        case 0x201d: code = 0x94; break;
        case 0x2022: code = 0x95; break;
        case 0x2013: code = 0x96; break;
        case 0x2014: code = 0x97; break;
        case 0x2026: code = 0x85; break;
        case 0x00b7: code = 0xb7; break;
        case 0x00b0: code = 0xb0; break;
        case 0x00d7: code = 0xd7; break;
        case 0x00a0: code = 0xa0; break;
        default:
          if (cp >= 0xa1 && cp <= 0xff) code = cp; // Latin-1
          else code = 63; // '?' pengganti aman
      }
    }
    bytes.push(code);
    if (code >= 32 && code <= 126) width += HELV_W[code - 32] ?? 556;
    else {
      const sw = SPECIAL_W[code];
      width += sw ? sw[0] : 556;
    }
  }
  return { bytes, width };
}

function winAnsiBoldW(s: string): number {
  let width = 0;
  for (const ch of s) {
    const cp = ch.codePointAt(0) ?? 63;
    if (cp >= 32 && cp <= 126) width += HELV_BOLD_W[cp - 32] ?? 556;
    else {
      let code = 63;
      if (cp === 0x2013) code = 0x96;
      else if (cp === 0x2014) code = 0x97;
      else if (cp === 0x00b7) code = 0xb7;
      else if (cp >= 0xa1 && cp <= 0xff) code = cp;
      const sw = SPECIAL_W[code];
      width += sw ? sw[1] : 556;
    }
  }
  return width;
}

/** lebar teks dalam point pada ukuran font tertentu */
function textWidth(s: string, size: number, bold: boolean): number {
  return (bold ? winAnsiBoldW(s) : winAnsi(s).width) * (size / 1000);
}

/** potong teks + "…" bila lebih lebar dari batas (point) */
function clip(s: string, size: number, bold: boolean, max: number): string {
  if (textWidth(s, size, bold) <= max) return s;
  let out = s;
  while (out.length > 1 && textWidth(`${out}\u2026`, size, bold) > max) out = out.slice(0, -1);
  return `${out}\u2026`;
}

/** format angka id-ID (koma desimal) tanpa library */
function fmtNum(v: number): string {
  const r = Math.round(v * 100) / 100;
  return r % 1 === 0 ? String(r) : String(r).replace('.', ',');
}

// ---------- builder stream konten ----------

class Content {
  private parts: string[] = [];
  /** teks dengan warna RGB 0..1 — byte WinAnsi ditulis sebagai heks (bebas escape) */
  textC(x: number, y: number, s: string, size: number, bold: boolean, r: number, g: number, b: number): void {
    const { bytes } = winAnsi(s);
    const hex = bytes.map((by) => by.toString(16).padStart(2, '0')).join('');
    const font = bold ? '/F2' : '/F1';
    this.parts.push(
      `q ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg BT ${font} ${size} Tf 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm <${hex}> Tj ET Q\n`,
    );
  }
  line(x1: number, y1: number, x2: number, y2: number, rgb: [number, number, number], w = 0.7): void {
    this.parts.push(
      `q ${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} RG ${w} w ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S Q\n`,
    );
  }
  rect(x: number, y: number, w: number, h: number, rgb: [number, number, number]): void {
    this.parts.push(`q ${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} rg ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f Q\n`);
  }
  toBytes(): Uint8Array {
    return new TextEncoder().encode(this.parts.join(''));
  }
}

// ---------- bangun dokumen ----------

interface HalamanBaru {
  content: Content;
}

/** bungkus SATU segmen tanpa baris paksa (patah di spasi) */
function wrapSegment(s: string, size: number, bold: boolean, max: number): string[] {
  const words = s.split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (textWidth(test, size, bold) <= max || !cur) cur = test;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

/** pecah teks jadi baris-baris yang muat pada lebar maksimum.
 *  v4.1: baris paksa (\n) DIHORMATI — sel lembar soal memuat
 *  "A. 3\nB. 4…" (tiap opsi satu baris) dan teks soal bisa
 *  multi-paragraf; tiap segmen dibungkus sendiri. */
function wrapText(s: string, size: number, bold: boolean, max: number): string[] {
  if (!s) return [];
  return s.split('\n').flatMap((seg) => wrapSegment(seg, size, bold, max));
}

function buildPdf(doc: PdfDoc): Uint8Array {
  // v4.1: orientasi kertas — potret (bawaan) / lanskap; seluruh
  // geometri halaman (tabel, nomor kaki, MediaBox) mengikuti keduanya
  const lanskap = doc.orientasi === 'lanskap';
  const PAGE_W = lanskap ? A4_H : A4_W;
  const PAGE_H = lanskap ? A4_W : A4_H;
  const contentW = PAGE_W - MARGIN_X * 2;
  const pages: HalamanBaru[] = [];
  let cur = new Content();
  pages.push({ content: cur });
  let y = PAGE_H - MARGIN_TOP;

  const newPage = (repeatHeader: () => void) => {
    cur = new Content();
    pages.push({ content: cur });
    y = PAGE_H - MARGIN_TOP;
    repeatHeader();
  };

  // v3.16: pemenggalan halaman TANPA mengulang header tabel — dipakai
  // blok penjelasan & catatan agar halaman lanjutan bersih (tidak ada
  // header tabel yatim tanpa baris data di bawahnya)
  const newPagePolos = () => {
    cur = new Content();
    pages.push({ content: cur });
    y = PAGE_H - MARGIN_TOP;
  };
  const pageBreakPolos = (need: number) => {
    if (y - need > MARGIN_BOTTOM + 18) return;
    newPagePolos();
  };

  // ---- judul & subjudul ----
  const judul = clip(doc.judul.toUpperCase(), 12.5, true, contentW);
  cur.textC(MARGIN_X + (contentW - textWidth(judul, 12.5, true)) / 2, y, judul, 12.5, true, INK, INK, INK);
  y -= 16;
  if (doc.subjudul) {
    const sub = clip(doc.subjudul, 10.5, false, contentW);
    cur.textC(MARGIN_X + (contentW - textWidth(sub, 10.5, false)) / 2, y, sub, 10.5, false, GRAY, GRAY, GRAY);
    y -= 18;
  } else {
    y -= 4;
  }

  // ---- meta ----
  if (doc.meta?.length) {
    for (const m of doc.meta) {
      const label = clip(m.label, 9.5, true, 130);
      const nilai = clip(m.nilai, 9.5, false, contentW - 150);
      cur.textC(MARGIN_X, y, label, 9.5, true, INK, INK, INK);
      cur.textC(MARGIN_X + 138, y, `: ${nilai}`, 9.5, false, GRAY, GRAY, GRAY);
      y -= 13.5;
    }
    y -= 6;
  }

  // ---- tabel ----
  const nKol = Math.max(doc.kolom.length, 1);
  const bobot = doc.kolom.map((k) => Math.max(1, k.lebar ?? 10));
  const totalBobot = bobot.reduce((a, b) => a + b, 0);
  const colW = bobot.map((b) => (b / totalBobot) * contentW);
  const colX: number[] = [MARGIN_X];
  for (let i = 0; i < nKol; i++) colX.push(colX[i] + (colW[i] ?? 0));

  /** indeks kolom Status — teksnya diberi warna otomatis (hijau/merah) */
  const statusColIdx = doc.kolom.findIndex((k) => /status/i.test(k.label));
  const HIJAU: [number, number, number] = [0.11, 0.48, 0.24]; // #1B7A3D
  const MERAH: [number, number, number] = [0.78, 0.16, 0.16]; // #C62828
  const warnaStatus = (teks: string): [number, number, number] =>
    /tuntas/i.test(teks) && !/belum/i.test(teks) ? HIJAU : MERAH;

  const drawHeader = () => {
    cur.rect(MARGIN_X, y - ROW_H + 4, contentW, ROW_H, HEADER_BG);
    doc.kolom.forEach((k, i) => {
      const label = clip(k.label, 9, true, (colW[i] ?? 40) - PAD * 2);
      const align = k.align ?? 'left';
      const w = textWidth(label, 9, true);
      let tx = colX[i] + PAD;
      if (align === 'center') tx = colX[i] + ((colW[i] ?? 40) - w) / 2;
      else if (align === 'right') tx = colX[i] + (colW[i] ?? 40) - PAD - w;
      cur.textC(tx, y - ROW_H + 9, label, 9, true, 1, 1, 1);
    });
    y -= ROW_H;
  };

  drawHeader();

  const pageBreakIfNeeded = (need: number) => {
    if (y - need > MARGIN_BOTTOM + 18) return;
    newPage(drawHeader);
  };

  let dataIndex = 0;
  for (const b of doc.baris) {
    pageBreakIfNeeded(ROW_H);
    if (b.sub) {
      // baris kelompok — selebar tabel, bold, latar lembut
      cur.rect(MARGIN_X, y - ROW_H + 4, contentW, ROW_H, SUB_BG);
      const label = clip(String(b.sel[0] ?? ''), 9.5, true, contentW - PAD * 2);
      cur.textC(MARGIN_X + PAD, y - ROW_H + 9, label, 9.5, true, HEADER_BG[0], HEADER_BG[1], HEADER_BG[2]);
      cur.line(MARGIN_X, y - ROW_H + 4, PAGE_W - MARGIN_X, y - ROW_H + 4, ROW_LINE, 0.5);
      y -= ROW_H;
      continue;
    }
    // v4.1: baris data — sel teks panjang BERBALUT ke baris tambahan
    // (pemenggalan "…" satu baris lama diganti); tinggi baris
    // mengikuti sel dengan baris terbanyak di baris tabel ini.
    dataIndex += 1;
    const size = 9;
    const bg = b.bold ? BOLD_BG : dataIndex % 2 === 1 ? ZEBRA : WHITE;
    const selLines: string[][] = b.sel.map((v, _i) => {
      const teks = typeof v === 'number' ? fmtNum(v) : String(v ?? '');
      const maxW = (colW[_i] ?? 40) - PAD * 2;
      // bungkus per baris (hormati \n) lalu potong token terlalu panjang
      return wrapText(teks, size, !!b.bold, maxW).map((ln) => clip(ln, size, !!b.bold, maxW));
    });
    const nLines = Math.max(1, ...selLines.map((l) => l.length));
    const rowH = nLines > 1 ? ROW_H + (nLines - 1) * LH_ROW : ROW_H;
    pageBreakIfNeeded(rowH);
    cur.rect(MARGIN_X, y - rowH + 4, contentW, rowH, bg);
    selLines.forEach((lines, i) => {
      const k = doc.kolom[i];
      const align = k?.align ?? (typeof b.sel[i] === 'number' ? 'right' : 'left');
      // kolom Status → warna otomatis (hijau Tuntas / merah Belum), tebal
      const isStatus =
        i === statusColIdx && typeof b.sel[i] === 'string' && String(b.sel[i]).trim() !== '';
      const warna = b.bold ? INK : typeof b.sel[i] === 'number' ? INK : 0.2;
      lines.forEach((ln, j) => {
        const w = textWidth(ln, size, !!b.bold);
        let tx = colX[i] + PAD;
        if (align === 'center') tx = colX[i] + ((colW[i] ?? 40) - w) / 2;
        else if (align === 'right') tx = colX[i] + (colW[i] ?? 40) - PAD - w;
        // baris pertama di atas, baris lanjutan turun LH_ROW (bawah jangkar)
        const ty = y - rowH + 9 + (nLines - 1 - j) * LH_ROW;
        if (isStatus) {
          const c = warnaStatus(String(b.sel[i]));
          cur.textC(tx, ty, ln, size, true, c[0], c[1], c[2]);
        } else {
          cur.textC(tx, ty, ln, size, !!b.bold, warna, warna, warna);
        }
      });
    });
    cur.line(MARGIN_X, y - rowH + 4, PAGE_W - MARGIN_X, y - rowH + 4, ROW_LINE, 0.5);
    y -= rowH;
  }

  // ---- penjelasan naratif (v3.11 → v3.16: seksi bernomor — di bawah tabel) ----
  const pj = doc.penjelasan;
  if (pj && (pj.seksi?.length || pj.paragraf?.length)) {
    y -= 14;
    pageBreakPolos(34);
    const judulP = pj.judul ?? 'Penjelasan Hasil Analisa';
    cur.textC(MARGIN_X, y, judulP, 10.5, true, HEADER_BG[0], HEADER_BG[1], HEADER_BG[2]);
    y -= 15;
    const INK_SOFT: [number, number, number] = [0.28, 0.33, 0.4];
    /** paragraf menjorok 14pt di bawah judul seksi — rapi & mudah dibaca */
    const tulisParagraf = (teks: string, menjorok: boolean) => {
      const x = menjorok ? MARGIN_X + 14 : MARGIN_X;
      const lines = wrapText(teks, 9.3, false, contentW - (menjorok ? 14 : 0));
      for (const ln of lines) {
        pageBreakPolos(13);
        cur.textC(x, y, ln, 9.3, false, INK_SOFT[0], INK_SOFT[1], INK_SOFT[2]);
        y -= 12;
      }
      y -= 3.5; // jeda antarparagraf
    };
    if (pj.seksi?.length) {
      // v3.16: tiap seksi diberi judul bernomor "1. …" — susunan
      // SERAGAM dengan ekspor Excel & kartu penjelasan di web
      pj.seksi.forEach((s, i) => {
        pageBreakPolos(26);
        cur.textC(MARGIN_X, y, `${i + 1}. ${s.judul}`, 9.8, true, HEADER_BG[0], HEADER_BG[1], HEADER_BG[2]);
        y -= 13.5;
        for (const p of s.paragraf) tulisParagraf(p, true);
        y -= 1.5; // jeda antarseksi
      });
    } else {
      for (const p of pj.paragraf ?? []) tulisParagraf(p, false);
    }
  }

  // ---- catatan ----
  if (doc.catatan) {
    y -= 10;
    const lines = wrapText(doc.catatan, 8.5, false, contentW);
    // v3.16: catatan mengalir penuh dengan pemenggalan halaman polos —
    // tidak lagi dipotong 4 baris (tanda "…" v3.14.1 tak diperlukan)
    for (const ln of lines) {
      pageBreakPolos(12);
      cur.textC(MARGIN_X, y, ln, 8.5, false, LIGHT, LIGHT, LIGHT);
      y -= 11.5;
    }
  }

  // ---- nomor halaman ----
  pages.forEach((p, idx) => {
    const teks = `Halaman ${idx + 1} dari ${pages.length}`;
    const w = textWidth(teks, 8, false);
    p.content.textC(MARGIN_X + (contentW - w) / 2, MARGIN_BOTTOM - 26, teks, 8, false, LIGHT, LIGHT, LIGHT);
  });

  // ---------- susun objek PDF ----------
  // 1 Catalog · 2 Pages · 3..(2+2N) Page & Content (per halaman)
  // lalu Fonts (F1 Helvetica, F2 Helvetica-Bold, F3 Oblique)

  const objects: { id: number; body: Uint8Array }[] = [];
  const enc = new TextEncoder();
  const push = (id: number, body: string | Uint8Array) => objects.push({ id, body: typeof body === 'string' ? enc.encode(body) : body });

  const pageIds = pages.map((_, i) => 3 + i * 2);
  const kids = pageIds.map((id) => `${id} 0 R`).join(' ');

  const fontRegular = 3 + pages.length * 2;
  const fontBold = fontRegular + 1;
  const fontItalic = fontRegular + 2;

  push(1, `<< /Type /Catalog /Pages 2 0 R >>`);
  push(2, `<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>`);

  pages.forEach((p, i) => {
    const pageId = 3 + i * 2;
    const contentId = pageId + 1;
    push(
      pageId,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 ${fontRegular} 0 R /F2 ${fontBold} 0 R /F3 ${fontItalic} 0 R >> >> /Contents ${contentId} 0 R >>`,
    );
    const bytes = p.content.toBytes();
    const head = enc.encode(`<< /Length ${bytes.length} >>\nstream\n`);
    const tail = enc.encode('\nendstream');
    const body = new Uint8Array(head.length + bytes.length + tail.length);
    body.set(head, 0);
    body.set(bytes, head.length);
    body.set(tail, head.length + bytes.length);
    push(contentId, body);
  });

  push(fontRegular, `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>`);
  push(fontBold, `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>`);
  push(fontItalic, `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>`);

  objects.sort((a, b) => a.id - b.id);

  // ---------- tulis berkas (header + objek + xref + trailer) ----------
  const chunks: Uint8Array[] = [];
  let offset = 0;
  const cat = (b: Uint8Array) => {
    chunks.push(b);
    offset += b.length;
  };
  const offsets = new Map<number, number>();

  cat(enc.encode('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'));
  for (const o of objects) {
    offsets.set(o.id, offset);
    cat(enc.encode(`${o.id} 0 obj\n`));
    cat(o.body);
    cat(enc.encode('\nendobj\n'));
  }

  const maxId = objects[objects.length - 1].id;
  const xrefStart = offset;
  let xref = `xref\n0 ${maxId + 1}\n0000000000 65535 f \n`;
  for (let id = 1; id <= maxId; id++) {
    const off = offsets.get(id);
    xref += off === undefined ? '0000000000 65535 f \n' : `${String(off).padStart(10, '0')} 00000 n \n`;
  }
  cat(enc.encode(xref));
  cat(enc.encode(`trailer\n<< /Size ${maxId + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`));

  const total = chunks.reduce((n, c) => n + c.length, 0);
  const out = new Uint8Array(total);
  let p = 0;
  for (const c of chunks) {
    out.set(c, p);
    p += c.length;
  }
  return out;
}

/** sanitasi nama berkas — v4: slug padat bersama (lihat export/naming.ts) */
function safeFileName(s: string): string {
  return slugFile(s);
}

/**
 * Bangun byte PDF dari dokumen TANPA mengunduh (v4.1) — dipakai
 * dialog pratinjau: byte yang sama ditampilkan di iframe lalu
 * diunduh/dicetak lewat tombol di dialog.
 */
export { buildPdf };

/**
 * Unduh byte PDF yang SUDAH dibangun (v4.1) — pasangan buildPdf.
 * Digunakan tombol "Unduh PDF" di dialog pratinjau.
 */
export function unduhPdfBytes(bytes: Uint8Array, namaFile: string): void {
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeFileName(namaFile)}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/** Bangun .pdf dari dokumen rekap lalu UNDUH otomatis di browser. */
export function exportPdf(doc: PdfDoc): void {
  unduhPdfBytes(buildPdf(doc), doc.namaFile);
}
