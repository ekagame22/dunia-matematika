#!/usr/bin/env node
// ============================================================
// DUNIA MATEMATIKA — riset 7.0.1: pelengkap data dukungan peramban.
// caniuse.json (ambil-caniuse) hanya menyimpan fitur yang namanya
// persis cocok. Skrip ini mencari fitur berdasarkan KATA KUNCI judul
// (mis. "scroll-driven", "view transitions", "@starting-style") dan
// menambang MDN browser-compat-data (BCD) per berkas untuk fitur yang
// tidak ada di caniuse. Semua angka disimpan ke
// .audit-v600/riset/dukungan-701.json dan dipakai laporan riset.
// Pemakaian: node scripts/redesign-v701/dukungan-701.mjs
// ============================================================
import fs from 'node:fs';

const KELUAR = '.audit-v600/riset/dukungan-701.json';
const ambil = async (u) => {
  const r = await fetch(u, { headers: { 'user-agent': 'duniamatematika-riset/7.0.1' } });
  if (!r.ok) throw new Error(`${r.status} ${u}`);
  return r.json();
};

// ---------- 1. caniuse: cari fitur berdasarkan kata kunci judul ----------
const caniuseUrl = 'https://raw.githubusercontent.com/Fyrd/caniuse/main/data.json';
const data = await ambil(caniuseUrl);
const kataKunci = [
  ['view-transitions', /View Transitions/i],
  ['scroll-driven', /scroll-driven|animation-timeline/i],
  ['text-wrap', /text-wrap/i],
  ['content-visibility', /content-visibility/i],
  ['scrollbar', /scrollbar/i],
  ['scroll-snap', /Scroll Snap/i],
  ['starting-style', /starting-style|@starting-style/i],
  ['scrollend', /scrollend/i],
  ['scrollbar-gutter', /scrollbar-gutter/i],
  ['popover', /^Popover/i],
  ['inert', /inert/i],
  ['color-mix', /color-mix/i],
  ['oklch', /oklch/i],
  ['light-dark', /light-dark/i],
  ['has', /:has\(/i],
  ['nesting', /CSS Nesting/i],
  ['subgrid', /Subgrid/i],
  ['container-query', /Container Queries$/i],
  ['dialog', /dialog/i],
  ['field-sizing', /field-sizing/i],
  ['speculation', /Speculation Rules/i],
  ['anchor', /Anchor Positioning/i],
  ['text-box-trim', /text-box/i],
  ['cascade-layers', /CSS Cascade Layers/i],
  ['dvh', /dvh/i],
  ['css-variables', /CSS Custom Properties/i],
];
const fitur = {};
for (const [kunci, re] of kataKunci) {
  const cocok = Object.entries(data.data).filter(([, f]) => re.test(f.title));
  fitur[kunci] = cocok.map(([id, f]) => ({
    id,
    judul: f.title,
    status: f.status,
    y: f.usage_perc_y,
    a: f.usage_perc_a,
    pertama: Object.fromEntries(
      ['chrome', 'edge', 'firefox', 'safari', 'ios_saf', 'and_chr', 'and_ff', 'samsung'].map((b) => {
        const v = f.stats[b];
        if (!v) return [b, null];
        const pertama = Object.keys(v).find((ver) => v[ver] === 'y');
        return [b, pertama ?? null];
      }),
    ),
  }));
}

// ---------- 2. BCD: dukungan versi peramban untuk API/CSS tertentu ----------
const BCD = 'https://raw.githubusercontent.com/mdn/browser-compat-data/main/';
// Cari simpul bernama `kunci` (mempunyai __compat) di mana pun dalam pohon BCD.
const cari = (simpul, kunci) => {
  if (!simpul || typeof simpul !== 'object') return null;
  if (Object.prototype.hasOwnProperty.call(simpul, kunci) && simpul[kunci]?.__compat) return simpul[kunci];
  for (const anak of Object.values(simpul)) {
    const ketemu = cari(anak, kunci);
    if (ketemu) return ketemu;
  }
  return null;
};
const berkasBcd = [
  // [nama ringkas, berkas BCD, kunci simpul]
  ['document.startViewTransition', 'api/Document.json', 'startViewTransition'],
  ['animation-timeline', 'css/properties/animation-timeline.json', 'animation-timeline'],
  ['scroll-timeline', 'css/properties/scroll-timeline.json', 'scroll-timeline'],
  ['@starting-style', 'css/at-rules/starting-style.json', 'starting-style'],
  ['scrollbar-gutter', 'css/properties/scrollbar-gutter.json', 'scrollbar-gutter'],
  ['scrollbar-width', 'css/properties/scrollbar-width.json', 'scrollbar-width'],
  ['text-wrap-style', 'css/properties/text-wrap-style.json', 'text-wrap-style'],
  ['text-box-trim', 'css/properties/text-box-trim.json', 'text-box-trim'],
  ['field-sizing', 'css/properties/field-sizing.json', 'field-sizing'],
  ['light-dark()', 'css/types/color.json', 'light-dark'],
  ['color-mix()', 'css/types/color.json', 'color-mix'],
  ['oklch()', 'css/types/color.json', 'oklch'],
  ['scrollend', 'api/Element.json', 'scrollend_event'],
  ['inert', 'html/global_attributes.json', 'inert'],
  ['popover', 'html/global_attributes.json', 'popover'],
  ['speculation-rules', 'html/elements/script.json', 'speculationrules'],
  ['requestIdleCallback', 'api/Window.json', 'requestIdleCallback'],
  ['VisualViewport', 'api/VisualViewport.json', 'VisualViewport'],

  ['dialog showModal', 'api/HTMLDialogElement.json', 'showModal'],

];
const ringkas = (simpul) => {
  if (!simpul) return null;
  const s = simpul.__compat?.support;
  if (!s) return null;
  const satu = (v) => {
    const x = Array.isArray(v) ? v[0] : v;
    if (!x) return null;
    if (x.version_added === false) return { versi: false, catatan: x.partial_implementation ? 'parsial' : x.notes ? String(x.notes).slice(0, 60) : undefined };
    return {
      versi: x.version_added === true ? true : String(x.version_added),
      bendera: x.flags ? true : undefined,
      prefiks: x.prefix ? true : undefined,
    };
  };
  return { chrome: satu(s.chrome), firefox: satu(s.firefox), safari: satu(s.safari) };
};
const bcd = {};
for (const [nama, berkas, kunci] of berkasBcd) {
  try {
    const j = await ambil(BCD + berkas);
    const simpul = cari(j, kunci);
    bcd[nama] = ringkas(simpul) ?? { galat: 'kunci tidak ditemukan' };
  } catch (e) {
    bcd[nama] = { galat: String(e.message).slice(0, 80) };
  }
}

const keluar = {
  diambil: new Date().toISOString(),
  sumber: [caniuseUrl, BCD],
  fitur,
  bcd,
};
fs.writeFileSync(KELUAR, JSON.stringify(keluar, null, 2) + '\n');

// ---------- 3. cetak ringkasan ----------
for (const [kunci, daftar] of Object.entries(fitur)) {
  if (!daftar.length) {
    console.log(`caniuse [${kunci}]: tidak ada`);
    continue;
  }
  for (const f of daftar) {
    const p = f.pertama;
    console.log(
      `caniuse [${kunci}] ${f.judul} (${f.id}) status=${f.status} global=${f.y}% Asia=${f.a}% | chrome ${p.chrome} · firefox ${p.firefox} · safari ${p.safari} · iOS ${p.ios_saf} · Android ${p.and_chr}`,
    );
  }
}
for (const [nama, v] of Object.entries(bcd)) {
  if (v.galat) {
    console.log(`bcd [${nama}]: ${v.galat}`);
    continue;
  }
  const f = (x) => (x ? `${x.versi}${x.bendera ? ' (bendera)' : ''}${x.prefiks ? ' (prefiks)' : ''}${x.catatan ? ` (${x.catatan})` : ''}` : '-');
  console.log(`bcd [${nama}] chrome ${f(v.chrome)} · firefox ${f(v.firefox)} · safari ${f(v.safari)}`);
}
console.log(`\ntersimpan: ${KELUAR}`);
