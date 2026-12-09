// Uji langsung pipeline AI generate (tahap 1 saja) — lihat respons mentah model.
import {
  callZai,
  extractJson,
  materiMessages,
  sanitizeMateri,
} from '@/lib/server/ai';

async function main() {
  const msgs = materiMessages(7, 'KPK dan FPB');
  console.log('--- memanggil model (materi, kelas 7, KPK dan FPB) ---');
  let raw: string;
  try {
    raw = await callZai(msgs);
  } catch (e) {
    console.error('CALL FAILED:', e);
    return;
  }
  console.log('--- panjang respons:', raw.length, 'karakter ---');
  console.log('--- 800 karakter pertama ---');
  console.log(raw.slice(0, 800));
  const json = extractJson(raw);
  console.log('--- extractJson:', json === null ? 'NULL' : 'OK (tipe ' + typeof json + ')');
  if (json !== null) {
    const s = sanitizeMateri(json);
    console.log('--- sanitizeMateri:', s === null ? 'NULL' : `OK (${s.sections.length} bagian)`);
    if (s) {
      console.log('judul:', s.title);
      for (const sec of s.sections) {
        console.log(`  bagian: ${sec.judul} — ${sec.contoh.length} contoh`);
        for (const c of sec.contoh.slice(0, 1)) {
          console.log(`    soal: ${c.soal}`);
          console.log(`    langkah: ${c.langkah.join(' | ')}`);
          console.log(`    jawaban: ${c.jawaban}`);
        }
      }
    }
  }
}

void main();
