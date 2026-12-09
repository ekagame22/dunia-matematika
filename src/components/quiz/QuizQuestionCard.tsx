'use client';

// ============================================================
// DUNIA MATEMATIKA — Kartu soal untuk topik kuis (pangkat · akar · SPLDV)
// Menampilkan nomor soal, konteks cerita (bila ada), dan
// pertanyaan utama.
//
// UKURAN ADAPTIF: pertanyaan singkat (mis. "2⁴ × 2² = ?") tampil
// BESAR & di tengah; soal cerita yang panjang otomatis mengecil
// ke ukuran nyaman dibaca dan RATA KIRI (rata tengah untuk
// paragraf panjang membuat sulit dibaca) — kartu ikut
// MEMANJANG, tidak pernah terpotong.
// ============================================================

import { memo, useMemo } from 'react';
import { BookOpen } from '@/lib/icons';
import ZoomGambar from '@/components/ui/ZoomGambar';
import { sanitizeMateriHtmlDeep } from '@/lib/sanitize-html';
import type { LevelConfig, QuizQuestion } from '@/lib/quiz/types';

interface QuizQuestionCardProps {
  q: QuizQuestion;
  no: number;
  total: number;
  cfg: LevelConfig;
  answered: boolean;
}

/** Golongan ukuran teks pertanyaan — dari panjang efektifnya */
function classifyPrompt(prompt: string): 'short' | 'medium' | 'long' {
  const len = String(prompt ?? '')
    .replace(/<[^>]+>/g, '') // abaikan tag HTML saat mengukur
    .replace(/\s+/g, ' ')
    .trim().length;
  if (len > 90) return 'long'; // kalimat cerita panjang → rata kiri, font baca
  if (len > 34) return 'medium'; // kalimat pendek → font sedang
  return 'short'; // ekspresi matematika → font besar
}

const PROMPT_CLS: Record<'short' | 'medium' | 'long', string> = {
  short: 'text-center text-2xl leading-snug md:text-3xl',
  medium: 'text-center text-lg leading-snug md:text-xl',
  long: 'text-left text-base leading-relaxed md:text-lg',
};

function QuizQuestionCardBase({ q, no, total, cfg, answered }: QuizQuestionCardProps) {
  const tier = classifyPrompt(q.prompt);
  const promptCls = `${PROMPT_CLS[tier]} break-words font-bold tabular-nums text-slate-900 dark:text-slate-50`;

  // v4: sanitasi berat (regex + DOMParser + tree-walk) HANYA dijalankan
  // saat soal berganti — bukan di setiap render layar pengerjaan
  const safeHtml = useMemo(
    () => (q.promptHtml ? sanitizeMateriHtmlDeep(q.prompt) : ''),
    [q.promptHtml, q.prompt],
  );

  return (
    <div
      className={`flex-none rounded-2xl border-2 bg-surface p-3 md:p-4 dark:bg-slate-900 ${
        answered ? 'border-slate-200 dark:border-slate-800' : 'border-emerald-200 dark:border-emerald-800'
      }`}
      aria-live="polite"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 md:text-xs dark:text-slate-400">
          <BookOpen className="h-3.5 w-3.5" aria-hidden />
          Soal {no}/{total}
        </span>
      </div>

      {/* kalimat cerita (bila ada) — blok bacaan; ikut memanjang,
          baris baru yang guru tulis tetap terjaga */}
      {q.context && (
        <p
          className="mt-2.5 rounded-xl border border-slate-200 bg-inset px-3 py-2.5 text-sm leading-relaxed text-slate-600 whitespace-pre-line break-words md:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          style={{ overflowWrap: 'anywhere' }}
        >
          {q.context}
        </p>
      )}

      {/* pertanyaan utama — teks polos, atau HTML tersanitasi bila
          guru menulis soal kaya (pecahan/tabel/gambar).
          Konten HTML selalu rata kiri (materi-html memformat blok
          bacaan sendiri), konten polos menyesuaikan panjang teks. */}
      {q.promptHtml ? (
        <div
          className={`materi-html mt-3 break-words ${tier === 'short' ? 'text-center' : 'text-left'}`}
          // isi SUDAH tersanitasi oleh sanitizeMateriHtml (whitelist ketat)
          dangerouslySetInnerHTML={{ __html: safeHtml }}
        />
      ) : (
        <p className={`mt-3 whitespace-pre-line ${promptCls}`} style={{ overflowWrap: 'anywhere' }}>
          {q.prompt}
        </p>
      )}

      {/* gambar pendukung dari guru (bila ada) — diagram/foto soal;
          v4.13: KLIK untuk memperbesar (zoom di titik yang diklik) */}
      {q.image && (
        <ZoomGambar
          src={q.image}
          alt={`Gambar pendukung soal ${no}`}
          judul={`Gambar soal ${no}${total > 1 ? ` dari ${total}` : ''}`}
          className="mx-auto mt-3 block max-h-52 w-auto max-w-full rounded-xl border border-slate-200 bg-inset object-contain p-1.5 md:max-h-64 dark:border-slate-700 dark:bg-slate-800"
        />
      )}
    </div>
  );
}

// v4: kartu di-memo — re-render layar (jawab soal, buka dialog) tidak
// lagi mengulang sanitasi/diff kartu soal yang sama
export default memo(QuizQuestionCardBase);
