'use client';

// ============================================================
// DUNIA MATEMATIKA — Navigator nomor soal (mode Latihan)
// Siswa bebas memilih nomor mana pun: lompat ke soal yang belum
// dijawab, atau buka kembali soal yang sudah dijawab (jawaban
// terkunci — hanya bisa dilihat). Status tiap nomor terlihat
// dari warnanya: biru = benar, merah = salah.
//
// DUA BENTUK (v5.0 — strip nomor HP dibuat SANGAT RINGKAS):
// · variant="scroll" (ponsel): SATU baris chip kecil (36px) bergulir
//   mendatar TANPA kepala label — tinggi total ±48px sehingga kartu
//   soal langsung tampil di bawah navbar; nomor aktif otomatis
//   BERGESER ke tengah baris. Hitungan terjawab sudah ada di HUD
//   (kanan atas), jadi tidak perlu diulang di sini.
// · variant="grid" (default, sidebar layar lebar): kisi LEMBAR
//   (wrap) dengan kepala "Daftar Nomor · x/y terjawab" — semua
//   nomor tampil tanpa scroll berapa pun jumlahnya (maks 25 soal);
//   nomor mengalir ke baris baru otomatis, ukuran seragam, dan
//   nomor aktif ditandai cincin.
// ============================================================

import { useEffect, useRef } from 'react';
import type { AnswerRecord } from '@/lib/quiz/types';

interface QuestionNavProps {
  total: number;
  current: number;
  /** status jawaban per nomor soal — null bila belum dijawab */
  answers: (AnswerRecord | null)[];
  /** false pada Mode Tantangan: urutan soal wajib berurutan */
  enabled: boolean;
  onJump: (index: number) => void;
  /** kelas tambahan (v4.4: dipakai menyembunyikan nav utama di layar
   *  lebar yang memakai nav versi sidebar) */
  className?: string;
  /** v4.5: bentuk tampilan — "grid" (sidebar xl) · "scroll" (ponsel) */
  variant?: 'grid' | 'scroll';
}

export default function QuestionNav({ total, current, answers, enabled, onJump, className, variant = 'grid' }: QuestionNavProps) {
  const answeredCount = answers.filter(Boolean).length;
  const rowRef = useRef<HTMLDivElement | null>(null);

  // ---- varian scroll: nomor AKTIF otomatis bergeser ke tengah baris
  // supaya selalu terlihat saat siswa maju soal demi soal ----
  useEffect(() => {
    if (variant !== 'scroll') return;
    const row = rowRef.current;
    if (!row) return;
    const chip = row.children[current] as HTMLElement | undefined;
    if (!chip) return;
    const target = chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2;
    row.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
  }, [current, variant]);

  /** kelas tombol nomor per status jawaban */
  function chipCls(ans: (AnswerRecord | null) | undefined, i: number): string {
    if (ans) {
      // biru = benar, merah = salah
      return ans.outcome === 'correct'
        ? 'bg-emerald-600 text-white border-emerald-600'
        : 'bg-rose-600 text-white border-rose-600';
    }
    if (i === current) {
      return 'bg-surface text-emerald-700 border-emerald-600 ring-2 ring-emerald-500 dark:bg-slate-900 dark:text-emerald-300';
    }
    return 'bg-inset text-slate-500 border-transparent dark:bg-slate-800 dark:text-slate-300';
  }

  return (
    <div
      className={`flex-none rounded-xl border border-slate-200 bg-surface dark:border-slate-800 dark:bg-slate-900 ${
        variant === 'scroll' ? 'px-2 py-1.5' : 'px-2.5 py-2'
      } ${className ?? ''}`}
      role={enabled ? 'navigation' : 'group'}
      aria-label={enabled ? 'Pilih nomor soal' : 'Status nomor soal'}
    >
      {/* kepala "Daftar Nomor · x/y terjawab" — HANYA varian grid
          (sidebar layar lebar). Di ponsel dihapus: hitungan terjawab
          sudah tampil besar di HUD, dan strip nomor harus seramping
          mungkin supaya soal muncul tepat di bawah navbar. */}
      {variant === 'grid' && (
        <div className="mb-1.5 flex items-center justify-between gap-2 px-0.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Daftar Nomor
          </span>
          <span className="text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">
            {answeredCount}/{total} terjawab
          </span>
        </div>
      )}

      {variant === 'scroll' ? (
        /* ---- PONSEL: satu baris chip KECIL bergulir mendatar —
                jempol-friendly, nomor aktif menuju tengah. Chip 36px
                (v5.0: dulu 48px) memangkas tinggi strip ±45% → soal
                tampil hampir menempel di bawah navbar ---- */
        <div
          ref={rowRef}
          className="-mx-0.5 flex gap-1 overflow-x-auto px-0.5 pb-0.5 scrollbar-none"
        >
          {Array.from({ length: total }, (_, i) => {
            const ans = answers[i];
            const isCurrent = i === current;
            return (
              <button
                key={i}
                type="button"
                disabled={!enabled || isCurrent}
                onClick={() => onJump(i)}
                aria-label={
                  isCurrent
                    ? `Soal ${i + 1} (sedang dikerjakan)`
                    : ans
                      ? `Buka kembali Soal ${i + 1} (${ans.outcome === 'correct' ? 'benar' : 'salah'})`
                      : `Kerjakan Soal ${i + 1}`
                }
                aria-current={isCurrent ? 'true' : undefined}
                /* v5.0 — chip 36px ramping di ponsel: strip nomor jadi
                    SATU baris tipis; pindah soal tetap lewat chip ini
                    tapi soal tetap jadi fokus pertama di layar */
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-13 font-semibold tabular-nums transition-colors ${chipCls(
                  ans,
                  i,
                )} ${isCurrent ? 'scale-105' : enabled ? 'hover:border-slate-400 hover:bg-slate-100 dark:hover:border-slate-500 dark:hover:bg-slate-800' : 'cursor-default'} ${
                  enabled ? '' : 'opacity-80'
                }`}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
      ) : (
        /* ---- KISI LEMBAR (sidebar layar lebar): wrap otomatis ke
                baris baru, tanpa scroll ---- */
        <div
          className="grid gap-1.5"
          style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(2.25rem, 1fr))' }}
        >
          {Array.from({ length: total }, (_, i) => {
            const ans = answers[i];
            const isCurrent = i === current;
            return (
              <button
                key={i}
                type="button"
                disabled={!enabled || isCurrent}
                onClick={() => onJump(i)}
                aria-label={
                  isCurrent
                    ? `Soal ${i + 1} (sedang dikerjakan)`
                    : ans
                      ? `Buka kembali Soal ${i + 1} (${ans.outcome === 'correct' ? 'benar' : 'salah'})`
                      : `Kerjakan Soal ${i + 1}`
                }
                aria-current={isCurrent ? 'true' : undefined}
                className={`flex h-9 w-full items-center justify-center rounded-lg border text-13 font-semibold tabular-nums transition-colors ${chipCls(
                  ans,
                  i,
                )} ${
                  isCurrent
                    ? 'scale-105'
                    : enabled
                      ? 'hover:border-slate-400 hover:bg-slate-100 dark:hover:border-slate-500 dark:hover:bg-slate-800'
                      : 'cursor-default'
                } ${enabled ? '' : 'opacity-80'}`}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
