#!/usr/bin/env node
// ============================================================
// Rebalance sebaran answerIndex soal LAMA (01–12) pada
// kelas7.ts & kelas8.ts agar per topik (36 soal gabungan
// dengan file ekstensi 13–36) sebaran kunci A/B/C/D tidak
// timpang (maks selisih 2). Cara: tukar posisi opsi BENAR
// dengan opsi pada indeks yang kurang terwakili (answerIndex
// ikut digeser). Format asli file dipertahankan persis.
// Jalankan: node scripts/rebalance-keys.mjs
// ============================================================

import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BANK = join(ROOT, 'src/lib/content/bank');

const BASE_FILES = ['kelas7.ts', 'kelas8.ts'];

/** Parse body satu soal (tanpa separator) */
function parseBody(body) {
  const idM = body.match(/'([^']+)'/);
  const topikM = body.match(/topik:\s*'([^']+)'/);
  const optLineM = body.match(/options:\s*\[([^\]]*)\]/);
  const ansM = body.match(/answerIndex:\s*(\d+)/);
  if (!idM || !topikM || !optLineM || !ansM) return null;
  const literals = [];
  const re = /'((?:[^'\\]|\\.)*)'/g;
  let m;
  while ((m = re.exec(optLineM[1])) !== null) literals.push(m[1]);
  if (literals.length !== 4) return null;
  return {
    id: idM[1],
    topik: topikM[1],
    options: literals,
    answerIndex: parseInt(ansM[1], 10),
    rawOptionsLine: optLineM[0],
  };
}

let totalSwaps = 0;

for (const baseName of BASE_FILES) {
  const text = readFileSync(join(BANK, baseName), 'utf8');
  // split dengan capture → formatting asli ({ id: / {id:) terjaga
  const parts = text.split(/(\{\s*id:)/);
  // parts: [head, sep, body, sep, body, ..., tail(dalam body terakhir)]
  const bodies = [];
  for (let i = 1; i < parts.length; i += 2) bodies.push(parts[i + 1]);
  const parsed = bodies.map(parseBody);

  // Sebaran kunci dari file ekstensi (13–36) — tidak diubah
  const prefix = baseName.startsWith('kelas7') ? 'kelas7-' : 'kelas8-';
  const extCounts = {};
  for (const f of readdirSync(BANK).filter((f) => f.startsWith(prefix) && f.endsWith('.ts'))) {
    const t2 = readFileSync(join(BANK, f), 'utf8');
    const parts2 = t2.split(/(\{\s*id:)/);
    for (let i = 1; i < parts2.length; i += 2) {
      const it = parseBody(parts2[i + 1]);
      if (it) {
        extCounts[it.topik] = extCounts[it.topik] || [0, 0, 0, 0];
        extCounts[it.topik][it.answerIndex] += 1;
      }
    }
  }

  // Rebalance per topik
  for (const topik of [...new Set(parsed.filter(Boolean).map((i) => i.topik))]) {
    const items = parsed.filter((i) => i && i.topik === topik);
    const ext = extCounts[topik] || [0, 0, 0, 0];
    const counts = [0, 0, 0, 0];
    for (const it of items) counts[it.answerIndex] += 1;
    for (let i = 0; i < 4; i++) counts[i] += ext[i];
    let guard = 200;
    while (guard-- > 0) {
      const maxI = counts.indexOf(Math.max(...counts));
      const minI = counts.indexOf(Math.min(...counts));
      if (counts[maxI] - counts[minI] <= 2) break;
      const cand = items.find((i) => i.answerIndex === maxI);
      if (!cand) break;
      [cand.options[cand.answerIndex], cand.options[minI]] = [cand.options[minI], cand.options[cand.answerIndex]];
      cand.answerIndex = minI;
      counts[maxI] -= 1;
      counts[minI] += 1;
      totalSwaps += 1;
    }
    console.log(`${baseName} · ${topik}: sebaran akhir ${counts.join('/')}`);
  }

  // Tulis ulang: ganti baris options & answerIndex pada body yang berubah
  let out = parts[0];
  for (let i = 1; i < parts.length; i += 2) {
    out += parts[i]; // separator asli
    let body = parts[i + 1];
    const it = parsed[(i - 1) / 2];
    if (it) {
      const newOptLine = `options: [${it.options.map((o) => `'${o}'`).join(', ')}]`;
      const newAns = `answerIndex: ${it.answerIndex}`;
      body = body.replace(it.rawOptionsLine, newOptLine).replace(/answerIndex:\s*\d+/, newAns);
    }
    out += body;
  }
  writeFileSync(join(BANK, baseName), out);
}

console.log(`\nTotal pertukaran opsi: ${totalSwaps}`);
