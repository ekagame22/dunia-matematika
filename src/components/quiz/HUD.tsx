'use client';

// ============================================================
// DUNIA MATEMATIKA — HUD (bilah info pengerjaan latihan)
// Nama latihan · jenis (latihan/ulangan) · progres soal · TIMER ·
// suara · tema. Nilai disembunyikan — hanya progres TERJAWAB.
// TIMER selalu terlihat (header sticky) — merah & BERKEDIP saat
// sisa ≤ 5 menit, berdenyut saat ≤ 1 menit.
// ============================================================

import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ClipboardCheck, ClipboardPen, Moon, Sun, Timer } from '@/lib/icons';
import type { AnswerRecord, LevelConfig } from '@/lib/quiz/types';

interface HUDProps {
  cfg: LevelConfig;
  /** jenis latihan: latihan biasa / ulangan (evaluasi) */
  kind?: 'latihan' | 'ulangan';
  qi: number;
  total: number;
  /** status jawaban per nomor soal — null bila belum dijawab */
  answers: (AnswerRecord | null)[];
  /** TENGGAT (epoch ms) — null/undefined bila latihan tanpa timer.
   *  v4: detak hitung mundur HIDUP DI HUD — tiap detik hanya
   *  HUD (bilah kepala) yang dirender ulang, bukan seluruh layar
   *  pengerjaan (kartu soal + opsi + navigator tetap diam). */
  deadline?: number | null;
  /** dipanggil saat waktu HABIS (auto-kirim) — sekali saja */
  onTimeUp?: () => void;
  /** dipanggil saat sisa melintasi 30 / 10 / 5 menit (dialog pengingat) */
  onWarn?: (menit: 30 | 10 | 5) => void;
  dark: boolean;
  onBack: () => void;
  onToggleTheme: () => void;
}

/** Format detik → "mm:ss" */
function fmt(totalSec: number): string {
  const s = Math.max(0, totalSec);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export default function HUD({
  cfg,
  kind = 'latihan',
  qi,
  total,
  answers,
  deadline,
  onTimeUp,
  onWarn,
  dark,
  onBack,
  onToggleTheme,
}: HUDProps) {
  const answeredCount = answers.filter(Boolean).length;

  // ---------- TIMER (v4: detak milik HUD — hemat render) ----------
  /** sisa detik — null bila tanpa timer */
  const [timeLeft, setTimeLeft] = useState<number | null>(() =>
    deadline != null ? Math.ceil((deadline - Date.now()) / 1000) : null,
  );
  useEffect(() => {
    if (deadline == null) return;
    if (timeLeft !== null && timeLeft <= 0) {
      // waktu habis → auto-kirim (lewat callback, sekali saja)
      const t = setTimeout(() => onTimeUp?.(), 0);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setTimeLeft(Math.ceil((deadline - Date.now()) / 1000)), 1000);
    return () => clearTimeout(t);
  }, [timeLeft, deadline, onTimeUp]);

  // ---------- PENGINGAT sisa waktu (30 / 10 / 5 menit) ----------
  // hanya muncul saat MELINTASI ambang dari atas (bukan saat baru
  // mulai/dilanjutkan dari draf yang sudah lewat ambangnya)
  const prevLeftRef = useRef<number | null>(null);
  const warnedRef = useRef<Set<number>>(new Set());
  useEffect(() => {
    if (timeLeft === null) return;
    const prev = prevLeftRef.current;
    prevLeftRef.current = timeLeft;
    if (prev === null) return;
    for (const ambang of [1800, 600, 300]) {
      if (!warnedRef.current.has(ambang) && prev > ambang && timeLeft <= ambang && timeLeft > 0) {
        warnedRef.current.add(ambang);
        onWarn?.(ambang === 1800 ? 30 : ambang === 600 ? 10 : 5);
      }
    }
  }, [timeLeft, onWarn]);

  // ---------- status TIMER untuk warna bilah ----------
  const showTimer = typeof timeLeft === 'number';
  /** sisa ≤ 5 menit → merah + KELAP-KELIP (permintaan guru) */
  const timeWarn = typeof timeLeft === 'number' && timeLeft <= 300;
  /** sisa ≤ 1 menit → merah + berdenyut (semakin mendesak) */
  const timeCrit = typeof timeLeft === 'number' && timeLeft <= 60;

  /** kelas timer desktop: polos biasa / pil merah berkedip saat menipis */
  const timerBox =
    timeWarn || timeCrit
      ? timeCrit
        ? 'anim-pulse-soft flex items-center gap-1.5 rounded-xl bg-rose-600 px-2.5 py-1 text-white'
        : 'anim-blink flex items-center gap-1.5 rounded-xl bg-rose-600 px-2.5 py-1 text-white'
      : 'flex flex-col items-end';
  const timerValue =
    timeWarn || timeCrit
      ? 'flex items-center gap-1 text-lg font-extrabold leading-none tabular-nums md:text-2xl'
      : 'text-lg font-bold leading-none tabular-nums text-slate-700 md:text-2xl dark:text-slate-200';

  const dots = Array.from({ length: total }, (_, i) => {
    const a = answers[i];
    if (a) {
      // v7.2.0 — NETRAL: titik hanya menandai "sudah dijawab" (biru
      // sapphire seragam). Benar/salah tidak ditunjukkan saat ujian —
      // hasil baru muncul setelah jawaban dikirim.
      return 'bg-emerald-600';
    }
    if (i === qi) return 'bg-slate-900 animate-pulse dark:bg-slate-100';
    return 'bg-slate-200 dark:bg-slate-700';
  });

  const iconBtn =
    'flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-page hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 md:h-9 md:w-9';

  return (
    <header className="z-30 flex-none border-b border-slate-200 bg-surface px-2 py-1.5 md:px-4 md:py-2 dark:border-slate-800 dark:bg-slate-900">
      {/* v4.16 — bingkai lebar disamakan PERSIS dengan <main> layar
          pengerjaan (QuizGameplay): header & konten selalu segaris */}
      <div className="mx-auto flex w-full max-w-3xl items-center gap-1.5 md:max-w-4xl md:gap-3 lg:max-w-6xl xl:max-w-7xl 2xl:max-w-[1440px]">
        <button type="button" onClick={onBack} aria-label="Keluar dari pengerjaan" className={iconBtn}>
          <ArrowLeft className="h-5 w-5" aria-hidden />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm font-semibold text-slate-800 md:text-base dark:text-slate-100">
              {cfg.name}
            </span>
            <span
              className={`flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold uppercase tracking-wide md:text-xs ${
                kind === 'ulangan'
                  ? 'bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300'
                  : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
              }`}
            >
              {kind === 'ulangan' ? (
                <ClipboardCheck className="h-3 w-3" aria-hidden />
              ) : (
                <ClipboardPen className="h-3 w-3" aria-hidden />
              )}
              {kind === 'ulangan' ? 'Ulangan' : 'Penilaian'}
            </span>
          </div>
          <div className="mt-1 hidden items-center gap-1.5 md:flex" aria-label="Progres soal">
            {dots.map((c, i) => (
              <span key={i} className={`h-2 w-2 rounded-full ${c}`} aria-hidden />
            ))}
          </div>
        </div>

        {/* TIMER — selalu terlihat di header sticky; merah berkedip
            saat sisa ≤ 5 menit supaya siswa segera menyadari */}
        {showTimer && (
          <div
            role="timer"
            aria-label={`Sisa waktu ${fmt(timeLeft ?? 0)}${timeWarn ? ' — segera selesaikan!' : ''}`}
            className={`hidden shrink-0 text-right sm:block ${timerBox}`}
          >
            {timeWarn || timeCrit ? (
              <span className={timerValue}>
                <Timer className="h-4 w-4 md:h-5 md:w-5" aria-hidden />
                {fmt(timeLeft ?? 0)}
              </span>
            ) : (
              <>
                <div className="text-xs font-semibold tracking-[0.14em] text-slate-500 md:text-xs dark:text-slate-400">
                  WAKTU
                </div>
                <div className={timerValue}>{fmt(timeLeft ?? 0)}</div>
              </>
            )}
          </div>
        )}

        <div className="shrink-0 text-right">
          <div className="text-xs font-semibold tracking-[0.14em] text-slate-500 md:text-xs dark:text-slate-400">
            TERJAWAB
          </div>
          <div
            key={answeredCount}
            className="anim-pop text-lg font-bold leading-none tabular-nums text-slate-900 md:text-2xl dark:text-slate-50"
          >
            {answeredCount}
            <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">/{total}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={dark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
          className={`${iconBtn} hidden sm:flex`}
        >
          {dark ? <Sun className="h-5 w-5" aria-hidden /> : <Moon className="h-5 w-5" aria-hidden />}
        </button>
      </div>

      {/* Baris kedua: mobile — titik progres + timer kompak */}
      <div className="mx-auto mt-1.5 flex w-full max-w-6xl items-center gap-2 sm:hidden xl:max-w-7xl 2xl:max-w-[1440px]">
        <div className="flex flex-1 items-center gap-1" aria-hidden>
          {dots.map((c, i) => (
            <span key={i} className={`h-1.5 w-1.5 rounded-full ${c}`} />
          ))}
        </div>
        {showTimer && (
          <span
            role="timer"
            aria-label={`Sisa waktu ${fmt(timeLeft ?? 0)}${timeWarn ? ' — segera selesaikan!' : ''}`}
            className={`
              flex shrink-0 items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-semibold tabular-nums
              ${
                timeCrit
                  ? 'anim-pulse-soft bg-rose-600 text-white'
                  : timeWarn
                    ? 'anim-blink bg-rose-600 text-white'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
              }
            `}
          >
            <Timer className="h-3 w-3" aria-hidden />
            {fmt(timeLeft ?? 0)}
          </span>
        )}
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={dark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-slate-500 dark:text-slate-400"
        >
          {dark ? <Sun className="h-4 w-4" aria-hidden /> : <Moon className="h-4 w-4" aria-hidden />}
        </button>
      </div>
    </header>
  );
}
