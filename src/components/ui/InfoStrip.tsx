import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';

// ============================================================
// DUNIA MATEMATIKA — InfoStrip (v4.17)
// STRIP NOTIF RAMPING KANONIK: satu pola untuk semua pesan
// inline (badge sesi guru, peringatan latihan, dsb.) —
// menggantikan kartu tebal yang ditulis tangan di tiap layar
// (border-2 + petak ikon 36-40px + teks 12-14px) yang makan
// tempat dan tidak seragam antar halaman.
//   • SATU BARIS rapih di layar lebar; di ponsel aksi melipat
//     ke baris kedua (paling banyak 2 baris, bukan 3-4)
//   • ikon kecil INLINE mengikuti warna teks tone (bukan petak
//     besar berlatar solid)
//   • tone semantik: emerald | amber | rose | sky | slate
//   • a11y: jangan beri role="status" bila ada tombol di dalam
//     (konten interaktif tidak boleh di live region) — cukup
//     aria-label di elemen pembungkus; pesan pasif tanpa aksi
//     boleh role="status"/role="alert" via props rest.
// ============================================================

export type InfoTone = 'emerald' | 'amber' | 'rose' | 'sky' | 'slate';

const TONE_CLS: Record<InfoTone, string> = {
  emerald:
    'border-emerald-200 bg-emerald-50/80 text-emerald-900 dark:border-emerald-800/80 dark:bg-emerald-950/40 dark:text-emerald-200',
  amber:
    'border-amber-200 bg-amber-50/80 text-amber-900 dark:border-amber-800/80 dark:bg-amber-950/40 dark:text-amber-200',
  rose: 'border-rose-300 bg-rose-50/80 text-rose-900 dark:border-rose-800/80 dark:bg-rose-950/40 dark:text-rose-200',
  sky: 'border-sky-200 bg-sky-50/80 text-sky-900 dark:border-sky-800/80 dark:bg-sky-950/40 dark:text-sky-200',
  slate: 'border-slate-200 bg-surface text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300',
};

export function InfoStrip({
  tone = 'slate',
  icon,
  lead,
  children,
  actions,
  className,
  ...rest
}: {
  /** semantik warna strip (default = netral) */
  tone?: InfoTone;
  /** ikon kecil inline (mis. <Timer className="h-4 w-4" aria-hidden />) */
  icon?: ReactNode;
  /** pengantar tebal di awal pesan (mis. "Akun Guru aktif") */
  lead?: ReactNode;
  /** isi pesan yang menyusul lead */
  children?: ReactNode;
  /** tombol aksi rapat di ujung kanan */
  actions?: ReactNode;
  className?: string;
} & HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-x-2.5 gap-y-1.5 rounded-2xl border px-3 py-2',
        TONE_CLS[tone],
        className,
      )}
      {...rest}
    >
      {icon != null && <span className="shrink-0 leading-none">{icon}</span>}
      {(lead != null || children != null) && (
        <p className="min-w-0 flex-1 text-xs font-semibold leading-relaxed">
          {lead != null && <span className="font-bold">{lead}</span>}
          {children}
        </p>
      )}
      {actions != null && <div className="flex flex-wrap items-center gap-1.5">{actions}</div>}
    </div>
  );
}

export default InfoStrip;
