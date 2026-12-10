'use client';

// ============================================================
// DUNIA MATEMATIKA — Komponen akar (router layar + preferensi global)
// Alur: beranda → hub kelas (TERBUKA UNTUK UMUM) → materi →
// latihan/ulangan (gerbang: nama + kelas + KODE AKSES 4 karakter
// bila dipasang guru) → hasil. Layar guru: login + kelola.
// STRUKTUR URL (hash routing, tombol back browser didukung):
//   #/                          → beranda (landing page)
//   #/kelas/7|8|9               → hub kelas (langsung masuk — tanpa kode)
//   #/kelas/7|8|9/materi/<id>   → satu materi (v6.0 — bisa dibagikan,
//                                  aman dimuat ulang)
//   #/analisa                   → alat mandiri Analisa Butir Soal (guru — tanpa login)
//   #/guru                      → login guru
//   #/panduan                   → halaman panduan belajar
//   rute lain                   → layar "Halaman tidak ditemukan" (v6.0)
// Layar pengerjaan (latihan/hasil) bersifat sementara dan tidak
// mengubah hash — kembali ke hash rute terakhir.
// v3.2: pelacakan kunjungan DIHAPUS — web tidak lagi mencatat
// perangkat yang mengakses (privasi siswa lebih terjaga).
// v6.0: tautan lompat "Lewati ke konten utama" + fokus dipindahkan ke
// konten setiap kali layar berganti (pengguna keyboard/pembaca layar
// tidak tersesat di elemen yang sudah hilang), toast global, dan
// tombol "kembali ke atas" di layar baca panjang.
// ============================================================

import { lazy, startTransition, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, ViewTransition } from 'react';
import { flushSync } from 'react-dom';
import { AlertCircle, ArrowsClockwise, X } from '@/lib/icons';
import { APP_VERSION } from '@/lib/versi-app';
import { Button } from '@/components/ui/button';
import { BrandLoader } from '@/components/ui/BrandLoader';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import ToastHost from '@/components/ui/ToastHost';
import TombolKeAtas from '@/components/ui/TombolKeAtas';
import ProgresBaca from '@/components/ui/ProgresBaca';
import Home from '@/screens/Home';
import Kelas from '@/screens/Kelas';
import TidakDitemukan from '@/screens/TidakDitemukan';
import StudentGate from '@/components/quiz/StudentGate';
import BriefingScreen from '@/components/quiz/BriefingScreen';
import { loadQuizDraft, clearQuizDraft } from '@/lib/quiz/draft';
import { parseRuteMateri, tautanMateri } from '@/lib/tautan-materi';
// Layar berat (panel guru, alur pengerjaan, panduan) dimuat MALAS
// (lazy) — berkas JS awal yang diunduh siswa jauh lebih kecil,
// penting saat 30 siswa membuka situs bersamaan. Chunk diambil hanya
// saat layarnya benar-benar dibuka.
const Guru = lazy(() => import('@/screens/Guru'));
const Panduan = lazy(() => import('@/screens/Panduan'));
const AnalisaPublik = lazy(() => import('@/screens/AnalisaPublik'));
const QuizGameplay = lazy(() => import('@/screens/QuizGameplay'));
const Result = lazy(() => import('@/screens/Result'));
const CustomMateri = lazy(() => import('@/screens/CustomMateri'));

// v3.9.0 — PREFETCH ADAPTIF layar lazy: setelah halaman utama siap dan
// browser BENAR-BENAR idle, chunk layar malas diunduh pelan-pelan satu
// per satu di latar belakang. Hasilnya: saat siswa mengeklik "Baca
// materi" atau memulai latihan, layar muncul INSTAN — tidak menunggu
// unduhan lagi.
// v4 — PANEL GURU TIDAK LAGI DI-PREFETCH UNTUK SISWA: chunk guru
// membawa modul tulis-data + pustaka validasi (zod ±65 KB gzip) yang
// hanya relevan bagi guru. Sisanya 30 anak kelas yang tidak
// membutuhkannya — puluhan KB per perangkat dihemat setiap kunjungan.
// Chunk guru dimuat saat guru masuk panel (login) — sekali, sekali
// saja bagi guru, dan guru punya jaringan yang layak.
// v7.0.1 — PREFETCH PRESISI (src/lib/prefetch.ts): sebelumnya lima layar
// (±368 KB gzip) diunduh diam-diam saat idle meski tidak pernah dibuka.
// Kini di latar hanya dua layar langkah-berikutnya siswa (materi &
// kuis); Panduan/Analisa diambil saat pointer/fokus menyentuh
// tautannya, layar Hasil saat latihan dimulai. Penghemat data / 2G
// tetap melewati semuanya.

/** v7.0.1 — sonda cloud + kirim antrian tertunda. Firestore (±185 KB
 *  gzip) diambil MALAS di dalam fungsi ini sehingga kerangka aplikasi
 *  (AppShell) bebas pustaka Firebase dan hidrasi halaman pertama
 *  tidak menunggunya. */
function sondaLaluSiram(): Promise<void> {
  return import('@/lib/fb/cloud')
    .then((m) => m.probeCloud())
    .then(() => import('@/lib/fb/data'))
    .then((m) => m.flushPendingWrites());
}
import type { QuizPreset } from '@/screens/QuizGameplay';
import { loadProgress, type Progress } from '@/lib/quiz/progress';
import { IconContext } from '@/lib/icons';
import { getStoredKelas, storeKelas } from '@/lib/kelas';
import { GURU_KEY, getGuruSession } from '@/lib/guru';
import { prefetchLayar, prefetchLayarLatar } from '@/lib/prefetch';
import {
  attemptsMax,
  fetchLatihan,
  fetchLatihanGuru,
  fetchLatihanMeta,
  getStoredStudent,
  storeStudent,
  submitLatihanAttempt,
  type LatihanMeta,
  type StudentInfo,
} from '@/lib/latihan';
import { hitungNilai, isTuntas, type LatihanKind, type MateriBerandaItem } from '@/lib/content/types';
import type { QuizItem } from '@/lib/content/types';
import type { LevelResult, QuizQuestion } from '@/lib/quiz/types';

type Screen =
  | 'home'
  | 'kelas'
  | 'customMateri'
  | 'briefing'
  | 'latihan'
  | 'result'
  | 'analisa'
  | 'guru'
  | 'panduan'
  | 'notFound';

/** v6.0 — layar baca panjang yang mendapat tombol "kembali ke atas" */
const LAYAR_PANJANG = new Set<Screen>(['kelas', 'customMateri', 'analisa', 'panduan']);

const THEME_KEY = 'lift-theme';

/** Judul default tab browser (sama dengan metadata di app/layout.tsx) */
const JUDUL_SITE = 'Dunia Matematika — Belajar Matematika SMP Kelas 7, 8, 9';

  /** Judul tab browser untuk layar aktif (v6.0 — sumber tunggal judul
   *  dokumen, lihat "Judul tab dokumen" di komponen). Layar guru mengatur
   *  judulnya sendiri (login vs panel + tab aktif) lewat onJudul. */
function judulLayar(
  screen: Screen,
  data: { kelas: 7 | 8 | 9 | null; customMateriView: { id: string; title: string } | null; latihanPreset: { title: string } | null; result: LevelResult | null },
): string {
  switch (screen) {
    case 'kelas':
      return data.kelas ? `Kelas ${data.kelas} · Dunia Matematika` : JUDUL_SITE;
    case 'customMateri':
      return data.customMateriView?.title ? `${data.customMateriView.title} · Dunia Matematika` : 'Materi · Dunia Matematika';
    case 'briefing':
      return data.latihanPreset ? `Sebelum Mulai — ${data.latihanPreset.title} · Dunia Matematika` : JUDUL_SITE;
    case 'latihan':
      return data.latihanPreset ? `Mengerjakan ${data.latihanPreset.title} · Dunia Matematika` : JUDUL_SITE;
    case 'result':
      return data.result?.customTitle ? `Hasil — ${data.result.customTitle} · Dunia Matematika` : JUDUL_SITE;
    case 'panduan':
      return 'Panduan Belajar · Dunia Matematika';
    case 'analisa':
      return 'Analisa Butir Soal · Dunia Matematika';
    case 'notFound':
      return 'Halaman tidak ditemukan · Dunia Matematika';
    default:
      return JUDUL_SITE;
  }
}

/** Semua ikon Phosphor tampil dengan weight "bold" — tebal & jelas,
 *  konsisten dengan tipografi font-black aplikasi */
const ICON_DEFAULTS = { weight: 'bold' as const };

/** Ubah item soal latihan menjadi format QuizQuestion mesin pengerjaan */
function itemsToQuizQuestions(prefix: string, items: QuizItem[]): QuizQuestion[] {
  return items.map((it, i) => ({
    id: `${prefix}-${i}`,
    context: it.context,
    prompt: it.prompt,
    promptHtml: it.promptHtml,
    image: it.image,
    optionImages: it.optionImages,
    options: it.options,
    answerIndex: it.answerIndex,
    steps: it.steps ?? [],
  }));
}

export default function Game() {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [screen, setScreenRaw] = useState<Screen>('home');
  const [runId, setRunId] = useState(0);
  const [result, setResult] = useState<LevelResult | null>(null);
  const [dark, setDark] = useState(false);

  // ---------- Kelas (terbuka untuk umum — tanpa gerbang kode) ----------
  const [kelas, setKelas] = useState<7 | 8 | 9 | null>(null);
  const [storedKelas, setStoredKelas] = useState<7 | 8 | 9 | null>(null);

  // ---------- Konten guru ----------
  const [customMateriView, setCustomMateriView] = useState<{ id: string; title: string } | null>(null);

  // ---------- Latihan (soal latihan & ulangan) ----------
  /** meta latihan yang sudah dimuat — menunggu siswa isi nama, kelas,
   *  dan KODE AKSES 4 karakter (bila dipasang) */
  const [latihanGate, setLatihanGate] = useState<LatihanMeta | null>(null);
  /** latihan/ulangan yang sedang/sudah dikerjakan */
  const [latihanPreset, setLatihanPreset] = useState<{
    latihanId: string;
    title: string;
    kind: LatihanKind;
    maxAttempts: number;
    kkm?: number;
    timeLimit: number | null;
    briefing?: string | null;
    /** v4.14: jumlah pengerjaan SEBELUM run ini (dari server saat soal
     *  dimuat) — dipakai pratinjau optimistik "kesempatan tersisa" di
     *  layar hasil SEBELUM konfirmasi kirim balik */
    attemptsUsedBefore?: number;
    /** v4.14: nilai terbaik sebelum run ini — pratinjau "nilai terbaikmu" */
    bestBefore?: number | null;
    questions: QuizQuestion[];
  } | null>(null);
  const [studentInfo, setStudentInfo] = useState<StudentInfo | null>(null);
  /** info draf untuk layar briefing: berapa soal terjawab + sisa waktu
   *  (null = tidak ada draf yang cocok) */
  const [briefingDraft, setBriefingDraft] = useState<{ answered: number; timeLeft: number | null } | null>(null);
  /** true = layar pengerjaan dipulihkan dari draf (tombol LANJUTKAN) */
  const [resumeDraft, setResumeDraft] = useState(false);
  const [latihanLoading, setLatihanLoading] = useState(false);
  const [latihanError, setLatihanError] = useState('');
  /** dialog batas pengerjaan: latihan ini sudah maksimal dikerjakan siswa */
  const [latihanLimit, setLatihanLimit] = useState<{ title: string; name: string; max: number } | null>(null);
  type LatihanOrigin =
    | { screen: 'customMateri'; id: string; title: string }
    | { screen: 'kelas' }
    | null;
  const [latihanOrigin, setLatihanOrigin] = useState<LatihanOrigin>(null);

  // ---------- SMOOTH SCROLL (v3.0) ----------
  // Berpindah layar → laman menggulir ke atas. Tanpa View Transition
  // behavior TIDAK dipaksa — CSS html{scroll-behavior:smooth} yang
  // mengatur, sehingga preferensi "gerak minim" perangkat dihormati.
  // v7.0.1 — layout effect + gulir seketika saat View Transition aktif:
  // potret "baru" diambil browser tepat setelah commit, jadi posisi
  // gulir harus sudah di atas SEBELUM potret diambil (bukan setelahnya).
  const firstScreen = useRef(true);
  /** v7.0.1 — rute awal (muat halaman) belum diterapkan: sampai applyRoute
   *  pertama selesai, setScreen TIDAK boleh masuk startTransition — kalau
   *  tidak, efek sinkronisasi hash sempat menulis hash layar 'home' sebelum
   *  rute sebenarnya (mis. #/kelas/12) diterapkan (ditemukan uji fitur A). */
  const ruteAwal = useRef(true);
  /** v6.0 — wadah konten layar aktif: menerima fokus saat layar berganti */
  const kontenRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (firstScreen.current) {
      firstScreen.current = false;
      return;
    }
    const vtAktif = document.documentElement.classList.contains('vt');
    window.scrollTo({ top: 0, behavior: vtAktif ? 'instant' : 'smooth' });
    // v6.0 — fokus ikut pindah ke konten layar baru. Tanpa ini kursor
    // keyboard/pembaca layar tertinggal di tombol yang sudah dilepas.
    // Layar pengerjaan & hasil mengatur fokusnya sendiri; layar yang
    // sudah memfokuskan satu kontrol (autoFocus) juga dibiarkan.
    if (screen === 'latihan' || screen === 'result') return;
    const el = kontenRef.current;
    if (!el) return;
    const aktif = document.activeElement;
    if (aktif && aktif !== el && aktif !== document.body && el.contains(aktif)) return;
    el.focus({ preventScroll: true });
  }, [screen]);

  // ---------- v7.0.1 — VIEW TRANSITIONS (React 19.3 + API bawaan browser) ----------
  // Pergantian layar dibungkus <ViewTransition> (JSX di bawah) dan
  // pembaruan state-nya masuk startTransition: browser memotret layar
  // lama, React menukar DOM (menunggu chunk layar malas selesai bila
  // perlu — layar lama tetap tampil, bukan spinner), lalu potret lama
  // melebur ke potret baru (cross-fade murni, tanpa gerak). Browser
  // tanpa dukungan & preferensi "gerak minim" tetap memakai fade CSS
  // .anim-screen seperti biasa.
  const screenRef = useRef<Screen>('home');
  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);
  const setScreen = useCallback(
    (next: Screen | ((s: Screen) => Screen)) => {
      const resolved = typeof next === 'function' ? next(screenRef.current) : next;
      if (resolved === screenRef.current) return; // sudah di layar itu — bukan navigasi
      const vtAktif =
        typeof document !== 'undefined' &&
        document.documentElement.classList.contains('vt') &&
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches; // bisa berubah saat aplikasi terbuka
      if (ruteAwal.current || !vtAktif) {
        // rute awal saat muat halaman / tanpa View Transition → biasa
        setScreenRaw(next);
        return;
      }
      startTransition(() => setScreenRaw(next));
    },
    [],
  );

  // ---------- PWA (v3.0): pasang service worker ----------
  // Shell aplikasi bisa dipasang ke layar utama HP & tetap terbuka
  // saat koneksi putus sesaat (aset statis + halaman di-cache).
  // Gagal memasang TIDAK mengganggu aplikasi (diamkan saja).
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    if (window.location.protocol !== 'https:' && window.location.hostname !== 'localhost') return;
    const mendaftar = () => {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    };
    if (document.readyState === 'complete') mendaftar();
    else window.addEventListener('load', mendaftar, { once: true });
  }, []);

  // ---------- Pembaruan otomatis (v4.1.1): tawarkan muat ulang ----------
  // Aplikasi ini SPA hash-routed — tab yang lama terbuka / PWA yang
  // dipasang bisa menjalankan bundel lama berhari-hari tanpa pernah
  // memuat dokumen baru (fitur baru “tampak hilang” padahal sudah
  // rilis). Solusinya: bandingkan versi bundel sendiri dengan
  // public/versi.json di server (±25 byte, selalu lolos SW ke
  // jaringan, cache: no-store). Beda → tampilkan kartu tawaran
  // “Muat Ulang”. Santun & ringan: paling sering tiap 5 menit,
  // hanya saat tab terlihat; offline = diam; bisa ditutup.
  const [versiBaru, setVersiBaru] = useState<string | null>(null);
  const versiDitutupRef = useRef(false);
  const cekVersiTerakhirRef = useRef(0);

  useEffect(() => {
    const JEDA_MS = 5 * 60_000;
    const cek = async () => {
      if (versiDitutupRef.current || document.visibilityState !== 'visible') return;
      try {
        const r = await fetch(`/versi.json?d=${Date.now()}`, { cache: 'no-store' });
        if (!r.ok) return;
        const v = (await r.json()) as { versi?: string };
        if (v?.versi && v.versi !== APP_VERSION) setVersiBaru(v.versi);
      } catch {
        /* offline / server sibuk — diam, coba lain waktu */
      }
    };
    const buka = () => {
      const kini = Date.now();
      if (kini - cekVersiTerakhirRef.current < JEDA_MS) return;
      cekVersiTerakhirRef.current = kini;
      void cek();
    };
    const t = setTimeout(buka, 8000); // cek pertama: 8 detik setelah siap
    document.addEventListener('visibilitychange', buka);
    window.addEventListener('online', buka);
    navigator.serviceWorker?.addEventListener('controllerchange', buka);
    return () => {
      clearTimeout(t);
      document.removeEventListener('visibilitychange', buka);
      window.removeEventListener('online', buka);
      navigator.serviceWorker?.removeEventListener('controllerchange', buka);
    };
  }, []);

  // ---------- Prefetch latar (v3.9.0): layar lazy siap SEBELUM diklik ----------
  // Menunggu event 'load' dulu supaya prefetch tidak pernah berebut
  // bandwidth dengan aset jalur kritis (JS/font/gambar halaman utama).
  useEffect(() => {
    if (document.readyState === 'complete') prefetchLayarLatar();
    else {
      window.addEventListener('load', prefetchLayarLatar, { once: true });
      return () => window.removeEventListener('load', prefetchLayarLatar);
    }
  }, []);

  // ---------- Sesi guru (mode guru: badge pemantauan) ----------
  const [guruActive, setGuruActive] = useState(false);
  // v4: begitu guru masuk panel, chunk guru (satu-satunya jalur ke modul
  // tulis-data + zod) dimuat SEKALI — siswa tidak pernah mengunduhnya.
  useEffect(() => {
    if (guruActive) void import('@/screens/Guru').catch(() => undefined);
  }, [guruActive]);

  // ---------- Pratinjau materi dari panel guru ----------
  /** true bila halaman materi dibuka sebagai pratinjau dari panel guru —
   *  tombol "kembali"-nya mengantar kembali ke panel guru */
  const [guruPreview, setGuruPreview] = useState(false);
  /** true bila layar kuis dibuka sebagai PRATINJAU GURU (tanpa identitas
   *  siswa, kunci jawaban ditampilkan, hasil tidak dikirim) */
  const [quizPreview, setQuizPreview] = useState(false);

  /** TAUTAN BAGIKAN latihan (dari guru): id latihan yang menunggu
   *  dibuka otomatis saat hub kelas siap (#/kelas/7?l=<id>) */
  const [pendingLatihan, setPendingLatihan] = useState<string | null>(null);

  // ---------- Router hash (struktur URL per halaman) ----------

  /** Terapkan rute dari hash ke state layar (dipanggil saat hashchange + awal) */
  const applyRoute = useCallback(
    (hash: string) => {
      if (!hash.startsWith('#/') && hash !== '' && hash !== '#') return; // anchor seksi (#fitur dsb.) — bukan rute
      const path = hash.replace(/^#\/?/, '').replace(/\/$/, ''); // '#/kelas/7' → 'kelas/7'
      const [seg, param] = path.split('/');

      // v6.0 — TAUTAN MATERI: #/kelas/<7|8|9>/materi/<id>. Dibuka langsung
      // (muat ulang / tautan dari guru) mendarat di materi itu sendiri;
      // judulnya diisi AppShell begitu datanya selesai dimuat.
      if (seg === 'kelas' && path.split('/')[2] === 'materi') {
        const rute = parseRuteMateri(path);
        if (rute) {
          setGuruPreview(false);
          setKelas(rute.kelas);
          setStoredKelas(rute.kelas);
          storeKelas(rute.kelas);
          setCustomMateriView((v) => (v && v.id === rute.id ? v : { id: rute.id, title: '' }));
          setScreen((s) => (s === 'customMateri' ? s : 'customMateri'));
        } else {
          setScreen((s) => (s === 'notFound' ? s : 'notFound'));
        }
        return;
      }

      switch (seg) {
        case '':
          setScreen((s) => (s === 'home' ? s : 'home'));
          break;
        case 'guru':
          setScreen((s) => (s === 'guru' ? s : 'guru'));
          break;
        case 'panduan':
          setScreen((s) => (s === 'panduan' ? s : 'panduan'));
          break;
        case 'analisa':
          // alat mandiri untuk guru — publik, tanpa login
          setScreen((s) => (s === 'analisa' ? s : 'analisa'));
          break;
        case 'kelas': {
          // KELAS TERBUKA UNTUK UMUM — langsung masuk hub kelas
          // (?l=<id> = tautan Bagikan dari guru → latihan terbuka otomatis)
          const [kelasSeg, query] = (param ?? '').split('?');
          const k = kelasSeg === '7' ? 7 : kelasSeg === '8' ? 8 : kelasSeg === '9' ? 9 : null;
          if (!k) {
            // v6.0 — kelas tak dikenal (mis. #/kelas/12) jangan dibiarkan
            // diam di layar sebelumnya: katakan bahwa alamatnya tidak ada
            setScreen((s) => (s === 'notFound' ? s : 'notFound'));
            break;
          }
          setKelas(k);
          setStoredKelas(k);
          storeKelas(k);
          const lId = new URLSearchParams(query ?? '').get('l');
          if (lId) setPendingLatihan(lId);
          setScreen((s) => (s === 'kelas' ? s : 'kelas'));
          break;
        }
        default:
          // v6.0 — rute tak dikenal: dulu alamat ini diabaikan diam-diam
          // (pengguna tinggal di halaman lama tanpa penjelasan)
          setScreen((s) => (s === 'notFound' ? s : 'notFound'));
      }
    },
    [],
  );

  // Dengarkan perubahan hash (klik link footer, tombol back/forward browser)
  useEffect(() => {
    const onChange = () => applyRoute(window.location.hash);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, [applyRoute]);

  // ---------- Judul tab dokumen (v6.0) ----------
  // BUG LAMA (sejak versi sebelumnya): judul tab browser tidak pernah
  // ikut berganti layar. Efek sinkronisasi memang menulis document.title,
  // tetapi React 19 mengelola elemen <title> bawaan metadata dan
  // memasang/menulis ulang teksnya saat chunk RSC terlambat tiba (±0,6–1
  // dtk setelah hidrasi) — tulisan kita tertimpa balik, dan itulah yang
  // dilihat pengguna. Solusi: judul dihitung dari state layar (murah &
  // selalu mutakhir), ditulis ke document.title, lalu DIKUNCI: pengamat
  // mutasi di <head> menegaskan kembali judul layar aktif begitu pihak
  // lain menimpanya. Layar guru melaporkan judulnya lewat onJudul.
  const [judulGuru, setJudulGuru] = useState<string | null>(null);
  const onJudulGuru = useCallback((j: string | null) => setJudulGuru(j), []);
  const judulDokumen =
    screen === 'guru' ? (judulGuru ?? 'Panel Guru · Dunia Matematika') : judulLayar(screen, { kelas, customMateriView, latihanPreset, result });
  useEffect(() => {
    if (!progress) return;
    const kunci = () => {
      if (document.title !== judulDokumen) document.title = judulDokumen;
    };
    kunci();
    const pengamat = new MutationObserver(kunci);
    pengamat.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => pengamat.disconnect();
  }, [progress, judulDokumen]);

  // Sinkronkan layar saat ini → hash URL.
  // Layar transien (latihan, hasil) tidak mengubah hash agar tombol
  // back tidak melompat ke tengah pengerjaan.
  useEffect(() => {
    if (!progress) return; // rute awal belum diterapkan — jangan tulis hash dulu

    // v6.0 — jangan sentuh hash bila ia bukan rute (jangkar seksi seperti
    // "#materi" di beranda): hash itu urusan navigasi dalam halaman
    const hashKini = window.location.hash;
    if (hashKini !== '' && hashKini !== '#' && !hashKini.startsWith('#/')) return;

    const ruteMateriKini = parseRuteMateri(hashKini.replace(/^#\/?/, '').replace(/\/$/, ''));
    // v6.0 — materi yang dibuka siswa (bukan pratinjau guru) punya alamat
    // sendiri, jadi bisa dibagikan & aman dimuat ulang
    const targetMateri =
      screen === 'customMateri' && customMateriView && kelas && !guruPreview ? tautanMateri(kelas, customMateriView.id) : null;
    const target = targetMateri
      ?? (screen === 'home'
        ? '#/'
        : screen === 'kelas' && kelas
          ? `#/kelas/${kelas}`
          : screen === 'analisa'
            ? '#/analisa'
            : screen === 'guru'
              ? '#/guru'
              : screen === 'panduan'
                ? '#/panduan'
                : null);
    if (target && window.location.hash.split('?')[0] !== target) {
      if (window.location.hash === '' || window.location.hash === '#') {
        // pengisian awal — jangan buat entri riwayat tambahan
        history.replaceState(null, '', target);
      } else if (ruteMateriKini && targetMateri && customMateriView && ruteMateriKini.id === customMateriView.id) {
        // materi yang sama, alamat diluruskan (kelas di URL keliru) —
        // ganti tanpa menambah entri riwayat
        history.replaceState(null, '', target);
      } else {
        window.location.hash = target; // memicu hashchange → applyRoute (idempotent)
      }
    }
  }, [screen, kelas, customMateriView, progress, latihanPreset, result, guruPreview]);

  // Muat preferensi + tema tersimpan setelah mount (hindari mismatch hidrasi):
  // server merender layar muat, klien mengisi data setelah mount.
  useEffect(() => {
    const p = loadProgress();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- preferensi tersimpan dibaca sekali setelah mount (menghindari mismatch hidrasi)
    setProgress(p);
    const stored = getStoredKelas();
    setStoredKelas(stored?.kelas ?? null);
    if (stored) setKelas(stored.kelas);
    // sesi guru tersimpan → indikator "mode guru"
    setGuruActive(getGuruSession() !== null);
    // kelas .dark sudah dipasang oleh skrip inline di <head> sebelum hidrasi
    setDark(document.documentElement.classList.contains('dark'));
    // sambungkan ke Firestore + kirim antrian tertunda (offline sebelumnya)
    void sondaLaluSiram().catch(() => undefined);
    // v3.14.1: jaringan kembali aktif → sambung ulang + coba kirim antrian
    // (sebelumnya antrean hanya dicoba SEKALI per muat halaman — bila gagal
    // saat itu, hasil latihan siswa tertahan sampai halaman dimuat ulang)
    const onOnline = () => {
      void sondaLaluSiram().catch(() => undefined);
    };
    window.addEventListener('online', onOnline);
    // v7.0.1 — penanda View Transition pada <html>: mematikan fade CSS
    // .anim-screen yang akan dobel dengan cross-fade bawaan browser.
    if (
      typeof document.startViewTransition === 'function' &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      document.documentElement.classList.add('vt');
    }
    // terapkan rute awal bila URL dibuka langsung (mis. #/kelas/7)
    applyRoute(window.location.hash);
    ruteAwal.current = false; // navigasi berikutnya boleh memakai View Transition
    return () => window.removeEventListener('online', onOnline);
  }, []);

  // Segarkan indikator sesi guru setiap kali kembali ke beranda / guru
  // (login & logout terjadi di layar guru — beranda perlu tahu perubahannya)
  useEffect(() => {
    if (screen !== 'home' && screen !== 'guru') return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- indikator sesi harus ikut layar yang dibuka (efeknya memang sinkron)
    setGuruActive(getGuruSession() !== null);
  }, [screen]);

  // v7.0.1 — layar Hasil diambil begitu latihan dimulai (bukan saat idle
  // beranda): saat siswa menekan "Selesai", nilainya langsung tampil.
  useEffect(() => {
    if (screen === 'latihan') prefetchLayar('hasil');
  }, [screen]);

  // v4.17 — sinkron ANTAR TAB: guru login/logout di tab lain kini
  // langsung terlihat di tab ini (event `storage` hanya memicu di
  // tab lain — sebelumnya strip "Akun Guru aktif" bisa menggantung
  // di tab yang tidak melakukan logout)
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === GURU_KEY) setGuruActive(getGuruSession() !== null);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const toggleTheme = useCallback(() => {
    const next = !document.documentElement.classList.contains('dark');
    const terapkan = () => {
      document.documentElement.classList.toggle('dark', next);
      try {
        localStorage.setItem(THEME_KEY, next ? 'dark' : 'light');
      } catch {
        // penyimpanan tidak tersedia — cukup ubah tampilan sesi ini
      }
      setDark(next);
    };
    // v7.3.0 — ganti tema dianimasikan: cross-fade View Transition yang
    // sama dengan navigasi antarlayar (200ms ease-out-apple) — dulu warna
    // seluruh halaman "mentunglepak" dalam satu frame (terasa kaku).
    // prefers-reduced-motion: ganti langsung tanpa animasi, seperti nav.
    if (
      typeof document.startViewTransition === 'function' &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      document.startViewTransition(() => flushSync(terapkan));
    } else {
      terapkan();
    }
  }, []);

  // ---------- Navigasi kelas ----------
  const enterKelas = useCallback((k: 7 | 8 | 9) => {
    setGuruPreview(false);
    setKelas(k);
    setStoredKelas(k);
    storeKelas(k);
    setScreen('kelas');
  }, []);

  // ---------- Konten guru ----------
  const openCustomMateri = useCallback((id: string, title: string) => {
    setCustomMateriView({ id, title });
    setScreen('customMateri');
  }, []);

  /** Buka halaman materi dari guru. Kelas ikut disetel supaya tombol
   *  "kembali" dari halaman materi mendarat di hub kelas yang benar. */
  const goToMateri = useCallback(
    (m: MateriBerandaItem) => {
      setKelas(m.kelas);
      setStoredKelas(m.kelas);
      openCustomMateri(m.target.slice('custom:'.length), m.title);
    },
    [openCustomMateri],
  );

  /** v4.12 — ALUR SINGKAT: siswa mengeklik judul materi di daftar
   *  beranda → halaman materi terbuka LANGSUNG (1 klik, tanpa masuk
   *  hub kelas dulu). Pratinjau guru di-reset supaya tombol
   *  "kembali" dari materi mendarat di hub kelas, bukan panel. */
  const openMateriFromHome = useCallback(
    (m: MateriBerandaItem) => {
      setGuruPreview(false);
      goToMateri(m);
    },
    [goToMateri],
  );

  /** Pratinjau materi dari panel guru: buka materi seperti tampilan
   *  siswa; tombol kembalinya mengantar kembali ke panel guru. */
  const previewMateriFromGuru = useCallback(
    (m: MateriBerandaItem) => {
      setGuruPreview(true);
      goToMateri(m);
    },
    [goToMateri],
  );

  /** PRATINJAU SOAL MODE GURU: buka latihan/ulangan tanpa kode akses &
   *  tanpa identitas siswa — soal + kunci jawaban terlihat, hasil
   *  TIDAK dikirim (aman utk data produksi). */
  const previewLatihanFromGuru = useCallback(
    async (id: string, title: string) => {
      setLatihanLoading(true);
      setLatihanError('');
      const { latihan, error } = await fetchLatihanGuru(id);
      setLatihanLoading(false);
      if (!latihan || latihan.items.length === 0) {
        setLatihanError(error ?? 'Latihan tidak dapat dimuat. Coba lagi.');
        return;
      }
      setGuruPreview(true);
      setLatihanOrigin(null);
      setStudentInfo(null);
      setLatihanPreset({
        latihanId: latihan.id,
        title: latihan.title,
        kind: latihan.kind,
        maxAttempts: attemptsMax(latihan.kind),
        kkm: latihan.kkm,
        timeLimit: latihan.timeLimit ?? null,
        briefing: latihan.briefing ?? null,
        questions: itemsToQuizQuestions(`latihan-${latihan.id}`, latihan.items),
      });
      setRunId((r) => r + 1);
      setQuizPreview(true);
      setScreen('latihan');
    },
    [],
  );

  /** Kembali dari halaman materi: ke panel guru bila materi dibuka
   *  sebagai pratinjau dari panel, jika tidak ke hub kelas. */
  const backFromMateri = useCallback(() => {
    if (guruPreview) {
      setGuruPreview(false);
      setScreen('guru');
    } else {
      setScreen('kelas');
    }
  }, [guruPreview]);

  // ---------- Latihan (soal latihan & ulangan) ----------
  /** Siswa menekan "Kerjakan" → muat META latihan (tanpa isi soal) →
   *  tampilkan dialog nama, kelas & kode akses bila dipasang */
  const startLatihan = useCallback(
    (id: string, _title: string) => {
      // catat halaman asal untuk tombol keluar/kembali
      if (screen === 'customMateri' && customMateriView) {
        setLatihanOrigin({ screen: 'customMateri', id: customMateriView.id, title: customMateriView.title });
      } else {
        setLatihanOrigin({ screen: 'kelas' });
      }
      setLatihanLoading(true);
      setLatihanError('');
      // v3.15.0: identitas tersimpan ikut dikirim → meta membawa attemptsUsed,
      // siswa yang habis kesempatan ditolak DINI (tanpa diminta nama/kode lagi)
      const stored = getStoredStudent();
      void fetchLatihanMeta(id, stored ?? undefined).then((meta) => {
        setLatihanLoading(false);
        if (!meta) {
          setLatihanError('Latihan tidak dapat dimuat. Periksa koneksi lalu coba lagi.');
          return;
        }
        // identitas tersimpan sudah mencapai batas → jangan buka gate, tolak langsung
        const max = attemptsMax(meta.kind);
        if ((meta.attemptsUsed ?? 0) >= max) {
          setLatihanLimit({ title: meta.title, name: stored?.name ?? '', max });
          return;
        }
        setLatihanGate(meta);
      });
    },
    [screen, customMateriView],
  );

  // ---------- Tautan Bagikan guru (#/kelas/7?l=<id>) ----------
  // Latihan dari tautan terbuka OTOMATIS: gerbang nama/kelas/kode
  // muncul di atas hub kelas — siswa tinggal isi & mulai. Query
  // dibersihkan dari URL (tanpa entri riwayat) supaya muat ulang
  // halaman tidak membuka gerbang dua kali.
  useEffect(() => {
    if (screen !== 'kelas' || !pendingLatihan) return;
    const id = pendingLatihan;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- query dikonsumsi sekali lalu dihapus supaya tidak terbuka dua kali (efeknya memang sinkron)
    setPendingLatihan(null);
    if (window.location.hash.includes('?')) {
      history.replaceState(null, '', window.location.hash.split('?')[0]);
    }
    startLatihan(id, '');
  }, [screen, pendingLatihan, startLatihan]);

  /** Dialog nama, kelas & kode akses dikirim → muat isi soal (kode
   *  divalidasi server) → mulai mengerjakan latihan */
  const beginLatihan = useCallback(
    async (info: StudentInfo, accessCode: string): Promise<string | null> => {
      if (!latihanGate) return 'Latihan tidak siap.';
      // muat isi lengkap — sertakan identitas agar batas pengerjaan
      // terlihat, dan kode akses bila dipasang (server memvalidasi)
      const { latihan, error } = await fetchLatihan(latihanGate.id, info, accessCode);
      if (!latihan || latihan.items.length === 0) {
        return error ?? 'Latihan tidak dapat dimuat. Coba lagi.';
      }
      const max = attemptsMax(latihan.kind);
      if ((latihan.attemptsUsed ?? 0) >= max) {
        const jenis = latihan.kind === 'ulangan' ? 'ulangan' : 'latihan';
        return `Kamu sudah mengerjakan "${latihan.title}" ${latihan.attemptsUsed}x. ${jenis === 'ulangan' ? 'Ulangan hanya bisa dikerjakan 1x' : `Setiap latihan hanya bisa dikerjakan ${max}x`} — kesempatan tidak bisa ditambah dengan memakai nama lain. Bila kamu siswa yang berbeda yang berbagi perangkat, minta gurumu mengatur ulang.`;
      }
      setStudentInfo(info);
      // cek draf tersimpan milik siswa ini — untuk tombol LANJUTKAN
      const draft = loadQuizDraft(latihan.id);
      const draftOk =
        draft !== null &&
        draft.answers.length === latihan.items.length &&
        draft.studentName.trim().toLowerCase() === info.name.trim().toLowerCase();
      setBriefingDraft(
        draftOk && draft
          ? {
              answered: draft.answers.filter(Boolean).length,
              timeLeft:
                draft.deadline !== null ? Math.max(0, Math.ceil((draft.deadline - Date.now()) / 1000)) : null,
            }
          : null,
      );
      setLatihanPreset({
        latihanId: latihan.id,
        title: latihan.title,
        kind: latihan.kind,
        maxAttempts: max,
        kkm: latihan.kkm,
        timeLimit: latihan.timeLimit ?? null,
        briefing: latihan.briefing ?? null,
        attemptsUsedBefore: typeof latihan.attemptsUsed === 'number' ? latihan.attemptsUsed : undefined,
        bestBefore: typeof latihan.bestAccuracy === 'number' ? latihan.bestAccuracy : null,
        questions: itemsToQuizQuestions(`latihan-${latihan.id}`, latihan.items),
      });
      setLatihanGate(null);
      setRunId((r) => r + 1);
      // layar BRIEFING (tips + peraturan + peringatan) — siswa
      // menekan tombol mulai SENDIRI, tidak otomatis lanjut
      setScreen('briefing');
      return null;
    },
    [latihanGate],
  );

  /** Selesai mengerjakan latihan/ulangan → simpan hasil + kirim ke guru (batas di server).
   *  MODE PRATINJAU GURU: hasil TIDAK dikirim — kembali ke panel guru. */
  const handleLatihanFinish = useCallback(
    (res: LevelResult) => {
      const gate = latihanPreset;
      const info = studentInfo;
      if (!gate) return;
      if (quizPreview) {
        // pratinjau selesai — kembali ke panel tanpa mengirim apa pun
        setQuizPreview(false);
        setLatihanPreset(null);
        setScreen('guru');
        return;
      }
      if (!info) return;
      const backLabel = latihanOrigin?.screen === 'customMateri' ? 'Materi' : 'Kelas';
      // nilai ternormalisasi 0–100: bobot otomatis 100 / jumlah soal —
      // total maksimal SELALU 100 berapa pun jumlah soalnya
      const nilai = hitungNilai(res.correct, res.total);
      // v4.14 — PRATINJAU OPTIMISTIK: hitungan pengerjaan & nilai terbaik
      // sudah diketahui SEBELUM kirim (dibaca server saat soal dimuat),
      // jadi layar hasil langsung menampilkan "kesempatan tersisa Nx" &
      // "nilai terbaikmu" yang benar — bukan teks "sudah habis (0/2x)"
      // yang keliru selama status masih MENGIRIM. Konfirmasi server
      // (ya/batas/gagal) datang belakangan lalu meluruskan angka ini.
      const usedSebelum = typeof gate.attemptsUsedBefore === 'number' ? gate.attemptsUsedBefore : undefined;
      const bestPra = typeof gate.bestBefore === 'number' ? gate.bestBefore : null;
      const res2: LevelResult = {
        ...res,
        topic: 'custom',
        customTitle: gate.title,
        score: nilai,
        durationMin: res.durationMin ?? null,
        latihanInfo: {
          latihanId: gate.latihanId,
          title: gate.title,
          studentName: info.name,
          studentKelas: info.kelas,
          submitted: 'pending',
          maxAttempts: gate.maxAttempts,
          kind: gate.kind,
          kkm: gate.kkm,
          backLabel,
          ...(usedSebelum !== undefined
            ? {
                attemptsUsed: usedSebelum + 1,
                attemptsLeft: Math.max(0, gate.maxAttempts - usedSebelum - 1),
              }
            : {}),
          bestScore: Math.round(Math.max(bestPra ?? 0, nilai) * 100) / 100,
        },
      };
      setResult(res2);
      setScreen('result');
      // TUNTAS = nilai ≥ KKM kelas (diatur guru)
      // kirim hasil pengerjaan ke server (tersimpan untuk guru; batas ditegakkan di server)
      void submitLatihanAttempt({
        latihanId: gate.latihanId,
        studentName: info.name,
        studentKelas: info.kelas,
        score: nilai,
        correct: res.correct,
        total: res.total,
        durationMin: res.durationMin ?? null,
        answers: res.records.map((r) => ({
          outcome: r.outcome,
          chosen: r.chosen === null ? null : String(r.chosen),
          correct: String(r.correct),
          points: r.points,
        })),
      }).then((submit) => {
        setResult((r) => {
          if (!r || !r.latihanInfo) return r;
          if (!submit.ok) {
            // ditolak server — termasuk sudah mencapai batas pengerjaan
            // (nama ATAU perangkat yang sama — tidak bisa lewat nama lain)
            return {
              ...r,
              latihanInfo: {
                ...r.latihanInfo,
                submitted: submit.limit ? 'limit' : 'no',
                attemptsLeft: submit.limit ? 0 : undefined,
              },
            };
          }
          // sukses terkirim → kunci nama di perangkat ini supaya siswa
          // tidak bisa mengerjakan ulang dengan memakai nama orang lain
          storeStudent(info, true);
          // v3.14.1: hasil sudah aman (terkirim / masuk antrian offline) →
          // draf pengerjaan boleh dihapus. Gagal kirim → draf DIPERTAHANKAN
          // sebagai jalur pemulihan (lanjutkan → kirim ulang).
          clearQuizDraft(gate.latihanId);
          const used = submit.attemptsUsed ?? 1;
          const max = submit.maxAttempts ?? gate.maxAttempts;
          return {
            ...r,
            latihanInfo: {
              ...r.latihanInfo,
              submitted: 'yes',
              attemptsUsed: used,
              maxAttempts: max,
              attemptsLeft: Math.max(0, max - used),
              bestScore: submit.bestScore,
            },
          };
        });
      });
    },
    [latihanPreset, studentInfo, latihanOrigin, quizPreview],
  );

  // ---------- Layar muat sementara (seragam seluruh situs) ----------
  if (!progress) {
    return (
      <IconContext.Provider value={ICON_DEFAULTS}>
        <BrandLoader size="lg" label="Menyiapkan kelasmu…" className="min-h-dvh bg-page-grad" />
      </IconContext.Provider>
    );
  }

  return (
    <IconContext.Provider value={ICON_DEFAULTS}>
      {/* v6.0 — tautan lompat: tombol Tab pertama langsung melompati
          navbar ke konten. Ditangani lewat onClick (bukan hash) supaya
          tidak menyentuh router hash. */}
      <a
        href="#konten-utama"
        className="skip-link"
        onClick={(e) => {
          e.preventDefault();
          const el = document.getElementById('konten-utama');
          if (!el) return;
          el.focus({ preventScroll: true });
          el.scrollIntoView({ block: 'start' });
        }}
      >
        Lewati ke konten utama
      </a>
      {/* v3.3 — TRANSISI LAYAR "FOKUS JERNIH": wadah ini di-REmount
          tiap kali `screen` berganti (key={screen}) sehingga layar
          baru masuk dengan gerak menyatu: memudar masuk + naik halus
          + fokus jernih (blur → tajam), 380ms kurva iOS — semua
          navigasi (beranda → kelas → materi → pengerjaan → hasil →
          panel guru) kini terasa mulus seperti aplikasi native.
          Dialog & overlay di bawah TIDAK ikut dibungkus supaya
          tetap terpisah dari gerak layar.
          v6.0 — wadah yang sama menjadi sasaran fokus (tabIndex −1,
          tidak masuk urutan Tab) setiap kali layar berganti.
          v7.0.1 — <ViewTransition> (React 19.3): pergantian layar
          menjadi cross-fade potret lama → baru lewat API bawaan
          browser; lihat setScreen di atas. */}
      <ViewTransition>
      <div key={screen} id="konten-utama" ref={kontenRef} tabIndex={-1} className="anim-screen focus:outline-none">
      {screen === 'home' && (
        <Home
          dark={dark}
          onToggleTheme={toggleTheme}
          storedKelas={storedKelas}
          guruActive={guruActive}
          onEnterKelas={enterKelas}
          onOpenMateri={openMateriFromHome}
          onGuru={() => {
            setScreen('guru');
          }}
        />
      )}

      {screen === 'kelas' && kelas && (
        <Kelas
          kelas={kelas}
          dark={dark}
          guruActive={guruActive}
          onToggleTheme={toggleTheme}
          onBack={() => {
            setGuruPreview(false);
            setScreen('home');
          }}
          onOpenCustomMateri={(id, title) => {
            setGuruPreview(false);
            openCustomMateri(id, title);
          }}
          onStartLatihan={startLatihan}
        />
      )}

      {screen === 'customMateri' && customMateriView && (
        <Suspense fallback={<ScreenLoader dark={dark} />}>
          <CustomMateri
            id={customMateriView.id}
            fallbackTitle={customMateriView.title}
            dark={dark}
            onToggleTheme={toggleTheme}
            onBack={backFromMateri}
            onStartLatihan={startLatihan}
            // v6.0 — materi selesai dimuat: judul & kelas sebenarnya
            // diketahui → alamat halaman & judul tab diluruskan
            onLoaded={(info) => {
              setCustomMateriView((v) => (v && v.id === info.id ? { id: info.id, title: info.title } : v));
              if (info.kelas !== kelas) {
                setKelas(info.kelas);
                setStoredKelas(info.kelas);
                storeKelas(info.kelas);
              }
            }}
            onOpenMateri={(m) => {
              setGuruPreview(false);
              goToMateri(m);
            }}
          />
        </Suspense>
      )}

      {screen === 'briefing' && latihanPreset && studentInfo && (
        <BriefingScreen
          title={latihanPreset.title}
          kind={latihanPreset.kind}
          count={latihanPreset.questions.length}
          timeLimit={latihanPreset.timeLimit}
          kkm={latihanPreset.kkm}
          maxAttempts={latihanPreset.maxAttempts}
          guruNotes={latihanPreset.briefing}
          draftAnswered={briefingDraft?.answered ?? null}
          draftTimeLeft={briefingDraft?.timeLeft ?? null}
          onBack={() => {
            // batal sebelum mulai — kembali ke halaman asal (draf tetap tersimpan)
            setLatihanPreset(null);
            if (latihanOrigin?.screen === 'customMateri') {
              setCustomMateriView({ id: latihanOrigin.id, title: latihanOrigin.title });
              setScreen('customMateri');
            } else {
              setScreen('kelas');
            }
          }}
          onStart={() => {
            // MULAI / LANJUTKAN — draf dipulihkan bila ada yang cocok
            const lanjutDraf = briefingDraft !== null && briefingDraft.answered > 0;
            if (!lanjutDraf && latihanPreset) clearQuizDraft(latihanPreset.latihanId);
            setResumeDraft(lanjutDraf);
            setRunId((r) => r + 1);
            setScreen('latihan');
          }}
          onRestart={() => {
            // v3.15.0: MULAI DARI AWAL — draf dibuang dengan sengaja,
            // siswa mulai dari soal pertama dengan lembar bersih.
            if (latihanPreset) clearQuizDraft(latihanPreset.latihanId);
            setResumeDraft(false);
            setRunId((r) => r + 1);
            setScreen('latihan');
          }}
        />
      )}

      {screen === 'latihan' && latihanPreset && (
        <Suspense fallback={<ScreenLoader dark={dark} />}>
          <QuizGameplay
            key={`latihan-${latihanPreset.latihanId}-${runId}`}
            preset={{ title: latihanPreset.title, questions: latihanPreset.questions }}
            kkm={latihanPreset.kkm}
            kind={latihanPreset.kind}
            timeLimit={latihanPreset.timeLimit ?? undefined}
            latihanId={latihanPreset.latihanId}
            studentName={studentInfo?.name}
            resumeDraft={resumeDraft && !quizPreview}
            previewMode={quizPreview}
            dark={dark}
            onToggleTheme={toggleTheme}
            onExit={() => {
              // kembali ke halaman materi tempat latihan dibuka
              if (quizPreview) {
                setQuizPreview(false);
                setLatihanPreset(null);
                setScreen('guru');
                return;
              }
              if (latihanOrigin?.screen === 'customMateri') {
                setCustomMateriView({ id: latihanOrigin.id, title: latihanOrigin.title });
                setScreen('customMateri');
              } else {
                setScreen('kelas');
              }
            }}
            onFinish={handleLatihanFinish}
          />
        </Suspense>
      )}

      {screen === 'result' && result && (
        <Suspense fallback={<ScreenLoader dark={dark} />}>
          <Result
            res={result}
            onRetry={
              latihanPreset && (result.latihanInfo?.attemptsLeft ?? 0) > 0
                ? () => {
                    // ulang dari awal (bukan draf) — draf lama sudah terhapus saat terkirim
                    setResumeDraft(false);
                    setRunId((r) => r + 1);
                    setScreen('latihan');
                  }
                : undefined
            }
            onBackToMateri={() => {
              // kembali ke halaman materi tempat latihan dikerjakan
              if (latihanOrigin?.screen === 'customMateri') {
                setCustomMateriView({ id: latihanOrigin.id, title: latihanOrigin.title });
                setScreen('customMateri');
                return;
              }
              setScreen('kelas');
            }}
            onBackToKelas={() => setScreen('kelas')}
          />
        </Suspense>
      )}

      {screen === 'guru' && (
        <Suspense fallback={<ScreenLoader dark={dark} />}>
          <Guru
            dark={dark}
            onToggleTheme={toggleTheme}
            onExit={() => setScreen('home')}
            onJudul={onJudulGuru}
            onPreviewMateri={previewMateriFromGuru}
            onPreviewLatihan={(id, title) => void previewLatihanFromGuru(id, title)}
          />
        </Suspense>
      )}

      {screen === 'analisa' && (
        <Suspense fallback={<ScreenLoader dark={dark} />}>
          <AnalisaPublik
            dark={dark}
            onToggleTheme={toggleTheme}
            onBack={() => {
              setScreen('home');
            }}
          />
        </Suspense>
      )}

      {screen === 'panduan' && (
        <Suspense fallback={<ScreenLoader dark={dark} />}>
          <Panduan
            dark={dark}
            onToggleTheme={toggleTheme}
            onBack={() => {
              setScreen('home');
            }}
          />
        </Suspense>
      )}

      {/* v6.0 — alamat tak dikenal: layar 404 bermerek (bukan halaman kosong) */}
      {screen === 'notFound' && (
        <TidakDitemukan dark={dark} onToggleTheme={toggleTheme} onBeranda={() => setScreen('home')} />
      )}
      </div>
      </ViewTransition>

      {/* v7.0.1 — garis progres baca (scroll-driven animation) di layar
          baca panjang; memudar masuk bersama layar, tanpa gerak lain. */}
      {LAYAR_PANJANG.has(screen) && <ProgresBaca />}

      {/* v6.0 — tombol "kembali ke atas" hanya di layar baca yang panjang
          (bukan di pengerjaan/hasil/panel guru yang punya kontrol sendiri
          di dasar layar). Disembunyikan saat kartu "versi baru" menumpuk
          di dasar layar agar tidak menimpa tombol tutup kartu itu. */}
      {!versiBaru && LAYAR_PANJANG.has(screen) && <TombolKeAtas />}

      {/* v6.0 — toast GLOBAL: dulu hanya ada di panel guru, jadi notifikasi
          dari layar lain (mis. "tautan materi disalin") tidak punya wadah */}
      <ToastHost />

      {/* Dialog identitas siswa + kode akses sebelum mengerjakan soal */}
      <StudentGate
        open={latihanGate !== null}
        title={latihanGate?.title ?? ''}
        defaultKelas={kelas ?? 7}
        kind={latihanGate?.kind ?? 'latihan'}
        maxAttempts={latihanGate ? attemptsMax(latihanGate.kind) : 2}
        requiresCode={latihanGate?.requiresCode ?? false}
        onCancel={() => setLatihanGate(null)}
        onSubmit={beginLatihan}
      />

      {/* Dialog batas pengerjaan: latihan ini sudah dikerjakan maksimal */}
      <Dialog open={latihanLimit !== null} onOpenChange={(o) => !o && setLatihanLimit(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-amber-800" aria-hidden />
              Batas Pengerjaan Tercapai
            </DialogTitle>
            <DialogDescription>
              {latihanLimit?.name ? (
                <>
                  <span className="font-bold text-slate-700 dark:text-slate-200">{latihanLimit.name}</span> sudah
                  mengerjakan{' '}
                </>
              ) : (
                'Kamu sudah mengerjakan '
              )}
              <span className="font-bold text-slate-700 dark:text-slate-200">{latihanLimit?.title}</span> sebanyak{' '}
              {latihanLimit?.max ?? 2}x. Hasil terakhirmu sudah tersimpan untuk gurumu — kesempatan
              tidak bisa ditambah dengan memakai nama lain.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button className="w-full font-bold" onClick={() => setLatihanLimit(null)}>
              Oke, Mengerti
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Tawaran pembaruan (v4.1.1): versi baru tersedia di server —
          muat ulang sekali untuk memakainya; tidak memaksa, bisa ditutup */}
      {versiBaru && (
        <div
          role="status"
          aria-live="polite"
          className="anim-fade-in fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-4"
        >
          <div className="flex w-full max-w-md items-center gap-3 rounded-2xl border border-slate-200 bg-surface px-4 py-3 dark:border-slate-700 dark:bg-slate-900">
            <ArrowsClockwise className="h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Versi baru tersedia ({versiBaru})
              </p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                Fitur terbaru menunggu — muat ulang sekali untuk memakainya.
              </p>
            </div>
            <Button
              size="sm"
              className="h-9 shrink-0 rounded-xl px-4 font-bold"
              onClick={() => window.location.reload()}
            >
              Muat Ulang
            </Button>
            <button
              type="button"
              aria-label="Tutup tawaran pembaruan"
              className="shrink-0 rounded-lg p-1 text-slate-400 transition-colors hover:text-slate-700 dark:hover:text-slate-200"
              onClick={() => {
                versiDitutupRef.current = true;
                setVersiBaru(null);
              }}
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </div>
      )}

      {/* Memuat soal latihan — memudar masuk halus (v3.2) */}
      {latihanLoading && (
        <div
          role="status"
          className="anim-fade-in fixed inset-0 z-50 overflow-y-auto bg-page/90 backdrop-blur-sm dark:bg-slate-950/90"
        >
          <BrandLoader size="md" label="Menyiapkan soal latihan…" className="min-h-dvh" />
        </div>
      )}

      {/* Gagal memuat soal latihan — kartu muncul zoom halus (v3.2) */}
      {latihanError && (
        <div
          role="alertdialog"
          aria-label="Gagal memuat soal latihan"
          className="anim-fade-in fixed inset-0 z-50 flex items-center justify-center bg-page/90 p-4 backdrop-blur-sm dark:bg-slate-950/90"
        >
          <div className="anim-scale-in w-full max-w-sm rounded-2xl border border-rose-300 bg-surface p-5 text-center dark:border-rose-800 dark:bg-slate-900">
            <p className="text-sm font-semibold text-rose-600 dark:text-rose-400">{latihanError}</p>
            <button
              type="button"
              className="mt-3 h-11 w-full rounded-xl bg-slate-900 text-sm font-semibold text-white dark:bg-slate-100 dark:text-slate-900"
              onClick={() => setLatihanError('')}
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </IconContext.Provider>
  );
}

/** Penampung sementara saat chunk layar malas sedang diunduh (±100 ms). */
function ScreenLoader({ dark }: { dark?: boolean }) {
  return (
    <BrandLoader
      size="lg"
      label="Memuat layar…"
      className={`min-h-dvh ${dark ? 'bg-slate-950' : 'bg-page-grad'}`}
    />
  );
}

export type { QuizPreset };
