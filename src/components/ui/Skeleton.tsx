'use client';

// ============================================================
// DUNIA MATEMATIKA — Kerangka Muat (Skeleton Loading) · v4.9
// Pengganti loader lingkaran di titik muat KONTEN: kerangka
// MENIRU anatomi tata letak aslinya (kartu materi, grup
// latihan|ulangan, daftar editorial beranda, isi materi, baris
// latihan, rekap nilai, entri riwayat) sehingga TIDAK ADA
// lompatan layout ketika data selesai dimuat — halaman terasa
// langsung "berbentuk" dan tenang.
//
// DESAIN (satu bahasa dengan sistem desain aplikasi):
//   • FLAT 2D — tanpa bayangan, hanya border + blok denyut
//   • radius & padding SAMA dengan kartu aslinya (rounded-2xl,
//     p-3.5, min-h-24, dst.) supaya pergantian mulus 1:1
//   • denyut lembut `animate-pulse` — dimatikan otomatis oleh
//     prefers-reduced-motion (lihat globals.css)
//   • aksesibel: pembungkus role="status" + aria-label untuk
//     pembaca layar; seluruh blok visual aria-hidden
//   • mode gelap: idiom bg-surface PAIR dark:bg-slate-900
//     (token surface TIDAK ditimpa mode gelap — aturan globals)
// ============================================================

import { cn } from '@/lib/utils';

/** Blok kerangka dasar — bentuk & ukuran diatur lewat className */
export function Skeleton({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn('block animate-pulse rounded-md bg-slate-200 dark:bg-slate-700/70', className)}
    />
  );
}

// ------------------------------------------------------------
// HUB KELAS — kisi kartu materi (anatomi: tile 12 · judul 2
// baris · ikon penanda ujung)
// ------------------------------------------------------------
export function SkeletonGridMateri({ jumlah = 4 }: { jumlah?: number }) {
  return (
    <div
      role="status"
      aria-label="Memuat materi"
      className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4"
    >
      {Array.from({ length: jumlah }).map((_, i) => (
        <div
          key={i}
          aria-hidden
          className="flex min-h-24 items-center gap-3 rounded-2xl border-2 border-slate-200 bg-surface p-3.5 dark:border-slate-700 dark:bg-slate-900"
        >
          <Skeleton className="h-12 w-12 shrink-0 rounded-2xl" />
          <span className="min-w-0 flex-1">
            <Skeleton className="h-4 w-11/12" />
            <Skeleton className="mt-2 h-4 w-3/5" />
          </span>
          <Skeleton className="h-5 w-5 shrink-0" />
        </div>
      ))}
    </div>
  );
}

// ------------------------------------------------------------
// HUB KELAS — kartu kelompok Latihan / Ulangan (duo kolom v4.7):
// kepala kelompok (tile 9 + nama + hitungan) + baris tugas
// ------------------------------------------------------------
export function SkeletonGrupTugas({ baris = 2, label = 'Memuat daftar latihan' }: { baris?: number; label?: string }) {
  return (
    <div
      role="status"
      aria-label={label}
      className="mt-3 rounded-2xl border border-slate-200 bg-surface p-2.5 dark:border-slate-700 dark:bg-slate-900"
    >
      {/* kepala kelompok */}
      <div aria-hidden className="flex items-center gap-2.5 px-1.5 py-1.5">
        <Skeleton className="h-9 w-9 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1">
          <Skeleton className="h-4 w-2/5" />
          <Skeleton className="mt-1.5 h-3 w-16" />
        </div>
      </div>
      {/* baris tugas dalam kelompok */}
      <div aria-hidden className="grid grid-cols-1 gap-2 2xl:grid-cols-2">
        {Array.from({ length: baris }).map((_, i) => (
          <div
            key={i}
            className="flex min-h-24 items-center gap-3 rounded-2xl border-2 border-slate-200 p-3.5 dark:border-slate-700"
          >
            <Skeleton className="h-12 w-12 shrink-0 rounded-2xl" />
            <div className="min-w-0 flex-1">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="mt-2 h-4 w-3/4" />
              <Skeleton className="mt-2 h-3 w-1/2" />
            </div>
            <Skeleton className="h-5 w-5 shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------
// BERANDA — daftar materi gaya editorial bernomor (nomor mono ·
// judul · ikon buku ujung)
// ------------------------------------------------------------
const LEBAR_BARIS = ['w-11/12', 'w-4/5', 'w-2/3', 'w-3/4'];
export function SkeletonDaftarMateri() {
  return (
    <div role="status" aria-label="Memuat daftar materi">
      <ul aria-hidden className="mt-2 flex flex-col">
        {LEBAR_BARIS.map((w, i) => (
          <li
            key={i}
            className="flex items-center gap-3.5 border-b border-slate-100 py-3.5 last:border-b-0 dark:border-slate-800/60"
          >
            <Skeleton className="h-4 w-6 shrink-0" />
            <Skeleton className={cn('h-4.5', w)} />
            <Skeleton className="h-4.5 w-4.5 shrink-0" />
          </li>
        ))}
      </ul>
    </div>
  );
}

// ------------------------------------------------------------
// HALAMAN MATERI — kerangka isi materi mode seksi: sidebar
// daftar isi (desktop) + kartu seksi (kepala · paragraf ·
// kotak rumus · contoh soal)
// ------------------------------------------------------------
export function SkeletonMateri() {
  return (
    <div
      role="status"
      aria-label="Memuat materi"
      className="lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-6 xl:grid-cols-[260px_minmax(0,1fr)] 2xl:grid-cols-[280px_minmax(0,1fr)]"
    >
      {/* sidebar daftar isi (desktop) */}
      <div aria-hidden className="hidden lg:block">
        <div className="space-y-1.5 rounded-2xl border border-slate-200 bg-surface p-2 dark:border-slate-800 dark:bg-slate-900">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-2.5 rounded-xl px-2 py-2">
              <Skeleton className="h-7 w-7 shrink-0 rounded-lg" />
              <Skeleton className={cn('h-3.5', i === 2 ? 'w-4/5' : 'w-3/5')} />
            </div>
          ))}
        </div>
      </div>

      {/* kartu seksi materi */}
      <div className="flex min-w-0 flex-col gap-4">
        <div
          aria-hidden
          className="rounded-2xl border border-slate-200 bg-surface p-4 md:p-5 dark:border-slate-800 dark:bg-slate-900"
        >
          {/* kepala seksi (tile + label kecil + judul) */}
          <div className="flex items-center gap-3">
            <Skeleton className="h-10 w-10 shrink-0 rounded-xl" />
            <div className="min-w-0">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="mt-1.5 h-6 w-2/5" />
            </div>
          </div>
          {/* paragraf penjelasan */}
          <div className="mt-4 space-y-2.5">
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-[95%]" />
            <Skeleton className="h-3.5 w-3/5" />
          </div>
          {/* kotak rumus penting */}
          <div className="mt-4 rounded-xl border-2 border-emerald-300 bg-emerald-50 p-3.5 md:p-4 dark:border-emerald-700 dark:bg-emerald-950/40">
            <div className="flex items-center gap-2">
              <Skeleton className="h-8 w-8 shrink-0 rounded-lg" />
              <Skeleton className="h-3 w-24" />
            </div>
            <div className="mt-2.5 space-y-2">
              <div className="rounded-lg bg-surface px-3 py-2.5 dark:bg-slate-900">
                <Skeleton className="mx-auto h-5 w-1/3" />
              </div>
              <div className="rounded-lg bg-surface px-3 py-2.5 dark:bg-slate-900">
                <Skeleton className="mx-auto h-5 w-2/5" />
              </div>
            </div>
          </div>
          {/* kartu contoh soal */}
          <div className="mt-4 rounded-xl border-2 border-emerald-300 p-4 dark:border-emerald-700">
            <div className="flex items-center gap-2">
              <Skeleton className="h-6 w-6 shrink-0 rounded-lg" />
              <Skeleton className="h-3 w-28" />
            </div>
            <Skeleton className="mt-3 h-5 w-3/4" />
            <div className="mt-3 space-y-2.5">
              <div className="flex gap-2.5">
                <Skeleton className="h-5 w-5 shrink-0 rounded-full" />
                <Skeleton className="h-3.5 flex-1" />
              </div>
              <div className="flex gap-2.5">
                <Skeleton className="h-5 w-5 shrink-0 rounded-full" />
                <Skeleton className="h-3.5 w-4/5" />
              </div>
            </div>
            <Skeleton className="mt-3.5 h-10 w-1/2 rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------
// seksi latihan dalam halaman materi — baris tugas (tile 10 ·
// judul + badge · meta · tombol Mulai)
// ------------------------------------------------------------
export function SkeletonLatihanList({ baris = 2 }: { baris?: number }) {
  return (
    <div role="status" aria-label="Memuat latihan" className="mt-3 flex flex-col gap-2.5">
      {Array.from({ length: baris }).map((_, i) => (
        <div
          key={i}
          aria-hidden
          className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-inset p-3 dark:border-slate-700 dark:bg-slate-800"
        >
          <Skeleton className="h-10 w-10 shrink-0 rounded-xl" />
          <div className="min-w-0 flex-1">
            <Skeleton className="h-4 w-2/5" />
            <Skeleton className="mt-1.5 h-3 w-28" />
          </div>
          <Skeleton className="h-12 w-20 shrink-0 rounded-xl md:h-10" />
        </div>
      ))}
    </div>
  );
}

// ------------------------------------------------------------
// PANEL GURU · NILAI — kartu ringkasan (4 kolom) + tabel rekap
// ------------------------------------------------------------
export function SkeletonNilai() {
  return (
    <div role="status" aria-label="Memuat nilai" className="flex flex-col gap-3">
      {/* kartu ringkasan */}
      <div aria-hidden className="grid grid-cols-4 gap-2 sm:gap-2.5">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-2xl border border-slate-200 bg-surface p-2.5 sm:p-3 dark:border-slate-800 dark:bg-slate-900"
          >
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="mt-2 h-6 w-2/3 sm:h-7" />
            <Skeleton className="mt-2 hidden h-3 w-3/4 sm:block" />
          </div>
        ))}
      </div>
      {/* tabel rekap */}
      <div aria-hidden className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-4 border-b border-slate-200 bg-slate-100/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/40">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-3.5 w-14" />
          <Skeleton className="ml-auto h-3.5 w-12" />
          <Skeleton className="h-3.5 w-16" />
        </div>
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-4 border-b border-slate-100 px-3.5 py-3 last:border-b-0 dark:border-slate-800/60"
          >
            <Skeleton className="h-4 w-36 max-w-[40%]" />
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-4 w-12" />
            <Skeleton className="ml-auto h-4 w-10" />
            <Skeleton className="h-6 w-14 rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------
// RIWAYAT ANALISA — entri ringkas (chip sumber · waktu · judul ·
// ringkasan siswa/soal/r)
// ------------------------------------------------------------
export function SkeletonRiwayat() {
  return (
    <div role="status" aria-label="Memuat riwayat" className="mt-2.5 flex flex-col gap-1.5">
      {Array.from({ length: 2 }).map((_, i) => (
        <div
          key={i}
          aria-hidden
          className="flex items-start gap-2 rounded-xl border border-slate-200 bg-inset p-2.5 dark:border-slate-700 dark:bg-slate-800"
        >
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <Skeleton className="h-4 w-12 rounded-full" />
              <Skeleton className="h-3 w-16" />
            </div>
            <Skeleton className="mt-1.5 h-4 w-3/4" />
            <Skeleton className="mt-1.5 h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}
