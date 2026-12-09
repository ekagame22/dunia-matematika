// ============================================================
// DUNIA MATEMATIKA — Encoder QR Code MURNI TypeScript (tanpa
// dependensi). Dipakai dialog "Bagikan": tautan latihan/ulangan
// dirender jadi QR — siswa memindai lewat kamera HP untuk membuka
// latihan tanpa menyalin tautan.
//
// Cakupan: MODE BYTE (UTF-8) · koreksi error LEVEL M (kompromi
// ukuran/keandalan yang baik) · versi 1–10 (muat ±212 karakter —
// cukup untuk tautan apa pun dari web ini). Pemilihan maskai
// otomatis lewat skor penalti (aturan 1–4 ISO/IEC 18004).
//
// Struktur mengikuti spesifikasi QR: pola finder + separator,
// timing, alignment (posisi per versi), modul gelap wajib,
// informasi format (BCH 15-bit, dua salinan), informasi versi
// (BCH 18-bit, v>=7), penempatan data zig-zag, Reed-Solomon
// GF(256) atas blok terstruktur + interleaving.
// ============================================================

/** hasil encoder — `dark` baris-per-baris (1 = modul gelap) */
export interface QrCode {
  size: number;
  dark: Uint8Array;
}

// ---------------- tabel versi (ECC level M) ----------------
// total = jumlah codeword total; ecc = codeword koreksi per blok;
// blocks = [blok-grup-1 (pendek), blok-grup-2 (panjang +1)]
const VER: { total: number; ecc: number; blocks: [number, number] }[] = [
  { total: 26, ecc: 10, blocks: [1, 0] }, // v1
  { total: 44, ecc: 16, blocks: [1, 0] }, // v2
  { total: 70, ecc: 26, blocks: [1, 0] }, // v3
  { total: 100, ecc: 18, blocks: [2, 0] }, // v4
  { total: 134, ecc: 24, blocks: [2, 0] }, // v5
  { total: 172, ecc: 16, blocks: [4, 0] }, // v6
  { total: 196, ecc: 18, blocks: [4, 0] }, // v7
  { total: 242, ecc: 22, blocks: [2, 2] }, // v8
  { total: 292, ecc: 22, blocks: [3, 2] }, // v9
  { total: 346, ecc: 26, blocks: [4, 1] }, // v10
];

/** posisi pusat pola alignment per versi (v1: tanpa pola) */
const ALIGN: number[][] = [
  [], // v1
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50],
];

/** kapasitas data (codeword) tiap versi — level M */
function dataCodewords(v: number): number {
  const t = VER[v - 1];
  return t.total - t.ecc * (t.blocks[0] + t.blocks[1]);
}

/** bit jumlah karakter mode byte: v1–9 = 8 bit, v>=10 = 16 bit */
function charCountBits(v: number): number {
  return v <= 9 ? 8 : 16;
}

// ---------------- aritmetika GF(256) (polinomial 0x11D) ----------------

function gfMul(x: number, y: number): number {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ (z >>> 7) * 0x11d; // geser + reduksi modulo 0x11D
    z &= 0xff;
    z ^= ((y >>> i) & 1) * x;
  }
  return z & 0xff;
}

/** polinomial generator Reed-Solomon berderajat `degree` */
function rsDivisor(degree: number): Uint8Array {
  const result = new Uint8Array(degree);
  result[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++) {
      result[j] = gfMul(result[j], root);
      if (j + 1 < degree) result[j] ^= result[j + 1];
    }
    root = gfMul(root, 0x02);
  }
  return result;
}

/** sisa pembagian polinomial data oleh divisor (= codeword koreksi) */
function rsRemainder(data: Uint8Array, divisor: Uint8Array): Uint8Array {
  const result = new Uint8Array(divisor.length);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ result[0];
    result.copyWithin(0, 1);
    result[result.length - 1] = 0;
    for (let j = 0; j < divisor.length; j++) result[j] ^= gfMul(divisor[j], factor);
  }
  return result;
}

// ---------------- bit stream ----------------

class BitBuffer {
  private bits: number[] = [];
  append(value: number, len: number): void {
    for (let i = len - 1; i >= 0; i--) this.bits.push((value >>> i) & 1);
  }
  get length(): number {
    return this.bits.length;
  }
  toBytes(targetLen: number): Uint8Array {
    // pad ke kelipatan 8 dengan 0, lalu pad byte 0xEC/0x11 sampai targetLen
    while (this.bits.length % 8 !== 0) this.bits.push(0);
    const n = this.bits.length / 8;
    const bytes = new Uint8Array(targetLen);
    for (let i = 0; i < n; i++) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | (this.bits[i * 8 + j] ?? 0);
      bytes[i] = b;
    }
    // terminator sudah ditambahkan pemanggil — sisanya pola pad
    // ALTERNATING dimulai 0xEC di BYTE PAD PERTAMA (indeks n),
    // bukan parity indeks mutlak.
    for (let i = n; i < targetLen; i++) bytes[i] = (i - n) % 2 === 0 ? 0xec : 0x11;
    return bytes;
  }
}

// ---------------- encoder utama ----------------

function encodeToVersion(text: string, v: number): Uint8Array | null {
  const bytes = new TextEncoder().encode(text);
  const cap = dataCodewords(v);
  // kapasitas byte: floor((cap*8 − 4 bit mode − bit jumlah) / 8)
  const byteCap = Math.floor((cap * 8 - 4 - charCountBits(v)) / 8);
  if (bytes.length > byteCap) return null;

  const bb = new BitBuffer();
  bb.append(0b0100, 4); // mode byte
  bb.append(bytes.length, charCountBits(v));
  for (const b of bytes) bb.append(b, 8);
  // terminator ≤ 4 bit nol
  const dataBits = 4 + charCountBits(v) + bytes.length * 8;
  const totalBits = cap * 8;
  const terminator = Math.min(4, totalBits - dataBits);
  if (terminator > 0) bb.append(0, terminator);
  return bb.toBytes(cap);
}

/** selisih BER format info terhadap bit BCH15 (generator 0x537) */
function formatBits(mask: number): number {
  const data = (0b00 << 3) | mask; // level M = 00
  let rem = data;
  for (let i = 0; i < 10; i++) rem = ((rem << 1) ^ (rem >>> 9 === 1 ? 0x537 : 0)) & 0x7ff;
  return ((data << 10) | (rem & 0x3ff)) ^ 0x5412;
}

/** info versi BCH18 (generator 0x1F25) — v>=7 */
function versionBits(v: number): number {
  let rem = v;
  for (let i = 0; i < 12; i++) rem = ((rem << 1) ^ (rem >>> 11 === 1 ? 0x1f25 : 0)) & 0x3fffff;
  return ((v << 12) | (rem & 0xfff)) & 0x3ffff;
}

function getBit(x: number, i: number): number {
  return (x >>> i) & 1;
}

// ---------------- bangun matriks ----------------

class Matrix {
  size: number;
  dark: Uint8Array;
  isFunction: Uint8Array;

  constructor(size: number) {
    this.size = size;
    this.dark = new Uint8Array(size * size);
    this.isFunction = new Uint8Array(size * size);
  }
  set(x: number, y: number, isDark: number | boolean): void {
    if (x < 0 || y < 0 || x >= this.size || y >= this.size) return;
    this.dark[y * this.size + x] = isDark ? 1 : 0;
    this.isFunction[y * this.size + x] = 1;
  }
  /** tulis modul DATA — JANGAN menandai sebagai fungsi (maskai
   *  tetap harus bisa membaliknya; inilah bug yang membuat data
   *  tidak termaskai & QR tak terbaca) */
  setData(x: number, y: number, v: number): void {
    if (x < 0 || y < 0 || x >= this.size || y >= this.size) return;
    this.dark[y * this.size + x] = v ? 1 : 0;
  }
  get(x: number, y: number): number {
    return this.dark[y * this.size + x];
  }
  isFunc(x: number, y: number): number {
    return this.isFunction[y * this.size + x];
  }
  /** xor modul data dengan 1 (maskai) */
  xor(x: number, y: number): void {
    this.dark[y * this.size + x] ^= 1;
  }
}

function drawFunctionPatterns(m: Matrix, v: number, mask: number): void {
  const size = m.size;
  // timing (baris & kolom 6)
  for (let i = 0; i < size; i++) {
    m.set(6, i, i % 2 === 0 ? 1 : 0);
    m.set(i, 6, i % 2 === 0 ? 1 : 0);
  }
  // finder + separator (area 9×9, pusat di sudut)
  const finder = (cx: number, cy: number) => {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const dist = Math.max(Math.abs(dx), Math.abs(dy));
        m.set(cx + dx, cy + dy, dist !== 2 && dist !== 4 ? 1 : 0);
      }
    }
  };
  finder(3, 3);
  finder(size - 4, 3);
  finder(3, size - 4);
  // alignment
  const pos = ALIGN[v - 1];
  const n = pos.length;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0)) continue;
      const cx = pos[i];
      const cy = pos[j];
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          m.set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1 ? 1 : 0);
        }
      }
    }
  }
  // format info (dua salinan) + modul gelap wajib
  const bits = formatBits(mask);
  for (let i = 0; i <= 5; i++) m.set(8, i, getBit(bits, i));
  m.set(8, 7, getBit(bits, 6));
  m.set(8, 8, getBit(bits, 7));
  m.set(7, 8, getBit(bits, 8));
  for (let i = 9; i < 15; i++) m.set(14 - i, 8, getBit(bits, i));
  for (let i = 0; i < 8; i++) m.set(size - 1 - i, 8, getBit(bits, i));
  for (let i = 8; i < 15; i++) m.set(8, size - 15 + i, getBit(bits, i));
  m.set(8, size - 8, 1); // modul gelap wajib: (x=8, y=size−8)
  // info versi (v>=7)
  if (v >= 7) {
    const vb = versionBits(v);
    for (let i = 0; i < 18; i++) {
      const bit = getBit(vb, i);
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      m.set(a, b, bit);
      m.set(b, a, bit);
    }
  }
}

function drawCodewords(m: Matrix, data: Uint8Array): void {
  const size = m.size;
  let i = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const upward = ((right + 1) & 2) === 0;
        const y = upward ? size - 1 - vert : vert;
        if (!m.isFunc(x, y) && i < data.length * 8) {
          // PENTING: pakai setData (bukan set) supaya modul data TIDAK
          // ikut ditandai sebagai fungsi — maskai harus tetap bisa
          // membalik modul ini.
          m.setData(x, y, getBit(data[i >>> 3], 7 - (i & 7)));
          i++;
        }
      }
    }
  }
}

function applyMask(m: Matrix, mask: number): void {
  const size = m.size;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (m.isFunc(x, y)) continue;
      let invert = false;
      switch (mask) {
        case 0: invert = (x + y) % 2 === 0; break;
        case 1: invert = y % 2 === 0; break;
        case 2: invert = x % 3 === 0; break;
        case 3: invert = (x + y) % 3 === 0; break;
        case 4: invert = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; break;
        case 5: invert = (x * y) % 2 + (x * y) % 3 === 0; break;
        case 6: invert = ((x * y) % 2 + (x * y) % 3) % 2 === 0; break;
        case 7: invert = (((x + y) % 2) + (x * y) % 3) % 2 === 0; break;
      }
      if (invert) m.xor(x, y);
    }
  }
}

// ---------------- skor penalti maskai (aturan ISO) ----------------

const P1 = 3,
  P2 = 3,
  P3 = 40,
  P4 = 10;

function penalty(m: Matrix): number {
  const size = m.size;
  let result = 0;

  const addHistory = (run: number, hist: number[]) => {
    if (hist[0] === 0) {
      hist[0] = run;
    } else {
      // geser riwayat ke KANAN (jatuhkan terlama di ujung)
      hist.copyWithin(1, 0, hist.length - 1);
      hist[0] = run;
    }
  };
  const countPatterns = (hist: number[]) => {
    const n = hist[1];
    const core = n > 0 && hist[2] === n && hist[3] === n * 3 && hist[4] === n && hist[5] === n;
    return (
      (core && hist[0] >= n * 4 && hist[6] >= n ? 1 : 0) + (core && hist[6] >= n * 4 && hist[0] >= n ? 1 : 0)
    );
  };
  const terminateAndCount = (runColor: number, runLen: number, hist: number[]) => {
    if (runColor) {
      addHistory(runLen, hist);
      runLen = 0;
    }
    runLen += size;
    addHistory(runLen, hist);
    return countPatterns(hist);
  };

  // aturan 1+2: baris
  for (let y = 0; y < size; y++) {
    let runColor = 0;
    let runLen = 0;
    const hist = new Array(7).fill(0);
    for (let x = 0; x < size; x++) {
      const c = m.get(x, y);
      if (c === runColor) {
        runLen++;
        if (runLen === 5) result += P1;
        else if (runLen > 5) result++;
      } else {
        addHistory(runLen, hist);
        if (runColor === 0) result += countPatterns(hist) * P2;
        runColor = c;
        runLen = 1;
      }
    }
    result += terminateAndCount(runColor, runLen, hist) * P2;
  }
  // aturan 1+2: kolom
  for (let x = 0; x < size; x++) {
    let runColor = 0;
    let runLen = 0;
    const hist = new Array(7).fill(0);
    for (let y = 0; y < size; y++) {
      const c = m.get(x, y);
      if (c === runColor) {
        runLen++;
        if (runLen === 5) result += P1;
        else if (runLen > 5) result++;
      } else {
        addHistory(runLen, hist);
        if (runColor === 0) result += countPatterns(hist) * P2;
        runColor = c;
        runLen = 1;
      }
    }
    result += terminateAndCount(runColor, runLen, hist) * P2;
  }
  // aturan 3: blok 2×2
  for (let y = 0; y < size - 1; y++) {
    for (let x = 0; x < size - 1; x++) {
      const c = m.get(x, y);
      if (c === m.get(x + 1, y) && c === m.get(x, y + 1) && c === m.get(x + 1, y + 1)) result += P3;
    }
  }
  // aturan 4: keseimbangan gelap-terang
  let dark = 0;
  for (let i = 0; i < m.dark.length; i++) dark += m.dark[i];
  const total = size * size;
  const k = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1;
  result += k * P4;
  return result;
}

// ---------------- API publik ----------------

/**
 * Enkode teks menjadi QR (mode byte UTF-8, level M, v1–10).
 * Mengembalikan null bila teks terlalu panjang (±213 karakter).
 * `paksaMask` (0–7) memakai maskai tertentu — dipakai pengujian
 * untuk pembanding apple-to-apple dengan pustaka referensi.
 */
/** pilih versi terkecil yang muat — null bila > v10 */
function pilihVersi(text: string): number | null {
  for (let v = 1; v <= 10; v++) {
    if (encodeToVersion(text, v)) return v;
  }
  return null;
}

/** susun codeword final (data + Reed-Solomon, ter-interleave) — untuk uji */
function debugCodewords(text: string): { version: number; finalData: number[] } | null {
  const version = pilihVersi(text);
  if (version === null) return null;
  const codewords = encodeToVersion(text, version);
  if (!codewords) return null;
  const t = VER[version - 1];
  const blocks: { data: Uint8Array; ecc: Uint8Array }[] = [];
  let off = 0;
  const totalBlocks = t.blocks[0] + t.blocks[1];
  const dataTotal = t.total - t.ecc * totalBlocks;
  const baseLen = Math.floor(dataTotal / totalBlocks);
  const extra = dataTotal - baseLen * totalBlocks;
  for (let b = 0; b < totalBlocks; b++) {
    const len = b >= totalBlocks - extra ? baseLen + 1 : baseLen;
    const data = codewords.slice(off, off + len);
    off += len;
    blocks.push({ data, ecc: rsRemainder(data, rsDivisor(t.ecc)) });
  }
  const out: number[] = [];
  const maxData = baseLen + 1;
  for (let i = 0; i < maxData; i++) {
    for (const blk of blocks) if (i < blk.data.length) out.push(blk.data[i]);
  }
  for (let i = 0; i < t.ecc; i++) {
    for (const blk of blocks) out.push(blk.ecc[i]);
  }
  return { version, finalData: out };
}

export function encodeQr(text: string, opts: { paksaMask?: number } = {}): QrCode | null {
  // pilih versi terkecil yang muat
  const dbg = debugCodewords(text);
  if (!dbg) return null;
  const { version, finalData: finalList } = dbg;
  const finalData = new Uint8Array(finalList);

  // ---- pilih maskai terbaik ----
  const size = version * 4 + 17;
  const matriksDariMask = (mask: number): Matrix => {
    const m = new Matrix(size);
    drawFunctionPatterns(m, version, mask);
    drawCodewords(m, finalData);
    applyMask(m, mask);
    return m;
  };
  let best: Matrix | null = null;
  let bestScore = Infinity;
  const daftarMask = opts.paksaMask !== undefined ? [opts.paksaMask] : [0, 1, 2, 3, 4, 5, 6, 7];
  for (const mask of daftarMask) {
    const m = matriksDariMask(mask);
    const score = penalty(m);
    if (score < bestScore) {
      best = m;
      bestScore = score;
    }
  }
  if (!best) return null;
  return { size, dark: best.dark };
}

/** urutan kunjungan modul data (untuk uji penempatan zig-zag) */

// ---------------- render ke canvas ----------------

/** gambar QR ke elemen canvas — margin 4 modul (quiet zone) wajib */
export function drawQrToCanvas(
  canvas: HTMLCanvasElement,
  qr: QrCode,
  opts: { scale?: number; darkColor?: string; lightColor?: string } = {},
): void {
  const scale = opts.scale ?? 8;
  const margin = 4; // quiet zone standar
  const dim = (qr.size + margin * 2) * scale;
  canvas.width = dim;
  canvas.height = dim;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = opts.lightColor ?? '#ffffff';
  ctx.fillRect(0, 0, dim, dim);
  ctx.fillStyle = opts.darkColor ?? '#0f172a';
  for (let y = 0; y < qr.size; y++) {
    for (let x = 0; x < qr.size; x++) {
      if (qr.dark[y * qr.size + x]) {
        ctx.fillRect((x + margin) * scale, (y + margin) * scale, scale, scale);
      }
    }
  }
}
