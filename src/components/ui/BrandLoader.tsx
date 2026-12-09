// ============================================================
// DUNIA MATEMATIKA — BrandLoader (versi ringkas)
// Layar loading seragam seluruh situs, sesuai permintaan guru:
// SIMPLE — hanya LINGKARAN berputar + teks "Dunia Matematika"
// + label status kecil. Tanpa logo, tanpa animasi lain.
// Ukuran: lg = layar penuh · md = seksi/kartu · sm = baris.
// Animasi menghormati prefers-reduced-motion (lihat .loader-circle).
// ============================================================

import { cn } from '@/lib/utils';

type BrandLoaderProps = {
  /** teks status, mis. "Memuat materi…" */
  label?: string;
  /** lg = layar penuh · md = seksi · sm = baris kecil */
  size?: 'lg' | 'md' | 'sm';
  /** kelas tambahan untuk pembungkus (mis. min-h-dvh bg-page-grad) */
  className?: string;
};

const SIZE = {
  lg: {
    circle: 'h-14 w-14 loader-circle-lg',
    pad: 'gap-4 py-24',
    title: 'text-15 tracking-[0.14em]',
    label: 'text-xs',
    row: false,
  },
  md: {
    circle: 'h-10 w-10 loader-circle-md',
    pad: 'gap-3 py-14',
    title: 'text-xs tracking-[0.12em]',
    label: 'text-xs',
    row: false,
  },
  sm: {
    circle: 'h-5 w-5 loader-circle-sm',
    pad: 'gap-2 py-8',
    title: 'text-xs tracking-[0.1em]',
    label: 'text-xs',
    row: true,
  },
} as const;

export function BrandLoader({ label = 'Memuat…', size = 'md', className }: BrandLoaderProps) {
  const cfg = SIZE[size];
  return (
    <div
      role="status"
      aria-label={`Memuat: ${label}`}
      className={cn(
        'flex flex-wrap items-center justify-center',
        cfg.row ? 'flex-row gap-2.5' : 'flex-col',
        cfg.pad,
        className,
      )}
    >
      {/* lingkaran berputar — sederhana & tenang */}
      <span className={cn('loader-circle', cfg.circle)} aria-hidden />

      <div className={cn('flex flex-col items-center', cfg.row && 'items-start')}>
        <p className={cn('font-bold text-slate-600 dark:text-slate-300', cfg.title)}>
          Dunia Matematika
        </p>
        <p className={cn('font-bold text-slate-400 dark:text-slate-500', cfg.label)}>{label}</p>
      </div>
    </div>
  );
}
