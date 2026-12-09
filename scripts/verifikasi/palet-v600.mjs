// Palet v6.0 "Sapphire & Ink" — SATU sumber nilai warna + pemeriksa kontras.
// Semua rasio di bawah dihitung (bukan dikira-kira): setiap pasangan
// teks/latar yang dipakai antarmuka harus lulus WCAG 2.x AA — 4,5:1 untuk
// teks biasa, 3:1 untuk teks besar (≥ 24px, atau ≥ 18,66px tebal).
// Pemakaian: node scripts/verifikasi/palet-v600.mjs   (keluar nonzero bila ada gagal)
const hexKeRgb = (h) => {
  const s = h.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16));
};
const lum = ([r, g, b]) => {
  const f = (x) => {
    x /= 255;
    return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const rasio = (a, b) => {
  const l1 = lum(hexKeRgb(a));
  const l2 = lum(hexKeRgb(b));
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
};
const campur = (atas, bawah, a) => {
  const t = hexKeRgb(atas);
  const b = hexKeRgb(bawah);
  return '#' + t.map((v, i) => Math.round(v * a + b[i] * (1 - a)).toString(16).padStart(2, '0')).join('');
};

// ---------------------------------------------------------------- nilai palet
export const PALET = {
  // biru sapphire (jangkar identitas dari gambar guru — TIDAK diubah)
  biru: { 50: '#e3f2fd', 100: '#bbdefb', 200: '#90caf9', 300: '#64b5f6', 400: '#42a5f5', 500: '#2196f3', 600: '#1976d2', 700: '#1565c0', 800: '#0d47a1', 900: '#0b3c85', 950: '#072a5c' },
  // tinta navy (pengganti abu-abu netral) — mode terang
  tinta: { 50: '#f6f8fb', 100: '#edf1f6', 200: '#dbe3ee', 300: '#c3cddc', 400: '#5d6c83', 500: '#48566e', 600: '#374357', 700: '#283343', 800: '#1a2331', 900: '#0f1725', 950: '#080d17' },
  // mode gelap: langkah yang di-override di .dark
  tintaGelap: { 300: '#b6c2d5', 400: '#9dabc2', 500: '#8493ab' },
  emas: { 50: '#fdf8e8', 100: '#f9edc4', 200: '#f3dc8c', 300: '#edcb5c', 400: '#e7bb3f', 500: '#e3b63c', 600: '#b78a21', 700: '#8f6a14', 800: '#6f5310', 900: '#56400c', 950: '#33270a' },
  rose: { 50: '#fff1f3', 100: '#ffe1e6', 200: '#ffc7d0', 300: '#ffa3b1', 400: '#ff7088', 500: '#f0435f', 600: '#d91f43', 700: '#b9153a', 800: '#96143a', 900: '#7c1435', 950: '#450a1d' },
  langit: { 50: '#f0f9fe', 100: '#dcf0fc', 200: '#bce2fa', 300: '#8ecdf7', 400: '#5cb3f2', 500: '#2f97e6', 600: '#1579c4', 700: '#12619d', 800: '#134f80', 900: '#15426a', 950: '#0a2943' },
  ungu: { 50: '#f6f3ff', 100: '#ece6ff', 200: '#dcd2ff', 300: '#c4b2ff', 400: '#a684ff', 500: '#8b5cf6', 600: '#7540e8', 700: '#6330cc', 800: '#5227a6', 900: '#452385', 950: '#251247' },
  toska: { 50: '#effaf7', 100: '#d7f1ec', 200: '#aee3da', 300: '#7fcfc4', 400: '#52b5a9', 500: '#38998e', 600: '#1f7a70', 700: '#1a635b', 800: '#164f49', 900: '#123f3a', 950: '#092724' },
};

export const SEMANTIK = {
  terang: {
    background: '#f5f8fd',
    foreground: '#12203a',
    card: '#ffffff',
    popover: '#ffffff',
    primary: '#1976d2',
    primaryForeground: '#ffffff',
    secondary: '#e9eff7',
    secondaryForeground: '#12203a',
    muted: '#e9eff7',
    mutedForeground: '#4b5870',
    accent: '#e3f2fd',
    accentForeground: '#0d47a1',
    destructive: '#c4123a',
    border: '#d7e0ec',
    input: '#c9d5e5',
    ring: '#1976d2',
  },
  gelap: {
    background: '#0a111f',
    foreground: '#e7edf7',
    card: '#121c2e',
    popover: '#0f1828',
    primary: '#64b5f6',
    primaryForeground: '#061a31',
    secondary: '#1b2739',
    secondaryForeground: '#dbe3f0',
    muted: '#1b2739',
    mutedForeground: '#a0aec6',
    accent: '#15263f',
    accentForeground: '#e7edf7',
    destructive: '#ff8097',
    border: '#263650',
    input: '#556a90',
    ring: '#64b5f6',
  },
};

// gradien tombol utama (rata-rata stopwarna dipakai audit sebagai latar)
// v6.0.0 — dipetakan ke jangkar brand yang SUDAH dipakai permintaan guru
// (biru-700 → 700/800: keduanya lulus AA untuk putih di titik TERANG pun).
// Rata-rata dipakai audit; titik paling terang (#1976d2) dicek terpisah.
export const GRADIEN_UTAMA = ['#1976d2', '#1565c0', '#0d47a1'];
const rataRata = (hex) => '#' + [0, 1, 2].map((i) => Math.round(hex.reduce((s, h) => s + hexKeRgb(h)[i], 0) / hex.length).toString(16).padStart(2, '0')).join('');

// ------------------------------------------------------------ pasangan wajib lulus
// bentuk: [nama, teks, latar] (butuh 4,5:1) atau { nama, teks, latar, butuh }
const P = PALET;
const S = SEMANTIK;
const cek = [
  // ---- mode terang: netral
  ['tinta utama di latar halaman', S.terang.foreground, S.terang.background],
  ['tinta utama di kartu', S.terang.foreground, S.terang.card],
  ['teks sekunder (muted) di latar', S.terang.mutedForeground, S.terang.background],
  ['teks sekunder (muted) di kartu', S.terang.mutedForeground, S.terang.card],
  ['tinta-400 di kartu', P.tinta[400], S.terang.card],
  ['tinta-400 di latar halaman', P.tinta[400], S.terang.background],
  ['tinta-400 di biru-50 (chip)', P.tinta[400], P.biru[50]],
  ['tinta-400 di inset', P.tinta[400], S.terang.muted],
  ['tinta-500 di kartu', P.tinta[500], S.terang.card],
  ['tinta-500 di latar', P.tinta[500], S.terang.background],
  ['tinta-500 di biru-50', P.tinta[500], P.biru[50]],
  ['tinta-600 di kartu', P.tinta[600], S.terang.card],
  ['tinta-700 di kartu', P.tinta[700], S.terang.card],
  ['tinta-800 di kartu', P.tinta[800], S.terang.card],
  ['tinta-900 di kartu', P.tinta[900], S.terang.card],
  ['destruktif di kartu', S.terang.destructive, S.terang.card],
  // ---- mode terang: biru brand
  ['putih di primer (biru-600)', '#ffffff', S.terang.primary],
  ['putih di gradien utama (rata-rata)', '#ffffff', rataRata(GRADIEN_UTAMA)],
  ['putih di titik TERANG gradien (paling lemah)', '#ffffff', GRADIEN_UTAMA[0]],
  ['putih di biru-700', '#ffffff', P.biru[700]],
  ['putih di biru-800', '#ffffff', P.biru[800]],
  ['biru-700 di kartu (teks brand)', P.biru[700], S.terang.card],
  ['biru-700 di latar', P.biru[700], S.terang.background],
  ['biru-700 di biru-50', P.biru[700], P.biru[50]],
  ['biru-800 di biru-100 (chip)', P.biru[800], P.biru[100]],
  ['biru-800 di biru-50', P.biru[800], P.biru[50]],
  ['biru-800 di biru-200', P.biru[800], P.biru[200]],
  ['biru-900 di biru-100', P.biru[900], P.biru[100]],
  ['biru-950 di biru-50 (teks kuat)', P.biru[950], P.biru[50]],
  // ---- mode terang: emas
  ['emas-800 di kartu (teks emas)', P.emas[800], S.terang.card],
  ['emas-800 di latar', P.emas[800], S.terang.background],
  ['emas-800 di emas-50', P.emas[800], P.emas[50]],
  ['emas-900 di emas-100', P.emas[900], P.emas[100]],
  ['emas-950 di emas-500 (tombol emas)', P.emas[950], P.emas[500]],
  { nama: 'emas-600 BESAR (≥ 24px) di kartu', teks: P.emas[600], latar: S.terang.card, butuh: 3 },
  // ---- mode terang: rose / langit / ungu / toska
  ['rose-700 di kartu', P.rose[700], S.terang.card],
  ['rose-700 di latar', P.rose[700], S.terang.background],
  ['rose-800 di rose-50', P.rose[800], P.rose[50]],
  ['rose-900 di rose-100', P.rose[900], P.rose[100]],
  ['putih di rose-600', '#ffffff', P.rose[600]],
  ['putih di rose-700', '#ffffff', P.rose[700]],
  ['langit-800 di kartu', P.langit[800], S.terang.card],
  ['langit-800 di langit-50', P.langit[800], P.langit[50]],
  ['langit-900 di langit-100', P.langit[900], P.langit[100]],
  ['putih di langit-700', '#ffffff', P.langit[700]],
  ['ungu-700 di kartu', P.ungu[700], S.terang.card],
  ['ungu-800 di ungu-50', P.ungu[800], P.ungu[50]],
  ['ungu-900 di ungu-100', P.ungu[900], P.ungu[100]],
  ['putih di ungu-600', '#ffffff', P.ungu[600]],
  ['putih di ungu-700', '#ffffff', P.ungu[700]],
  ['toska-800 di toska-50', P.toska[800], P.toska[50]],
  ['putih di toska-600', '#ffffff', P.toska[600]],
  // ---- mode gelap: netral
  ['G tinta utama di latar', S.gelap.foreground, S.gelap.background],
  ['G tinta utama di kartu', S.gelap.foreground, S.gelap.card],
  ['G teks sekunder di latar', S.gelap.mutedForeground, S.gelap.background],
  ['G teks sekunder di kartu', S.gelap.mutedForeground, S.gelap.card],
  ['G tinta-400 di kartu', P.tintaGelap[400], S.gelap.card],
  ['G tinta-400 di latar', P.tintaGelap[400], S.gelap.background],
  ['G tinta-400 di tinta-800 (inset)', P.tintaGelap[400], P.tinta[800]],
  ['G tinta-500 di kartu', P.tintaGelap[500], S.gelap.card],
  ['G tinta-500 di latar', P.tintaGelap[500], S.gelap.background],
  ['G tinta-500 di tinta-800', P.tintaGelap[500], P.tinta[800]],
  ['G tinta-300 di kartu', P.tintaGelap[300], S.gelap.card],
  ['G destruktif di kartu', S.gelap.destructive, S.gelap.card],
  // ---- mode gelap: biru brand
  ['G putih di biru-600', '#ffffff', P.biru[600]],
  ['G putih di gradien utama', '#ffffff', rataRata(GRADIEN_UTAMA)],
  ['G putih di titik TERANG gradien (paling lemah)', '#ffffff', GRADIEN_UTAMA[0]],
  ['G biru-300 di kartu', P.biru[300], S.gelap.card],
  ['G biru-300 di biru-950 (chip)', P.biru[300], P.biru[950]],
  ['G biru-400 di kartu', P.biru[400], S.gelap.card],
  ['G biru-400 di latar', P.biru[400], S.gelap.background],
  ['G biru-400 di biru-950', P.biru[400], P.biru[950]],
  ['G biru-200 di biru-950', P.biru[200], P.biru[950]],
  ['G primer gelap: tinta di biru-300 (tombol)', S.gelap.primaryForeground, S.gelap.primary],
  // ---- mode gelap: emas / rose / langit / ungu / toska
  ['G emas-300 di kartu', P.emas[300], S.gelap.card],
  ['G emas-300 di emas-950', P.emas[300], P.emas[950]],
  ['G emas-400 di kartu', P.emas[400], S.gelap.card],
  ['G emas-400 di emas-950', P.emas[400], P.emas[950]],
  ['G rose-300 di kartu', P.rose[300], S.gelap.card],
  ['G rose-300 di rose-950', P.rose[300], P.rose[950]],
  ['G rose-400 di kartu', P.rose[400], S.gelap.card],
  ['G rose-400 di rose-950', P.rose[400], P.rose[950]],
  ['G langit-300 di langit-950', P.langit[300], P.langit[950]],
  ['G langit-300 di kartu', P.langit[300], S.gelap.card],
  ['G ungu-300 di ungu-950', P.ungu[300], P.ungu[950]],
  ['G ungu-300 di kartu', P.ungu[300], S.gelap.card],
  ['G toska-300 di toska-950', P.toska[300], P.toska[950]],
];

let gagal = 0;
console.log('════════ KONTRAS PALET v6.0 (WCAG 2.x) ════════');
for (const item of cek) {
  const { nama, teks, latar, butuh } = Array.isArray(item) ? { nama: item[0], teks: item[1], latar: item[2], butuh: 4.5 } : { butuh: 4.5, ...item };
  const r = rasio(teks, latar);
  const ok = r >= butuh - 0.005;
  if (!ok) gagal++;
  console.log(`${ok ? 'OK  ' : 'GAGAL'} ${r.toFixed(2).padStart(5)}:1 (butuh ${butuh})  ${teks} di ${latar}  — ${nama}`);
}

// kontras non-teks: border input & fokus terhadap latar (WCAG 1.4.11 → 3:1)
console.log('\n-- batas & ring fokus (non-teks, butuh 3:1 terhadap warna sebelahnya) --');
for (const [nama, a, b] of [
  ['G ring di kartu', S.gelap.ring, S.gelap.card],
  ['ring di kartu', S.terang.ring, S.terang.card],
  ['G input-border di kartu', S.gelap.input, S.gelap.card],
]) {
  const r = rasio(a, b);
  const ok = r >= 3;
  if (!ok) gagal++;
  console.log(`${ok ? 'OK  ' : 'LEMAH'} ${r.toFixed(2).padStart(5)}:1  ${nama}`);
}

// kombinasi semi-transparan yang sering dipakai (alpha di atas latar)
console.log('\n-- alpha di atas latar (sampel) --');
for (const [nama, atas, alpha, bawah, butuh] of [
  ['G foreground/70 di kartu', S.gelap.foreground, 0.7, S.gelap.card, 4.5],
  ['foreground/70 di kartu', S.terang.foreground, 0.7, S.terang.card, 4.5],
  ['G foreground/60 di kartu', S.gelap.foreground, 0.6, S.gelap.card, 4.5],
  ['G foreground/50 di kartu (meta)', S.gelap.foreground, 0.5, S.gelap.card, 3],
  ['G putih/80 di biru-950 (teks di tombol navy)', '#ffffff', 0.8, P.biru[950], 4.5],
  ['putih di biru-950 (tombol navy)', '#ffffff', 1, P.biru[950], 4.5],
  ['biru-100 di biru-950 (teks lembut di panel navy)', P.biru[100], 1, P.biru[950], 4.5],
  ['biru-200 di biru-900', P.biru[200], 1, P.biru[900], 4.5],
]) {
  const r = rasio(campur(atas, bawah, alpha), bawah);
  const ok = r >= butuh;
  if (!ok) gagal++;
  console.log(`${ok ? 'OK  ' : 'GAGAL'} ${r.toFixed(2).padStart(5)}:1 (butuh ${butuh})  ${nama}`);
}

console.log(`\nGradien utama: ${GRADIEN_UTAMA.join(' → ')} (rata-rata ${rataRata(GRADIEN_UTAMA)})`);
console.log(gagal ? `\n${gagal} pasangan BELUM LULUS` : '\nSEMUA pasangan lulus');
process.exit(gagal ? 1 : 0);
