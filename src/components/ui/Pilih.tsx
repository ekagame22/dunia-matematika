'use client';

// ============================================================
// DUNIA MATEMATIKA — Pilih (v3.16.1)
// Dropdown kustom modern pengganti <select> native — desain 2D
// flat konsisten dengan aplikasi: pemicu border-2 rounded-xl,
// panel popover rapi dengan opsi terpilih bertanda centang,
// dukungan penuh papan tik (panah/Enter/Esc) + gelap-mode.
//   • size="md"  → formulir panel guru (h-11)
//   • size="xs"  → sel tabel rapat (h-8, teks tengah)
//   • kosong     → pemicu bergaris putus-putus (belum dipilih)
//
// POSISI PANEL (v3.16.1 — perbaikan "panel terlalu jauh"):
// Panel dirender lewat PORTAL ke document.body, bukan di dalam
// pohon layar. Alasannya: ancestor seperti .anim-screen /
// .anim-fade-up memakai will-change:transform & keyframes
// transform — menurut spesifikasi CSS itu menjadikan ancestor
// "containing block" bagi position:fixed, sehingga panel lama
// terlempar jauh dari pemicunya begitu halaman digulir.
// Tinggi panel diukur SESUNGGUHNYA setelah render (bukan
// estimasi), lalu dipasang menempel 4px dari pemicu — membalik
// ke atas presisi bila ruang bawah kurang. Menggulir DI DALAM
// panel dibiarkan; gulir di luar/resize menutup panel.
// ============================================================

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from '@/lib/icons';

export interface OpsiPilih {
  value: string;
  label: string;
  /** keterangan kecil di bawah label (opsional) */
  ket?: string;
}

interface PilihProps {
  id?: string;
  value: string;
  onChange: (v: string) => void;
  options: OpsiPilih[];
  /** teks placeholder saat kosong */
  placeholder?: string;
  size?: 'md' | 'xs';
  /** perataan isi pemicu: kiri (formulir) / tengah (sel tabel) */
  align?: 'left' | 'center';
  disabled?: boolean;
  /** aria-label untuk pemicu */
  ariaLabel?: string;
  className?: string;
  /** lebar panel popover (px) — default mengikuti lebar pemicu */
  panelWidth?: number;
}

export default function Pilih({
  id,
  value,
  onChange,
  options,
  placeholder = '— pilih —',
  size = 'md',
  align = 'left',
  disabled = false,
  ariaLabel,
  className = '',
  panelWidth,
}: PilihProps) {
  const [buka, setBuka] = useState(false);
  /** v7.3.0 — panel sedang memudar keluar (masih terpasang ±160ms):
      dulu panel hilang MENDADAK saat ditutup — dropdown terasa kaku */
  const [menutup, setMenutup] = useState(false);
  const timerMenutup = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [fokusIdx, setFokusIdx] = useState(-1);
  const [keAtas, setKeAtas] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const pemicuRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  // posisi awal: tersembunyi di luar layar; posisi final dipasang
  // lewat DOM murni di layout-effect (tanpa setState dalam efek)
  const [pos, setPos] = useState<CSSProperties>({ visibility: 'hidden' });
  const idPanel = useId();

  const terpilih = options.find((o) => o.value === value) ?? null;
  const kosong = !terpilih;

  // buka panel — lebar dihitung langsung dari pemicu saat klik;
  // arah seluncur diperkirakan di sini (hanya animasi ±4px —
  // posisi sesungguhnya tetap diukur presisi di layout-effect)
  const bukaPanel = () => {
    const el = pemicuRef.current;
    const r = el?.getBoundingClientRect();
    const w = panelWidth ? Math.max(panelWidth, 64) : Math.max(r?.width ?? 140, 140);
    const est = Math.min(256, options.length * (size === 'md' ? 40 : 34) + 12);
    setKeAtas(r != null && window.innerHeight - 8 - r.bottom < est);
    const idx = options.findIndex((o) => o.value === value);
    setFokusIdx(idx >= 0 ? idx : 0);
    setPos({ position: 'fixed', top: 0, left: -9999, width: w, visibility: 'hidden' });
    // buka kembali saat panel masih memudar: batalkan animasi keluarnya
    if (timerMenutup.current) {
      clearTimeout(timerMenutup.current);
      timerMenutup.current = null;
    }
    setMenutup(false);
    setBuka(true);
  };

  // v7.3.0 — tutup dengan animasi keluar: panel memudar 150ms (fade-out,
  // kurva apple) BARU dilepas dari DOM — semua jalur penutupan (klik luar,
  // gulir, resize, Escape, pilih opsi) lewat sini
  const tutupPanel = useCallback(() => {
    setBuka(false);
    setMenutup(true);
    if (timerMenutup.current) clearTimeout(timerMenutup.current);
    timerMenutup.current = setTimeout(() => setMenutup(false), 160);
  }, []);

  // ---------- pasang panel: ukur tinggi ASLI lalu tempelkan ----------
  // DOM murni (pola floating-ui) — setState dalam efek dilarang lint
  // React 19; state `pos` sengaja beku agar React tak menimpa gaya.
  useLayoutEffect(() => {
    if (!buka) return;
    const el = pemicuRef.current;
    const panel = panelRef.current;
    if (!el || !panel) return;
    const r = el.getBoundingClientRect();
    const w = panelWidth ? Math.max(panelWidth, 64) : Math.max(r.width, 140);
    const ph = panel.offsetHeight; // tinggi sesungguhnya (≤ max-h-64)
    const gap = 4; // menempel rapat — tidak "melayang jauh"
    const margin = 8;
    const ruangBawah = window.innerHeight - margin - r.bottom;
    const ruangAtas = r.top - margin;
    const atas = ruangBawah < ph && ruangAtas > ruangBawah;
    let top: number;
    if (atas) {
      top = Math.max(margin, r.top - ph - gap);
    } else {
      const lantai = window.innerHeight - margin - ph;
      top = Math.max(margin, Math.min(r.bottom + gap, lantai));
    }
    // bila panel tak muat di sisi mana pun, jepit agar tetap terlihat utuh
    if (ph + margin * 2 <= window.innerHeight) {
      top = Math.min(top, window.innerHeight - margin - ph);
    }
    // sejajar kiri bila lebar ~sama; dipusatkan bila panel jauh lebih lebar
    let left = w <= r.width + 12 ? r.left : r.left + r.width / 2 - w / 2;
    left = Math.min(Math.max(margin, left), Math.max(margin, window.innerWidth - w - margin));
    panel.style.top = `${top}px`;
    panel.style.left = `${left}px`;
    panel.style.width = `${w}px`;
    panel.style.visibility = 'visible';
  }, [buka, options, panelWidth]);

  // gulirkan opsi terpilih ke dalam pandangan — manual (scrollIntoView
  // bisa ikut menggulir halaman → memicu penutup panel)
  useLayoutEffect(() => {
    if (!buka) return;
    const panel = panelRef.current;
    if (!panel) return;
    const el = panel.querySelector<HTMLElement>('[data-terpilih="true"]');
    if (!el) {
      panel.scrollTop = 0;
      return;
    }
    const atas = el.offsetTop;
    const bawah = atas + el.offsetHeight;
    if (atas < panel.scrollTop + 4) panel.scrollTop = atas - 4;
    else if (bawah > panel.scrollTop + panel.clientHeight - 4)
      panel.scrollTop = bawah - panel.clientHeight + 4;
  }, [buka, value, options]);

  useEffect(() => {
    if (!buka) return;
    const klikLuar = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!wrapRef.current?.contains(t) && !panelRef.current?.contains(t)) tutupPanel();
    };
    const onGulir = (e: Event) => {
      // menggulir DI DALAM panel (rodak/srap bar) dibiarkan hidup;
      // gulir halaman/wadah lain menutup agar panel tak lepas
      if (panelRef.current?.contains(e.target as Node)) return;
      tutupPanel();
    };
    const onResize = () => tutupPanel();
    window.addEventListener('mousedown', klikLuar);
    window.addEventListener('scroll', onGulir, { capture: true, passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('mousedown', klikLuar);
      window.removeEventListener('scroll', onGulir, { capture: true });
      window.removeEventListener('resize', onResize);
    };
  }, [buka]);

  const pilihOpsi = (v: string) => {
    onChange(v);
    tutupPanel();
    pemicuRef.current?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (!buka && (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      bukaPanel();
      return;
    }
    if (!buka) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      tutupPanel();
      pemicuRef.current?.focus();
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setFokusIdx((i) => {
        const n = options.length;
        if (n === 0) return i;
        return e.key === 'ArrowDown' ? (i + 1) % n : (i - 1 + n) % n;
      });
      return;
    }
    if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      setFokusIdx(e.key === 'Home' ? 0 : options.length - 1);
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (fokusIdx >= 0 && options[fokusIdx]) pilihOpsi(options[fokusIdx].value);
    }
  };

  // ---------- gaya ukuran ----------
  const md = size === 'md';
  const pemicuBase = md
    ? 'h-11 rounded-xl px-3.5 text-sm gap-2'
    : 'h-8 rounded-lg px-2 text-xs gap-1';
  const chevSize = md ? 'h-4 w-4' : 'h-3 w-3';
  const ikonCek = md ? 'h-4 w-4' : 'h-3.5 w-3.5';

  const panel = buka || menutup ? (
    <div
      ref={panelRef}
      id={idPanel}
      role="listbox"
      aria-label={ariaLabel}
      style={pos}
      className={`nice-scroll z-[60] max-h-64 overflow-y-auto rounded-xl border-2 border-slate-200 bg-surface p-1.5 ${
        keAtas ? 'slide-in-from-bottom-1' : 'slide-in-from-top-1'
      } ${
        buka
          ? 'animate-in fade-in-0 duration-150'
          : 'animate-out fade-out-0 pointer-events-none duration-150'
      } dark:border-slate-700 dark:bg-slate-800 dark:shadow-black/50`}
    >
      {options.length === 0 && (
        <p className="px-3 py-2 text-xs font-semibold text-slate-400 dark:text-slate-500">
          Tidak ada pilihan
        </p>
      )}
      {options.map((o, i) => {
        const aktif = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="option"
            aria-selected={aktif}
            data-terpilih={aktif ? 'true' : undefined}
            data-aktif={i === fokusIdx ? 'true' : undefined}
            onMouseEnter={() => setFokusIdx(i)}
            onClick={() => pilihOpsi(o.value)}
            className={`flex w-full items-center gap-2 rounded-lg px-2.5 text-left transition-colors ${
              md ? 'py-2 text-13' : 'py-1.5 text-xs'
            } ${
              i === fokusIdx
                ? 'bg-sky-50 dark:bg-slate-700/70'
                : aktif
                  ? 'bg-emerald-50 dark:bg-emerald-950/50'
                  : ''
            }`}
          >
            <span className="min-w-0 flex-1">
              <span
                className={`block truncate font-bold ${
                  aktif ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-700 dark:text-slate-200'
                }`}
              >
                {o.label}
              </span>
              {o.ket && (
                <span className="block truncate text-xs font-semibold leading-tight text-slate-400 dark:text-slate-500">
                  {o.ket}
                </span>
              )}
            </span>
            {aktif && <Check className={`${ikonCek} shrink-0 text-emerald-700 dark:text-emerald-400`} aria-hidden />}
          </button>
        );
      })}
    </div>
  ) : null;

  return (
    <div ref={wrapRef} className={`relative min-w-0 ${className}`}>
      <button
        ref={pemicuRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={buka}
        aria-controls={buka ? idPanel : undefined}
        aria-label={ariaLabel}
        onClick={() => {
          if (disabled) return;
          if (buka) tutupPanel();
          else bukaPanel();
        }}
        onKeyDown={onKeyDown}
        className={`flex w-full items-center border-2 font-bold outline-none transition-colors ${pemicuBase} ${
          align === 'center' ? 'justify-between text-center' : 'justify-between text-left'
        } ${
          kosong
            ? 'border-dashed border-slate-300 bg-slate-50 text-slate-400 hover:border-slate-400 dark:border-slate-600 dark:bg-slate-800/60 dark:text-slate-500 dark:hover:border-slate-500'
            : 'border-slate-200 bg-surface text-slate-700 hover:border-sky-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-sky-600'
        } ${
          buka
            ? 'border-ring ring-2 ring-ring/30 dark:border-ring dark:ring-ring/25'
            : ''
        } ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
      >
        <span className={`min-w-0 flex-1 truncate ${kosong ? 'font-semibold' : ''}`}>
          {terpilih ? terpilih.label : placeholder}
        </span>
        <ChevronDown
          className={`${chevSize} shrink-0 text-slate-400 transition-transform ${buka ? 'rotate-180' : ''}`}
          aria-hidden
        />
      </button>

      {/* PORTAL ke body — lepas dari ancestor will-change/transform
          yang merusak position:fixed (lihat catatan header) */}
      {panel !== null && createPortal(panel, document.body)}
    </div>
  );
}
