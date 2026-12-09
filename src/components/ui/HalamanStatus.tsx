'use client';

// ============================================================
// DUNIA MATEMATIKA — HalamanStatus (v6.0)
// Kartu status bermerek untuk halaman 404 / galat: satu anatomi
// untuk "alamat tidak ditemukan" (di dalam aplikasi maupun di
// alamat path yang salah) dan "terjadi kesalahan".
//   • kode besar (404 / 500) bercitra brand · judul · uraian · aksi
//   • dipakai: screens/TidakDitemukan.tsx (rute hash tak dikenal),
//     app/not-found.tsx, app/error.tsx, app/global-error.tsx
// ============================================================

import type { ReactNode } from 'react';

export default function HalamanStatus({
  kode,
  judul,
  deskripsi,
  aksi,
}: {
  /** kode status yang ditampilkan besar (mis. "404") */
  kode: string;
  judul: string;
  deskripsi: ReactNode;
  /** tombol aksi (sudah berupa elemen tombol/tautan) */
  aksi: ReactNode;
}) {
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-page-grad px-4 py-10 text-center dark:bg-slate-950">
      {/* aurora lembut yang sama dengan halaman lain — tetap terasa satu situs */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[360px] select-none overflow-hidden" aria-hidden>
        <div className="bg-aurora-soft absolute inset-0" />
      </div>
      <div className="relative z-10 flex w-full max-w-md flex-col items-center">
        <p
          aria-hidden
          className="font-display text-gradient-brand text-7xl font-extrabold leading-none tabular-nums tracking-tight sm:text-8xl"
        >
          {kode}
        </p>
        <h1 className="mt-5 text-2xl font-bold leading-tight tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl">
          {judul}
        </h1>
        <p className="mt-2.5 text-base leading-relaxed text-slate-600 dark:text-slate-300">{deskripsi}</p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">{aksi}</div>
      </div>
    </main>
  );
}
