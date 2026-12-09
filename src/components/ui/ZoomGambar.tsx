'use client';

// ============================================================
// DUNIA MATEMATIKA — ZoomGambar (v4.13)
// Gambar soal & opsi yang bisa DIKLIK untuk DIPERBESAR:
//   • pemicu = gambar itu sendiri (kursor kaca pembesar + badge
//     ikon zoom halus di pojok, muncul saat disentuh);
//   • dialog layar penuh: klik/tap gambar → zoom 2,5× tepat di
//     titik yang diklik; seret untuk menggeser; tombol + / − /
//     pulihkan; Esc / klik luar / tombol X menutup.
// SATU komponen dipakai bersama: kartu soal (QuizQuestionCard)
// & opsi bergambar (QuizOptionGrid — dengan hentikanPropagasi
// agar memperbesar TIDAK sekaligus memilih jawaban).
// ============================================================

import { useCallback, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Minus, Plus, X, ZoomFit, ZoomIn } from '@/lib/icons';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';

const SKALA_MAKS = 5;
const SKALA_LANGKAH = 0.75;
/** skala saat klik pertama — cukup besar untuk membaca label kecil */
const SKALA_KLIK = 2.5;

interface ZoomGambarProps {
  src: string;
  alt: string;
  /** kelas untuk <img> pemicu (ukuran/bingkai ditentukan pemakai) */
  className?: string;
  /** keterangan kecil di bawah gambar dalam dialog */
  judul?: string;
  /** true bila pemicu berada DI DALAM tombol lain (opsi jawaban) —
   *  klik memperbesar tanpa memicu tombol tuan rumah */
  hentikanPropagasi?: boolean;
}

export default function ZoomGambar({ src, alt, className, judul, hentikanPropagasi = false }: ZoomGambarProps) {
  const [buka, setBuka] = useState(false);
  const [skala, setSkala] = useState(1);
  /** transform-origin (%): titik zoom mengikuti klik */
  const [origin, setOrigin] = useState({ x: 50, y: 50 });
  const [geser, setGeser] = useState({ x: 0, y: 0 });
  const seretRef = useRef<{ px: number; py: number; gx: number; gy: number } | null>(null);

  const pulihkan = useCallback(() => {
    setSkala(1);
    setOrigin({ x: 50, y: 50 });
    setGeser({ x: 0, y: 0 });
  }, []);

  const tutup = useCallback(() => {
    setBuka(false);
    pulihkan();
  }, [pulihkan]);

  /** klik/tap gambar: 1× → 2,5× di titik klik · sudah zoom → pulihkan */
  function klikGambar(e: React.MouseEvent<HTMLImageElement>) {
    if (skala > 1) {
      pulihkan();
      return;
    }
    const r = e.currentTarget.getBoundingClientRect();
    setOrigin({
      x: ((e.clientX - r.left) / r.width) * 100,
      y: ((e.clientY - r.top) / r.height) * 100,
    });
    setGeser({ x: 0, y: 0 });
    setSkala(SKALA_KLIK);
  }

  /** seret (pointer) untuk menggeser gambar yang sedang diperbesar */
  function turunPointer(e: ReactPointerEvent<HTMLDivElement>) {
    if (skala <= 1) return;
    seretRef.current = { px: e.clientX, py: e.clientY, gx: geser.x, gy: geser.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function gerakPointer(e: ReactPointerEvent<HTMLDivElement>) {
    const s = seretRef.current;
    if (!s) return;
    setGeser({ x: s.gx + (e.clientX - s.px), y: s.gy + (e.clientY - s.py) });
  }
  function naikPointer() {
    seretRef.current = null;
  }

  const persen = (n: number) => Math.round(n * 100);

  return (
    <>
      {/* ---- pemicu: gambar + badge kaca pembesar ---- */}
      <span
        role="button"
        tabIndex={0}
        aria-label={`Perbesar: ${alt}`}
        onClick={(e) => {
          if (hentikanPropagasi) e.stopPropagation();
          setBuka(true);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (hentikanPropagasi) e.stopPropagation();
            setBuka(true);
          }
        }}
        className="group/zoom relative inline-block cursor-zoom-in select-none rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500"
      >
        <img src={src} alt={alt} className={className} loading="lazy" draggable={false} />
        <span
          aria-hidden
          className="pointer-events-none absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-lg bg-slate-900/55 text-white opacity-0 backdrop-blur-sm transition-opacity duration-200 group-hover/zoom:opacity-100 group-focus-visible/zoom:opacity-100 max-md:opacity-100"
        >
          <ZoomIn className="h-3.5 w-3.5" />
        </span>
      </span>

      {/* ---- dialog layar penuh ---- */}
      <Dialog open={buka} onOpenChange={(o) => (o ? setBuka(true) : tutup())}>
        <DialogContent
          showCloseButton={false}
          className="top-0 left-0 h-[100dvh] w-screen max-w-none translate-x-0 translate-y-0 gap-0 overflow-hidden rounded-none border-0 bg-slate-950/95 p-0"
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          {/* judul tersembunyi — aksesibilitas pembaca layar */}
          <DialogTitle className="sr-only">{alt}</DialogTitle>

          {/* tombol tutup */}
          <button
            type="button"
            onClick={tutup}
            aria-label="Tutup gambar"
            className="absolute right-3 top-3 z-20 flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-white backdrop-blur-sm transition-colors hover:bg-white/20"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>

          {/* kanvas gambar — klik zoom · seret geser */}
          <div
            className="flex h-full w-full items-center justify-center overflow-hidden"
            onPointerDown={turunPointer}
            onPointerMove={gerakPointer}
            onPointerUp={naikPointer}
            onPointerCancel={naikPointer}
          >
            <img
              src={src}
              alt={alt}
              onClick={klikGambar}
              draggable={false}
              className={
                skala > 1
                  ? 'max-h-[92%] max-w-[96%] cursor-grab rounded-lg object-contain transition-transform duration-200 active:cursor-grabbing'
                  : 'max-h-[92%] max-w-[96%] cursor-zoom-in rounded-lg object-contain transition-transform duration-200'
              }
              style={{
                transform: `translate(${geser.x}px, ${geser.y}px) scale(${skala})`,
                transformOrigin: `${origin.x}% ${origin.y}%`,
              }}
            />
          </div>

          {/* keterangan + kendali zoom */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col items-center gap-2 bg-gradient-to-t from-slate-950/80 to-transparent px-4 pb-4 pt-10">
            {judul && (
              <p className="pointer-events-none max-w-full truncate text-center text-xs font-semibold text-slate-200">
                {judul}
              </p>
            )}
            <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl bg-white/10 p-1.5 backdrop-blur-sm">
              <button
                type="button"
                onClick={() => setSkala((s) => Math.max(1, +(s - SKALA_LANGKAH).toFixed(2)))}
                disabled={skala <= 1}
                aria-label="Perkecil"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-white transition-colors hover:bg-white/15 disabled:opacity-35"
              >
                <Minus className="h-4.5 w-4.5" aria-hidden />
              </button>
              <span className="min-w-14 text-center text-13 font-semibold tabular-nums text-white">
                {persen(skala)}%
              </span>
              <button
                type="button"
                onClick={() => setSkala((s) => Math.min(SKALA_MAKS, +(s + SKALA_LANGKAH).toFixed(2)))}
                disabled={skala >= SKALA_MAKS}
                aria-label="Perbesar"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-white transition-colors hover:bg-white/15 disabled:opacity-35"
              >
                <Plus className="h-4.5 w-4.5" aria-hidden />
              </button>
              <span className="mx-0.5 h-6 w-px bg-white/20" aria-hidden />
              <button
                type="button"
                onClick={pulihkan}
                disabled={skala === 1}
                aria-label="Pulihkan ukuran"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-white transition-colors hover:bg-white/15 disabled:opacity-35"
              >
                <ZoomFit className="h-4.5 w-4.5" aria-hidden />
              </button>
            </div>
            <p className="text-xs font-semibold text-slate-400">
              Ketuk gambar untuk {skala > 1 ? 'mengecilkan' : 'memperbesar'} · seret untuk menggeser
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
