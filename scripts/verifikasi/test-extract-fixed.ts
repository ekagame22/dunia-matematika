// Uji extractJson (sudah diperbaiki) pada sampel rusak nyata + pipeline penuh.
import { readFileSync } from 'node:fs';
import { extractJson, sanitizeMateri } from '@/lib/server/ai';

// 1) sampel rusak nyata yang tadi GAGAL
const raw = readFileSync('/home/z/my-project/scripts/hasil/raw-materi.json', 'utf8');
const j = extractJson(raw);
console.log('sampel rusak lama → extractJson:', j === null ? 'NULL' : 'OK');
if (j !== null) {
  const s = sanitizeMateri(j);
  console.log('  sanitizeMateri:', s ? `OK — ${s.sections.length} bagian, ${s.sections.reduce((n, x) => n + x.contoh.length, 0)} contoh` : 'NULL');
}

// 2) berbagai pola rusak buatan
const cases: [string, string][] = [
  ['kunci tanpa kutip+titikdua', `{"title": "T", "sections": [{"judul": "A", "penjelasan "Isi", "contoh": []}]}`],
  ['kunci titikdua hilang', `{"title": "T", "sections": [{"judul" "A", "penjelasan": "Isi", "contoh": []}]}`],
  ['koma buntut', `{"title": "T", "sections": [],}`],
  ['blok kode', '```json\n{"title": "T", "sections": []}\n```'],
  ['answerIndex tanpa kutip', `{"items": [{"prompt": "p", "options": ["1","2","3","4"], "answerIndex 0, "steps": ["s"]}]}`],
];
for (const [name, input] of cases) {
  const r = extractJson(input);
  console.log(`pola "${name}":`, r === null ? 'GAGAL' : 'OK');
}

// 3) JSON valid tidak boleh berubah
const valid = `{"title": "T", "sections": [{"judul": "A", "penjelasan": "P", "contoh": []}]}`;
const v = extractJson(valid) as { title: string } | null;
console.log('JSON valid tetap OK:', v?.title === 'T' ? 'YA' : 'TIDAK');
