'use client';

// ============================================================
// DUNIA MATEMATIKA — Beranda / Landing Page
// Desain MINIMALIS MODERN v7.4 — profesional & tegas:
//   • LATAR: aurora gradien biru statis (tanpa animasi berulang)
//     + grid blueprint halus ala buku matematika
//   • Kartu belajar: segmented control kelas + daftar materi
//     LANGSUNG KLIKABLE — beranda → baca materi cukup 1 klik
//     (dulu: masuk kelas dulu → baru pilih materi)
//   • v7.4 — PITA RINGKASAN DINAMIS: jumlah materi per kelas
//     dihitung dari data yang sama dengan kartu belajar (satu
//     pemuatan, dibagikan) — angka nyata, bukan klaim statis
//   • v7.4 — SEKSI "ALUR BELAJAR": tiga langkah belajar (baca
//     materi → kerjakan latihan → nilai otomatis) dalam kartu
//     editorial bernomor — menjelaskan cara kerja platform
//     dalam sekali lirik
//   • v7.4 — baris materi di kartu kini menampilkan ringkasan
//     1 baris (dari isi materi) — kartu terasa lebih kaya
//   • Footer navy bergradasi
// Daftar materi SELALU diambil dari Firestore (backend yang
// sama dengan panel guru — tanpa data hard-code). Pindah kelas =
// ganti state React, tanpa reload halaman.
// Struktur semantik (header/nav/main/section/footer) untuk SEO.
// ============================================================

import { useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import {
  ArrowRight,
  BookMarked,
  BookOpenText,
  ChalkboardTeacher,
  ClipboardText,
  DoorOpen,
  Exam,
  Gauge,
  Moon,
  Search,
  Signpost,
  Sun,
  X,
} from '@/lib/icons';
import { Skeleton, SkeletonDaftarMateri } from '@/components/ui/Skeleton';
import { OrnamenPrisma, SeniHeroPrisma } from '@/components/ui/SeniPrisma';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import SegmentedTabs, { type SegmentedOption } from '@/components/ui/SegmentedTabs';
import SiteFooter from '@/components/ui/SiteFooter';
import type { KelasId, MateriBerandaItem } from '@/lib/content/types';
import { niat } from '@/lib/prefetch';
import { KELAS_ACCENT } from '@/screens/Kelas';
/** opsi kelas beranda — highlight tombol aktif memakai gradien aksen tiap kelas */
const KELAS_OPTIONS: SegmentedOption<KelasId>[] = ([7, 8, 9] as KelasId[]).map((k) => ({
  value: k,
  label: `Kelas ${k}`,
  indicatorClass: KELAS_ACCENT[k].grad,
  activeTextClass: KELAS_ACCENT[k].onGrad,
}));

/** v6.0 — aksen netral (brand) untuk daftar yang mencampur beberapa kelas,
 *  mis. hasil pencarian materi */
const ACCENT_CAMPUR = {
  grad: 'bg-gradient-brand',
  text: 'text-emerald-700 dark:text-emerald-300',
  chip: KELAS_ACCENT[7].chip,
};

/** v6.0 — kotak pencarian materi baru tampil setelah daftar sepanjang ini:
 *  di bawahnya memindai judul dengan mata lebih cepat daripada mengetik */
const BATAS_PENCARI = 6;

interface HomeProps {
  dark: boolean;
  onToggleTheme: () => void;
  storedKelas: KelasId | null;
  /** guru sedang login — strip pemantauan tampilan siswa tampil */
  guruActive?: boolean;
  /** masuk langsung ke hub kelas (kelas terbuka untuk umum) */
  onEnterKelas: (kelas: KelasId) => void;
  /** v4.12: buka halaman materi LANGSUNG dari daftar di beranda
   *  (1 klik — tanpa harus masuk hub kelas dulu) */
  onOpenMateri: (m: MateriBerandaItem) => void;
  onGuru: () => void;
}

export default function Home({
  dark,
  onToggleTheme,
  storedKelas,
  guruActive = false,
  onEnterKelas,
  onOpenMateri,
  onGuru,
}: HomeProps) {
  /** v6.0 — kelas yang sedang dipilih di kartu belajar (dibagikan ke hero
   *  supaya tombol "Mulai Belajar" di layar lebar masuk ke kelas yang
   *  sama dengan yang terlihat pengguna) */
  const [kelasKartu, setKelasKartu] = useState<KelasId>(storedKelas ?? 7);

  // ---------- v7.4 — SATU PEMUATAN DIBAGIKAN ----------
  // Daftar materi dimuat SEKALI di level Home: kartu belajar &
  // pita ringkasan memakai data yang sama (tidak ada dua kali
  // kueri Firestore). Firestore sendiri tetap diambil malas —
  // hero & tombol tidak menunggu pustaka Firebase.
  const [items, setItems] = useState<MateriBerandaItem[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      const { getBerandaMateri } = await import('@/lib/fb/data');
      const data = await getBerandaMateri();
      setItems(data);
    } catch {
      setItems([]);
      setLoadFailed(true);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- pemuatan data sekali setelah mount (setState hanya setelah await)
    void load();
  }, [load]);

  /** ulangi pemuatan daftar materi (dipakai tombol Coba Lagi di kartu) */
  const retry = useCallback(() => {
    setItems(null);
    setLoadFailed(false);
    void load();
  }, [load]);

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip bg-page-grad dark:bg-slate-950">
      {/* dekorasi latar v4.12 "AURORA STATIS + KERTAS MILIMETER":
          blob gradien biru (dengan secercah emas) DIAM — nol
          animasi berulang (hemat GPU/baterai, tampilan tenang &
          profesional); grid blueprint ala buku matematika memudar
          ke bawah supaya kartu belajar tetap bersih terbaca.
          v7.0.2 PRISMA: seni vektor geometri (prisma, kurva, simbol)
          di kanan-atas — tajam & HD, memudar lewat topeng CSS,
          tetap DIAM (nol animasi) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[640px] select-none overflow-hidden" aria-hidden>
        <div className="bg-aurora-a absolute -inset-[6%]" />
        <div className="bg-aurora-b absolute -inset-[6%]" />
        <div className="bg-blueprint absolute inset-0" />
        <SeniHeroPrisma className="mask-pudar-art absolute -top-6 right-0 hidden w-[560px] opacity-70 sm:block dark:opacity-40" />
      </div>

      <SiteNavbar
        dark={dark}
        onToggleTheme={onToggleTheme}
        onGuru={onGuru}
        guruActive={guruActive}
        onEnterKelas={onEnterKelas}
      />

      <main className="z-10 flex flex-1 flex-col justify-center">
        {/* v4.16 — justify-center: di layar tinggi konten beranda (hero +
            kartu) terpusat vertikal antara navbar & footer — seimbang,
            tidak menumpuk di atas dengan ruang kosong besar di bawah.
            v4.18: strip "Akun Guru aktif" pindah NEMPEL ke navbar (lihat
            SiteNavbar) — bukan lagi kartu terpisah di atas hero. */}

        {/* ============ HERO + KARTU BELAJAR — v4.3 LAYOUT LAYAR LEBAR,
            v4.4 SKALA LEBAR PENUH: xl:max-w-7xl · 2xl:1720px (padding
            proporsional — layar monitor terpakai, tak ada margin kosong
            besar tanpa tujuan). xl: dua kolom (teks hero kiri · kartu
            belajar kanan); di bawah xl satu kolom terpusat.
            Koreografi "soft focus" v3.3 tetap. ============ */}
        <section className="wrap-app pb-2 pt-6 md:pt-10">
          <div className="xl:grid xl:grid-cols-[1.02fr_0.98fr] xl:items-center xl:gap-12 2xl:gap-16">
            <div className="text-center xl:text-left">
              {/* v7.0.2 PRISMA — ornamen penanda (dua prisma silang biru-emas)
                  di atas lencana; identitas baru yang tegas & tajam */}
              <OrnamenPrisma className="anim-blur-in mx-auto mb-3 block h-7 w-auto xl:mx-0" />
              <p className="anim-blur-in mx-auto inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.06em] text-emerald-800 sm:px-3.5 sm:tracking-[0.18em] dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 xl:mx-0">
                <Signpost className="h-3.5 w-3.5" aria-hidden /> Platform Belajar Matematika SMP
              </p>
              {/* v7.0.1 — TIPE FLUIDA: ukuran judul hero mengalir mulus mengikuti
                  lebar layar (clamp 36px → 70,4px) menggantikan tiga anak tangga
                  text-4xl/md:text-6xl/xl:text-[4.4rem]; titik ujungnya sama dengan
                  sebelumnya (36px @375, 60px @768), antara 768–1280 tidak melompat */}
              <h1 className="anim-blur-in anim-d1 mt-4 text-[clamp(2.25rem,0.82rem+6.11vw,4.4rem)] font-extrabold leading-[0.95] tracking-tight text-slate-900 dark:text-slate-50">
                DUNIA{' '}
                <span className="relative inline-block">
                  <span className="text-gradient-brand">MATEMATIKA</span>
                  {/* coretan biru — tampil LANGSUNG bersama judul
                      (v4.12: tanpa animasi menggambar 900ms) */}
                  <svg
                    className="absolute -bottom-2 left-0 h-3 w-full md:-bottom-2.5"
                    viewBox="0 0 200 12"
                    fill="none"
                    preserveAspectRatio="none"
                    aria-hidden
                  >
                    <path
                      d="M3 9C50 3.5 150 3.5 197 8"
                      stroke="#E3B63C"
                      strokeWidth="5"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </h1>
              {/* v7.3.0 — GABUNGAN FONT BERANDA: subjudul memakai Caveat
                  (tulisan tangan) — kontras personal & hangat di samping
                  judul Bricolage yang tegas, seperti catatan guru di
                  papan tulis. Ukuran dinaikkan karena x-height Caveat
                  kecil (24–30px agar tetap terbaca sekali lirik). */}
              <p className="font-tulis anim-blur-in anim-d2 mx-auto mt-4 max-w-lg text-[1.65rem] font-bold leading-none text-emerald-800 md:text-[1.9rem] xl:mx-0 dark:text-emerald-300">
                Belajar matematika SMP · Kelas 7–9
              </p>
              <p className="anim-blur-in anim-d2 mx-auto mt-2.5 max-w-lg text-15 leading-relaxed text-slate-600 md:text-base xl:mx-0 dark:text-slate-300">
                Pelajari <b className="text-slate-800 dark:text-slate-100">materi &amp; rumus</b> bertahap, lalu uji
                dirimu lewat <b className="text-slate-800 dark:text-slate-100">latihan &amp; ulangan</b> yang dinilai
                otomatis.
              </p>

              {/* v6.0 — AKSI UTAMA HERO. Sebelumnya hero hanya berisi kalimat
                  + chip tanpa satu pun tombol: pengunjung harus mencari
                  sendiri kartu belajar di bawahnya. Kini ada dua pintu:
                  "Mulai Belajar" dan "Cara Pakai" (panduan). Di bawah xl
                  kartu belajar ada DI BAWAH hero → tombol menggulir ke
                  kartu + memindahkan fokus; mulai xl kartu sudah
                  berdampingan hero (menggulir tak ada artinya) → tombol
                  langsung masuk hub kelas yang dipilih di kartu. Gulir
                  memakai tombol, bukan tautan jangkar "#materi", supaya
                  riwayat browser & router hash tidak tercemar alamat
                  yang bukan rute. */}
              <div className="anim-blur-in anim-d3 mt-6 flex flex-wrap items-center justify-center gap-3 xl:justify-start">
                <button
                  type="button"
                  onClick={() => {
                    if (window.matchMedia('(min-width: 1280px)').matches) {
                      onEnterKelas(kelasKartu);
                      return;
                    }
                    const sasaran = document.getElementById('materi');
                    if (!sasaran) return;
                    sasaran.scrollIntoView({ block: 'start' });
                    // fokus ikut pindah ke kartu — pengguna keyboard/pembaca
                    // layar tidak tertinggal di tombol yang sudah jauh di atas
                    sasaran.focus({ preventScroll: true });
                  }}
                  className="bg-gradient-brand inline-flex h-12 items-center gap-2 rounded-xl px-6 text-15 font-bold text-white shadow-brand transition-[filter,box-shadow,transform] duration-150 hover:brightness-110 hover:shadow-lg active:scale-[0.97] active:shadow-brand"
                >
                  <BookOpenText className="h-5 w-5" weight="bold" aria-hidden />
                  Mulai Belajar
                </button>
                <Button asChild variant="outline" size="lg" className="h-12 px-6">
                  <a href="#/panduan" {...niat('panduan')}>
                    <Signpost className="h-4 w-4" aria-hidden />
                    Cara Pakai
                  </a>
                </Button>
              </div>

              {/* chip statistik hero (v3.3) — pil kaca kecil ringkas:
                  merangkum 3 nilai utama platform, muncul terakhir.
                  v3.13: teks 12px + lebih gelap — terbaca sekilas pun jelas.
                  v6.0 — bergeser ke bawah tombol aksi (bukti singkat
                  setelah pintu utama, bukan sebelumnya) */}
              <div className="anim-stagger anim-blur-in anim-d4 mx-auto mt-5 flex max-w-xl flex-wrap items-center justify-center gap-1.5 xl:mx-0 xl:justify-start">
                <span className="kaca-prisma inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <BookOpenText className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" weight="fill" aria-hidden />
                  Materi + rumus lengkap
                </span>
                <span className="kaca-prisma inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <Exam className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" weight="fill" aria-hidden />
                  Latihan & ulangan interaktif
                </span>
                <span className="kaca-prisma inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <Gauge className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" weight="fill" aria-hidden />
                  Nilai otomatis untuk guru
                </span>
              </div>
            </div>

            {/* kolom kanan (xl): kartu belajar utama berdampingan hero */}
            <LearningCard
              storedKelas={storedKelas}
              items={items}
              loadFailed={loadFailed}
              onRetry={retry}
              onEnterKelas={onEnterKelas}
              onOpenMateri={onOpenMateri}
              onKelasChange={setKelasKartu}
            />
          </div>
        </section>

        {/* ============ v7.4 — PITA RINGKASAN DINAMIS ============
            Angka nyata dari data yang sama dengan kartu belajar:
            total materi terbit + sebaran per kelas. Muncul setelah
            daftar selesai dimuat — selama menunggu, kerangka pil
            menjaga tinggi blok agar tidak ada lompatan layout. */}
        <PitaRingkasan items={items} />

        {/* ============ v7.4 — ALUR BELAJAR (3 LANGKAH) ============
            Kartu editorial bernomor yang menjelaskan cara kerja
            platform dalam sekali lirik: baca materi → kerjakan
            latihan → nilai & analisa otomatis. Mengisi celah
            "beranda hanya menawarkan pintu, tanpa cerita". */}
        <AlurBelajar />

        {/* ============ ALAT GURU & PANDUAN — v4.7 DUO CTA SIMETRIS:
            dua kartu pintasan berdampingan (lg+) dengan anatomi seragam
            (ubin ikon · judul + lencana · uraian · panah · watermark
            rumus) — lebar layar terpakai seimbang & Panduan Belajar
            kini punya pintu besar di halaman (sebelumnya hanya ikon
            kecil di navbar). Di bawah lg kartu bertumpuk seperti biasa. ============ */}
        <section aria-label="Alat untuk guru dan siswa" className="wrap-app pb-10 md:pb-12">
          <div className="grid gap-3 lg:grid-cols-2 lg:gap-4">
            <a
              href="#/analisa"
              {...niat('analisa')}
              className="kartu-prisma group relative isolate flex items-center gap-3.5 overflow-hidden rounded-2xl bg-surface p-4 hover-lift md:p-5 dark:bg-slate-900"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-600 text-white">
                <ClipboardText className="h-6 w-6" weight="fill" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="text-15 font-display font-bold text-slate-900 dark:text-slate-100">Analisa Butir Soal</span>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold uppercase tracking-[0.12em] text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                    Untuk Guru
                  </span>
                </span>
                <span className="mt-1 block text-13 font-medium leading-snug text-slate-600 dark:text-slate-300">
                  Ukur kesukaran, daya pembeda, validitas &amp; reliabilitas soal — tanpa login.
                </span>
              </span>
              <ArrowRight className="h-5 w-5 shrink-0 text-emerald-700 transition-transform group-hover:translate-x-1 dark:text-emerald-400" aria-hidden />
            </a>
            <a
              href="#/panduan"
              {...niat('panduan')}
              className="kartu-prisma group relative isolate flex items-center gap-3.5 overflow-hidden rounded-2xl bg-surface p-4 hover-lift md:p-5 dark:bg-slate-900"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-600 to-blue-600 text-white">
                <BookMarked className="h-6 w-6" weight="fill" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="text-15 font-display font-bold text-slate-900 dark:text-slate-100">Panduan Belajar</span>
                  <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-semibold uppercase tracking-[0.12em] text-sky-700 dark:bg-sky-950/70 dark:text-sky-300">
                    Untuk Semua
                  </span>
                </span>
                <span className="mt-1 block text-13 font-medium leading-snug text-slate-600 dark:text-slate-300">
                  Cara memakai platform — dari masuk kelas, mengerjakan latihan, sampai melihat nilai.
                </span>
              </span>
              <ArrowRight className="h-5 w-5 shrink-0 text-sky-700 transition-transform group-hover:translate-x-1 dark:text-sky-400" aria-hidden />
            </a>
          </div>
        </section>
      </main>

      {/* ============ FOOTER SERAGAM (v3.14) — sama dengan halaman
          lain: minimalis, strip gradien aksen + brand + hak cipta ============ */}
      <SiteFooter />
    </div>
  );
}

// ============================================================
// Komponen pendukung landing page
// ============================================================

/** Navbar sticky: brand + kontrol + tombol Login guru.
 *  v4.18: saat guru login, strip "Akun Guru aktif" MENEMPEL di bawah
 *  navbar sebagai sub-bar satu baris — pintasan Kelas 7/8/9 & Panel
 *  Guru selalu terlihat & ikut melekat saat menggulir. */
function SiteNavbar({
  dark,
  onToggleTheme,
  onGuru,
  guruActive,
  onEnterKelas,
}: {
  dark: boolean;
  onToggleTheme: () => void;
  onGuru: () => void;
  guruActive: boolean;
  onEnterKelas: (kelas: KelasId) => void;
}) {
  return (
    <header className="anim-drop-in glass-nav sticky top-0 z-20">
      <nav aria-label="Navigasi utama" className="wrap-app flex items-center gap-2 py-2.5">
        <a href="#/" className="flex min-w-0 items-center gap-2.5" aria-label="Dunia Matematika — kembali ke beranda">
          <Image
            src="/logo-512.png"
            alt="Logo Dunia Matematika"
            width={36}
            height={36}
            className="h-9 w-9 shrink-0 rounded-xl"
          />
          <span className="font-display hidden min-w-0 truncate text-sm font-bold tracking-tight text-slate-900 sm:block dark:text-slate-50">
            DUNIA <span className="text-emerald-700 dark:text-emerald-400">MATEMATIKA</span>
          </span>
        </a>

        {/* tautan tengah navbar dihapus: daftar materi sudah tampil
            langsung di kartu belajar di bawah hero; Panduan pindah
            ke samping tombol Login (lihat kontrol kanan) */}

        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={dark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
            /* v4.9 — target sentuh 48px di ponsel (ramping kembali di md+)
               v7.0.1 — 40px di md+ (sebelumnya 36px): tinggi navbar beranda
               61px, SAMA dengan header kelas/panduan/analisa → header tidak
               "melompat" tingginya saat berpindah layar */
            className="flex h-12 w-12 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-surface hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 md:h-10 md:w-10"
          >
            {dark ? <Sun className="h-5 w-5" weight="bold" aria-hidden /> : <Moon className="h-5 w-5" weight="bold" aria-hidden />}
          </button>
          {/* Panduan Belajar — ikon buku bertanda (manual/panduan),
              tepat di samping tombol Login */}
          <a
            href="#/panduan"
            {...niat('panduan')}
            aria-label="Panduan Belajar"
            title="Panduan Belajar"
            className="flex h-12 w-12 items-center justify-center rounded-xl text-emerald-600 transition-colors hover:bg-surface hover:text-emerald-700 dark:text-emerald-400 dark:hover:bg-slate-800 dark:hover:text-emerald-300 md:h-10 md:w-10"
          >
            <BookMarked className="h-5 w-5" weight="bold" aria-hidden />
          </a>
          {/* Login — pintu masuk akun guru */}
          <button
            type="button"
            onClick={onGuru}
            aria-label="Login guru"
            title="Login guru (kelola materi, soal, dan nilai)"
            className="bg-gradient-brand flex h-12 items-center gap-1.5 rounded-xl px-3.5 text-13 font-semibold text-white transition-colors hover:brightness-110 md:h-10 md:px-3.5"
          >
            <ChalkboardTeacher className="h-4.5 w-4.5" weight="fill" aria-hidden />
            <span>Login</span>
          </button>
        </div>
      </nav>

      {/* v4.18 — SUB-BAR GURU AKTIF: nempel persis di bawah navbar
          (border penyatu, latar emerald transparan ikut kaca).
          Satu baris di semua ukuran layar: label ringkas "Guru aktif"
          + tombol 7/8/9/Panel di ponsel; teks lengkap di sm+. */}
      {guruActive && (
        <div
          className="anim-fade-in border-t border-emerald-600/15 bg-emerald-50/90 backdrop-blur-md dark:border-emerald-400/10 dark:bg-emerald-950/50"
          aria-label="Akun guru aktif"
        >
          <div className="wrap-app flex flex-wrap items-center gap-x-2 gap-y-1 py-1.5">
            <ChalkboardTeacher className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" weight="fill" aria-hidden />
            <p className="min-w-0 text-xs font-semibold text-emerald-900 dark:text-emerald-200">
              <span className="hidden sm:inline">Akun Guru aktif</span>
              <span className="sm:hidden">Guru aktif</span>
            </p>
            <div className="ml-auto flex items-center gap-1.5">
              {([7, 8, 9] as KelasId[]).map((k) => (
                <Button
                  key={k}
                  variant="success"
                  size="xs"
                  aria-label={`Masuk Kelas ${k}`}
                  onClick={() => {
                    onEnterKelas(k);
                  }}
                >
                  <span className="hidden sm:inline">Kelas {k}</span>
                  <span className="sm:hidden">{k}</span>
                </Button>
              ))}
              <Button
                variant="outline"
                size="xs"
                onClick={() => {
                  onGuru();
                }}
              >
                <span className="hidden sm:inline">Panel Guru</span>
                <span className="sm:hidden">Panel</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

// ============================================================
// KARTU BELAJAR GABUNGAN — satu kartu berisi: pemilih kelas
// (7/8/9) di atas → tombol Masuk Kelas (kelas terbuka untuk
// umum) → daftar materi kelas terpilih. v4.12:
// tiap materi di daftar LANGSUNG KLIKABLE — membuka halaman
// materinya dalam 1 klik (tanpa harus masuk hub kelas dulu).
// v7.4 — DATA DIBAGIKAN: daftar materi dimuat sekali di Home
// lalu dikirim ke sini sebagai props (kartu & pita ringkasan
// memakai sumber yang sama); pencarian & pindah kelas tetap
// state lokal di kartu.
// ============================================================
function LearningCard({
  storedKelas,
  items,
  loadFailed,
  onRetry,
  onEnterKelas,
  onOpenMateri,
  onKelasChange,
}: {
  storedKelas: KelasId | null;
  /** v7.4 — daftar materi dari pemuatan bersama Home (null = masih memuat) */
  items: MateriBerandaItem[] | null;
  /** v7.4 — gagal memuat data bersama (tombol Coba Lagi menaikkan ulang) */
  loadFailed: boolean;
  /** v7.4 — ulangi pemuatan data bersama */
  onRetry: () => void;
  onEnterKelas: (kelas: KelasId) => void;
  onOpenMateri: (m: MateriBerandaItem) => void;
  /** v6.0 — kelas di kartu berganti (dipakai hero untuk tombol "Mulai Belajar") */
  onKelasChange?: (kelas: KelasId) => void;
}) {
  const [kelas, setKelas] = useState<KelasId>(storedKelas ?? 7);
  /** v6.0 — kata kunci pencarian judul materi (dikosongkan = daftar kelas biasa) */
  const [cari, setCari] = useState('');

  /** materi kelas yang sedang dipilih saja */
  const kelasItems = useMemo(
    () => (items ? items.filter((m) => m.kelas === kelas) : null),
    [items, kelas],
  );

  // v6.0 — PENCARIAN MATERI di semua kelas: begitu guru mengetik, daftar
  // berubah dari "materi kelas terpilih" menjadi hasil pencarian lintas
  // kelas (tiap baris diberi label kelasnya). Kotak pencarian hanya
  // tampil bila daftar sudah cukup panjang (BATAS_PENCARI) — dengan 2–3
  // materi memindai dengan mata lebih cepat daripada mengetik.
  const kataKunci = cari.trim().toLowerCase();
  /** hasil pencarian (null = tidak sedang mencari) */
  const hasilCari = useMemo(
    () => (kataKunci && items ? items.filter((m) => m.title.toLowerCase().includes(kataKunci)) : null),
    [items, kataKunci],
  );
  const sedangMencari = hasilCari !== null;
  /** daftar yang benar-benar ditampilkan: hasil cari / materi kelas terpilih */
  const daftarTampil = sedangMencari ? hasilCari : kelasItems;
  const tampilPencari = items !== null && items.length >= BATAS_PENCARI;
  const accent = sedangMencari ? ACCENT_CAMPUR : KELAS_ACCENT[kelas];

  /** pindah kelas — cukup ganti state, tanpa reload halaman */
  const pilihKelas = (k: KelasId) => {
    if (k === kelas) return;
    setKelas(k);
    onKelasChange?.(k);
  };

  /** masuk ke hub kelas — kelas terbuka untuk umum, tanpa kode */
  const masukKelas = () => {
    onEnterKelas(kelas);
  };

  return (
    <section
      id="materi"
      tabIndex={-1}
      aria-labelledby="judul-materi-kelas"
      className="anim-fade-up mx-auto w-full max-w-xl scroll-mt-20 px-4 pb-10 pt-2 outline-none md:px-6 md:pb-12 xl:max-w-none xl:px-0"
    >
      {/* v4.16 — kartu belajar: bahasa visual seragam (rounded-2xl +
          border) + bayangan premium berlapis sebagai kartu pusat beranda.
          v7.0.2 PRISMA: garis tepi gradien biru→emas (hiasan sudut DIBUANG:
          terukur menimpa teks "Materi Kelas" di 375px → kontras gagal) */}
      <div className="kartu-prisma relative isolate overflow-hidden rounded-2xl bg-surface p-4 shadow-lg md:p-5 dark:bg-slate-900">
        {/* ---------- 1. segmented control pemilih kelas ----------
            SegmentedTabs: pil aktif MELUNCUR halus dari satu kelas
            ke kelas lain, memakai gradien aksen kelasnya. */}
        <SegmentedTabs
          options={KELAS_OPTIONS}
          value={kelas}
          onChange={pilihKelas}
          ariaLabel="Pilih kelas"
          size="lg"
          fill
        />

        {/* ---------- 2. tombol Masuk Kelas — kelas terbuka, tanpa kode ---------- */}
        <button
          type="button"
          onClick={masukKelas}
          aria-label={`Masuk Kelas ${kelas}`}
          className="bg-gradient-brand mx-auto mt-3 flex h-12 w-full shrink-0 items-center justify-center gap-2 rounded-xl text-15 font-bold text-white transition-colors hover:brightness-110 sm:w-44 xl:w-full"
        >
          <DoorOpen className="h-5 w-5" weight="bold" aria-hidden /> Masuk Kelas {kelas}
        </button>

        {/* ---------- v6.0 — kotak pencarian judul materi (semua kelas).
            Tampil hanya setelah daftar cukup panjang. Escape / tombol ×
            mengosongkan pencarian dan mengembalikan daftar kelas. ---------- */}
        {tampilPencari && (
          <div className="relative mt-3">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500"
              aria-hidden
            />
            <Input
              type="text"
              inputMode="search"
              enterKeyHint="search"
              autoComplete="off"
              spellCheck={false}
              value={cari}
              onChange={(e) => setCari(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape' && cari) setCari('');
              }}
              placeholder="Cari judul materi di semua kelas…"
              aria-label="Cari judul materi di semua kelas"
              className="h-10 bg-inset/60 pl-9 pr-10"
            />
            {cari && (
              <button
                type="button"
                aria-label="Hapus pencarian"
                onClick={() => setCari('')}
                className="absolute top-1/2 right-1.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-100"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            )}
          </div>
        )}

        {/* ---------- 3. daftar materi kelas terpilih — KLIKABLE (v4.12) ----------
            key={kelas}: saat tombol kelas diganti, blok ini dirender
            ulang dengan transisi fade-up halus. Setiap judul materi
            adalah TOMBOL yang membuka halaman materinya LANGSUNG. */}
        <div key={kelas} className="anim-fade-up">
        <div className="mt-4 flex items-center gap-2.5">
          <span className={`h-5 w-1.5 shrink-0 rounded-full ${accent.grad}`} aria-hidden />
          <h2
            id="judul-materi-kelas"
            className={`min-w-0 text-13 font-semibold uppercase tracking-[0.16em] ${accent.text}`}
          >
            {sedangMencari ? <>Hasil pencarian “{cari.trim().slice(0, 30)}”</> : <>Materi Kelas {kelas}</>}
          </h2>
          {daftarTampil && (
            <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${accent.chip}`}>
              {daftarTampil.length} materi
            </span>
          )}
        </div>

        {/* memuat — v4.9: kerangka meniru daftar editorial bernomor,
            data masuk tanpa lompatan layout */}
        {daftarTampil === null && <SkeletonDaftarMateri />}

        {/* gagal memuat */}
        {daftarTampil !== null && loadFailed && (
          <div className="mt-3 flex flex-col items-center gap-2.5 rounded-2xl border-2 border-dashed border-slate-300 p-5 text-center dark:border-slate-700">
            <p className="text-13 font-semibold text-slate-400 dark:text-slate-500">
              Daftar materi gagal dimuat.
            </p>
            <Button
              variant="outline"
              className="h-12 md:h-10"
              onClick={onRetry}
            >
              Coba Lagi
            </Button>
          </div>
        )}

        {/* v6.0 — pencarian tanpa hasil: katakan apa yang dicari & beri
            jalan keluar (bukan daftar kosong yang membingungkan) */}
        {sedangMencari && hasilCari.length === 0 && (
          <div className="mt-3 flex flex-col items-center gap-2.5 rounded-2xl border-2 border-dashed border-slate-300 p-5 text-center dark:border-slate-700">
            <p className="text-sm font-semibold leading-relaxed text-slate-600 dark:text-slate-300">
              Tidak ada materi berjudul seperti{" "}
              <span className="text-slate-900 dark:text-slate-100">“{cari.trim().slice(0, 40)}”</span> di Kelas 7, 8,
              maupun 9.
            </p>
            <Button variant="outline" onClick={() => setCari('')}>
              Hapus pencarian
            </Button>
          </div>
        )}

        {/* kosong */}
        {!sedangMencari && kelasItems !== null && !loadFailed && kelasItems.length === 0 && (
          <p className="mt-3 rounded-2xl border-2 border-dashed border-slate-300 p-5 text-center text-sm font-semibold leading-relaxed text-slate-500 dark:border-slate-700 dark:text-slate-400">
            Belum ada materi untuk Kelas {kelas} — materinya akan muncul di sini
            begitu ditambahkan.
          </p>
        )}

        {/* daftar materi — GAYA EDITORIAL bernomor (v3.3):
            nomor urut mono 01·02·03 berwarna aksen kelas + judul
            (klik = buka materi) + ikon panah — muncul BERTINGKAT
            (anim-stagger) saat ganti kelas. v6.0: baris hasil pencarian
            diberi label kelas karena campuran beberapa kelas. */}
        {daftarTampil !== null && daftarTampil.length > 0 && (
          <ul
            className="anim-stagger mt-2 flex flex-col"
            aria-label={sedangMencari ? 'Hasil pencarian materi' : `Daftar materi Kelas ${kelas}`}
          >
            {daftarTampil.map((m, i) => (
              <li key={m.target}>
                <button
                  type="button"
                  onClick={() => onOpenMateri(m)}
                  aria-label={`Buka materi: ${m.title}`}
                  className="group flex w-full items-center gap-3.5 border-b border-slate-100 py-3.5 text-left transition-colors last:border-b-0 hover:bg-slate-50 dark:border-slate-800/60 dark:hover:bg-slate-800/40"
                >
                  <span
                    className={`shrink-0 font-mono text-13 font-semibold tabular-nums ${accent.text} opacity-70`}
                    aria-hidden
                  >
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="min-w-0 flex-1">
                    {sedangMencari && (
                      <span className="mb-0.5 block text-xs font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                        Kelas {m.kelas}
                      </span>
                    )}
                    {/* line-clamp-2 harus sendirian: .block menimpa
                        display:-webkit-box milik line-clamp (lihat catatan
                        ringkasan di atas) */}
                    <span className="line-clamp-2 text-15 font-semibold leading-snug text-slate-800 group-hover:text-slate-900 dark:text-slate-100 dark:group-hover:text-white">
                      {m.title}
                    </span>
                    {/* v7.4 — ringkasan 1 baris dari isi materi: kartu
                        belajar terasa lebih kaya (pratinjau singkat sebelum
                        membuka). CATATAN: line-clamp HARUS sendirian —
                        .block { display:block } yang ditulis belakangan
                        menimpa display:-webkit-box milik line-clamp dan
                        teks panjang bocor tak terpotong. */}
                    {m.ringkasan && (
                      <span className="mt-0.5 line-clamp-1 text-13 leading-snug text-slate-500 dark:text-slate-400">
                        {m.ringkasan}
                      </span>
                    )}
                  </span>
                  <BookOpenText
                    className="h-4.5 w-4.5 shrink-0 text-slate-400 transition-colors group-hover:text-emerald-600 dark:text-slate-500 dark:group-hover:text-emerald-400"
                    weight="bold"
                    aria-hidden
                  />
                </button>
              </li>
            ))}
          </ul>
        )}
        </div>
      </div>
    </section>
  );
}

// ============================================================
// v7.4 — PITA RINGKASAN DINAMIS
// Pil statistik kecil dengan ANGKA NYATA dari data yang sama
// dengan kartu belajar: total materi terbit + sebaran per kelas.
// Selama data belum siap, kerangka pil menjaga tinggi blok —
// tidak ada lompatan layout saat angka mengalir masuk.
// ============================================================
function PitaRingkasan({ items }: { items: MateriBerandaItem[] | null }) {
  if (items === null) {
    return (
      <div className="wrap-app flex flex-wrap gap-2 pt-3 md:pt-4" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-8 w-32 rounded-full" />
        ))}
      </div>
    );
  }

  const perKelas = ([7, 8, 9] as KelasId[]).map((k) => ({
    kelas: k,
    n: items.filter((m) => m.kelas === k).length,
  }));

  return (
    <section aria-label="Ringkasan konten platform" className="wrap-app pb-1 pt-3 md:pt-4">
      <div className="anim-stagger flex flex-wrap items-center gap-2">
        <span className="kaca-prisma inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
          <BookOpenText className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" weight="fill" aria-hidden />
          <b className="font-display text-sm tabular-nums">{items.length}</b>&nbsp;materi terbit
        </span>
        {perKelas.map(({ kelas, n }) => (
          <span
            key={kelas}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${KELAS_ACCENT[kelas].chip}`}
          >
            Kelas {kelas}
            <b className="font-display tabular-nums">{n}</b>
          </span>
        ))}
        <span className="kaca-prisma inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
          <Gauge className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" weight="fill" aria-hidden />
          Semua nilai tercatat otomatis
        </span>
      </div>
    </section>
  );
}

// ============================================================
// v7.4 — ALUR BELAJAR (3 LANGKAH)
// Kartu editorial bernomor (01·02·03) yang menjelaskan cara
// kerja platform dalam sekali lirik. Nomor besar memakai huruf
// display bergradasi; kartu beriak naik halus saat hover.
// ============================================================
const LANGKAH_BELAJAR = [
  {
    num: '01',
    Icon: BookOpenText,
    grad: 'bg-gradient-to-br from-emerald-600 to-teal-600',
    judul: 'Baca materi & rumus',
    desc: 'Setiap bab dijelaskan bertahap — penjelasan, rumus penting, contoh soal, sampai video pembelajaran.',
  },
  {
    num: '02',
    Icon: Exam,
    grad: 'bg-gradient-to-br from-sky-600 to-blue-600',
    judul: 'Uji lewat latihan',
    desc: 'Latihan & ulangan interaktif — pilihan ganda, benar-salah, dan esai, langsung dinilai saat selesai.',
  },
  {
    num: '03',
    Icon: Gauge,
    grad: 'bg-gradient-to-br from-amber-500 to-amber-600',
    judul: 'Nilai & analisa otomatis',
    desc: 'Nilai tersimpan untuk guru begitu selesai, lengkap dengan analisa kualitas tiap soal.',
  },
] as const;

function AlurBelajar() {
  return (
    <section aria-label="Alur belajar di Dunia Matematika" className="wrap-app pb-9 pt-6 md:pb-11 md:pt-9">
      {/* kepala seksi: eyebrow + judul — bahasa editorial yang sama
          dengan seksi lain, tapi lebih tenang (tanpa lencana) */}
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400 dark:text-slate-500">
            Cara kerjanya
          </p>
          <h2 className="mt-1 text-xl font-extrabold tracking-tight text-slate-900 md:text-2xl dark:text-slate-50">
            Tiga langkah menuju paham
          </h2>
        </div>
        <p className="max-w-xs text-13 leading-relaxed text-slate-500 dark:text-slate-400">
          Satu putaran belajar yang sama untuk setiap topik — dari baca sampai nilai.
        </p>
      </div>

      <div className="anim-stagger mt-4 grid gap-3 md:grid-cols-3 md:gap-4">
        {LANGKAH_BELAJAR.map(({ num, Icon, grad, judul, desc }) => (
          <article
            key={num}
            className="kartu-prisma hover-lift relative isolate overflow-hidden rounded-2xl bg-surface p-4 md:p-5 dark:bg-slate-900"
          >
            {/* nomor urut besar display — tanda tangan seksi editorial */}
            <div className="flex items-start justify-between gap-3">
              <span className="font-display text-gradient-brand text-4xl font-extrabold leading-none tracking-tight">
                {num}
              </span>
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white ${grad}`}>
                <Icon className="h-5 w-5" weight="fill" aria-hidden />
              </span>
            </div>
            <h3 className="mt-3 text-15 font-bold text-slate-900 dark:text-slate-100">{judul}</h3>
            <p className="mt-1 text-13 leading-relaxed text-slate-600 dark:text-slate-300">{desc}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
