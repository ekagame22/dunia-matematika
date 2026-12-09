// ============================================================
// DUNIA MATEMATIKA — dukungan peramban dari data mentah caniuse (v7.0.1)
// Mengunduh data.json caniuse (GitHub) — berisi judul, kata kunci dan
// tabel status semua fitur — lalu menghitung sendiri: versi pertama yang
// didukung per peramban + persentase pemakaian global. Fitur dipilih dengan
// kata kunci agar tidak bergantung pada tebakan ID.
// Semua angka dihitung dari data, bukan dari ingatan.
// Pemakaian: node scripts/redesign-v701/caniuse.mjs
// ============================================================
import fs from 'node:fs';

const SUMBER = 'https://raw.githubusercontent.com/Fyrd/caniuse/main/data.json';
const CARI = [
  ['View Transitions (satu dokumen)', /view transitions?\b.*single|view-transitions$|View Transitions API \(single/i, /single/i],
  ['Animasi digerakkan gulir (animation-timeline)', /scroll-driven|animation-timeline|scroll ?timeline/i, null],
  ['field-sizing', /field-sizing/i, null],
  ['text-wrap (balance/pretty)', /text-wrap/i, null],
  ['content-visibility', /content-visibility/i, null],
  ['inert', /\binert\b/i, null],
  ['popover', /popover/i, null],
  ['color-mix()', /color-mix/i, null],
  ['oklch()', /oklch/i, null],
  ['light-dark()', /light-dark/i, null],
  ['scrollbar-width (gaya bilah gulir)', /scrollbar/i, /width|styl/i],
  ['scroll-snap', /scroll-?snap/i, null],
  ['@starting-style', /starting-style/i, null],
  ['scrollend', /scrollend/i, null],
  ['Satuan container query (cqw/cqh)', /container query unit|cqw|cqi/i, null],
  ['Subgrid', /subgrid/i, null],
  ['Nesting CSS', /nesting/i, /css/i],
  ['text-box-trim', /text-box/i, null],
  ['scrollbar-gutter', /scrollbar-gutter/i, null],
];
const PERAMBAN = [
  ['chrome', 'Chrome'],
  ['edge', 'Edge'],
  ['firefox', 'Firefox'],
  ['safari', 'Safari'],
  ['ios_saf', 'iOS Safari'],
  ['and_chr', 'Chrome Android'],
  ['and_ff', 'Firefox Android'],
  ['samsung', 'Samsung Internet'],
  ['op_mini', 'Opera Mini'],
];
const versi2angka = (v) => {
  const m = String(v).split(/[.\s-]/).map((x) => parseInt(x, 10));
  return m.find((x) => Number.isFinite(x)) ?? 0;
};
const status = (s) => (s ? s.replace(/\s*#.*$/, '').replace(/\s*\[.*$/, '') : '?');

const r = await fetch(SUMBER, { signal: AbortSignal.timeout(60000), headers: { 'user-agent': 'riset-duniamatematika/7.0.1' } });
if (!r.ok) throw new Error(`data.json HTTP ${r.status}`);
const data = await r.json();
const semua = Object.entries(data.data ?? data);
console.log(`data.json: ${semua.length} fitur · versi ${data.__metadata ?? ''}`);

const ringkas = (id, d) => {
  const matriks = {};
  for (const [k, nama] of PERAMBAN) {
    const st = d.stats?.[k] ?? {};
    const versi = Object.keys(st).sort((a, b) => versi2angka(a) - versi2angka(b));
    const pertama = versi.find((v) => status(st[v]) === 'y');
    const terakhir = versi.at(-1);
    matriks[nama] = { pertama: pertama ?? null, terakhir: terakhir ? `${terakhir}:${status(st[terakhir])}` : null };
  }
  return { id, judul: d.title, status: d.status ?? null, y: d.usage_perc_y ?? 0, a: d.usage_perc_a ?? 0, matriks };
};

const keluar = {};
for (const [label, re, saring] of CARI) {
  const cocok = semua.filter(([, d]) => re.test(`${d.title ?? ''} ${d.keywords ?? ''}`) && (!saring || saring.test(`${d.title ?? ''} ${d.keywords ?? ''}`)));
  // preferensi: dukungan global terbesar (fitur yang sudah "baseline")
  cocok.sort((x, y) => (y[1].usage_perc_y ?? 0) - (x[1].usage_perc_y ?? 0));
  if (!cocok.length) {
    keluar[label] = { galat: 'tidak ada fitur yang cocok' };
    console.log(`\n## ${label}: TIDAK DITEMUKAN`);
    continue;
  }
  const [id, d] = cocok[0];
  const k = ringkas(id, d);
  k.jugaCocok = cocok.slice(1, 4).map(([i2, d2]) => `${i2} (${d2.title})`);
  keluar[label] = k;
  console.log(`\n## ${label}  [${id}]  ${d.title}  (status: ${d.status ?? '?'})`);
  console.log(`   dukungan penuh ${k.y}% · sebagian ${k.a}%`);
  console.log(`   ${Object.entries(k.matriks).map(([n, m]) => `${n} ${m.pertama ? '≥' + m.pertama : '—'} (${m.terakhir})`).join(' · ')}`);
  if (k.jugaCocok.length) console.log(`   juga cocok: ${k.jugaCocok.join(' · ')}`);
}
fs.mkdirSync('.audit-v600/riset', { recursive: true });
fs.writeFileSync('.audit-v600/riset/caniuse.json', JSON.stringify({ diambil: new Date().toISOString(), sumber: SUMBER, fitur: keluar }, null, 2));
console.log('\ntersimpan: .audit-v600/riset/caniuse.json');
