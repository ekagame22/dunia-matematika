// ============================================================
// DUNIA MATEMATIKA — dukungan peramban dari MDN browser-compat-data (v7.0.1)
// Complement data caniuse untuk fitur yang belum terdata di sana.
// Setiap entri: jalur berkas BCD (+ kunci bersarang). Dicetak: versi pertama
// yang didukung (tanpa flag) per peramban, ditandai "(parsial)" bila hanya
// implementasi sebagian. Angka dihitung dari data, bukan dari ingatan.
// Pemakaian: node scripts/redesign-v701/bcd.mjs
// ============================================================
import fs from 'node:fs';

const AKAR = 'https://raw.githubusercontent.com/mdn/browser-compat-data/main/';
const FITUR = [
  ['field-sizing', [['css/properties/field-sizing.json']]],
  ['animation-timeline (animasi digerakkan gulir)', [['css/properties/animation-timeline.json'], ['css/properties/animation-timeline.json', 'scroll']]],
  ['text-wrap', [['css/properties/text-wrap.json']]],
  ['text-wrap-style', [['css/properties/text-wrap-style.json']]],
  ['inert (atribut global)', [['html/global_attributes/inert.json']]],
  ['popover (atribut global)', [['html/global_attributes/popover.json']]],
  ['color-mix()', [['css/types/color.json', 'color-mix'], ['css/types/color-mix.json'], ['css/types/color.json', 'functions', 'color-mix']]],
  ['oklch()', [['css/types/color.json', 'oklch'], ['css/types/oklch.json'], ['css/types/color.json', 'functions', 'oklch']]],
  ['light-dark()', [['css/types/color.json', 'light-dark'], ['css/types/light-dark.json'], ['css/color_def/light-dark.json'], ['css/types/color.json', 'functions', 'light-dark']]],
  ['scrollbar-gutter', [['css/properties/scrollbar-gutter.json']]],
  ['text-box-trim', [['css/properties/text-box-trim.json']]],
  ['@starting-style', [['css/at-rules/starting-style.json']]],
  ['scrollend (event)', [['api/Element.json', 'scrollend_event']]],
  ['document.startViewTransition', [['api/Document.json', 'startViewTransition']]],
  ['content-visibility', [['css/properties/content-visibility.json']]],
  ['scrollbar-width', [['css/properties/scrollbar-width.json']]],
  [':has()', [['css/selectors/has.json']]],
  ['anchor positioning (position-try)', [['css/properties/position-try-fallbacks.json']]],
  ['Speculation Rules API', [['api/SpeculationPolicy.json']]],
];
const PERAMBAN = [
  ['chrome', 'Chrome'],
  ['chrome_android', 'Chrome Android'],
  ['edge', 'Edge'],
  ['firefox', 'Firefox'],
  ['firefox_android', 'Firefox Android'],
  ['safari', 'Safari'],
  ['safari_ios', 'iOS Safari'],
  ['samsunginternet_android', 'Samsung Internet'],
  ['webview_android', 'Android WebView'],
];
const cache = new Map();
const ambil = async (p) => {
  if (!cache.has(p)) {
    const r = await fetch(`${AKAR}${p}`, { signal: AbortSignal.timeout(40000), headers: { 'user-agent': 'riset-duniamatematika/7.0.1' } });
    cache.set(p, r.ok ? await r.json() : null);
  }
  return cache.get(p);
};
const versiPertama = (st) => {
  if (st === undefined) return null;
  const daftar = Array.isArray(st) ? st : [st];
  const penuh = daftar.find((s) => typeof s === 'object' && !s.flags && !s.partial_implementation && s.version_added);
  const pilih = penuh ?? daftar.find((s) => typeof s === 'string' || s.version_added) ?? daftar[0];
  if (typeof pilih === 'string') return pilih === 'true' ? 'ya' : pilih;
  if (!pilih) return null;
  const tanda = [pilih.flags ? 'flag' : '', pilih.partial_implementation ? 'parsial' : '', pilih.prefix ? 'prefix' : '', pilih.alias ? 'alias' : ''].filter(Boolean).join(',');
  return `${pilih.version_added === false ? 'tidak' : pilih.version_added}${tanda ? `(${tanda})` : ''}`;
};

const keluar = {};
for (const [label, kandidat] of FITUR) {
  let hasil = null;
  for (const [p, ...kunci] of kandidat) {
    const d = await ambil(p);
    if (!d) continue;
    let node = d;
    for (const k of kunci) node = node?.[k];
    if (node?.__compat) {
      hasil = { jalur: `${p}${kunci.length ? ` → ${kunci.join(' → ')}` : ''}`, deskripsi: node.__compat.description ?? '', mdn: node.__compat.mdn_url ?? '', status: node.__compat.status ?? null, dukungan: Object.fromEntries(PERAMBAN.map(([k, n]) => [n, versiPertama(node.__compat.support?.[k])])) };
      break;
    }
  }
  if (!hasil) {
    keluar[label] = { galat: 'tidak ditemukan di BCD' };
    console.log(`\n## ${label}: TIDAK DITEMUKAN`);
    continue;
  }
  keluar[label] = hasil;
  console.log(`\n## ${label}  [${hasil.jalur}]  ${hasil.deskripsi}`);
  console.log(`   ${Object.entries(hasil.dukungan).map(([n, v]) => `${n} ${v ?? '—'}`).join(' · ')}`);
}
fs.mkdirSync('.audit-v600/riset', { recursive: true });
fs.writeFileSync('.audit-v600/riset/bcd.json', JSON.stringify({ diambil: new Date().toISOString(), sumber: AKAR, fitur: keluar }, null, 2));
console.log('\ntersimpan: .audit-v600/riset/bcd.json');
