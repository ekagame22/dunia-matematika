'use client';

// ============================================================
// DUNIA MATEMATIKA — SegmentedTabs (v4.18)
// Segmented control PILIHAN: tombol aktif mendapat highlight
// yang muncul dengan FADE + SCALE 180ms — sederhana, ringan,
// modern. (Menggantikan SlidingTabs v2.9 yang indikatornya
// MELUNCUR antar tombol: ukur posisi DOM, dua fase transisi,
// rAF ganda, ResizeObserver — semua itu kini tidak diperlukan.)
//
// • role="radiogroup" (bawaan) atau "tablist" via prop
// • highlight bisa memakai kelas khusus per opsi (indicatorClass)
// • tombol pilihan lebar seragam (`fill`) atau mengikuti isi
// • navigasi panah kiri/kanan didukung
// ============================================================

import {
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/utils';

export interface SegmentedOption<T extends string | number> {
  value: T;
  label: ReactNode;
  /** ikon kecil di kiri label (opsional) */
  icon?: ReactNode;
  /** kelas HIGHLIGHT saat opsi ini aktif — mis. 'bg-gradient-brand' */
  indicatorClass?: string;
  /** kelas TEKS tombol saat aktif (default: navy pekat / putih) */
  activeTextClass?: string;
  /** tooltip / judul tombol */
  title?: string;
  /** nonaktifkan satu opsi ini */
  disabled?: boolean;
}

interface SegmentedTabsProps<T extends string | number> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (v: T) => void;
  /** label a11y untuk wadah */
  ariaLabel: string;
  /** semantik: radiogroup (pemilih) atau tablist (tab) */
  role?: 'radiogroup' | 'tablist';
  /** sm = h-9 · md = h-10 · lg = h-11 (default md) */
  size?: 'sm' | 'md' | 'lg';
  /** true = tiap tombol selebar sama (flex-1) */
  fill?: boolean;
  /** inset = wadah lembut berlatar (default) · plain = tanpa latar */
  variant?: 'inset' | 'plain';
  className?: string;
  /** nonaktifkan seluruh kelompok */
  disabled?: boolean;
}

const SIZE_CLS: Record<'sm' | 'md' | 'lg', string> = {
  /* v4.17 — font & padding responsif: di layar sempit (<640px) agak
     kecil supaya label pendek ("Kelas 7", "PDF") tetap UTUH tanpa
     elipsis; tinggi tombol tak berubah (target sentuh tetap lega) */
  sm: 'h-9 rounded-xl text-xs sm:text-13',
  md: 'h-10 rounded-xl text-13 sm:text-sm',
  lg: 'h-11 rounded-xl text-13 sm:text-15',
};

export default function SegmentedTabs<T extends string | number>({
  options,
  value,
  onChange,
  ariaLabel,
  role = 'radiogroup',
  size = 'md',
  fill = false,
  variant = 'inset',
  className,
  disabled = false,
}: SegmentedTabsProps<T>) {
  const activeIdx = options.findIndex((o) => o.value === value);

  /** navigasi panah kiri/kanan antar opsi */
  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (dir === 0) return;
    e.preventDefault();
    const next = options[activeIdx + dir];
    if (next && !next.disabled) onChange(next.value);
  };

  return (
    <div
      role={role}
      aria-label={ariaLabel}
      onKeyDown={onKeyDown}
      className={cn(
        /* v6.0 — min-w-0: wadah boleh menyusut di dalam sel grid/flex
           yang sempit (label lalu terpotot teratur, bukan mendorong
           halaman melebar) */
        'relative flex w-full min-w-0 select-none items-stretch',
        fill ? 'gap-1' : 'gap-1.5',
        /* bg-inset kini ikut tema (lihat globals.css) — tidak perlu
           pasangan dark: manual */
        variant === 'inset' && 'rounded-2xl bg-inset p-1',
        className,
      )}
    >
      {options.map((o) => {
        const active = o.value === value;
        const itemRole = role === 'tablist' ? 'tab' : 'radio';
        const stateProp =
          role === 'tablist' ? { 'aria-selected': active } : { 'aria-checked': active };
        return (
          <button
            key={String(o.value)}
            type="button"
            role={itemRole}
            {...stateProp}
            title={o.title}
            disabled={disabled || o.disabled}
            onClick={() => {
              if (active || disabled || o.disabled) return;
              onChange(o.value);
            }}
            className={cn(
              'no-press relative flex items-center justify-center rounded-xl px-1.5 font-bold sm:px-3',
              SIZE_CLS[size],
              /* v4.17 — min-w-0 saat fill: di layar sangat sempit (320px)
                 tombol flex-1 tidak bisa menyusut di bawah lebar
                 min-content-nya — label span sudah truncate, biarkan
                 tombol menyusut rata */
              fill ? 'min-w-0 flex-1' : 'shrink-0',
              active
                ? cn('text-slate-900 dark:text-white', o.activeTextClass)
                /* v3.13 — opsi NON-AKTIF digelapkan (bukan pudar):
                   jelas bahwa ia tombol hidup yang bisa diklik */
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white',
              (disabled || o.disabled) && 'cursor-not-allowed opacity-50',
            )}
          >
            {/* v4.18 — highlight aktif: fade + scale di DALAM tombolnya
                sendiri; tidak ada lagi pil yang meluncur antar tombol */}
            {active && (
              <span
                aria-hidden
                className={cn(
                  'anim-tab-in absolute inset-0 rounded-xl bg-surface ring-2 ring-slate-200 dark:ring-slate-600/50 dark:bg-slate-700',
                  o.indicatorClass,
                )}
              />
            )}
            <span className="relative z-10 flex min-w-0 items-center gap-1.5">
              {o.icon}
              <span className="min-w-0 truncate whitespace-nowrap">{o.label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
