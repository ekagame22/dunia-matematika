'use client';

// ============================================================
// DUNIA MATEMATIKA — TombolKeAtas (v6.0)
// Tombol melayang "kembali ke atas" untuk halaman panjang
// (materi, panduan, analisa butir, hub kelas). Muncul setelah
// halaman digulir lebih dari 600px; sembunyi lagi di dekat puncak.
//   • satu tombol bulat 44px di kanan-bawah — jangkauan jempol
//   • memudar masuk/keluar 200ms (tanpa meluncur jauh)
//   • saat tersembunyi TIDAK bisa di-Tab (tabIndex −1 + aria-hidden)
//     — tombol tak terlihat tidak boleh menghentikan kursor Tab
//   • gulir mulus diatur CSS html{scroll-behavior:smooth}, jadi
//     preferensi "gerak minim" perangkat tetap dihormati
// ============================================================

import { useEffect, useState } from 'react';
import { ArrowUp } from '@/lib/icons';

const BATAS_GULIR = 600;

export default function TombolKeAtas() {
  const [tampil, setTampil] = useState(false);

  useEffect(() => {
    const cek = () => setTampil(window.scrollY > BATAS_GULIR);
    cek();
    window.addEventListener('scroll', cek, { passive: true });
    return () => window.removeEventListener('scroll', cek);
  }, []);

  return (
    <button
      type="button"
      aria-label="Kembali ke atas"
      aria-hidden={!tampil}
      tabIndex={tampil ? 0 : -1}
      onClick={() => window.scrollTo({ top: 0 })}
      className={`fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-4 z-40 flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-surface/90 text-slate-600 shadow-lg backdrop-blur-md transition-[opacity,transform] duration-200 hover:border-emerald-300 hover:text-emerald-700 focus-visible:opacity-100 dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-200 dark:hover:border-emerald-600 dark:hover:text-emerald-300 ${
        tampil ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-2 opacity-0'
      }`}
    >
      <ArrowUp className="h-5 w-5" weight="bold" aria-hidden />
    </button>
  );
}
