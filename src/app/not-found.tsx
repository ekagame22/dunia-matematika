// DUNIA MATEMATIKA — Halaman 404 (alamat path di luar aplikasi,
// mis. /halaman-lama). Aplikasi memakai rute hash, jadi layar ini
// hanya muncul untuk jalur yang tidak dikenal Next.js.

import HalamanStatus from '@/components/ui/HalamanStatus';

export default function NotFound() {
  return (
    <HalamanStatus
      kode="404"
      judul="Halaman tidak ditemukan"
      deskripsi="Alamat yang kamu buka tidak tersedia atau sudah dipindahkan. Periksa kembali tautannya, atau mulai lagi dari beranda."
      aksi={
        <a
          href="/"
          className="bg-gradient-brand inline-flex h-10 items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold text-white transition-[filter] hover:brightness-110"
        >
          Ke Beranda
        </a>
      }
    />
  );
}
