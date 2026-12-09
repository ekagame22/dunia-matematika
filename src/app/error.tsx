'use client';

// DUNIA MATEMATIKA — Batas galat (v6.0): bila satu layar gagal
// dirender (data tak terduga, galat pustaka), pengguna tidak lagi
// disuguhi halaman kosong — melainkan kartu galat bermerek dengan
// tombol "Coba Lagi" (merender ulang segmen yang gagal) dan jalan
// pulang ke beranda.

import { useEffect } from 'react';
import { ArrowLeft, RefreshCw } from '@/lib/icons';
import HalamanStatus from '@/components/ui/HalamanStatus';

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // catat untuk diagnosis — tidak menampilkan detail teknis ke pengguna
    console.error('Layar gagal dirender:', error);
  }, [error]);

  return (
    <HalamanStatus
      kode="500"
      judul="Terjadi kesalahan"
      deskripsi="Halaman ini gagal dimuat. Koneksi atau data yang diterima mungkin tidak lengkap — coba muat ulang, atau kembali ke beranda."
      aksi={
        <>
          <button
            type="button"
            onClick={reset}
            className="bg-gradient-brand inline-flex h-10 items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold text-white transition-[filter] hover:brightness-110"
          >
            <RefreshCw className="h-4 w-4" aria-hidden /> Coba Lagi
          </button>
          <a
            href="/"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-surface px-6 text-sm font-semibold text-slate-700 transition-colors hover:border-emerald-400 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-emerald-600 dark:hover:text-emerald-300"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden /> Ke Beranda
          </a>
        </>
      }
    />
  );
}
