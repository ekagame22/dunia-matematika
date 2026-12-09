'use client';

// ============================================================
// DUNIA MATEMATIKA — TidakDitemukan (v6.0)
// Layar 404 DI DALAM aplikasi: ditampilkan bila alamat hash tidak
// dikenal (mis. #/kelas/12, #/halaman-lama, atau tautan materi yang
// salah ketik). Sebelumnya alamat tak dikenal diam-diam dibiarkan
// tetap di halaman sebelumnya — pengguna tidak tahu bahwa tautannya
// tidak berlaku. Kini jelas: apa yang terjadi + ke mana harus pergi.
// ============================================================

import { ArrowLeft, BookMarked, Moon, Sun } from '@/lib/icons';
import { Button } from '@/components/ui/button';
import HalamanStatus from '@/components/ui/HalamanStatus';
import { SeniLatar404 } from '@/components/ui/SeniPrisma';
import SiteFooter from '@/components/ui/SiteFooter';

export default function TidakDitemukan({
  dark,
  onToggleTheme,
  onBeranda,
}: {
  dark: boolean;
  onToggleTheme: () => void;
  onBeranda: () => void;
}) {
  return (
    <div className="relative flex min-h-dvh flex-col bg-page-grad dark:bg-slate-950">
      {/* v7.0.3 PRISMA — motif khas 404: kubus isometrik "tersesat" +
          tanda tanya gradien + garis jalur putus-putus. Statis, layer
          GPU sendiri, tidak menambah permintaan jaringan apa pun */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[420px] select-none overflow-hidden" aria-hidden>
        <SeniLatar404 className="seni-latar opacity-70" />
      </div>
      <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-slate-200/80 bg-surface/85 px-3 py-2.5 backdrop-blur-md backdrop-saturate-150 md:px-6 dark:border-slate-800 dark:bg-slate-900/85">
        <Button variant="ghost" size="icon" className="h-12 w-12 md:h-9 md:w-9" onClick={onBeranda} aria-label="Kembali ke beranda">
          <ArrowLeft className="h-5 w-5" aria-hidden />
        </Button>
        <span className="min-w-0 flex-1" aria-hidden />
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={dark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
          className="flex h-12 w-12 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-page hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 md:h-9 md:w-9"
        >
          {dark ? <Sun className="h-5 w-5" aria-hidden /> : <Moon className="h-5 w-5" aria-hidden />}
        </button>
      </header>

      <div className="flex-1">
        <HalamanStatus
          kode="404"
          judul="Halaman tidak ditemukan"
          deskripsi={
            <>
              Alamat yang kamu buka tidak tersedia atau sudah dipindahkan. Periksa kembali tautannya, atau
              mulai lagi dari beranda.
            </>
          }
          aksi={
            <>
              <Button size="lg" onClick={onBeranda} className="bg-gradient-brand text-white">
                <ArrowLeft className="h-4 w-4" aria-hidden /> Ke Beranda
              </Button>
              <Button size="lg" variant="outline" asChild>
                <a href="#/panduan">
                  <BookMarked className="h-4 w-4" aria-hidden /> Panduan Belajar
                </a>
              </Button>
            </>
          }
        />
      </div>

      <SiteFooter />
    </div>
  );
}
