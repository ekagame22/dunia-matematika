// ============================================================
// DUNIA MATEMATIKA — Pembaca berkas .xlsx / .csv (TANPA dependensi)
// Untuk fitur "Analisa Butir": guru mengunduh template Excel,
// mengisinya di Excel / Google Sheets / LibreOffice, lalu
// mengunggahnya kembali untuk dianalisa.
//
// .xlsx adalah paket ZIP berisi XML. Pembaca ini:
//   1. memindai End-of-Central-Directory → baca daftar berkas;
//   2. mengurai xl/workbook.xml (nama sheet + rId) dan rels-nya
//      untuk menemukan berkas worksheet tiap sheet;
//   3. membongkar ZIP: metode 0 (STORE) langsung, metode 8
//      (DEFLATE — dipakai Excel/Sheets saat menyimpan) memakai
//      DecompressionStream('deflate-raw') bawaan peramban modern
//      (Chrome 80+, Edge, Safari 16.4+, Firefox 113+);
//   4. mengurai sharedStrings.xml + tiap worksheet → baris×kolom.
// Sel kosong (tidak ditulis Excel) tetap mendapat slot null agar
// indeks kolom S1..Sn tidak bergeser.
// CSV juga didukung (pemisah , atau ;) — jaring cadangan untuk
// peramban lama. Semua fungsi murni & dapat diuji lewat skrip.
// ============================================================

/** satu sel hasil baca: string | number | null */
export type Sel = string | number | null;
export type Baris = Sel[];
/** peta nama sheet → barisnya */
export type Sheets = Map<string, Baris[]>;

// ---------------- ZIP ----------------

interface ZipEntry {
  name: string;
  method: number;
  /** offset data terkompresi di dalam berkas */
  offset: number;
  compressedSize: number;
}

function cariEocd(b: Uint8Array): number {
  // tanda EOCD: 50 4B 05 06 — cari dari belakang (komentar bisa ada)
  const mulai = Math.max(0, b.length - 66_000);
  for (let i = b.length - 22; i >= mulai; i--) {
    if (b[i] === 0x50 && b[i + 1] === 0x4b && b[i + 2] === 0x05 && b[i + 3] === 0x06) return i;
  }
  return -1;
}

function daftarZip(buf: ArrayBuffer): ZipEntry[] {
  const b = new Uint8Array(buf);
  const dv = new DataView(buf);
  const eocd = cariEocd(b);
  if (eocd < 0) throw new Error('Berkas bukan Excel (.xlsx) yang valid.');
  const jumlah = dv.getUint16(eocd + 10, true);
  let ptr = dv.getUint32(eocd + 16, true); // offset awal central directory
  const hasil: ZipEntry[] = [];
  const dec = new TextDecoder();
  for (let i = 0; i < jumlah; i++) {
    if (dv.getUint32(ptr, true) !== 0x02014b50) break; // tanda central header
    const method = dv.getUint16(ptr + 10, true);
    const compSize = dv.getUint32(ptr + 20, true);
    const nameLen = dv.getUint16(ptr + 28, true);
    const extraLen = dv.getUint16(ptr + 30, true);
    const commentLen = dv.getUint16(ptr + 32, true);
    const localOffset = dv.getUint32(ptr + 42, true);
    const name = dec.decode(b.subarray(ptr + 46, ptr + 46 + nameLen));
    hasil.push({ name, method, offset: localOffset, compressedSize: compSize });
    ptr += 46 + nameLen + extraLen + commentLen;
  }
  if (!hasil.length) throw new Error('Berkas Excel kosong / rusak.');
  return hasil;
}

async function dataZip(buf: ArrayBuffer, e: ZipEntry): Promise<Uint8Array> {
  const dv = new DataView(buf);
  const b = new Uint8Array(buf);
  if (dv.getUint32(e.offset, true) !== 0x04034b50) throw new Error('Berkas Excel rusak (header ZIP).');
  const nameLen = dv.getUint16(e.offset + 26, true);
  const extraLen = dv.getUint16(e.offset + 28, true);
  const mulai = e.offset + 30 + nameLen + extraLen;
  const data = b.subarray(mulai, mulai + e.compressedSize);
  if (e.method === 0) return data; // STORE
  if (e.method === 8) {
    // DEFLATE — dekompresi bawaan peramban
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('Peramban ini belum mendukung pembacaan .xlsx. Gunakan Chrome/Edge/Safari versi baru, atau unggah berkas CSV.');
    }
    const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    const out = await new Response(stream).arrayBuffer();
    return new Uint8Array(out);
  }
  throw new Error('Metode kompresi ZIP tidak didukung (bisa Excel?).');
}

// ---------------- XML kecil ----------------

function xmlUnescape(s: string): string {
  return s
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

/** indeks kolom dari referensi sel ("C7" → 2) */
function kolomIdx(ref: string): number {
  let huruf = '';
  for (const ch of ref) {
    if (ch >= 'A' && ch <= 'Z') huruf += ch;
    else break;
  }
  let idx = 0;
  for (const ch of huruf) idx = idx * 26 + (ch.charCodeAt(0) - 64);
  return idx - 1;
}

/** baca angka baris dari ref ("C7" → 7); 0 bila tak ada
 *  (v3.15.0: kini benar-benar dipakai — lihat bacaWorksheet; dulu
 *  fungsi ini mati & baris dihitung posisional sehingga pesan galat
 *  bisa menunjuk baris Excel yang salah) */
function barisIdx(ref: string): number {
  const m = ref.match(/\d+/);
  return m ? Number(m[0]) : 0;
}

// ---------------- pemuatan sheet ----------------

async function ambilText(buf: ArrayBuffer, entries: ZipEntry[], nama: string): Promise<string | null> {
  const e = entries.find((x) => x.name === nama);
  if (!e) return null;
  const data = await dataZip(buf, e);
  return new TextDecoder().decode(data);
}

/** daftar shared strings (si → teks gabungan <t>) */
function bacaSharedStrings(xml: string | null): string[] {
  if (!xml) return [];
  const hasil: string[] = [];
  const reSi = /<si(?:\s[^>]*)?>([\s\S]*?)<\/si>|<si(?:\s[^>]*)?\/>/g;
  let m: RegExpExecArray | null;
  while ((m = reSi.exec(xml)) !== null) {
    const isi = m[1] ?? '';
    const reT = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g;
    let t: RegExpExecArray | null;
    let gabung = '';
    while ((t = reT.exec(isi)) !== null) gabung += xmlUnescape(t[1]);
    hasil.push(gabung);
  }
  return hasil;
}

/** satu worksheet XML → array baris (sel kosong = null).
 *  v3.15.0: nomor baris ASLI Excel diikuti lewat atribut r — baris yang
 *  dilewati penulis file diisi baris kosong pengganti, sehingga indeks
 *  array = nomor baris Excel (pesan galat template tak lagi meleset);
 *  jumlah baris dibatasi 5.000/sheet agar sheet 65 ribu baris tidak
 *  membekukan perangkat. */
const MAKS_BARIS = 5000;

function bacaWorksheet(xml: string, shared: string[]): Baris[] {
  const baris: Baris[] = [];
  const reRow = /<row(?:\s[^>]*?)?>([\s\S]*?)<\/row>|<row(?:\s[^>]*)?\/>/g;
  let rm: RegExpExecArray | null;
  while ((rm = reRow.exec(xml)) !== null) {
    const isi = rm[1] ?? '';
    const sel: Baris = [];
    const reC = /<c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
    let cm: RegExpExecArray | null;
    while ((cm = reC.exec(isi)) !== null) {
      const attr = cm[1] ?? '';
      const dalam = cm[2] ?? '';
      const refM = attr.match(/r="([A-Z]+\d+)"/);
      if (!refM) continue; // sel tanpa alamat — abaikan
      const kol = kolomIdx(refM[1]);
      const tipe = attr.match(/t="([^"]+)"/)?.[1] ?? null;
      let nilai: Sel = null;
      if (tipe === 'inlineStr') {
        const reT = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g;
        let gabung = '';
        let t: RegExpExecArray | null;
        while ((t = reT.exec(dalam)) !== null) gabung += xmlUnescape(t[1]);
        nilai = gabung;
      } else {
        const v = dalam.match(/<v(?:\s[^>]*)?>([\s\S]*?)<\/v>/)?.[1] ?? null;
        if (v !== null) {
          if (tipe === 's') {
            const idx = Number(v);
            nilai = shared[idx] ?? '';
          } else if (tipe === 'str' || tipe === 'b' || tipe === 'e') {
            nilai = xmlUnescape(v);
          } else {
            // tipe 'n' / tanpa tipe = angka
            const num = Number(v.replace(',', '.'));
            nilai = Number.isFinite(num) && v.trim() !== '' ? num : xmlUnescape(v);
          }
        }
      }
      // jaga kolom tetap sejajar walau sel berloncatan (A5, C5, F5…)
      while (sel.length < kol) sel.push(null);
      sel[kol] = nilai;
    }
    // isi slot null di antara sel terisi supaya kolom tidak bergeser
    const pad = (sel as (Sel | undefined)[]).map((v) => (v === undefined ? null : v));
    // v3.15.0: baris kosong yang tidak ditulis penulis file → slot kosong,
    // supaya pesan "Sheet X baris N" menunjuk baris Excel yang benar
    const nomor = barisIdx(rm[0].match(/\br="(\d+)"/)?.[1] ?? '') || baris.length + 1;
    while (baris.length < nomor - 1 && baris.length < MAKS_BARIS) baris.push([]);
    if (baris.length >= MAKS_BARIS) break;
    baris.push(pad);
  }
  return baris;
}

/**
 * Baca berkas .xlsx → peta nama sheet → baris.
 * Hanya sheet "biasa" yang dibaca (nama + sel — cukup untuk template).
 */
export async function bacaXlsx(file: File | ArrayBuffer): Promise<Sheets> {
  const buf = file instanceof ArrayBuffer ? file : await file.arrayBuffer();
  const entries = daftarZip(buf);

  const workbook = await ambilText(buf, entries, 'xl/workbook.xml');
  if (!workbook) throw new Error('Struktur berkas Excel tidak dikenali.');
  const rels = (await ambilText(buf, entries, 'xl/_rels/workbook.xml.rels')) ?? '';

  // rId → target (mis. "worksheets/sheet2.xml")
  const targetRid = new Map<string, string>();
  const reRel = /<Relationship\b[^>]*>/g;
  let m: RegExpExecArray | null;
  while ((m = reRel.exec(rels)) !== null) {
    const id = m[0].match(/Id="([^"]+)"/)?.[1];
    const target = m[0].match(/Target="([^"]+)"/)?.[1];
    if (id && target) targetRid.set(id, target.replace(/^\//, ''));
  }

  const shared = bacaSharedStrings(await ambilText(buf, entries, 'xl/sharedStrings.xml'));
  const hasil: Sheets = new Map();

  const reSheet = /<sheet\b[^>]*?\/?>(?:<\/sheet>)?/g;
  while ((m = reSheet.exec(workbook)) !== null) {
    const tag = m[0];
    const nama = xmlUnescape(tag.match(/name="([^"]+)"/)?.[1] ?? `Sheet${hasil.size + 1}`);
    const rid = tag.match(/r:id="([^"]+)"/)?.[1] ?? '';
    let target = targetRid.get(rid) ?? '';
    if (!target) continue;
    if (!target.startsWith('xl/')) target = `xl/${target}`;
    const xml = await ambilText(buf, entries, target);
    if (xml) hasil.set(nama, bacaWorksheet(xml, shared));
  }
  if (!hasil.size) throw new Error('Tidak ada sheet yang terbaca dari berkas Excel.');
  return hasil;
}

// ---------------- CSV ----------------

/** parse satu baris CSV (dukung tanda kutip ganda & koma/titik-koma) */
function parseCsvBaris(s: string): string[] {
  const hasil: string[] = [];
  let cur = '';
  let kutip = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (kutip) {
      if (c === '"') {
        if (s[i + 1] === '"') { cur += '"'; i++; }
        else kutip = false;
      } else cur += c;
    } else if (c === '"') kutip = true;
    else if (c === ',' || c === ';') { hasil.push(cur); cur = ''; }
    else cur += c;
  }
  hasil.push(cur);
  return hasil;
}

/** Baca CSV → satu sheet bernama 'CSV' (baris pertama = header) */
export async function bacaCsv(file: File): Promise<Sheets> {
  const teks = await file.text();
  const baris = teks.split(/\r?\n/).filter((l) => l.trim() !== '');
  return new Map([['CSV', baris.map(parseCsvBaris)]]);
}

/** Deteksi & baca .xlsx / .csv sekaligus */
export async function bacaTabel(file: File): Promise<Sheets> {
  const nama = file.name.toLowerCase();
  if (nama.endsWith('.csv')) return bacaCsv(file);
  return bacaXlsx(file);
}
