import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

// ============================================================
// DUNIA MATEMATIKA — StatCard (v4.16)
// KARTU STATISTIK KANONIK: satu anatomi untuk semua angka ringkasan
// (dashboard nilai guru, ringkasan analisa butir, dsb.) — sebelumnya
// tiga pola berbeda (padding, ukuran teks, label) untuk komponen
// semantik yang sama.
//   • label   : kapital kecil ber-tracking (identitas dashboard)
//   • value   : angka besar Plus Jakarta Sans (font-display) + tabular
//   • sub     : keterangan kecil opsional di bawah angka
//   • tone    : semantik warna angka (default/emerald/amber/sky/danger)
// Pemakaian: <StatGrid>…<StatCard label value sub />…</StatGrid>
// ============================================================

export type StatTone = 'default' | 'emerald' | 'amber' | 'sky' | 'danger';

const TONE_VALUE: Record<StatTone, string> = {
  default: 'text-slate-900 dark:text-slate-50',
  emerald: 'text-emerald-700 dark:text-emerald-300',
  amber: 'text-amber-700 dark:text-amber-300',
  sky: 'text-sky-700 dark:text-sky-300',
  danger: 'text-rose-600 dark:text-rose-300',
};

export function StatCard({
  label,
  value,
  sub,
  tone = 'default',
  className,
  subClassName,
}: {
  /** label kecil kapital di atas angka (mis. "Siswa", "Rata-rata") */
  label: ReactNode;
  /** nilai utama — angka/teks besar (mis. 32, "92,5%", "0,87") */
  value: ReactNode;
  /** keterangan pendek opsional di bawah nilai */
  sub?: ReactNode;
  /** semantik warna nilai (default = tinta netral) */
  tone?: StatTone;
  /** kelas tambahan kartu (mis. lebar/padding khusus) */
  className?: string;
  /** kelas tambahan baris sub (mis. "hidden sm:block") */
  subClassName?: string;
}) {
  return (
    <div
      className={cn(
        /* v6.0 — hover-lift dihapus: kartu statistik bukan tombol, efek
           "terangkat" saat disentuh membuat pengguna mengira bisa diklik */
        'min-w-0 rounded-2xl border border-slate-200 bg-surface p-3 sm:p-3.5 dark:border-slate-800 dark:bg-slate-900',
        className,
      )}
    >
      <p className="truncate text-xs font-semibold uppercase tracking-[0.12em] text-slate-400 sm:text-xs dark:text-slate-500">
        {label}
      </p>
      <p
        className={cn(
          'font-display mt-1 text-xl font-extrabold leading-tight tabular-nums sm:text-2xl',
          TONE_VALUE[tone],
        )}
      >
        {value}
      </p>
      {sub != null && sub !== '' && (
        <p
          className={cn(
            'mt-1 text-xs font-semibold leading-snug text-slate-400 dark:text-slate-500',
            subClassName,
          )}
        >
          {sub}
        </p>
      )}
    </div>
  );
}

/** Bingkai grid kanonik untuk baris StatCard (2 kolom ponsel → 4 laptop) */
export function StatGrid({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('anim-stagger grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-4', className)}>
      {children}
    </div>
  );
}
