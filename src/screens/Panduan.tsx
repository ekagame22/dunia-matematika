'use client';

// ============================================================
// DUNIA MATEMATIKA — Halaman Panduan Belajar (#/panduan)
// Desain v3.6 "SERU & CERIA": panduan belajar dibungkus sebagai
// PETA PETUALANGAN —
//   • Hero: stiker gradien miring + judul gradasi dengan coretan
//     emas yang menggambar sendiri + simbol matematika melayang
//     warna-warni + taburan konfeti statis
//   • "Mulai dalam 30 Detik": 3 langkah kilat dengan angka besar
//   • Rute petualangan: chip warna per tahap (Beranda → Nilai)
//   • 4 STASIUN belajar di jalur rel putus-putus — tiap stasiun
//     punya warna sendiri (biru · ungu · rose · emas), ikon yang
//     BERGOYANG saat disentuh, dan MOCKUP VISUAL mini (daftar isi,
//     kartu jawaban biru/merah, lingkaran nilai 4 tingkat)
//   • Tips Pintar: catatan tempel (sticky note) miring warna-warni
//   • Tanya Jawab Kilat: akordeon 5 pertanyaan umum
//   • CTA "Ayo Mulai Petualanganmu!" — meledakkan konfeti saat
//     ditekan sebelum kembali ke beranda
// Semua tetap akurat, responsif, mode gelap rapi, aksesibel,
// dan menghormati prefers-reduced-motion.
// ============================================================

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { OrnamenPrisma, SeniLatarHalaman } from '@/components/ui/SeniPrisma';
import {
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle,
  ChevronDown,
  ChevronRight,
  ClipboardPen,
  DoorOpen,
  Exam,
  HelpCircle,
  Home,
  Lightbulb,
  Moon,
  Rocket,
  SealCheck,
  Sparkle,
  Sparkles,
  Student,
  Sun,
  Trophy,
  XCircle,
} from '@/lib/icons';
import SiteFooter from '@/components/ui/SiteFooter';

interface PanduanProps {
  dark: boolean;
  onToggleTheme: () => void;
  onBack: () => void;
}

// ============================================================
// Tema warna tiap stasiun — ceria namun serasi dengan palet
// situs (biru material = emerald-*, emas = amber-*).
// ============================================================
interface StationTheme {
  /** simpul nomor di rel perjalanan (gradasi) */
  node: string;
  /** latar blob ikon + warna ikon */
  iconBg: string;
  iconText: string;
  /** bingkai kartu */
  border: string;
  /** label kecil "Stasiun 01" */
  chip: string;
  /** warna penekanan dalam badan teks */
  em: string;
}

const T_BIRU: StationTheme = {
  node: 'bg-gradient-to-br from-emerald-600 to-emerald-800',
  iconBg: 'bg-emerald-50 dark:bg-emerald-950/60',
  iconText: 'text-emerald-700 dark:text-emerald-300',
  border: 'border-emerald-200/90 dark:border-emerald-800/70',
  chip: 'text-emerald-700 dark:text-emerald-300',
  em: 'text-emerald-700 dark:text-emerald-300',
};

const T_UNGU: StationTheme = {
  node: 'bg-gradient-to-br from-violet-600 to-violet-800',
  iconBg: 'bg-violet-50 dark:bg-violet-950/60',
  iconText: 'text-violet-600 dark:text-violet-300',
  border: 'border-violet-200/90 dark:border-violet-800/70',
  chip: 'text-violet-700 dark:text-violet-300',
  em: 'text-violet-700 dark:text-violet-300',
};

const T_ROSE: StationTheme = {
  node: 'bg-gradient-to-br from-rose-600 to-rose-800',
  iconBg: 'bg-rose-50 dark:bg-rose-950/60',
  iconText: 'text-rose-600 dark:text-rose-300',
  border: 'border-rose-200/90 dark:border-rose-800/70',
  chip: 'text-rose-700 dark:text-rose-300',
  em: 'text-rose-700 dark:text-rose-300',
};

const T_EMAS: StationTheme = {
  node: 'bg-gradient-to-br from-amber-700 to-amber-900',
  iconBg: 'bg-amber-50 dark:bg-amber-950/60',
  iconText: 'text-amber-800 dark:text-amber-300',
  border: 'border-amber-300/80 dark:border-amber-800/70',
  chip: 'text-amber-800 dark:text-amber-300',
  em: 'text-amber-800 dark:text-amber-300',
};

/** Penekanan ringan di badan teks — semibold tinta */
function Em({ children }: { children: React.ReactNode }) {
  return <span className="font-semibold text-slate-900 dark:text-slate-100">{children}</span>;
}

/** Judul seksi — blob ikon gradien + kicker + judul besar */
function SectionHeading({
  icon,
  kicker,
  title,
  sub,
  node,
}: {
  icon: React.ReactNode;
  kicker: string;
  title: string;
  sub?: string;
  node: string;
}) {
  return (
    <div className="flex items-center gap-3.5 px-1">
      <span
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white ${node}`}
        aria-hidden
      >
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400 dark:text-slate-500">
          {kicker}
        </p>
        <h2 className="text-lg font-extrabold leading-tight tracking-tight text-slate-900 dark:text-slate-50">
          {title}
        </h2>
        {sub && (
          <p className="mt-0.5 text-13 font-medium leading-snug text-slate-500 dark:text-slate-400">
            {sub}
          </p>
        )}
      </div>
    </div>
  );
}

// ============================================================
// Kartu stasiun — simpul nomor di rel + kartu berwarna per tema.
// Ikon bergoyang lucu saat kartu disentuh (lihat globals.css).
// ============================================================
function StationCard({
  no,
  theme,
  icon,
  title,
  children,
  index,
}: {
  no: string;
  theme: StationTheme;
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
  index: number;
}) {
  return (
    <li
      className="anim-fade-up relative z-10 flex gap-3.5 md:gap-4"
      style={{ animationDelay: `${index * 90}ms` }}
    >
      {/* simpul nomor di rel perjalanan */}
      <span
        className={`anim-pop-spring mt-5 flex h-10 w-10 shrink-0 items-center justify-center self-start rounded-full text-15 font-bold text-white ${theme.node}`}
        aria-hidden
      >
        {no}
      </span>

      <section
        className={`step-card hover-lift flex-1 rounded-2xl border p-5 transition-colors md:p-6 ${theme.border}`}
      >
        <div className="flex items-center gap-3.5">
          <span
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${theme.iconBg} ${theme.iconText}`}
            aria-hidden
          >
            {icon}
          </span>
          <div className="min-w-0">
            <p className={`text-xs font-semibold uppercase tracking-[0.18em] ${theme.chip}`}>
              Stasiun {no}
            </p>
            <h3 className="text-lg font-extrabold leading-tight tracking-tight text-slate-900 dark:text-slate-50">
              {title}
            </h3>
          </div>
        </div>
        <div className="mt-3.5 text-15 leading-[1.75] text-slate-600 dark:text-slate-300">
          {children}
        </div>
      </section>
    </li>
  );
}

// ============================================================
// MOCKUP VISUAL mini — "perbaiki panduan": penjelasan kini
// disertai contoh tampilan sungguhan yang akan dilihat siswa.
// ============================================================

/** mockup daftar isi sub-materi (stasiun 02) */
function MockDaftarIsi() {
  return (
    <div
      className="mt-4 rounded-2xl border border-violet-200/70 bg-violet-50/70 p-3.5 dark:border-violet-800/60 dark:bg-violet-950/30"
      aria-hidden
    >
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-violet-700 dark:text-violet-400">
        Daftar isi materi
      </p>
      <ul className="mt-2 space-y-1.5">
        <li className="flex items-center gap-2 rounded-lg bg-white px-2.5 py-2 text-xs font-semibold text-violet-700 dark:bg-violet-900/70 dark:text-violet-200">
          <span className="font-mono text-xs text-violet-400">1.1</span>
          <span className="min-w-0 flex-1 truncate">Bilangan Bulat</span>
          <ChevronRight className="h-3 w-3 shrink-0" weight="bold" />
        </li>
        <li className="flex items-center gap-2 rounded-lg bg-white/60 px-2.5 py-2 text-xs font-semibold text-slate-500 dark:bg-violet-900/40 dark:text-violet-300/70">
          <span className="font-mono text-xs">1.2</span>
          <span className="min-w-0 flex-1 truncate">FPB &amp; KPK</span>
        </li>
        <li className="flex items-center gap-2 rounded-lg bg-white/60 px-2.5 py-2 text-xs font-semibold text-slate-500 dark:bg-violet-900/40 dark:text-violet-300/70">
          <span className="font-mono text-xs">1.3</span>
          <span className="min-w-0 flex-1 truncate">Bilangan Rasional</span>
        </li>
      </ul>
    </div>
  );
}

/** mockup kartu jawaban biru/merah (stasiun 03) */
function MockJawaban() {
  return (
    <div
      className="mt-4 rounded-2xl border border-rose-200/70 bg-rose-50/60 p-3.5 dark:border-rose-800/60 dark:bg-rose-950/30"
      aria-hidden
    >
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-rose-600 dark:text-rose-400">
          Soal 3 dari 10
        </p>
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">jawaban terkunci</p>
      </div>
      <div className="mt-2.5 grid grid-cols-2 gap-2.5">
        <span className="flex items-center justify-center gap-1.5 rounded-xl border-2 border-emerald-500 bg-emerald-100 px-3 py-2.5 text-13 font-semibold text-emerald-800 dark:border-emerald-400 dark:bg-emerald-950/60 dark:text-emerald-200">
          <CheckCircle className="h-4 w-4 shrink-0" weight="fill" /> A. 24
        </span>
        <span className="flex items-center justify-center gap-1.5 rounded-xl border-2 border-rose-400 bg-rose-100 px-3 py-2.5 text-13 font-semibold text-rose-700 dark:border-rose-500 dark:bg-rose-950/60 dark:text-rose-300">
          <XCircle className="h-4 w-4 shrink-0" weight="fill" /> B. 18
        </span>
      </div>
    </div>
  );
}

/** mockup lingkaran nilai 4 tingkat + KKM (stasiun 04) */
function MockNilai() {
  return (
    <div
      className="mt-4 rounded-2xl border border-amber-300/70 bg-amber-50/70 p-3.5 dark:border-amber-800/60 dark:bg-amber-950/30"
      aria-hidden
    >
      <div className="flex items-center justify-center gap-5 py-1">
        <div className="flex flex-col items-center gap-1.5">
          <span className="nilai-b-emas flex h-13 w-13 items-center justify-center rounded-full text-lg font-extrabold">92</span>
          <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">Emas</span>
        </div>
        <div className="flex flex-col items-center gap-1.5">
          <span className="nilai-b-hijau flex h-13 w-13 items-center justify-center rounded-full text-lg font-extrabold">78</span>
          <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">Tuntas</span>
        </div>
        <div className="flex flex-col items-center gap-1.5">
          <span className="nilai-b-oren flex h-13 w-13 items-center justify-center rounded-full text-lg font-extrabold">55</span>
          <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">Belum</span>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2.5 rounded-xl bg-white px-3 py-2.5 dark:bg-slate-900/70">
        <SealCheck className="h-4.5 w-4.5 shrink-0 text-emerald-700 dark:text-emerald-400" weight="fill" />
        <p className="text-xs font-semibold leading-snug text-slate-600 dark:text-slate-300">
          <Em>Tuntas</Em> bila nilai ≥ KKM — contoh ini KKM&nbsp;75, jadi 78 <Em>tuntas</Em> dan 55{' '}
          <Em>belum optimal</Em>.
        </p>
      </div>
    </div>
  );
}

// ============================================================
// LEDAKAN KONFETI — partikel kecil meledak dari tombol CTA.
// ============================================================
const KONFETI_WARNA = ['#2196f3', '#e3b63c', '#8b5cf6', '#f43f5e', '#14b8a6', '#90caf9'];

function ConfettiBurst() {
  const jumlah = 16;
  return (
    <span className="pointer-events-none absolute left-1/2 top-1/2 z-10" aria-hidden>
      {Array.from({ length: jumlah }).map((_, i) => {
        const sudut = (i / jumlah) * 360 + i * 13;
        const jarak = 62 + ((i * 31) % 56);
        const dx = Math.cos((sudut * Math.PI) / 180) * jarak;
        const dy = Math.sin((sudut * Math.PI) / 180) * jarak;
        return (
          <span
            key={i}
            className="confetti-particle absolute h-2 w-2"
            style={
              {
                backgroundColor: KONFETI_WARNA[i % KONFETI_WARNA.length],
                borderRadius: i % 3 === 0 ? '9999px' : '2px',
                '--dx': `${dx}px`,
                '--dy': `${dy}px`,
                '--rot': `${(i * 97) % 360}deg`,
                animationDelay: `${(i % 4) * 28}ms`,
              } as React.CSSProperties
            }
          />
        );
      })}
    </span>
  );
}

/** Tombol CTA — meledakkan konfeti lalu kembali ke beranda */
function CtaPetualangan({ onBack }: { onBack: () => void }) {
  const [burst, setBurst] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const go = () => {
    setBurst((b) => b + 1);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(onBack, 420);
  };
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  return (
    <div className="relative mx-auto mb-3 mt-2 w-full max-w-sm">
      {burst > 0 && <ConfettiBurst key={burst} />}
      <button
        type="button"
        onClick={go}
        className="bg-gradient-brand relative flex h-13 w-full items-center justify-center gap-2 rounded-2xl text-15 font-bold text-white transition-colors hover:brightness-110"
      >
        <Rocket className="h-5 w-5" weight="fill" aria-hidden /> Ayo Mulai Petualanganmu!
      </button>
    </div>
  );
}

// ============================================================
// AKORDEON FAQ — terbuka/tutup mulus memakai collapse-grid.
// ============================================================
function FaqItem({
  q,
  open,
  onToggle,
  node,
  icon,
  children,
}: {
  q: string;
  open: boolean;
  onToggle: () => void;
  node: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-surface dark:border-slate-800 dark:bg-slate-900">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center gap-3 p-4 text-left"
      >
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white ${node}`}
          aria-hidden
        >
          {icon}
        </span>
        <span className="min-w-0 flex-1 text-15 font-bold leading-snug text-slate-800 dark:text-slate-100">
          {q}
        </span>
        <ChevronDown
          className={`h-4.5 w-4.5 shrink-0 text-slate-400 transition-transform duration-300 ${
            open ? 'rotate-180' : ''
          }`}
          weight="bold"
          aria-hidden
        />
      </button>
      <div
        className={`collapse-grid grid ${open ? 'opacity-100' : 'opacity-0'}`}
        style={{ gridTemplateRows: open ? '1fr' : '0fr' }}
      >
        <div className="overflow-hidden">
          <div className="px-4 pb-4 pl-16 text-sm leading-[1.7] text-slate-600 dark:text-slate-300">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// HALAMAN PANDUAN
// ============================================================
export default function Panduan({ dark, onToggleTheme, onBack }: PanduanProps) {
  const [faqBuka, setFaqBuka] = useState<number | null>(0);

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip bg-page-grad dark:bg-slate-950">
      {/* v7.2.0 — latar seni prisma MENUTUP SELURUH LAYAR (seragam semua
          halaman); statis di layer GPU sendiri, nol repaint saat menggulir */}
      <div className="pointer-events-none absolute inset-0 z-0 select-none overflow-hidden" aria-hidden>
        <SeniLatarHalaman className="seni-latar opacity-60 dark:opacity-35" />
      </div>
      {/* ===== header (konsisten dengan situs — kaca susu) ===== */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-surface/85 backdrop-blur-md backdrop-saturate-150 dark:border-slate-800 dark:bg-slate-900/85">
        <div className="wrap-app flex items-center gap-2 py-2.5">
          <button
            type="button"
            onClick={onBack}
            aria-label="Kembali ke beranda"
            className="flex h-12 w-12 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-surface hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100 md:h-10 md:w-10"
          >
            <ArrowLeft className="h-5 w-5" weight="bold" aria-hidden />
          </button>
          <div className="flex min-w-0 items-center gap-2.5">
            <Image
              src="/logo-512.png"
              alt="Logo Dunia Matematika"
              width={32}
              height={32}
              className="h-8 w-8 shrink-0 rounded-full"
            />
            <div className="min-w-0">
              <p className="truncate text-15 font-bold text-slate-900 dark:text-slate-50">Panduan Belajar</p>
              <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
                Dunia Matematika · SMP Kelas 7–9
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={dark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
            className="ml-auto flex h-12 w-12 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-surface hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 md:h-9 md:w-9"
          >
            {dark ? <Sun className="h-5 w-5" weight="bold" aria-hidden /> : <Moon className="h-5 w-5" weight="bold" aria-hidden />}
          </button>
        </div>
      </header>

      {/* v4.4 SKALA LEBAR PENUH: xl:max-w-7xl · 2xl:1720px — layar
          monitor terpakai penuh; kartu stasiun menyusun 2 kolom di xl */}
      <main className="wrap-app flex flex-1 flex-col gap-6 py-4 md:py-6">
        {/* ===== HERO PETA PETUALANGAN ===== */}
        <section className="relative px-1 pb-2 pt-2 text-center md:pt-3">
          {/* v7.2.0 — serpihan prisma dipindah ke ROOT halaman (menutup
              seluruh layar, seragam dengan halaman lain) */}
          <OrnamenPrisma className="anim-blur-in relative mx-auto mb-3 block h-7 w-auto" />
          {/* v4.12: simbol melayang & konfeti dihapus — hero minimalis */}
          <p className="anim-blur-in relative mx-auto inline-flex -rotate-2 items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-600 via-sky-600 to-violet-600 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-white">
            <Sparkles className="h-3.5 w-3.5" weight="fill" aria-hidden /> Panduan Seru
          </p>
          {/* v7.0.1 — tipe fluida judul halaman: 30px @375 → 36px @768 → 44px
              @≥1100, mengalir mulus (sebelumnya dua anak tangga 30/36px) */}
          <h1 className="anim-blur-in anim-d1 mt-4 text-[clamp(1.875rem,1.52rem+1.53vw,2.75rem)] font-extrabold leading-[1.08] tracking-tight text-slate-900 dark:text-slate-50">
            Peta Petualanganmu di{' '}
            <span className="relative inline-block">
              <span className="text-gradient-brand">Dunia Matematika</span>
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
          <p className="anim-blur-in anim-d2 mx-auto mt-3 max-w-xl text-15 leading-relaxed text-slate-500 dark:text-slate-400">
            Ikuti <Em>4 stasiun</Em> di bawah — dari memilih kelas sampai meraih nilai terbaik.
          </p>
        </section>

        {/* ===== MULAI DALAM 30 DETIK ===== */}
        <section
          aria-labelledby="judul-mulai-cepat"
          className="rounded-2xl border border-slate-200/90 bg-surface p-5 md:p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <SectionHeading
            node="bg-gradient-to-br from-emerald-600 to-sky-700"
            icon={<Rocket className="h-5.5 w-5.5" weight="fill" aria-hidden />}
            kicker="GASKEUN!"
            title="Mulai dalam 30 Detik"
          />
          <ol className="anim-stagger mt-4 grid gap-2.5 sm:grid-cols-3">
            {[
              {
                n: '1',
                ikon: <DoorOpen className="h-5 w-5" weight="fill" aria-hidden />,
                warna: 'from-emerald-600 to-emerald-800',
                judul: 'Pilih Kelasmu',
                isi: 'Ketuk Kelas 7, 8, atau 9 di beranda — langsung masuk, tanpa kode.',
              },
              {
                n: '2',
                ikon: <BookOpen className="h-5 w-5" weight="fill" aria-hidden />,
                warna: 'from-violet-600 to-violet-800',
                judul: 'Baca Materi',
                isi: 'Pelajari rumus & contoh soal bertahap di dalam kelas.',
              },
              {
                n: '3',
                ikon: <Exam className="h-5 w-5" weight="fill" aria-hidden />,
                warna: 'from-rose-600 to-rose-800',
                judul: 'Kerjakan Latihan',
                isi: 'Isi nama, jawab soalnya — nilai keluar otomatis 0–100!',
              },
            ].map((langkah) => (
              <li
                key={langkah.n}
                className="hover-lift flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-inset p-3.5 dark:border-slate-800/80 dark:bg-slate-950/40"
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-15 font-bold text-white ${langkah.warna}`}
                  aria-hidden
                >
                  {langkah.n}
                </span>
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {langkah.judul}
                  </p>
                  <p className="mt-1 text-xs font-medium leading-snug text-slate-500 dark:text-slate-400">
                    {langkah.isi}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* ===== RUTE PETUALANGAN (alur belajar) ===== */}
        <div className="rounded-2xl border-2 border-dashed border-sky-200/90 bg-white/70 px-4 py-4 backdrop-blur-sm dark:border-slate-700 dark:bg-slate-900/50">
          <div className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-2">
            {[
              { label: 'Beranda', ikon: Home, cls: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' },
              { label: 'Kelas', ikon: DoorOpen, cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300' },
              { label: 'Materi', ikon: BookOpen, cls: 'bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300' },
              { label: 'Latihan', ikon: Exam, cls: 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300' },
              { label: 'Nilai', ikon: Trophy, cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300' },
            ].map((tahap, i) => {
              const Ikon = tahap.ikon;
              return (
                <span key={tahap.label} className="flex items-center gap-1.5">
                  {i > 0 && <ChevronRight className="h-3.5 w-3.5 text-slate-300 dark:text-slate-400" aria-hidden />}
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-13 font-semibold ${tahap.cls}`}
                  >
                    <Ikon className="h-4 w-4" weight="fill" aria-hidden /> {tahap.label}
                  </span>
                </span>
              );
            })}
          </div>
        </div>

        {/* ===== 4 STASIUN BELAJAR (rel perjalanan) ===== */}
        <section aria-labelledby="judul-stasiun" className="flex flex-col gap-4">
          <div id="judul-stasiun">
            <SectionHeading
              node="bg-gradient-to-br from-violet-600 to-rose-600"
              icon={<Student className="h-5.5 w-5.5" weight="fill" aria-hidden />}
              kicker="RUTE LENGKAP"
              title="4 Stasiun Belajar"
              sub="Ikuti relnya satu per satu — tiap stasiun punya contoh tampilan aslinya."
            />
          </div>

          {/* v4.4: layar lebar → 4 stasiun tersusun GRID 2×2 (ruang
              horizontal terpakai produktif); rel putus-putus hanya
              bermakna di tumpukan vertikal → disembunyikan di xl */}
          <ol className="relative flex flex-col gap-5 xl:grid xl:grid-cols-2 xl:gap-5">
            {/* rel perjalanan: garis putus-putus penghubung simpul */}
            <span className="station-rail pointer-events-none absolute bottom-12 left-[19px] top-12 z-0 xl:hidden" aria-hidden />

            <StationCard no="01" theme={T_BIRU} index={0} icon={<DoorOpen className="h-6 w-6" weight="fill" aria-hidden />} title="Pilih Kelasmu">
              <p>
                Semua petualangan dimulai dari beranda: pilih <Em>Kelas 7</Em>, <Em>Kelas 8</Em>, atau{' '}
                <Em>Kelas 9</Em> — kelasnya terbuka untuk umum, jadi kamu langsung masuk{' '}
                <span className={`font-semibold ${T_BIRU.em}`}>tanpa perlu kode</span>. Di dalam kelas
                kamu menjumpai dua gerbang utama: <Em>Materi</Em> berisi konsep, rumus, contoh soal,
                gambar, dan video; serta <Em>Latihan</Em> dan <Em>Ulangan</Em> berisi soal pilihan
                ganda siap dikerjakan.
              </p>
              <p className="mt-2.5">
                Saat hendak mengerjakan latihan atau ulangan, kamu cukup mengisi nama dan kelas
                paralel, lalu (bila kegiatan itu memasangnya) mengetik{' '}
                <span className={`font-semibold ${T_BIRU.em}`}>kode akses 4 karakter</span> yang
                kamu terima dari gurumu — itu saja!
              </p>
            </StationCard>

            <StationCard no="02" theme={T_UNGU} index={1} icon={<BookOpen className="h-6 w-6" weight="fill" aria-hidden />} title="Baca Materi">
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  Halaman materi terbagi menjadi <Em>sub-materi bernomor</Em> — daftarnya tertera di
                  bagian atas halaman; ketuk salah satunya untuk melompat langsung ke bagian yang
                  kamu cari.
                </li>
                <li>
                  Tiap sub-materi menyertakan <Em>penjelasan</Em>, kotak{' '}
                  <Em>Rumus Penting</Em>, gambar/video (bila ada), dan <Em>contoh soal</Em>{' '}
                  berpembahasan langkah demi langkah.
                </li>
                <li>
                  Sebagian materi ditulis langsung oleh gurumu dengan tampilan kaya — tabel, kotak
                  tips, dan lainnya — semuanya tampil rapi baik di ponsel maupun komputer.
                </li>
              </ul>
              <MockDaftarIsi />
              <p className="mt-2 text-13 font-medium leading-snug text-slate-500 dark:text-slate-400">
                Seperti ini tampilannya — ketuk daftar isi untuk melompat langsung ke sub-materi
                yang kamu cari.
              </p>
            </StationCard>

            <StationCard no="03" theme={T_ROSE} index={2} icon={<ClipboardPen className="h-6 w-6" weight="fill" aria-hidden />} title="Kerjakan Latihan & Ulangan">
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  Tiap materi bisa punya <Em>Latihan</Em> (maksimal{' '}
                  <span className="font-semibold tabular-nums">2x</span> pengerjaan — nilai terbaik
                  yang disimpan) dan <Em>Ulangan</Em> sebagai evaluasi{' '}
                  <span className="font-semibold tabular-nums">1x</span> pengerjaan.
                </li>
                <li>
                  Sebelum mulai kamu mengisi nama dan kelas paralel (serta kode akses 4 karakter
                  bila diminta) — nilai dihitung otomatis berskala 0–100.
                </li>
                <li>
                  Saat menjawab, pilihanmu berubah{' '}
                  <span className="font-semibold text-emerald-700 dark:text-emerald-300">biru</span>{' '}
                  bila benar / <span className="font-semibold text-rose-600 dark:text-rose-400">merah</span>{' '}
                  bila salah — jawaban benar tidak ditunjukkan dan tidak ada pembahasan, jadi
                  berpikir dulu sebelum mengunci!
                </li>
                <li>
                  Kamu berpindah soal sendiri lewat tombol <Em>Selanjutnya</Em>/<Em>Sebelumnya</Em> —
                  jawaban yang sudah dikunci tidak bisa diubah.
                </li>
                <li>
                  Nilai dan status <Em>Tuntas</Em> muncul setelah semua soal dikumpulkan; batas
                  pengerjaan terikat pada <Em>namamu dan perangkatmu</Em>.
                </li>
              </ul>
              <MockJawaban />
              <p className="mt-2 text-13 font-medium leading-snug text-slate-500 dark:text-slate-400">
                Contoh tampilan saat jawaban dikunci — biru berarti benar, merah berarti salah.
              </p>
            </StationCard>

            <StationCard no="04" theme={T_EMAS} index={3} icon={<Trophy className="h-6 w-6" weight="fill" aria-hidden />} title="Nilai, KKM & Status Tuntas">
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  Nilai dihitung otomatis berskala{' '}
                  <span className="font-semibold tabular-nums">0–100</span> (bobot 100 dibagi jumlah
                  soal) — berapa pun jumlah soalnya, nilai maksimal selalu 100.
                </li>
                <li>
                  Nilai minimum agar dinyatakan <Em>Tuntas</Em> mengikuti <Em>KKM</Em> (Kriteria
                  Ketuntasan Minimal) yang diatur gurumu — tertera di layar hasil dan daftar
                  latihan.
                </li>
                <li>
                  Nilai di bawah KKM memunculkan pesan{' '}
                  <span className="font-semibold text-rose-600 dark:text-rose-400">
                    "Belum Optimal, Ayo Coba Lagi!"
                  </span>{' '}
                  — pelajari lagi materinya lalu kerjakan ulang bila masih ada kesempatan.
                </li>
                <li>
                  Yang tersimpan untuk gurumu adalah <Em>nilai terbaik</Em> dari seluruh
                  percobaanmu.
                </li>
              </ul>
              <MockNilai />
              <p className="mt-2 text-13 font-medium leading-snug text-slate-500 dark:text-slate-400">
                Warna nilai mengikuti tingkatnya: merah (0–40) · oren (41–70) · hijau (71–89) ·
                emas (90–100).
              </p>
            </StationCard>
          </ol>
        </section>

        {/* ===== TIPS PINTAR — catatan tempel warna-warni ===== */}
        <section aria-labelledby="judul-tips" className="flex flex-col gap-4">
          <div id="judul-tips">
            <SectionHeading
              node="bg-gradient-to-br from-amber-700 to-rose-600"
              icon={<Lightbulb className="h-5.5 w-5.5" weight="fill" aria-hidden />}
              kicker="RAHASIA SUKSES"
              title="Tips Pintar"
              sub="Tiga catatan tempel kecil yang bikin belajarmu makin lancar."
            />
          </div>
          <div className="anim-stagger grid gap-4 sm:grid-cols-3">
            {[
              {
                rot: '-rotate-2',
                bg: 'bg-amber-100 dark:bg-amber-950/40',
                border: 'border-amber-300/80 dark:border-amber-800/60',
                judul: 'text-amber-900 dark:text-amber-200',
                teks: 'text-amber-900/80 dark:text-amber-200/70',
                ikon: <Student className="h-5 w-5" weight="fill" aria-hidden />,
                ic: 'text-amber-800 dark:text-amber-300',
                judulTeks: 'Pakai nama aslimu',
                isi: 'Batas pengerjaan (latihan 2x, ulangan 1x) terikat pada namamu dan perangkatmu — nama panggilan bikin nilaimu terpisah.',
              },
              {
                rot: 'rotate-1',
                bg: 'bg-emerald-50 dark:bg-emerald-950/40',
                border: 'border-emerald-200 dark:border-emerald-800/60',
                judul: 'text-emerald-900 dark:text-emerald-200',
                teks: 'text-emerald-900/80 dark:text-emerald-200/70',
                ikon: <Sparkle className="h-5 w-5" weight="fill" aria-hidden />,
                ic: 'text-emerald-700 dark:text-emerald-300',
                judulTeks: 'Materi baru muncul otomatis',
                isi: 'Gurumu menambah materi kapan saja — cek daftar materi setiap kali masuk kelas, urutannya sudah diatur rapi.',
              },
              {
                rot: '-rotate-1',
                bg: 'bg-violet-100 dark:bg-violet-950/40',
                border: 'border-violet-300/80 dark:border-violet-800/60',
                judul: 'text-violet-900 dark:text-violet-200',
                teks: 'text-violet-900/80 dark:text-violet-200/70',
                ikon: <Moon className="h-5 w-5" weight="fill" aria-hidden />,
                ic: 'text-violet-600 dark:text-violet-300',
                judulTeks: 'Belajar nyaman di malam',
                isi: 'Ketuk ikon bulan atau matahari di pojok kanan atas untuk berganti mode — pilihanmu tersimpan otomatis.',
              },
            ].map((tips) => (
              <div
                key={tips.judulTeks}
                className={`note-sticky relative rounded-xl border p-4 pt-6 ${tips.rot} ${tips.bg} ${tips.border} transition-transform duration-300 hover:rotate-0 hover:scale-[1.03]`}
              >
                {/* selotip lucu di atas catatan */}
                <span
                  className="absolute -top-2.5 left-1/2 h-5 w-16 -translate-x-1/2 -rotate-3 rounded-[3px] bg-white/50 dark:bg-white/10"
                  aria-hidden
                />
                <div className="flex items-center gap-2">
                  <span className={`shrink-0 ${tips.ic}`} aria-hidden>
                    {tips.ikon}
                  </span>
                  <p className={`text-sm font-semibold ${tips.judul}`}>{tips.judulTeks}</p>
                </div>
                <p className={`mt-2 text-13 font-medium leading-relaxed ${tips.teks}`}>{tips.isi}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ===== TANYA JAWAB KILAT ===== */}
        <section aria-labelledby="judul-faq" className="flex flex-col gap-3.5">
          <div id="judul-faq">
            <SectionHeading
              node="bg-gradient-to-br from-sky-600 to-emerald-700"
              icon={<HelpCircle className="h-5.5 w-5.5" weight="fill" aria-hidden />}
              kicker="MASIH BINGUNG?"
              title="Tanya Jawab Kilat"
              sub="Pertanyaan yang paling sering ditanyakan siswa baru."
            />
          </div>
          <div className="anim-stagger flex flex-col gap-2.5">
            {[
              {
                q: 'Apakah Dunia Matematika gratis?',
                node: 'bg-gradient-to-br from-emerald-600 to-emerald-800',
                ikon: <Sparkle className="h-4.5 w-4.5" weight="fill" aria-hidden />,
                a: (
                  <>
                    Ya — <Em>100% gratis</Em> untuk seluruh materi, latihan, dan ulangan, tanpa
                    iklan, dan tanpa perlu membuat akun. Siswa cukup memilih kelas lalu langsung
                    belajar; hanya guru yang memakai akun untuk mengelola materi dan nilai.
                  </>
                ),
              },
              {
                q: 'Salah ketik nama atau kelas — masih bisa diperbaiki?',
                node: 'bg-gradient-to-br from-violet-600 to-violet-800',
                ikon: <Check className="h-4.5 w-4.5" weight="bold" aria-hidden />,
                a: (
                  <>
                    Bisa. Saat hasil pengerjaan terbuka, ketuk tautan <Em>"Nama/kelas salah?"</Em>{' '}
                    untuk membenarkan sebelum mengirim. Gurumu juga bisa mengoreksi kelas langsung
                    dari tab Nilai — koreksinya langsung tersambung ke seluruh statistik.
                  </>
                ),
              },
              {
                q: 'Nilaimu masih di bawah KKM — apa masih ada harapan?',
                node: 'bg-gradient-to-br from-rose-600 to-rose-800',
                ikon: <Rocket className="h-4.5 w-4.5" weight="fill" aria-hidden />,
                a: (
                  <>
                    Tentu! Pelajari lagi materinya di stasiun 02, lalu kerjakan ulang — latihan
                    bisa dikerjakan <Em>2x</Em> dan nilai terbaik yang disimpan. Ulangan hanya{' '}
                    <Em>1x</Em>, jadi kerjakan dengan tenang dan hati-hati.
                  </>
                ),
              },
              {
                q: 'Kenapa harus pakai nama asli?',
                node: 'bg-gradient-to-br from-amber-700 to-amber-900',
                ikon: <Student className="h-4.5 w-4.5" weight="fill" aria-hidden />,
                a: (
                  <>
                    Karena batas pengerjaan terikat pada namamu dan perangkatmu, serta gurumu
                    membaca namamu di daftar nilai. Nama asli memastikan nilaimu{' '}
                    <Em>tercatat lengkap dan tidak terpisah</Em>.
                  </>
                ),
              },
              {
                q: 'Bisa dipakai di HP?',
                node: 'bg-gradient-to-br from-teal-600 to-teal-800',
                ikon: <Trophy className="h-4.5 w-4.5" weight="fill" aria-hidden />,
                a: (
                  <>
                    Sangat bisa — desainnya dibuat <Em>mobile-first</Em> supaya nyaman di layar
                    kecil. Kamu bahkan bisa memasangnya ke layar utama HP seperti aplikasi biasa,
                    dan mode gelap siap menemani belajar di malam hari.
                  </>
                ),
              },
            ].map((faq, i) => (
              <FaqItem
                key={faq.q}
                q={faq.q}
                node={faq.node}
                icon={faq.ikon}
                open={faqBuka === i}
                onToggle={() => setFaqBuka((v) => (v === i ? null : i))}
              >
                {faq.a}
              </FaqItem>
            ))}
          </div>
        </section>

        {/* ===== CTA — ledakan konfeti lalu kembali ke beranda ===== */}
        <CtaPetualangan onBack={onBack} />
      </main>

      {/* ===== footer seragam (v3.14) — sama dengan semua halaman ===== */}
      <SiteFooter />
    </div>
  );
}
