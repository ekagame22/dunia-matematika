// ============================================================
// Sapuan konsistensi sudut tombol — Dunia Matematika v2.9.0
// Semua elemen TOMBOL (raw <button> dan komponen <Button>) memakai
// rounded-xl (12px) yang sama di seluruh situs.
// Kartu/panel tetap rounded-2xl; pil lencana tetap rounded-full.
// ============================================================
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const SRC = '/home/z/my-project/src';
const RADIUS_RE = /\brounded-(md|lg|2xl|3xl|sm)\b/g;
const TAG_RE = /<(button|Button)\b[^>]*?>/gs; // tag pembuka saja (lazy sampai '>' pertama)

/** kumpulkan semua berkas .tsx/.ts secara rekursif */
function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (/\.(tsx|ts)$/.test(name)) out.push(p);
  }
  return out;
}

let filesChanged = 0;
let tokensReplaced = 0;
const detail = [];

for (const file of walk(SRC)) {
  const src = readFileSync(file, 'utf8');
  let count = 0;
  const next = src.replace(TAG_RE, (tag) => {
    const fixed = tag.replace(RADIUS_RE, () => {
      count++;
      return 'rounded-xl';
    });
    return fixed;
  });
  if (count > 0) {
    writeFileSync(file, next);
    filesChanged++;
    tokensReplaced += count;
    detail.push(`${file.replace(SRC + '/', '')}: ${count} token`);
  }
}

console.log(`Berkas berubah : ${filesChanged}`);
console.log(`Token diganti   : ${tokensReplaced}`);
console.log(detail.join('\n'));
