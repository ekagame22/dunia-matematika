'use client';

// ============================================================
// DUNIA MATEMATIKA — Komponen UI bersama untuk halaman materi
// (SectionHead · kartu contoh soal dengan pembahasan · kartu
// contoh bertahap · kartu kesalahan umum · gambar ilustrasi
// dari internet · daftar cek pemahaman interaktif)
// ============================================================

import { useState, type ReactNode } from 'react';
import Image from 'next/image';
import { AlertTriangle, ArrowLeft, Check, Eye, EyeOff, GraduationCap, HelpCircle, MathOperations } from '@/lib/icons';
import { Button } from '@/components/ui/button';

/**
 * Gambar ilustrasi nyata (folder /images/materi) dengan keterangan.
 * Lazy-load + ukuran responsif supaya halaman tetap ringan.
 */
export function MateriImage({
  src,
  alt,
  caption,
  w = 960,
  h = 640,
}: {
  src: string;
  alt: string;
  caption: string;
  w?: number;
  h?: number;
}) {
  return (
    <figure className="mt-3.5">
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-inset dark:border-slate-700 dark:bg-slate-800">
        <Image
          src={src}
          alt={alt}
          width={w}
          height={h}
          className="h-auto w-full object-cover"
          loading="lazy"
          sizes="(max-width: 768px) 100vw, 672px"
        />
      </div>
      <figcaption className="mt-2 text-center text-xs leading-relaxed text-slate-500 dark:text-slate-400">
        {caption}
      </figcaption>
    </figure>
  );
}

/** Kelas kartu section standar — v4.16: + bayangan navy tipis (kedalaman premium) */
export const CARD_CLS =
  'rounded-2xl border border-slate-200 bg-surface p-4 shadow-xs md:p-5 dark:border-slate-800 dark:bg-slate-900';

export type Accent = 'emerald' | 'amber' | 'teal' | 'rose';

/**
 * Daftar sub-materi lama — kini diganti MateriToc (sidebar
 * lengket + scrollspy) di halaman CustomMateri. Dihapus.
 */

const ACCENT_BG: Record<Accent, string> = {
  emerald: 'bg-emerald-600',
  amber: 'bg-amber-500',
  teal: 'bg-teal-600',
  rose: 'bg-rose-600',
};

const STEP_BG: Record<Accent, string> = {
  emerald: 'bg-emerald-600',
  amber: 'bg-amber-500',
  teal: 'bg-teal-600',
  rose: 'bg-rose-600',
};

const ACCENT_TEXT: Record<Accent, string> = {
  emerald: 'text-emerald-700 dark:text-emerald-400',
  amber: 'text-amber-800 dark:text-amber-400',
  teal: 'text-teal-600 dark:text-teal-400',
  rose: 'text-rose-600 dark:text-rose-400',
};

const ACCENT_SOFT: Record<Accent, string> = {
  emerald: 'bg-emerald-50 dark:bg-emerald-950/40',
  amber: 'bg-amber-50 dark:bg-amber-950/40',
  teal: 'bg-teal-50 dark:bg-teal-950/40',
  rose: 'bg-rose-50 dark:bg-rose-950/40',
};

const ACCENT_BORDER: Record<Accent, string> = {
  emerald: 'border-emerald-300 dark:border-emerald-700',
  amber: 'border-amber-300 dark:border-amber-700',
  teal: 'border-teal-300 dark:border-teal-700',
  rose: 'border-rose-300 dark:border-rose-700',
};

export function SectionHead({ icon, no, title, accent = 'emerald' }: { icon: ReactNode; no: number; title: string; accent?: Accent }) {
  return (
    <div className="flex items-center gap-3">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white ${ACCENT_BG[accent]}`}>
        {icon}
      </span>
      <div className="min-w-0">
        {/* v3.13 — label kecil digelapkan & judul diperbesar: hierarki
            "label kecil → judul besar" kini tegas berjenjang */}
        <div className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
          Sub-materi {no}
        </div>
        <h2 className="text-lg font-bold leading-tight tracking-tight text-slate-900 dark:text-slate-100 md:text-2xl">
          {title}
        </h2>
      </div>
    </div>
  );
}

export interface ExampleData {
  title: string;
  /** persamaan besar yang ditampilkan di kartu (opsional) */
  equation?: string;
  steps: string[];
}

/** Kartu contoh bertahap dengan langkah bernomor */
export function ExampleCard({ ex, accent = 'emerald' }: { ex: ExampleData; accent?: Accent }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-inset p-3.5 dark:border-slate-700 dark:bg-slate-800">
      {ex.equation && (
        <p className="text-center text-lg font-bold tabular-nums text-slate-900 dark:text-slate-100">{ex.equation}</p>
      )}
      <p className={`text-sm font-semibold text-slate-800 dark:text-slate-100 ${ex.equation ? 'mt-2' : ''}`}>{ex.title}</p>
      <ol className="mt-2 list-none space-y-2.5">
        {ex.steps.map((s, i) => (
          <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white ${STEP_BG[accent]}`}>
              {i + 1}
            </span>
            <span className="min-w-0 break-words">{s}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export interface ContohSoalData {
  /** teks soal, mis. "7 + (−9) = ?" */
  soal: string;
  /** cara membaca soal tersebut (data lama — tidak lagi ditampilkan) */
  caraBaca?: string;
  /** langkah-langkah pembahasan */
  langkah: string[];
  /** jawaban akhir */
  jawaban: string;
}

/** Kartu contoh soal lengkap: soal → pembahasan → jawaban */
export function ContohSoalCard({ no, data, accent = 'emerald' }: { no: number; data: ContohSoalData; accent?: Accent }) {
  return (
    <div className={`rounded-xl border-2 bg-surface p-4 dark:bg-slate-900 ${ACCENT_BORDER[accent]}`}>
      <div className="flex items-center gap-2">
        <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-semibold text-white ${STEP_BG[accent]}`}>
          {no}
        </span>
        <span className={`text-xs font-semibold uppercase tracking-[0.14em] ${ACCENT_TEXT[accent]}`}>Contoh Soal {no}</span>
      </div>
      {/* v3.13 — soal & langkah diperbesar 1 tingkat: teks inti materi
          kini sama nyamannya dengan paragraf isi (bukan mini) */}
      <p className="mt-3 text-lg font-bold leading-snug tabular-nums text-slate-900 dark:text-slate-100">
        {data.soal}
      </p>
      <p className="mt-3 text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
        Pembahasan
      </p>
      <ol className="mt-2 list-none space-y-2.5">
        {data.langkah.map((s, i) => (
          <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white ${STEP_BG[accent]}`}>
              {i + 1}
            </span>
            <span className="min-w-0 break-words">{s}</span>
          </li>
        ))}
      </ol>
      <div className={`mt-3.5 flex items-center gap-2 rounded-lg px-3 py-2.5 ${ACCENT_SOFT[accent]}`}>
        <Check className={`h-4 w-4 shrink-0 ${ACCENT_TEXT[accent]}`} aria-hidden />
        <span className="text-15 font-bold tabular-nums text-slate-900 dark:text-slate-100">
          Jawaban: {data.jawaban}
        </span>
      </div>
    </div>
  );
}

export interface MistakeData {
  wrong: string;
  right: string;
  why: string;
}

/** Kartu perbandingan jawaban salah vs benar */
export function MistakeCard({ m }: { m: MistakeData }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-inset p-3 dark:border-slate-700 dark:bg-slate-800">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-lg bg-rose-100 px-2.5 py-1 text-sm font-semibold tabular-nums text-rose-700 line-through decoration-rose-400 decoration-2 dark:bg-rose-950/60 dark:text-rose-400">
          {m.wrong}
        </span>
        <ArrowLeft className="h-3.5 w-3.5 rotate-180 text-slate-400" aria-hidden />
        <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-sm font-semibold tabular-nums text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400">
          {m.right}
        </span>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{m.why}</p>
    </div>
  );
}

export interface CekItemData {
  q: string;
  answer: string;
  why: string;
}

/** Daftar soal cek pemahaman dengan tombol buka/tutup jawaban */
export function CekList({ items, accent = 'emerald' }: { items: CekItemData[]; accent?: Accent }) {
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});
  return (
    <div className="mt-3 flex flex-col gap-2.5">
      {items.map((c, i) => {
        const open = Boolean(revealed[i]);
        return (
          <div
            key={c.q}
            className="rounded-xl border border-slate-200 bg-inset p-3 dark:border-slate-700 dark:bg-slate-800"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-15 font-bold tabular-nums text-slate-800 dark:text-slate-100">{c.q}</p>
              <Button
                size="sm"
                variant={open ? 'outline' : 'default'}
                className="h-8 px-3 text-xs font-semibold"
                onClick={() => setRevealed((r) => ({ ...r, [i]: !r[i] }))}
                aria-expanded={open}
              >
                {open ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" aria-hidden /> Sembunyikan
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" aria-hidden /> Lihat Jawaban
                  </>
                )}
              </Button>
            </div>
            <div
              className={`collapse-grid grid ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
              inert={!open}
            >
              <div className="overflow-hidden">
                <div className="mt-2 rounded-lg bg-surface p-2.5 dark:bg-slate-900">
                  <p className="flex items-center gap-1.5 text-15 font-bold text-emerald-700 dark:text-emerald-400">
                    <Check className="h-4 w-4" aria-hidden /> {c.answer}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{c.why}</p>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Intro singkat di dalam kartu section */
export function SectionIntro({ children }: { children: ReactNode }) {
  return (
    <p className="mt-3 text-base leading-[1.8] text-slate-700 md:text-base dark:text-slate-300">
      {children}
    </p>
  );
}

export interface RumusItem {
  /** rumus utama, mis. "aᵐ · aⁿ = aᵐ⁺ⁿ" */
  rumus: string;
  /** arti / kapan dipakai (1 kalimat ringkas) */
  arti?: string;
}

/**
 * Kotak RUMUS PENTING — kartu rumus yang menonjol & mudah dihafal.
 * Rumus ditampilkan besar di tengah dengan aksen brand; artinya
 * ditulis kecil di bawahnya. Dipakai di materi bawaan, materi
 * guru, dan hasil generate AI.
 */
export function RumusBox({ items, accent = 'emerald', title = 'Rumus Penting' }: { items: RumusItem[]; accent?: Accent; title?: string }) {
  if (items.length === 0) return null;
  return (
    <div className={`mt-3.5 rounded-xl border-2 ${ACCENT_BORDER[accent]} ${ACCENT_SOFT[accent]} p-3.5 md:p-4`}>
      <div className="flex items-center gap-2">
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white ${ACCENT_BG[accent]}`}>
          <MathOperations className="h-4.5 w-4.5" aria-hidden />
        </span>
        <span className={`text-xs font-semibold uppercase tracking-[0.16em] ${ACCENT_TEXT[accent]}`}>{title}</span>
      </div>
      <ul className="mt-2.5 flex flex-col gap-2">
        {items.map((r, i) => (
          <li key={i} className="rounded-lg bg-surface px-3 py-2.5 text-center dark:bg-slate-900">
            {/* v4.9 — break-words + overflow-wrap: rumus panjang membalut
                rapi di dalam kartu, tidak pernah terpotong/ meluber */}
            <p
              className="text-lg font-bold leading-snug tabular-nums break-words text-slate-900 md:text-xl dark:text-slate-50"
              style={{ overflowWrap: 'anywhere' }}
            >
              {r.rumus}
            </p>
            {r.arti && <p className="mt-1 text-13 leading-relaxed text-slate-500 dark:text-slate-400">{r.arti}</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Ikon standar untuk SectionHead */
export const MateriIcons = { AlertTriangle, GraduationCap, HelpCircle };
