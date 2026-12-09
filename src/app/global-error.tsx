'use client';

// DUNIA MATEMATIKA — Batas galat AKAR (v6.0): dipakai bila root
// layout sendiri gagal dirender. Halaman ini menggantikan root
// layout, jadi ia harus membawa <html>/<body> dan memuat ulang
// gaya global sendiri.

import '@/app/globals.css';
import HalamanStatus from '@/components/ui/HalamanStatus';

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="id">
      <body className="font-sans antialiased">
        <HalamanStatus
          kode="500"
          judul="Aplikasi gagal dimuat"
          deskripsi="Terjadi kesalahan saat menyiapkan halaman. Muat ulang halaman ini — data latihan yang sudah terkirim tetap aman."
          aksi={
            <button
              type="button"
              onClick={reset}
              className="bg-gradient-brand inline-flex h-10 items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold text-white transition-[filter] hover:brightness-110"
            >
              Coba Lagi
            </button>
          }
        />
      </body>
    </html>
  );
}
