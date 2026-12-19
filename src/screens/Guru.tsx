'use client';

// ============================================================
// DUNIA MATEMATIKA — Layar guru: login + panel
// Navbar: Nilai · Generate AI · Materi · Latihan ·
// Analisa Butir · Statistik · Pengaturan.
// (v4.8: tab Dashboard DIHAPUS — setiap masuk panel guru
// langsung mendarat di NILAI, layar kerja tersering guru.)
// Tiap tab dimuat MALAS (dynamic) — chunk JS terpisah per
// manager, panel guru terasa ringan saat berpindah tab.
// ============================================================

import { useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import {
  ArrowLeft,
  CalendarBlank,
  ChartNoAxesColumnIncreasing,
  CloudCheck,
  DoorOpen,
  Exam,
  Eye,
  EyeOff,
  IdCard,
  Loader2,
  Lock,
  LogOut,
  Moon,
  NotebookText,
  User,
  Wand2,
  ClipboardPen,
  ClipboardText,
  Sun,
} from '@/lib/icons';
import { Button } from '@/components/ui/button';
import { BrandLoader } from '@/components/ui/BrandLoader';
import { Skeleton } from '@/components/ui/Skeleton';
import SiteFooter from '@/components/ui/SiteFooter';
import { SeniLatarGuru, SeniHeroPrisma } from '@/components/ui/SeniPrisma';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';

// ---------- tab dimuat malas (chunk JS terpisah per manager) ----------

/** v7.3.0 — kerangka muat saat chunk tab diunduh: MENGIRINGI anatomi
    tab (judul + kartu statistik + panel) sehingga pergantian tab tidak
    lagi "kosong→penuh" menyentak (spinner kecil di tengah dulu) */
function TabLoader() {
  return (
    <div role="status" aria-label="Memuat tab" className="anim-fade-in space-y-4 py-1">
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-6 w-44 rounded-lg" />
          <Skeleton className="h-4 w-64 rounded" />
        </div>
        <Skeleton className="h-9 w-32 rounded-xl" />
      </div>
      <div aria-hidden className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-72 rounded-2xl" />
    </div>
  );
}

const MateriManager = dynamic(() => import('@/screens/guru/MateriManager'), { loading: () => <TabLoader /> });
const GenerateManager = dynamic(() => import('@/screens/guru/GenerateManager'), { loading: () => <TabLoader /> });
const LatihanManager = dynamic(() => import('@/screens/guru/LatihanManager'), { loading: () => <TabLoader /> });
const NilaiManager = dynamic(() => import('@/screens/guru/NilaiManager'), { loading: () => <TabLoader /> });
const AnalisaButir = dynamic(() => import('@/screens/guru/AnalisaButir'), { loading: () => <TabLoader /> });
const MonitoringManager = dynamic(() => import('@/screens/guru/MonitoringManager'), { loading: () => <TabLoader /> });
const PengaturanManager = dynamic(() => import('@/screens/guru/PengaturanManager'), { loading: () => <TabLoader /> });
import CloudStatus from '@/components/guru/CloudStatus';
import type { LatihanDraft, MateriBerandaItem, MateriDraft } from '@/lib/content/types';
import { autoSeedIfEmpty } from '@/lib/fb/guru-data';
import { flushPendingWrites } from '@/lib/fb/data';
import { probeCloud } from '@/lib/fb/cloud';
import { signInGuru, signOutGuru, watchGuruAuth } from '@/lib/fb/guru';

const GURU_KEY = 'materi-mtk-guru-v1';

interface GuruSession {
  token: string;
  username: string;
}

type Tab = 'nilai' | 'generate' | 'materi' | 'latihan' | 'analisa' | 'monitoring' | 'pengaturan';

interface TabDef {
  id: Tab;
  label: string;
  short: string;
  desc: string;
  icon: typeof Exam;
}

/** Semua tab panel guru — DATAR (tanpa dropdown) supaya jelas & mudah dipahami.
 *  v4.8: NILAI diurutan pertama — tab default saat guru masuk panel. */
const TAB_DEFS: Record<Tab, TabDef> = {
  nilai: { id: 'nilai', label: 'Nilai', short: 'Nilai', desc: 'Rekap nilai — filter kolom & ekspor', icon: ChartNoAxesColumnIncreasing },
  generate: { id: 'generate', label: 'Generate AI', short: 'AI', desc: 'Buat draf materi & soal dengan AI', icon: Wand2 },
  materi: { id: 'materi', label: 'Materi', short: 'Materi', desc: 'Materi pembelajaran tiap bab', icon: NotebookText },
  latihan: { id: 'latihan', label: 'Latihan', short: 'Latihan', desc: 'Soal latihan & ulangan', icon: ClipboardPen },
  analisa: { id: 'analisa', label: 'Analisa Butir', short: 'Butir', desc: 'Kualitas tiap soal: P, daya pembeda, validitas & reliabilitas', icon: ClipboardText },
  monitoring: { id: 'monitoring', label: 'Statistik', short: 'Statistik', desc: 'Distribusi nilai & analisa per kelas dan siswa', icon: Exam },
  pengaturan: { id: 'pengaturan', label: 'Pengaturan', short: 'Atur', desc: 'Identitas, backup & info web', icon: IdCard },
};

interface GuruProps {
  dark: boolean;
  onToggleTheme: () => void;
  onExit: () => void;
  /** v6.0 — laporkan judul tab browser ke AppShell (pemilik document.title);
   *  null saat panel ditutup. Tanpa callback, judul ditulis langsung. */
  onJudul?: (judul: string | null) => void;
  /** pratinjau materi seperti tampilan siswa (dari daftar materi) */
  onPreviewMateri: (m: MateriBerandaItem) => void;
  /** pratinjau soal latihan/ulangan mode guru (tanpa kode akses) */
  onPreviewLatihan: (id: string, title: string) => void;
}

/** Label tab aktif untuk pembaca layar */
function activeDefLabel(tab: Tab): string {
  return `${TAB_DEFS[tab].label} — ${TAB_DEFS[tab].desc}`;
}

const TAB_STORE_KEY = 'materi-mtk-guru-tab-v1';

// ============================================================
// v7.4 — STRIP SAPAAN PANEL
// Satu kartu ramping di atas konten tab yang membuat panel
// terasa "dipersonalisasi": avatar inisial, sapaan, dan tanggal
// hari ini (id-ID). Dihitung sekali per sesi panel — bukan per
// pindah tab — supaya tidak berkedip saat guru berpindah bagian.
// ============================================================
function SapaanPanel() {
  const tanggal = useMemo(() => {
    const kini = new Date();
    const tgl = new Intl.DateTimeFormat('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(kini);
    return tgl;
  }, []);

  return (
    <div className="wrap-app relative z-10 pb-1 pt-4 md:pt-5">
      <div className="kartu-prisma anim-fade-in flex items-center gap-3 rounded-2xl bg-surface px-3.5 py-2.5 md:px-4 dark:bg-slate-900">
        {/* avatar inisial — identitas singkat di ujung kiri */}
        <span
          aria-hidden
          className="bg-gradient-brand font-display flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-base font-extrabold text-white"
        >
          G
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-15 font-bold leading-tight text-slate-900 dark:text-slate-50">
            Halo, <span className="text-gradient-brand">Guru</span> — selamat mengelola kelas.
          </p>
          <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            <CalendarBlank className="h-3.5 w-3.5 shrink-0" aria-hidden />
            {tanggal}
          </p>
        </div>
        {/* catatan ketenangan kerja: tulisan guru aman tanpa tombol simpan */}
        <span className="kaca-prisma hidden items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-slate-700 lg:inline-flex dark:text-slate-200">
          <CloudCheck className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden />
          Semua perubahan tersimpan otomatis
        </span>
      </div>
    </div>
  );
}

/** Tab terakhir yang dipakai guru — dipulihkan saat kembali ke panel
 *  (mis. setelah pratinjau materi) supaya tidak mendarat di awal.
 *  v4.8: tab default (dan fallback nilai lama yang tak valid,
 *  mis. "dashboard") adalah NILAI. */
function initialTab(): Tab {
  try {
    const stored = localStorage.getItem(TAB_STORE_KEY);
    if (stored && stored in TAB_DEFS) return stored as Tab;
  } catch {
    /* abaikan */
  }
  return 'nilai';
}

export default function Guru({ dark, onToggleTheme, onExit, onJudul, onPreviewMateri, onPreviewLatihan }: GuruProps) {
  const [session, setSession] = useState<GuruSession | null>(null);
  const [checking, setChecking] = useState(true);
  const [tab, setTab] = useState<Tab>(initialTab);

  // v7.0 — di bawah 1024px tujuh tab tidak muat (terukur di 375px: 4 tab tersembunyi
  //        tanpa petunjuk). Tab yang dipilih otomatis digulir ke layar, dan gradasi
  //        memudar di tepi kanan tampil selama masih ada tab di luar layar. Dipasang
  //        lewat ref callback: bar tab baru muncul setelah login guru.
  const [navSisa, setNavSisa] = useState(false);
  const pasangNav = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const cek = () => setNavSisa(el.scrollWidth - el.scrollLeft - el.clientWidth > 4);
    cek();
    el.addEventListener('scroll', cek, { passive: true });
    const ro = new ResizeObserver(cek);
    ro.observe(el);
    return () => {
      el.removeEventListener('scroll', cek);
      ro.disconnect();
    };
  }, []);
  const tabAktif = tab;
  // simpan tab aktif — dipulihkan saat guru kembali ke panel
  useEffect(() => {
    try {
      localStorage.setItem(TAB_STORE_KEY, tabAktif);
    } catch {
      /* abaikan */
    }
  }, [tabAktif]);
  // ---------- (v3.2) HEADER PINTAR: sembunyi saat menggulir TURUN,
  // muncul lagi saat menggulir NAIK ----------
  // Panel punya DUA lapis sticky (header + bar tab) yang memakan
  // ruang vertikal layar HP. Saat guru membaca isi panjang (tabel
  // nilai/monitoring) dan menggulir turun, header meluncur keluar
  // dan bar tab naik menggantikan posisinya — konten mendapat ruang
  // penuh; menggulir naik sedikit langsung memunculkan header lagi.
  const [headerSembunyi, setHeaderSembunyi] = useState(false);
  useEffect(() => {
    if (!session) return; // hanya di dalam panel (bukan layar login)
    let terakhir = window.scrollY;
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const y = window.scrollY;
        const turun = y > terakhir + 8;
        const naik = y < terakhir - 8;
        if (turun && y > 160) setHeaderSembunyi(true);
        else if (naik) setHeaderSembunyi(false);
        terakhir = y;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [session]);
  // SMOOTH SCROLL: pindah tab → laman menggulir mulus ke atas (bukan
  // melompat mendadak). Lewati behavior:'smooth' — biarkan CSS
  // `html{scroll-behavior:smooth}` yang mengatur supaya preferensi
  // "gerak minim" (prefers-reduced-motion) tetap dihormati.
  // Header yang sempat tersembunyi ikut muncul kembali di posisi atas.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset state header pintar saat pindah tab (keputusan navigasi internal, sekali per pergantian tab)
    setHeaderSembunyi(false);
    window.scrollTo({ top: 0 });
  }, [tabAktif]);
  // judul tab browser mengikuti posisi guru: di layar login →
  // "Login Guru"; di dalam panel → "Panel Guru — <tab aktif>"
  // (bukan terus "Login Guru" padahal sudah masuk panel).
  // v6.0: dilaporkan ke AppShell — pemilik tunggal document.title, yang
  // sekaligus menguncinya agar tidak ditimpa React (lihat AppShell).
  useEffect(() => {
    if (checking) return;
    const judul = session ? `Panel Guru — ${TAB_DEFS[tabAktif].label} · Dunia Matematika` : 'Login Guru · Dunia Matematika';
    if (onJudul) onJudul(judul);
    else document.title = judul;
  }, [checking, session, tabAktif, onJudul]);
  useEffect(() => () => onJudul?.(null), [onJudul]);
  // draf hasil Generate AI — menunggu dibuka/diedit di form terkait
  const [materiDraft, setMateriDraft] = useState<MateriDraft | null>(null);
  const [latihanDraft, setLatihanDraft] = useState<LatihanDraft | null>(null);
  // konfirmasi logout (dari ikon header)
  const [logoutOpen, setLogoutOpen] = useState(false);

  // ---------- pantau sesi guru (Firebase Authentication) ----------
  // Firebase memulihkan sesi tersimpan otomatis (IndexedDB) — token
  // tidak lagi perlu divalidasi ke server. Saat login baru terdeteksi:
  // bangun struktur database Firestore bila masih kosong (auto-seed),
  // lalu kirim antrian tulis yang tertunda dari mode offline.
  useEffect(() => {
    let cancelled = false;
    const stop = watchGuruAuth((username) => {
      if (cancelled) return;
      if (username) {
        setSession({ token: 'firebase', username });
        void probeCloud()
          .then(() => autoSeedIfEmpty())
          .then(() => flushPendingWrites())
          .catch(() => undefined);
      } else {
        try {
          localStorage.removeItem(GURU_KEY);
        } catch {
          // abaikan
        }
        setSession(null);
      }
      setChecking(false);
    });
    return () => {
      cancelled = true;
      stop();
    };
  }, []);

  const logout = useCallback(() => {
    void signOutGuru();
    setSession(null);
    // langsung kembali ke beranda setelah logout
    onExit();
  }, [onExit]);

  if (checking) {
    return <BrandLoader size="lg" label="Memuat…" className="min-h-dvh bg-page-grad dark:bg-slate-950" />;
  }

  if (!session) {
    return (
      <GuruLogin
        dark={dark}
        onToggleTheme={onToggleTheme}
        onExit={onExit}
        onSuccess={(s) => {
          try {
            localStorage.setItem(GURU_KEY, JSON.stringify(s));
          } catch {
            // abaikan
          }
          setSession(s);
        }}
      />
    );
  }

  return (
    <div className="relative flex min-h-dvh flex-col bg-page-grad dark:bg-slate-950">
      {/* dekorasi latar v3.1 — aurora biru lembut di atas halaman
          (sama keluarga dengan beranda, lebih tenang supaya kerja
          panel tetap fokus).
          v7.0.3 PRISMA — motif khas PANEL GURU: jaring heksagon +
          garis penyambung (sel saraf pendidik). SVG statis di layer
          GPU sendiri (.seni-latar): digambar sekali, nol repaint
          saat menggulir — performa tidak berubah */}
      <div className="pointer-events-none absolute inset-0 z-0 select-none overflow-hidden" aria-hidden>
        <div className="bg-aurora-soft absolute inset-0" />
        <SeniLatarGuru className="seni-latar opacity-60" />
      </div>
      {/* header — PINTAR (v3.2): menggulir turun → meluncur keluar
          layar; menggulir naik → kembali. Bar tab (nav) naik ke posisi
          0 mengikuti — ruang vertikal HP kembali penuh. */}
      <header
        className={`sticky top-0 z-30 flex items-center gap-2 border-b border-slate-200/80 bg-surface/85 px-3 py-2.5 backdrop-blur-md backdrop-saturate-150 transition-transform duration-[240ms] ease-[cubic-bezier(0.32,0.72,0,1)] md:px-6 dark:border-slate-800 dark:bg-slate-900/85 ${
          headerSembunyi ? '-translate-y-full' : ''
        }`}
      >
        {/* garis aksen gradien di bawah header — sentuhan berkelas */}
        <span className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-500/50 to-transparent" aria-hidden />
        {/* tombol BERANDA — dari sana guru bisa masuk kelas mana pun */}
        <button
          type="button"
          onClick={onExit}
          aria-label="Kembali ke beranda"
          title="Beranda — masuk kelas mana pun (mode guru)"
          className="flex h-9 shrink-0 items-center gap-1.5 rounded-xl border-2 border-slate-200 bg-surface px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-emerald-400 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-emerald-600 dark:hover:text-emerald-300"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          <span className="hidden sm:inline">Beranda</span>
        </button>
        {/* judul DI TENGAH persis — gradasi biru khas situs, tanpa ikon */}
        <h1 className="text-gradient-brand pointer-events-none absolute inset-x-0 text-center text-base font-bold leading-tight md:text-lg">
          Panel Guru
        </h1>
        <span className="min-w-0 flex-1" aria-hidden />
        {/* (v3.2) chip akun guru DIHAPUS — header kini punya SATU tombol
            keluar (ikon LogOut) supaya tidak ada dua tombol keluar yang
            berfungsi sama; identitas guru dikelola di tab Pengaturan */}
        {/* status Firestore — IKON di navbar: hijau tersambung · merah putus */}
        <CloudStatus />
        <button
          type="button"
          onClick={() => setLogoutOpen(true)}
          aria-label="Keluar dari panel guru"
          title="Keluar"
          className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
        >
          <LogOut className="h-5 w-5" aria-hidden />
        </button>
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={dark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
          className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-page hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        >
          {dark ? <Sun className="h-5 w-5" aria-hidden /> : <Moon className="h-5 w-5" aria-hidden />}
        </button>
      </header>

      {/* tab — DATAR (tanpa dropdown), SEMUA MENU TAMPIL.
          Mobile: satu baris bergulir horizontal (chip ikon + label pendek);
          Laptop: satu baris penuh. v4.18: tombol aktif berlatar GRADIEN
          yang muncul fade + scale (tanpa pil yang meluncur). */}
      <nav
        className={`sticky z-20 border-b border-slate-200/80 bg-surface/85 backdrop-blur-md backdrop-saturate-150 transition-[top] duration-[240ms] ease-[cubic-bezier(0.32,0.72,0,1)] dark:border-slate-800 dark:bg-slate-900/85 ${
          headerSembunyi ? 'top-0' : 'top-[57px]'
        }`}
        aria-label="Bagian panel guru"
      >
        {/* v4.18: baris tab tetap bergulir horizontal sampai lg (1024px) —
            di 768px tujuh tombol tab belum muat (butuh ±871px) sehingga
            md:overflow-visible lama membuat "Pengaturan" keluar layar 103px */}
        <div
          ref={pasangNav}
          /* v7.0.1 — scrollbar-none (utilitas Tailwind 4.3): menggantikan
             properti arbitrer; .nice-scroll dilepas karena aturan tak-berlapis
             itu mengalahkan utilitas di Firefox (scrollbar tipis tetap muncul) */
          className="wrap-app relative flex items-center gap-1 overflow-x-auto py-2 scrollbar-none lg:justify-start lg:overflow-visible">
          {(Object.keys(TAB_DEFS) as Tab[]).map((t) => {
            const def = TAB_DEFS[t];
            const Icon = def.icon;
            const active = tabAktif === t;
            return (
              <button
                key={t}
                type="button"
                onClick={(e) => {
                  setTab(t);
                  e.currentTarget.scrollIntoView({ inline: 'nearest', block: 'nearest' });
                }}
                aria-current={active ? 'page' : undefined}
                title={def.desc}
                className={`relative flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-2 text-13 font-semibold transition-colors sm:px-3.5 sm:text-sm ${
                  active
                    ? 'text-white'
                    : 'text-slate-600 hover:bg-page dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                {active && (
                  <span aria-hidden className="bg-gradient-brand anim-tab-in absolute inset-0 rounded-xl" />
                )}
                <Icon className="relative z-10 h-4.5 w-4.5" aria-hidden />
                <span className="relative z-10">{def.label}</span>
              </button>
            );
          })}
        </div>
        {/* label tab aktif untuk pembaca layar */}
        <p className="sr-only" aria-live="polite">
          Bagian aktif: {activeDefLabel(tabAktif)}
        </p>
          {navSisa && (
            <div
              aria-hidden
              className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-surface to-transparent lg:hidden dark:from-slate-900"
            />
          )}
      </nav>

      {/* v7.4 — strip sapaan: kartu ramping di atas konten tab (stabil
          saat pindah tab — tidak ikut dimount ulang bersama <main>) */}
      <SapaanPanel />

      {/* konten — v4.4 SKALA LEBAR PENUH: tabel nilai & monitoring memakai
          seluruh monitor (xl:max-w-7xl · 2xl:1720px). key=tab: tiap pindah
          tab konten MUNCUL naik halus */}
      <main key={tabAktif} className="wrap-app anim-fade-up relative z-10 flex-1 py-4 md:py-6">
        {tabAktif === 'nilai' && <NilaiManager />}
        {tabAktif === 'generate' && (
          <GenerateManager
            onUseMateri={(d) => {
              setMateriDraft(d);
              setTab('materi');
            }}
            onUseLatihan={(d) => {
              setLatihanDraft(d);
              setTab('latihan');
            }}
          />
        )}
        {tabAktif === 'materi' && (
          <MateriManager
            draft={materiDraft}
            onDraftConsumed={() => setMateriDraft(null)}
            onPreviewMateri={onPreviewMateri}
          />
        )}
        {tabAktif === 'latihan' && (
          <LatihanManager
            draft={latihanDraft}
            onDraftConsumed={() => setLatihanDraft(null)}
            onPreviewLatihan={onPreviewLatihan}
          />
        )}
        {tab === 'analisa' && <AnalisaButir />}
        {tab === 'monitoring' && <MonitoringManager />}
        {tab === 'pengaturan' && <PengaturanManager onForcedLogout={logout} />}
      </main>

      {/* footer seragam (v3.14) — sama dengan semua halaman */}
      <SiteFooter />

      {/* v6.0 — ToastHost kini dipasang SEKALI di AppShell (global), jadi
          notifikasi aksi guru tetap muncul di sini tanpa wadah sendiri */}

      {/* dialog konfirmasi logout (ikon header) */}
      <Dialog open={logoutOpen} onOpenChange={setLogoutOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Keluar dari panel guru?</DialogTitle>
            <DialogDescription>
              Sesi guru pada perangkat ini akan diakhiri. Setelah keluar, kamu akan kembali ke
              halaman beranda — siswa tetap bisa belajar seperti biasa.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setLogoutOpen(false)}>
              Batal
            </Button>
            <Button variant="destructive" onClick={() => {
              setLogoutOpen(false);
              logout();
            }}>
              <LogOut className="h-4 w-4" aria-hidden /> Ya, Keluar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============================================================
// Login
// ============================================================

function GuruLogin({
  dark,
  onToggleTheme,
  onExit,
  onSuccess,
}: {
  dark: boolean;
  onToggleTheme: () => void;
  onExit: () => void;
  onSuccess: (s: GuruSession) => void;
}) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (busy) return;
    if (!username.trim() || !password) {
      setError('Isi username dan password dulu.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      // login via Firebase Authentication — username `guru` dipetakan
      // ke akun email guru; sesi persisten dipegang Firebase
      const result = await signInGuru(username.trim(), password);
      if (result.ok && result.username) {
        onSuccess({ token: 'firebase', username: result.username });
      } else {
        setError(result.error ?? 'Login gagal.');
      }
    } catch {
      setError('Tidak dapat terhubung ke server. Coba lagi.');
    }
    setBusy(false);
  };

  return (
    <div className="relative grid min-h-dvh overflow-hidden bg-surface lg:grid-cols-[1.08fr_1fr] dark:bg-slate-950">
      {/* ============ PANEL KIRI — BRAND & INFORMASI (lg+) ============
          v4.3: login SPLIT LAYOUT — kiri "ruang kelas biru" berisi
          identitas web + ringkasan fitur panel guru; kanan form login.
          v4.12: MINIMALIS — hanya grid blueprint + brand + fitur
          (simbol melayang & watermark raksasa dihapus). */}
      <aside
        className="relative hidden select-none overflow-hidden bg-gradient-to-br from-emerald-600 via-emerald-700 to-emerald-950 lg:flex lg:flex-col lg:justify-between dark:from-emerald-900 dark:via-emerald-950 dark:to-slate-950"
        aria-hidden
      >
        {/* grid kertas milimeter — identitas matematika */}
        <div className="bg-blueprint-light absolute inset-0" />
        {/* v7.1.0 — GEOMETRI: jaring heksagon sel-saraf pendidik + node emas
            (motif khas panel guru) di atas gradien sapphire */}
        <SeniLatarGuru className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.18]" />

        {/* brand — logo + nama web */}
        <div className="relative z-10 p-10 xl:p-14">
          <div className="flex items-center gap-3.5">
            <Image
              src="/logo-512.png"
              alt=""
              width={56}
              height={56}
              className="h-14 w-14 rounded-2xl ring-2 ring-white/40"
              priority
            />
            <div>
              <p className="text-xl font-extrabold leading-tight tracking-tight text-white">DUNIA MATEMATIKA</p>
              <p className="text-13 font-semibold uppercase tracking-[0.16em] text-emerald-200">SMP · Kelas 7–9</p>
            </div>
          </div>
          <h2 className="mt-10 max-w-md text-3xl font-extrabold leading-tight tracking-tight text-white xl:text-4xl">
            Kelola <span className="text-emerald-200">seluruh kelasmu</span> dalam satu panel.
          </h2>
          <p className="mt-3 max-w-md text-15 leading-relaxed text-emerald-100/90">
            Materi, latihan, nilai, dan analisa butir — semua dinilai otomatis.
          </p>
        </div>

        {/* ringkasan fitur panel guru */}
        <div className="relative z-10 grid gap-3 p-10 pt-0 xl:grid-cols-2 xl:p-14 xl:pt-0">
          {[
            { Icon: NotebookText, judul: 'Materi & rumus', desc: 'Bab lengkap dengan video' },
            { Icon: ClipboardPen, judul: 'Latihan & ulangan', desc: 'PG, benar-salah, esai' },
            { Icon: ChartNoAxesColumnIncreasing, judul: 'Nilai otomatis', desc: 'Rekap + ekspor Excel' },
            { Icon: ClipboardText, judul: 'Analisa butir', desc: 'P, D, validitas, KR-20' },
          ].map(({ Icon, judul, desc }) => (
            <div key={judul} className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-[2px]">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <span>
                <span className="block text-sm font-semibold text-white">{judul}</span>
                <span className="block text-xs font-medium text-emerald-100/80">{desc}</span>
              </span>
            </div>
          ))}
        </div>
      </aside>

      {/* ============ PANEL KANAN — FORM LOGIN ============ */}
      <div className="relative flex flex-col bg-gradient-to-b from-emerald-50 via-page to-page dark:from-slate-900 dark:via-slate-950 dark:to-slate-950">
        {/* dekorasi blob lembut (mobile & tablet) */}
        <div className="pointer-events-none absolute -top-24 right-0 h-64 w-64 rounded-full bg-emerald-200/40 blur-3xl lg:hidden dark:bg-emerald-500/10" aria-hidden />
        {/* v7.1.0 — GEOMETRI prisma sapphire-emas di belakang kartu login */}
        <div className="pointer-events-none absolute inset-x-0 top-14 z-0 flex justify-center opacity-[0.14] lg:opacity-[0.18]" aria-hidden>
          <SeniHeroPrisma className="h-72 w-72 md:h-80 md:w-80" />
        </div>

        <header className="relative z-10 flex items-center justify-between px-3 py-3 md:px-6">
          <Button variant="ghost" size="icon" onClick={onExit} aria-label="Kembali ke beranda">
            <ArrowLeft className="h-5 w-5" aria-hidden />
          </Button>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={dark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-surface hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            {dark ? <Sun className="h-5 w-5" aria-hidden /> : <Moon className="h-5 w-5" aria-hidden />}
          </button>
        </header>

        <main className="relative z-10 mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 pb-16">
          {/* brand ringkas — hanya di layar < lg (panel kiri sudah
              memuat brand lengkap di layar lebar) */}
          <div className="mb-6 flex items-center justify-center gap-3 lg:hidden">
            <Image
              src="/logo-512.png"
              alt="Logo Dunia Matematika"
              width={52}
              height={52}
              className="h-13 w-13 rounded-2xl ring-2 ring-emerald-200 dark:ring-emerald-800"
              priority
            />
            <div>
              <p className="text-lg font-extrabold leading-tight tracking-tight text-slate-900 dark:text-slate-100">
                DUNIA <span className="text-emerald-700 dark:text-emerald-400">MATEMATIKA</span>
              </p>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Panel Guru</p>
            </div>
          </div>

          <div className="relative isolate overflow-hidden rounded-2xl border border-slate-200/80 bg-surface/95 p-7 shadow-lg dark:border-slate-800 dark:bg-slate-900/95">
            <h1 className="text-center text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Login Guru</h1>
            <p className="mt-1 text-center text-13 leading-relaxed text-slate-500 dark:text-slate-400">
              Masuk untuk mengelola materi, soal, dan nilai.
            </p>

            <div className="mt-6 flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="guru-username" className="text-13 font-medium text-slate-600 dark:text-slate-300">Username</Label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" aria-hidden />
                  <Input
                    id="guru-username"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      if (error) setError('');
                    }}
                    onKeyDown={(e) => e.key === 'Enter' && submit()}
                    placeholder="username guru"
                    autoComplete="username"
                    className="h-12 rounded-2xl bg-inset pl-11 text-15"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="guru-password" className="text-13 font-medium text-slate-600 dark:text-slate-300">Password</Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" aria-hidden />
                  <Input
                    id="guru-password"
                    type={showPw ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError('');
                    }}
                    onKeyDown={(e) => e.key === 'Enter' && submit()}
                    placeholder="password"
                    autoComplete="current-password"
                    className="h-12 rounded-2xl bg-inset pl-11 pr-12 text-15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label={showPw ? 'Sembunyikan password' : 'Lihat password'}
                    className="absolute top-1/2 right-0.5 flex h-12 w-11 -translate-y-1/2 items-center justify-center rounded-xl text-slate-500 transition-colors hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100"
                  >
                    {showPw ? <EyeOff className="h-5 w-5" aria-hidden /> : <Eye className="h-5 w-5" aria-hidden />}
                  </button>
                </div>
              </div>

              {error && (
                <p role="alert" className="anim-shake text-center text-xs font-semibold text-rose-600 dark:text-rose-400">
                  {error}
                </p>
              )}

              <Button
                size="lg"
                className="bg-gradient-brand h-12 w-full rounded-xl text-15 font-semibold transition-colors hover:brightness-110"
                onClick={submit}
                disabled={busy}
              >
                {busy ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Memeriksa…
                  </>
                ) : (
                  <>
                    <DoorOpen className="h-5 w-5" aria-hidden /> Login
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* info singkat di bawah kartu — hanya layar lebar */}
          <p className="mt-5 hidden text-center text-xs font-medium leading-relaxed text-slate-400 lg:block dark:text-slate-500">
            Belum punya akun? Hubungi pengelola web sekolahmu.
          </p>
        </main>

        <SiteFooter />
      </div>
    </div>
  );
}
