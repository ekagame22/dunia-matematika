// Uji verifikasi ketepatan matematika generator soal MATERI MTK
// Topik: Bulat (lift), Pangkat, Akar, SPLDV.
// Setiap soal kuis membawa `meta` (input mentah) — skrip ini
// MENGHITUNG ULANG jawaban yang benar secara independen lalu
// membandingkannya dengan jawaban yang dibuat generator.
// Jalankan: bunx tsx scripts/verify-questions.ts

import { generateLevel as genBulat, LEVELS } from '../../src/lib/game/questions';
import { generateLevel as genPangkat } from '../../src/lib/quiz/pangkat';
import { generateLevel as genAkar } from '../../src/lib/quiz/akar';
import { generateLevel as genSpldv } from '../../src/lib/quiz/spldv';
import { sup } from '../../src/lib/quiz/util';
import type { GameMode, QuizQuestion } from '../../src/lib/game/types';

let fail = 0;
let checked = 0;

/** Kedua mode diverifikasi: soal latihan (ringan) & tantangan (berat) */
const MODES: GameMode[] = ['latihan', 'tantangan'];

function expect(cond: boolean, msg: string) {
  checked++;
  if (!cond) {
    fail++;
    console.error('  ✗ ' + msg);
  }
}

// ============================================================
// 1. BILANGAN BULAT (mesin lift) — verifikasi struktural
// ============================================================

const RANGES: Record<number, [number, number]> = {
  1: [0, 10],
  2: [-10, 10],
  3: [-10, 0],
  4: [-15, 15],
  5: [-15, 15],
  6: [-15, 15],
  7: [-15, 15],
};

console.log('=== BILANGAN BULAT (7 level, mesin lift, 2 mode) ===');
for (const cfg of LEVELS) {
  const [lo, hi] = RANGES[cfg.id];
  for (const mode of MODES) {
    for (let s = 0; s < 200; s++) {
      const qs = genBulat(cfg.id, mode);
      expect(qs.length === 10, `L${cfg.id} ${mode}: jumlah soal ${qs.length} ≠ 10`);
      for (const q of qs) {
        expect(q.result === q.addends.reduce((a, b) => a + b, 0), `L${cfg.id} ${mode}: hasil ≠ penjumlahan addends`);
        expect(q.start >= lo && q.start <= hi, `L${cfg.id} ${mode}: start ${q.start} di luar rentang`);
        expect(q.result >= lo && q.result <= hi, `L${cfg.id} ${mode}: result ${q.result} di luar rentang`);
        // segmen konsisten dengan addends
        expect(q.segments.length === q.addends.length - 1, `L${cfg.id} ${mode}: jumlah segmen salah`);
        let cur = q.addends[0];
        for (const seg of q.segments) {
          expect(seg.from === cur && seg.to === cur + seg.addend, `L${cfg.id} ${mode}: segmen tidak kontinu`);
          cur = seg.to;
        }
        // opsi
        expect(q.options.length === 4, `L${cfg.id} ${mode}: opsi ≠ 4`);
        expect(new Set(q.options).size === 4, `L${cfg.id} ${mode}: opsi tidak unik`);
        expect(q.options.includes(q.result), `L${cfg.id} ${mode}: jawaban benar tidak ada di opsi`);
        expect(q.explanation.length > 40, `L${cfg.id} ${mode}: penjelasan terlalu pendek`);
      }
    }
  }
  console.log(`  Level ${cfg.id} (${cfg.name}): 400 sesi (2 mode) OK`);
}

// ============================================================
// 2. Util verifikasi kuis
// ============================================================

function verifyQuizStructure(qs: QuizQuestion[], level: number, topic: string) {
  expect(qs.length === 10, `${topic} L${level}: jumlah soal ${qs.length} ≠ 10`);
  const ids = new Set<string>();
  const prompts = new Set<string>();
  for (const q of qs) {
    ids.add(q.id);
    prompts.add(q.prompt + '|' + (q.context ?? ''));
    expect(q.options.length === 4, `${topic} L${level}: opsi ≠ 4`);
    expect(new Set(q.options).size === 4, `${topic} L${level}: opsi tidak unik: [${q.options}]`);
    expect(q.answerIndex >= 0 && q.answerIndex < 4, `${topic} L${level}: answerIndex tidak valid`);
    expect(q.steps.length >= 2, `${topic} L${level}: langkah pembahasan < 2`);
    expect(q.prompt.includes('?'), `${topic} L${level}: prompt tidak memuat tanda tanya: ${q.prompt}`);
    if (q.kind === 'story') expect(!!q.context && q.context.length > 20, `${topic} L${level}: cerita kosong`);
  }
  expect(ids.size === 10, `${topic} L${level}: id tidak unik`);
  expect(prompts.size >= 8, `${topic} L${level}: variasi soal rendah (${prompts.size}/10 unik)`);
}

function expectAnswer(q: QuizQuestion, expected: string, topic: string) {
  expect(
    q.options[q.answerIndex] === expected,
    `${topic} L${q.level}: jawaban salah — soal "${q.prompt}"${q.context ? ' (' + q.context.slice(0, 50) + '…)' : ''} seharusnya "${expected}", generator memberi "${q.options[q.answerIndex]}"`,
  );
}

// ============================================================
// 3. BILANGAN BERPANGKAT
// ============================================================

function verifyPangkat(q: QuizQuestion) {
  const m = q.meta ?? {};
  const T = m.type as string;
  switch (T) {
    case 'pow': expectAnswer(q, String((m.base as number) ** (m.exp as number)), 'Pangkat'); break;
    case 'mulform': expectAnswer(q, `${m.base}${sup((m.m as number) + (m.n as number))}`, 'Pangkat'); break;
    case 'divform': expectAnswer(q, `${m.base}${sup((m.m as number) - (m.n as number))}`, 'Pangkat'); break;
    case 'numeval': expectAnswer(q, String((m.base as number) ** ((m.m as number) + (m.n as number))), 'Pangkat'); break;
    case 'zero': expectAnswer(q, '1', 'Pangkat'); break;
    case 'negexp': expectAnswer(q, `1/${(m.base as number) ** (m.exp as number)}`, 'Pangkat'); break;
    case 'negbase': expectAnswer(q, String((-(m.base as number)) ** (m.exp as number)), 'Pangkat'); break;
    case 'powform': expectAnswer(q, `${m.base}${sup((m.m as number) * (m.n as number))}`, 'Pangkat'); break;
    case 'poweval': expectAnswer(q, String((m.base as number) ** ((m.m as number) * (m.n as number))), 'Pangkat'); break;
    case 'mixnum': expectAnswer(q, String((m.base as number) ** (m.m as number)), 'Pangkat'); break;
    case 'story-double': expectAnswer(q, String((m.start as number) * 2 ** (m.exp as number)), 'Pangkat'); break;
    case 'story-fold': expectAnswer(q, String(2 ** (m.exp as number)), 'Pangkat'); break;
    case 'story-seq': expectAnswer(q, String((m.base as number) ** ((m.count as number) + 1)), 'Pangkat'); break;
    default: expect(false, `Pangkat: meta type tidak dikenal: ${T}`);
  }
}

console.log('\n=== BILANGAN BERPANGKAT (5 level, mesin kuis, 2 mode) ===');
for (let lv = 1; lv <= 5; lv++) {
  for (const mode of MODES) {
    for (let s = 0; s < 200; s++) {
      const qs = genPangkat(lv, mode);
      verifyQuizStructure(qs, lv, `Pangkat-${mode}`);
      for (const q of qs) verifyPangkat(q);
    }
  }
  console.log(`  Level ${lv}: 400 sesi (2 mode) OK`);
}

// ============================================================
// 4. BENTUK AKAR
// ============================================================

function verifyAkar(q: QuizQuestion) {
  const m = q.meta ?? {};
  const T = m.type as string;
  switch (T) {
    case 'sqrt': {
      const r = m.root as number;
      expectAnswer(q, String(r), 'Akar');
      expect(q.prompt === `√${r * r} = ?`, `Akar: prompt tidak cocok: ${q.prompt} vs √${r * r}`);
      break;
    }
    case 'cbrt': {
      const r = m.root as number;
      expectAnswer(q, String(r), 'Akar');
      expect(q.prompt === `∛${r ** 3} = ?`, `Akar: prompt tidak cocok: ${q.prompt}`);
      break;
    }
    case 'cbrt-rev': {
      const r = m.root as number;
      expectAnswer(q, String(r ** 3), 'Akar');
      expect(q.prompt === `${r}³ = ?`, `Akar: prompt reverse tidak cocok: ${q.prompt}`);
      break;
    }
    case 'cbrt-story': {
      const r = m.root as number;
      expectAnswer(q, String(r), 'Akar');
      expect(Boolean(q.context?.includes(String(r ** 3))), `Akar: volume di cerita tidak cocok: ${q.context}`);
      break;
    }
    case 'simplify': {
      const k = m.k as number;
      const mm = m.m as number;
      expectAnswer(q, `${k}√${mm}`, 'Akar');
      expect(q.prompt.includes(`√${k * k * mm}`), `Akar: radikand tidak cocok: ${q.prompt}`);
      expect(!Number.isInteger(Math.sqrt(mm)), `Akar: radikand sisa masih kuadrat sempurna: √${mm}`);
      break;
    }
    case 'sqside': {
      const k = m.k as number;
      const mm = m.m as number;
      expectAnswer(q, `${k}√${mm}`, 'Akar');
      expect(Boolean(q.context?.includes(String(k * k * mm))), `Akar: luas di cerita tidak cocok: ${q.context}`);
      expect(!Number.isInteger(Math.sqrt(mm)), `Akar: radikand sisa masih kuadrat sempurna: √${mm}`);
      break;
    }
    case 'add': {
      const a = m.a as number;
      const b = m.b as number;
      const mm = m.m as number;
      expectAnswer(q, `${a + b}√${mm}`, 'Akar');
      expect(q.prompt === `${a}√${mm} + ${b}√${mm} = ?`, `Akar: prompt tidak cocok: ${q.prompt}`);
      break;
    }
    case 'mulroots': {
      const x = m.m as number;
      const y = m.n as number;
      const prod = x * y;
      expect(Number.isInteger(Math.sqrt(prod)), `Akar: m×n bukan kuadrat sempurna: ${prod}`);
      expectAnswer(q, String(Math.round(Math.sqrt(prod))), 'Akar');
      break;
    }
    case 'sq': {
      const a = m.a as number;
      const mm = m.m as number;
      expectAnswer(q, String(a * a * mm), 'Akar');
      break;
    }
    case 'mulcoeff': {
      const a = m.a as number;
      const b = m.b as number;
      const mm = m.m as number;
      expectAnswer(q, String(a * b * mm), 'Akar');
      break;
    }
    case 'rat': {
      const c = m.c as number;
      const mm = m.m as number;
      expectAnswer(q, `${c}√${mm}`, 'Akar');
      expect(q.prompt === `${c * mm}/√${mm} = ?`, `Akar: prompt tidak cocok: ${q.prompt}`);
      break;
    }
    case 'rectarea': {
      const x = m.m as number;
      const y = m.n as number;
      const prod = x * y;
      expect(Number.isInteger(Math.sqrt(prod)), `Akar: luas bukan kuadrat sempurna: ${prod}`);
      expectAnswer(q, String(Math.round(Math.sqrt(prod))), 'Akar');
      break;
    }
    default: expect(false, `Akar: meta type tidak dikenal: ${T}`);
  }
}

console.log('\n=== BENTUK AKAR (5 level, mesin kuis, 2 mode) ===');
for (let lv = 1; lv <= 5; lv++) {
  for (const mode of MODES) {
    for (let s = 0; s < 200; s++) {
      const qs = genAkar(lv, mode);
      verifyQuizStructure(qs, lv, `Akar-${mode}`);
      for (const q of qs) verifyAkar(q);
    }
  }
  console.log(`  Level ${lv}: 400 sesi (2 mode) OK`);
}

// ============================================================
// 5. SPLDV
// ============================================================

function verifySpldv(q: QuizQuestion) {
  const m = q.meta ?? {};
  const T = m.type as string;
  switch (T) {
    case 'sub': {
      const s = m.s as number;
      const a = m.a as number;
      const form = m.form as string;
      const ask = m.ask as string;
      if (form === 'x+y') {
        expectAnswer(q, String(s - a), 'SPLDV');
        expect(q.prompt.includes(`x + y = ${s}`) && q.prompt.includes(`x = ${a}`), `SPLDV: prompt tidak cocok: ${q.prompt}`);
      } else if (form === 'x-y') {
        expectAnswer(q, String(s + a), 'SPLDV');
        expect(q.prompt.includes(`x − y = ${s}`) && q.prompt.includes(`y = ${a}`), `SPLDV: prompt tidak cocok: ${q.prompt}`);
      } else {
        expectAnswer(q, String(s - 2 * a), 'SPLDV');
        expect(q.prompt.includes(`2x + y = ${s}`) && q.prompt.includes(`x = ${a}`), `SPLDV: prompt tidak cocok: ${q.prompt}`);
      }
      expect(ask === 'x' || ask === 'y', 'SPLDV: ask tidak valid');
      break;
    }
    case 'elim': {
      const s = m.s as number;
      const d = m.d as number;
      const ask = m.ask as string;
      const x = (s + d) / 2;
      const y = (s - d) / 2;
      expect(Number.isInteger(x) && Number.isInteger(y), `SPLDV: solusi tidak bulat: x=${x}, y=${y}`);
      expectAnswer(q, String(ask === 'x' ? x : y), 'SPLDV');
      expect(x + y === s && x - y === d, `SPLDV: solusi tidak memenuhi sistem: x=${x} y=${y}`);
      break;
    }
    case 'subst': {
      const k = m.k as number;
      const b = m.b as number;
      const x = m.x as number;
      const ask = m.ask as string;
      const y = k * x + b;
      expect(Number.isInteger(y), `SPLDV: y tidak bulat: ${y}`);
      expectAnswer(q, String(ask === 'x' ? x : y), 'SPLDV');
      expect(x + y === x + k * x + b, `SPLDV: substitusi tidak konsisten`);
      break;
    }
    case 'expr': {
      const s = m.s as number;
      const d = m.d as number;
      const a = m.a as number;
      const b = m.b as number;
      const x = (s + d) / 2;
      const y = (s - d) / 2;
      expect(Number.isInteger(x) && Number.isInteger(y), `SPLDV: solusi tidak bulat`);
      expectAnswer(q, String(a * x + b * y), 'SPLDV');
      break;
    }
    case 'story-sumdiff': {
      const s = m.s as number;
      const d = m.d as number;
      const ask = m.ask as string;
      const larger = (s + d) / 2;
      const smaller = (s - d) / 2;
      expect(Number.isInteger(larger) && Number.isInteger(smaller), `SPLDV: solusi cerita tidak bulat`);
      expectAnswer(q, String(ask === 'x' ? larger : smaller), 'SPLDV');
      expect(larger + smaller === s && larger - smaller === d, `SPLDV: cerita tidak konsisten`);
      break;
    }
    case 'story-price': {
      const P = m.p as number;
      const B = m.b as number;
      const ask = m.ask as string;
      const t1 = 2 * P + B;
      const t2 = P + B;
      const fmt = (n: number) => n.toLocaleString('id-ID');
      expect(t1 - t2 === P, `SPLDV: eliminasi harga tidak konsisten`);
      expectAnswer(q, String(ask === 'p' ? P : B), 'SPLDV');
      expect(Boolean(q.context?.includes(fmt(t1)) && q.context?.includes(fmt(t2))), `SPLDV: harga di cerita tidak cocok: ${q.context}`);
      break;
    }
    case 'story-rect': {
      const K = m.perim as number;
      const d = m.d as number;
      const p = (K / 2 + d) / 2;
      const l = (K / 2 - d) / 2;
      expect(Number.isInteger(p) && Number.isInteger(l), `SPLDV: dimensi tidak bulat: p=${p} l=${l}`);
      expect(2 * (p + l) === K && p - l === d, `SPLDV: persegi panjang tidak konsisten`);
      expectAnswer(q, String(p), 'SPLDV');
      break;
    }
    default: expect(false, `SPLDV: meta type tidak dikenal: ${T}`);
  }
}

console.log('\n=== SPLDV (5 level, mesin kuis, 2 mode) ===');
for (let lv = 1; lv <= 5; lv++) {
  for (const mode of MODES) {
    for (let s = 0; s < 200; s++) {
      const qs = genSpldv(lv, mode);
      verifyQuizStructure(qs, lv, `SPLDV-${mode}`);
      for (const q of qs) verifySpldv(q);
    }
  }
  console.log(`  Level ${lv}: 400 sesi (2 mode) OK`);
}

// ============================================================
// Ringkasan
// ============================================================

console.log('\n------------------------------------------');
if (fail === 0) {
  console.log(`✓ SEMUA UJI LULUS — ${checked} pemeriksaan (7 level bulat + 3×5 level kuis × 2 mode × 200 sesi × 10 soal = 88.000 soal terverifikasi)`);
} else {
  console.log(`✗ ${fail} dari ${checked} pemeriksaan GAGAL`);
  process.exit(1);
}
