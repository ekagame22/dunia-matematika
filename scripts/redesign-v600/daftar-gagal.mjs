// ============================================================
// DUNIA MATEMATIKA — daftar kegagalan audit per layar (v6.0)
// Membaca <DM_OUT>/hasil.json dari audit-v600.mjs lalu mencetak, per
// layar, rincian kegagalan kontras (dengan kotak elemen), target sentuh
// kecil, lompatan judul, serta galat konsol — supaya perbaikan bisa
// ditujukan ke elemen yang tepat.
// Pemakaian:
//   DM_OUT=/home/z/my-project/.audit-v600/b5-awal node scripts/redesign-v600/daftar-gagal.mjs
// ============================================================
import fs from 'node:fs';

const OUT = process.env.DM_OUT ?? '/tmp/audit-v600';
const saring = (process.env.DM_SARING ?? '').split(',').filter(Boolean);
const data = JSON.parse(fs.readFileSync(`${OUT}/hasil.json`, 'utf8'));
for (const h of data) {
  if (saring.length && !saring.some((s) => h.label.includes(s))) continue;
  const baris = [];
  for (const k of h.kontras ?? []) {
    const kotak = (k.kotak ?? []).slice(0, 2).map((b) => (Array.isArray(b) ? `@${b.map((v) => Math.round(v)).join(',')}` : JSON.stringify(b))).join(' ');
    const cls = Object.entries(k.cls ?? {}).sort((a, b) => b[1] - a[1]).map(([c]) => c).slice(0, 2).join(' · ');
    baris.push(`  KONTRAS ${k.n}x ${k.fg} di ${k.bg} = ${k.ratio}:1 (butuh ${k.butuh}) "${(k.samples ?? []).join(' / ')}" <${cls}> ${kotak}`);
  }
  for (const k of h.sentuhKecil ?? []) baris.push(`  SENTUH ${JSON.stringify(k).slice(0, 200)}`);
  for (const k of h.a11y?.lompatJudul ?? []) baris.push(`  JUDUL ${JSON.stringify(k).slice(0, 200)}`);
  if (h.overflow > 0) baris.push(`  OVERFLOW ${h.overflow}px`);
  const kons = [...(h.konsol ?? []), ...(h.pageerror ?? [])].map((s) => String(s).slice(0, 160));
  for (const k of kons.filter((s) => !/preload but not used/.test(s))) baris.push(`  KONSOL ${k}`);
  console.log(`[${h.label}|${h.tema ?? ''}] run=${h.run ?? '?'} overflow=${h.overflow}`);
  for (const b of baris) console.log(b);
}
// kunci yang tersedia (untuk mengenal struktur)
console.log('\nkunci rekaman:', Object.keys(data[0] ?? {}).join(', '));
