'use client';

// ============================================================
// DUNIA MATEMATIKA — MateriToc (daftar isi sub-materi)
// Sidebar lengket berisi daftar sub-materi: klik → halaman
// menggulir mulus ke seksi itu. Seksi yang sedang dibaca
// otomatis MENYALA (scrollspy via IntersectionObserver).
// · variant="sidebar" → panel lengket (desktop, samping konten)
// · variant="inline"   → daftar di kartu terbuka (mobile)
// Dipakai di halaman materi (mode seksi maupun HTML penuh).
// ============================================================

import { useEffect, useState } from 'react';
import { ListNumbers } from '@/lib/icons';
import { cn } from '@/lib/utils';

export interface TocItem {
  id: string;
  no: number;
  title: string;
}

interface MateriTocProps {
  items: TocItem[];
  /** id seksi yang sedang dibaca — dikendalikan induk (scrollspy) */
  activeId?: string | null;
  /** dipanggil saat item diklik (mis. menutup panel mobile) */
  onNavigate?: (id: string) => void;
  variant?: 'sidebar' | 'inline';
}

export default function MateriToc({ items, activeId, onNavigate, variant = 'sidebar' }: MateriTocProps) {
  if (items.length === 0) return null;

  const go = (id: string) => {
    if (!document.getElementById(id)) return;
    // tutup panel (mobile) DULU — lalu tunggu dua frame: React bisa
    // me-render ulang HTML materi (node lama terganti), jadi elemen
    // DICARI ULANG berdasarkan id pada saat menggulir
    onNavigate?.(id);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  };

  const list = (
    <ol className={cn('flex flex-col', variant === 'sidebar' ? 'gap-0.5' : 'gap-1.5')}>
      {items.map((it) => {
        const active = activeId === it.id;
        return (
          <li key={it.id}>
            <button
              type="button"
              onClick={() => go(it.id)}
              aria-current={active ? 'true' : undefined}
              className={cn(
                'group flex min-h-11 w-full items-center gap-2.5 text-left transition-colors',
                variant === 'sidebar'
                  ? 'rounded-xl px-3 py-2'
                  : 'rounded-xl border border-slate-200 bg-inset px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800',
                active
                  ? variant === 'sidebar'
                    ? 'bg-gradient-to-r from-emerald-600 to-emerald-600 text-white'
                    : 'border-emerald-400 bg-emerald-50/60 dark:border-emerald-600 dark:bg-emerald-950/30'
                  : variant === 'sidebar'
                    ? 'text-slate-600 hover:bg-inset hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                    : 'text-slate-700 hover:border-slate-300 hover:bg-surface dark:text-slate-200 dark:hover:border-slate-500 dark:hover:bg-slate-900/70',
              )}
            >
              <span
                className={cn(
                  'flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-semibold',
                  active
                    ? 'bg-white/25 text-white'
                    : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
                )}
                aria-hidden
              >
                {it.no}
              </span>
              <span
                className={cn(
                  'min-w-0 flex-1 text-sm font-semibold leading-snug',
                  variant === 'inline' && 'line-clamp-2',
                )}
              >
                {it.title}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );

  if (variant === 'inline') return list;

  return (
    <nav aria-label="Daftar sub-materi" className="nice-scroll">
      <p className="flex items-center gap-2 px-3 pb-2 text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-400">
        <ListNumbers className="h-4 w-4" aria-hidden /> Daftar Sub-Materi
      </p>
      {list}
    </nav>
  );
}

/**
 * Scrollspy: id TERAKHIR yang judulnya sudah melewati garis 25%
 * dari atas viewport dianggap seksi aktif — pola klasik daftar isi
 * dokumen, akurat untuk elemen kecil (h2) maupun kartu seksi tinggi.
 */
export function useScrollSpy(ids: string[]): string | null {
  const [active, setActive] = useState<string | null>(ids[0] ?? null);

  useEffect(() => {
    if (ids.length === 0) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset saat daftar berganti sebelum listener terpasang
    setActive(ids[0] ?? null);

    const update = () => {
      const probe = window.innerHeight * 0.25;
      let current = ids[0] ?? null;
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= probe) current = id;
      }
      setActive((prev) => (prev === current ? prev : current));
    };

    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
    // ids digabung sebagai satu kunci agar listener hanya dipasang
    // ulang saat daftar benar-benar berubah
  }, [ids.join('|')]);

  return active;
}
