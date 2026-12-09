// Redesign v6.0 — langkah 2: KODEMOD tipografi & warna di src/**/*.{ts,tsx}.
//
// Yang diubah (hanya di dalam string literal / templat yang berisi kelas
// Tailwind — teks biasa tidak tersentuh):
//   1. UKURAN: text-[Npx] pecahan & terlalu kecil → skala 12·13·14·15·16·18·20·24
//   2. BOBOT : font-black → extrabold (≥18px) / bold; font-bold pada teks
//              ≤14px → semibold (tingkat: label 600 · judul 700 · angka 800)
//   3. WARNA : aturan sadar-konteks dalam satu string (lihat blok "3. warna")
//              supaya pasangan teks/latar lulus WCAG AA 4,5:1 (3:1 teks besar)
//   4. RAPI  : kelas ganda/saling bertabrakan dibuang (yang terakhir menang)
//
// Pemakaian:
//   node scripts/redesign-v600/kodemod.mjs            → uji kering (ringkasan saja)
//   node scripts/redesign-v600/kodemod.mjs --tulis    → terapkan ke berkas
// Log lengkap lama→baru: /tmp/audit-v600/kodemod-log.txt
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(new URL('../../', import.meta.url).pathname);
const TULIS = process.argv.includes('--tulis');
const LOG = '/tmp/audit-v600/kodemod-log.txt';
const LANGKAH = { xs: 12, '13': 13, sm: 14, '15': 15, base: 16, lg: 18, xl: 20, '2xl': 24, '3xl': 30, '4xl': 36 };

const ukuranDari = (u) => {
  const m = /^text-\[(\d+(?:\.\d+)?)px\]$/.exec(u);
  if (m) return parseFloat(m[1]);
  const k = /^text-(xs|13|sm|15|base|lg|xl|2xl|3xl|4xl)$/.exec(u);
  return k ? LANGKAH[k[1]] : null;
};
/** ukuran px → nama langkah skala (null = biarkan, mis. judul hero ≥ 39px) */
const langkahDari = (px) => {
  if (px <= 12) return 'xs';
  if (px <= 13) return '13';
  if (px <= 14) return 'sm';
  if (px <= 15.5) return '15';
  if (px <= 16.5) return 'base';
  if (px <= 19) return 'lg';
  if (px <= 21) return 'xl';
  if (px <= 25) return '2xl';
  if (px <= 31) return '3xl';
  if (px <= 38) return '4xl';
  return null;
};
/** "sm:hover:text-[13px]" → ["sm:hover:", "text-[13px]"] */
const pecah = (t) => {
  const k = t.lastIndexOf(':');
  return k < 0 ? ['', t] : [t.slice(0, k + 1), t.slice(k + 1)];
};

const hitung = new Map();
const tambahHitung = (k) => hitung.set(k, (hitung.get(k) ?? 0) + 1);
const log = [];

function transform(isi, berkas) {
  const bagian = isi.split(/(\s+)/); // [token, pemisah, token, pemisah, …]
  const token = [];
  for (let i = 0; i < bagian.length; i += 2) if (bagian[i]) token.push({ tok: bagian[i], bi: i });
  if (!token.length) return isi;
  // harus terlihat seperti daftar kelas…
  const miripKelas = token.every(({ tok }) => /^[\w\[\]:#%().,/+*-]+$/.test(tok));
  if (!miripKelas) return isi;
  // …dan memuat sekurang-kurangnya satu utilitas yang diatur kodemod ini
  const kelasDikenal = /^(?:text-(?:\[[^\]]+\]|xs|13|sm|15|base|lg|xl|2xl|3xl|4xl)|font-(?:black|bold|extrabold|semibold|medium|normal)|(?:text|bg|border|ring|from|via|to)-(?:slate|emerald|amber|rose|sky|violet|teal)-\d{2,3})(?:\/\d+)?$/;
  if (!token.some(({ tok }) => kelasDikenal.test(pecah(tok)[1]))) return isi;

  let t = token.map((x) => x.tok);
  const awal = t.join(' ');

  // ---- 1. ukuran ----
  t = t.map((tok) => {
    const [pre, u] = pecah(tok);
    const m = /^text-\[(\d+(?:\.\d+)?)px\]$/.exec(u);
    if (!m) return tok;
    const langkah = langkahDari(parseFloat(m[1]));
    if (!langkah || langkah === `[${m[1]}px]`) return tok;
    tambahHitung(`ukuran ${m[1]}px → ${langkah}`);
    return `${pre}text-${langkah}`;
  });

  // ukuran dasar (tanpa varian) dari string ini — patokan bobot huruf
  let px = null;
  for (const tok of t) {
    const [pre, u] = pecah(tok);
    if (!pre) {
      const p = ukuranDari(u);
      if (p) px = p;
    }
  }

  // ---- 2. bobot ----
  t = t.map((tok) => {
    const [pre, u] = pecah(tok);
    if (u === 'font-black') {
      // ≥18px: 800 (angka/judul besar) · 15–17px: 700 · ≤14px: 600 (label/isi)
      const jadi = px === null ? 'font-bold' : px >= 18 ? 'font-extrabold' : px > 14 ? 'font-bold' : 'font-semibold';
      tambahHitung(`bobot font-black → ${jadi.slice(5)}`);
      return pre + jadi;
    }
    if (u === 'font-bold' && px !== null && px <= 14) {
      tambahHitung('bobot font-bold → semibold (teks ≤14px)');
      return pre + 'font-semibold';
    }
    return tok;
  });

  // ---- 3. warna (sadar konteks dalam string yang sama) ----
  const punya = (re) => t.some((tok) => re.test(pecah(tok)[1]));
  const tanpaAwalan = (re) => t.some((tok) => { const [pre, u] = pecah(tok); return !pre && re.test(u); });
  /** ganti utilitas yang cocok; wajibAwalan membatasi ke varian tertentu ("dark:") */
  const ganti = (re, jadi, nama, wajibAwalan = '') => {
    t = t.map((tok) => {
      const [pre, u] = pecah(tok);
      if (pre !== wajibAwalan || !re.test(u)) return tok;
      tambahHitung(nama);
      return wajibAwalan + jadi;
    });
  };
  const gradienPutih = (warna, tujuan) => {
    for (const pos of ['from', 'via', 'to']) ganti(new RegExp(`^${pos}-${warna}-${tujuan.dari}$`), `${pos}-${warna}-${tujuan.ke}`, `${warna}: gradien → ${tujuan.ke} untuk teks putih`);
  };
  // latar navy/gelap di string ini → teks harus TERANG, bukan gelap
  const latarGelap = punya(/^(bg-(slate|emerald)-(800|900|950)|bg-gradient-brand|grad-shift|from-(slate|emerald)-(800|900|950))$/);
  const putih = tanpaAwalan(/^text-white$/) || tanpaAwalan(/^text-primary-foreground$/);

  // -- biru brand (emerald-*) mode terang: teks 700 di putih (5,9:1), 800 di atas chip
  if (!latarGelap) ganti(/^text-emerald-(500|600)$/, 'text-emerald-700', 'biru: teks 500/600 → 700 (5,9:1 di putih)');
  if (punya(/^bg-emerald-(100|200)$/)) ganti(/^text-emerald-700$/, 'text-emerald-800', 'biru: teks 700 → 800 di atas chip 100/200');
  if (putih) {
    ganti(/^bg-emerald-500$/, 'bg-emerald-600', 'biru: latar 500 → 600 untuk teks putih');
    ganti(/^bg-emerald-(400|500)$/, 'bg-emerald-600', 'biru: latar gelap 400/500 → 600 untuk teks putih', 'dark:');
    gradienPutih('emerald', { dari: '(400|500)', ke: 600 });
  }
  // -- emas: teks emas gelap di terang; teks di atas emas = tinta emas (bukan putih)
  if (!latarGelap) ganti(/^text-amber-(500|600)$/, 'text-amber-800', 'emas: teks 500/600 → 800 (6,3:1)');
  if (punya(/^bg-amber-(100|200)$/)) ganti(/^text-amber-700$/, 'text-amber-800', 'emas: teks 700 → 800 di atas chip 100/200');
  if (punya(/^(bg|from|via)-amber-(300|400|500)$/)) {
    ganti(/^text-white$/, 'text-amber-950', 'emas: teks putih → tinta emas di atas emas');
    ganti(/^text-white$/, 'text-amber-950', 'emas: teks putih (gelap) → tinta emas', 'dark:');
  }
  // -- rose / langit / ungu
  ganti(/^text-rose-500$/, 'text-rose-600', 'rose: teks 500 → 600 (5,0:1)');
  if (punya(/^bg-rose-(50|100)$/)) ganti(/^text-rose-600$/, 'text-rose-700', 'rose: teks 600 → 700 di atas chip 50/100');
  if (!latarGelap) {
    ganti(/^text-sky-(500|600)$/, 'text-sky-700', 'langit: teks 500/600 → 700 (6,1:1)');
    ganti(/^text-violet-500$/, 'text-violet-700', 'ungu: teks 500 → 700 (7,4:1)');
  }
  if (punya(/^bg-violet-200$/)) ganti(/^text-violet-600$/, 'text-violet-700', 'ungu: teks 600 → 700 di atas chip 200');
  if (putih) {
    ganti(/^bg-rose-500$/, 'bg-rose-600', 'rose: latar 500 → 600 untuk teks putih');
    gradienPutih('rose', { dari: '(400|500)', ke: 600 });
    ganti(/^bg-sky-500$/, 'bg-sky-700', 'langit: latar 500 → 700 untuk teks putih');
    gradienPutih('sky', { dari: '(400|500)', ke: 600 });
    ganti(/^bg-violet-500$/, 'bg-violet-600', 'ungu: latar 500 → 600 untuk teks putih');
    gradienPutih('violet', { dari: '(400|500)', ke: 600 });
  }
  // -- tinta: teks redup di atas chip berwarna → satu langkah lebih gelap
  if (punya(/^bg-(emerald-(100|200)|slate-200|amber-100|violet-100|sky-100|rose-100|teal-100)$/)) {
    ganti(/^text-slate-400$/, 'text-slate-500', 'tinta: teks 400 → 500 di atas chip');
  }
  // -- mode gelap: langkah gelap tak terbaca di atas kartu navy → langkah terang
  ganti(/^text-slate-(600|700)$/, 'text-slate-400', 'gelap: dark:text-slate-600/700 → 400', 'dark:');
  ganti(/^text-emerald-(600|700)$/, 'text-emerald-400', 'gelap: dark:text-emerald-600/700 → 400', 'dark:');
  ganti(/^text-emerald-800$/, 'text-emerald-300', 'gelap: dark:text-emerald-800 → 300', 'dark:');
  ganti(/^text-rose-(600|700)$/, 'text-rose-400', 'gelap: dark:text-rose-600/700 → 400', 'dark:');
  ganti(/^text-sky-(600|700)$/, 'text-sky-400', 'gelap: dark:text-sky-600/700 → 400', 'dark:');
  ganti(/^text-violet-(600|700)$/, 'text-violet-400', 'gelap: dark:text-violet-600/700 → 400', 'dark:');

  // ---- 4. rapi: buang kelas ganda & yang bertabrakan (ukuran / bobot) ----
  const kelompok = (tok) => {
    const [pre, u] = pecah(tok);
    if (ukuranDari(u)) return `${pre}@ukuran`;
    if (/^font-(thin|light|normal|medium|semibold|bold|extrabold|black)$/.test(u)) return `${pre}@bobot`;
    return tok;
  };
  const sudah = new Map();
  const bersih = [];
  for (let i = 0; i < t.length; i++) {
    const k = kelompok(t[i]);
    const pos = sudah.get(k);
    if (pos === undefined) {
      sudah.set(k, bersih.length);
      bersih.push({ tok: t[i], bi: token[i].bi });
    } else if (bersih[pos].tok !== t[i]) {
      bersih[pos] = { tok: t[i], bi: token[i].bi }; // bertabrakan: yang TERAKHIR menang
      tambahHitung('tabrakan kelas dibuang');
    } else tambahHitung('kelas ganda dibuang');
  }
  const akhir = bersih.map((b) => b.tok).join(' ');
  if (akhir !== awal) log.push(`${berkas}\n    - ${awal}\n    + ${akhir}`);
  // susun ulang memakai pemisah asli (templat multi-baris tetap rapi)
  // "a b ".split(/(\s+)/) → ["a"," ","b"," ",""]: pemisah penutup = bagian[len-2]
  let hasil = bersih.map(({ tok, bi }) => (bi === 0 ? '' : bagian[bi - 1]) + tok).join('');
  if (/\s$/.test(isi)) hasil += bagian[bagian.length - 2];
  return hasil;
}

// ------------------------------------------------------------ tokenizer sumber
// Menyalin kode apa adanya dan hanya meneruskan isi string/templat ke
// transform(). Menangani: "…" '…' `…${ … }…` komentar // dan /* */ regex.
function prosesBerkas(src, berkas) {
  const n = src.length;
  let i = 0;
  let out = '';
  const kataKunciRegex = /(return|typeof|case|in|of|instanceof|new|delete|void|do|else|yield|await|throw)\s*$/;
  const regexBisa = () => {
    let j = i - 1;
    while (j >= 0 && /\s/.test(src[j])) j--;
    if (j < 0) return true;
    if ('(,=:[!&|?{};+-*%~^<>'.includes(src[j])) return true;
    return kataKunciRegex.test(src.slice(Math.max(0, j - 12), j + 1));
  };
  function regex() {
    const mulai = i;
    i++;
    let kelas = false;
    while (i < n) {
      const c = src[i];
      if (c === '\\') i += 2;
      else if (c === '[') (kelas = true), i++;
      else if (c === ']') (kelas = false), i++;
      else if ((c === '/' && !kelas) || c === '\n') {
        i++;
        break;
      } else i++;
    }
    while (i < n && /[a-z]/.test(src[i])) i++;
    out += src.slice(mulai, i);
  }
  function string(q) {
    const mulai = i;
    i++;
    while (i < n && src[i] !== q && src[i] !== '\n') {
      i += src[i] === '\\' ? 2 : 1;
    }
    const tertutup = i < n && src[i] === q;
    out += q + transform(src.slice(mulai + 1, i), berkas) + (tertutup ? q : '');
    if (tertutup) i++;
  }
  function template() {
    out += '`';
    i++;
    let mulai = i;
    while (i < n) {
      if (src[i] === '\\') i += 2;
      else if (src[i] === '`') {
        out += transform(src.slice(mulai, i), berkas) + '`';
        i++;
        return;
      } else if (src[i] === '$' && src[i + 1] === '{') {
        out += transform(src.slice(mulai, i), berkas) + '${';
        i += 2;
        kode(true);
        out += '}';
        i++; // '}' penutup ekspresi
        mulai = i;
      } else i++;
    }
    out += transform(src.slice(mulai, i), berkas); // tempat tanpa penutup (tak seharusnya)
  }
  function kode(dalamTpl) {
    let kedalaman = 0;
    let mulai = i;
    const flush = (hingga) => {
      out += src.slice(mulai, hingga);
      mulai = hingga;
    };
    while (i < n) {
      const c = src[i];
      if (c === '"' || c === "'") {
        flush(i);
        string(c);
        mulai = i;
      } else if (c === '`') {
        flush(i);
        template();
        mulai = i;
      } else if (c === '/' && src[i + 1] === '/') {
        const e = src.indexOf('\n', i);
        i = e < 0 ? n : e;
      } else if (c === '/' && src[i + 1] === '*') {
        const e = src.indexOf('*/', i + 2);
        i = e < 0 ? n : e + 2;
      } else if (c === '/' && regexBisa()) {
        flush(i);
        regex();
        mulai = i;
      } else if (c === '{') {
        kedalaman++;
        i++;
      } else if (c === '}') {
        if (kedalaman > 0) {
          kedalaman--;
          i++;
        } else if (dalamTpl) {
          flush(i);
          return; // '}' penutup ${…} — jangan dikonsumsi di sini
        } else i++;
      } else i++;
    }
    flush(i);
  }
  kode(false);
  return out;
}

// ------------------------------------------------------------ jalankan
const daftar = [];
(function jalan(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) jalan(p);
    else if (/\.(tsx|ts)$/.test(e.name) && !p.endsWith('app-settings.ts')) daftar.push(p);
  }
})(path.join(ROOT, 'src'));

let berubah = 0;
const laporan = [];
for (const f of daftar) {
  const sumber = fs.readFileSync(f, 'utf8');
  const rel = path.relative(ROOT, f);
  const hasil = prosesBerkas(sumber, rel);
  if (hasil !== sumber) {
    berubah++;
    laporan.push(rel);
    if (TULIS) fs.writeFileSync(f, hasil);
  }
}

console.log(`Kodemod v6.0 — ${TULIS ? 'DITERAPKAN' : 'UJI KERING'} · ${daftar.length} berkas dipindai · ${berubah} berubah`);
for (const [k, v] of [...hitung.entries()].sort((a, b) => b[1] - a[1])) console.log(`  ${String(v).padStart(4)}  ${k}`);
fs.mkdirSync(path.dirname(LOG), { recursive: true });
fs.writeFileSync(LOG, laporan.map((b) => `## ${b}`).join('\n') + '\n\n' + log.join('\n'));
console.log(`Log lama→baru (${log.length} string): ${LOG}`);
