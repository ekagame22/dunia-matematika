'use client';

// ============================================================
// DUNIA MATEMATIKA — Hub kelas (Kelas 7/8/9) — TERBUKA UMUM
// Siswa memilih kelas dan langsung masuk (tanpa kode kelas).
// Tiga bagian selalu tampil:
// 1) MATERI  — seluruh materi dibuat guru (manual / AI / HTML)
// 2) LATIHAN — soal latihan (maks 2x, kode akses bila dipasang)
// 3) ULANGAN — evaluasi (1x pengerjaan)
// Kartu latihan menampilkan badge: kode akses, timer, dan jadwal
// buka/tutup (ala Google Form) bila guru mengaturnya.
// ============================================================

import { useCallback, useEffect, useMemo, useState } from 'react';
import { SeniLatarHalaman } from '@/components/ui/SeniPrisma';
import {
  AlertTriangle as AlertTriangleIcon,
  ArrowLeft,
  BookMarked,
  BookOpenText,
  CalendarBlank,
  ChalkboardTeacher,
  CheckCircle2,
  ChevronDown,
  ClipboardPen,
  Exam,
  Save,
  Gauge,
  Info,
  KeyRound,
  Loader2,
  Moon,
  NotebookText,
  Play,
  RefreshCw,
  Repeat,
  Sun,
  Timer,
  type LucideIcon,
} from '@/lib/icons';
import { Button } from '@/components/ui/button';
import InfoStrip from '@/components/ui/InfoStrip';
import { SkeletonGridMateri, SkeletonGrupTugas } from '@/components/ui/Skeleton';
import SiteFooter from '@/components/ui/SiteFooter';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { fetchKelasContent } from '@/lib/kelas';
import { attemptsMax, fetchLatihanByKelas, getStoredStudent, type LatihanKelasItem } from '@/lib/latihan';
import {
  CLOSING_SOON_MINUTES,
  formatMenit,
  formatNilai,
  isClosingSoon,
  minutesUntilClose,
  paketTitleInMateri,
  windowStatus,
  type CustomMateriSummary,
  type KelasId,
  type LatihanKind,
  type LatihanSummary,
} from '@/lib/content/types';

// Aksen tiap kelas — palet "BIRU MONOKROM" dari gambar pengguna
// (#E3F2FD · #90CAF9 · #2196F3 · #0D47A1; skala Tailwind sudah
// di-remap di globals.css: emerald→biru material). Tiga kelas
// dibedakan lewat KECERAHAN biru: 7=biru cerah #2196F3,
// 8=biru muda #90CAF9 (teks navy), 9=navy #0D47A1.
// `grad` = gradien tombol aktif & ubin ikon; `onGrad`/`onSolid` =
// warna teks/ikon di atas latar tsb (kelas 8 memakai teks navy
// karena latarnya biru muda); `line` = garis aksen gradien kelas
// di bawah header (v3.1 — sentuhan identitas tiap kelas).
export const KELAS_ACCENT: Record<
  KelasId,
  { solid: string; chip: string; text: string; softBg: string; border: string; grad: string; onGrad: string; onSolid: string; line: string }
> = {
  7: {
    solid: 'bg-emerald-600 hover:bg-emerald-700',
    /* v3.13 — chip digelapkan teksnya: badge "1 materi" kontras kuat */
    chip: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
    text: 'text-emerald-700 dark:text-emerald-400',
    softBg: 'bg-emerald-600',
    border: 'border-emerald-300 dark:border-emerald-700',
    /* v6.0 — stop gradien digeser ke 600–700: teks putih di atasnya lulus
       AA (4,60:1 di titik terang; dulu 500–600 = 3,2:1) */
    grad: 'bg-gradient-to-br from-emerald-600 to-emerald-700',
    onGrad: 'text-white',
    onSolid: 'text-white',
    line: 'from-emerald-400 via-emerald-500/60 to-transparent',
  },
  8: {
    solid: 'bg-emerald-200 hover:bg-emerald-300',
    chip: 'bg-emerald-200/80 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-200',
    text: 'text-emerald-700 dark:text-emerald-300',
    softBg: 'bg-emerald-300',
    border: 'border-emerald-300 dark:border-emerald-600',
    grad: 'bg-gradient-to-br from-emerald-200 to-emerald-300',
    onGrad: 'text-emerald-900',
    onSolid: 'text-emerald-900',
    line: 'from-emerald-300 via-emerald-400/60 to-transparent',
  },
  9: {
    solid: 'bg-emerald-800 hover:bg-emerald-900',
    chip: 'bg-emerald-900/15 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300',
    text: 'text-emerald-800 dark:text-emerald-300',
    softBg: 'bg-emerald-800',
    border: 'border-emerald-500 dark:border-emerald-700',
    grad: 'bg-gradient-to-br from-emerald-700 to-emerald-800',
    onGrad: 'text-white',
    onSolid: 'text-white',
    line: 'from-emerald-600 via-emerald-700/60 to-transparent',
  },
};

/** Format tanggal & jam Indonesia: "12 Jun 2026 · 08.00" */
function formatTanggal(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const tgl = `${d.getDate()} ${bulan[d.getMonth()]} ${d.getFullYear()}`;
  const jam = `${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`;
  return `${tgl} · ${jam}`;
}

/** Kartu "Cara Mengerjakan" — ringkasan aturan main pada seksi
 *  Latihan / Ulangan (BUKAN di bagian paling atas halaman).
 *  Isi menyesuaikan seksi & latihan yang benar-benar ada; bisa dilipat. */
function CaraMengerjakan({
  scope,
  adaKode,
  adaTimer,
  kkm,
}: {
  scope: 'latihan' | 'ulangan';
  adaKode: boolean;
  adaTimer: boolean;
  kkm?: number;
}) {
  // v7.0 — tertutup secara bawaan: materi & kartu latihan langsung terlihat di
  //        layar pertama (dulu terbuka: panel setinggi 510px di 375px)
  const [open, setOpen] = useState(false);


  interface InfoItem {
    icon: LucideIcon;
    title: string;
    desc: string;
  }
  const items: InfoItem[] = [];
  if (adaKode) {
    items.push({
      icon: KeyRound,
      title: 'Kode akses 4 karakter',
      desc: 'Latihan berjadwal "Kode" minta kode dari gurumu — diminta sekali sebelum mulai mengerjakan.',
    });
  }
  if (adaTimer) {
    items.push({
      icon: Timer,
      title: 'Timer pengerjaan',
      desc: 'Latihan berjadwal menit punya batas waktu yang TETAP berjalan meski kamu keluar — ada pengingat saat sisa 30, 10, dan 5 menit.',
    });
  }
  items.push(
    scope === 'latihan'
      ? {
          icon: Repeat,
          title: 'Batas pengerjaan',
          desc: 'Latihan bisa dikerjakan maks 2x — nilai TERBAIK yang disimpan. Setelah habis, tidak bisa dikerjakan lagi.',
        }
      : {
          icon: Repeat,
          title: 'Batas pengerjaan',
          desc: 'Ulangan hanya bisa dikerjakan 1x. Pastikan kamu siap dan sudah membaca materinya sebelum mulai.',
        },
  );
  items.push({
    icon: Save,
    title: 'Draf otomatis',
    desc: 'Keluar di tengah pengerjaan? Jawabanmu tersimpan otomatis — masuk lagi dan pilih LANJUTKAN.',
  });
  if (typeof kkm === 'number') {
    items.push({
      icon: Gauge,
      title: `KKM ${kkm}`,
      desc: 'Nilai minimum agar dinyatakan TUNTAS — di bawahnya berarti "Belum Optimal, Ayo Coba Lagi!".',
    });
  }

  if (items.length === 0) return null;

  return (
    <section
      aria-label={`Cara mengerjakan ${scope} di kelas ini`}
      className="anim-fade-up mt-3 rounded-2xl border-2 border-sky-200 bg-sky-50/60 dark:border-sky-800 dark:bg-sky-950/30"
    >
      <button
        type="button"
        onClick={() => {
          setOpen((o) => !o);
        }}
        aria-expanded={open}
        className="flex w-full items-center gap-2.5 p-3 text-left"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-600 text-white" aria-hidden>
          <Info className="h-5 w-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-13 font-semibold text-sky-900 dark:text-sky-100">Cara Mengerjakan</span>
          {/* v6.0 — teks penuh (dulu /80: 4,0:1 di latar biru muda kartu) */}
          <span className="block text-xs font-semibold text-sky-700 dark:text-sky-300">
            {scope === 'latihan' ? 'Kode, timer, kesempatan & draf — baca sebentar biar siap.' : 'Kode, timer, kesempatan & draf — pastikan siap sebelum mulai.'}
          </span>
        </span>
        <ChevronDown
          className={`h-5 w-5 shrink-0 text-sky-700 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] dark:text-sky-400 ${open ? 'rotate-180' : ''}`}
          aria-hidden
        />
      </button>
      {/* v7.3.0 — buka/tutup dianimasikan (collapse-grid: tinggi grid
          0fr→1fr 260ms kurva apple) — dulu isi "mentunglepak" saat klik */}
      <div
        className={`collapse-grid grid ${open ? 'opacity-100' : 'opacity-0'}`}
        style={{ gridTemplateRows: open ? '1fr' : '0fr' }}
      >
        <div className="overflow-hidden">
          <div className="grid grid-cols-1 gap-2 px-3 pb-3 sm:grid-cols-2">
            {items.map((it) => (
              <div
                key={it.title}
                className="flex items-start gap-2.5 rounded-xl border border-sky-200/70 bg-surface p-2.5 dark:border-sky-800/70 dark:bg-slate-900"
              >
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300"
                  aria-hidden
                >
                  <it.icon className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">{it.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{it.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Badge kode akses + timer + jadwal pada kartu latihan — termasuk
 *  peringatan KELAP-KELIP MERAH bila latihan tutup dalam ≤ 1 jam */
function LatihanBadges({ l, nowMs }: { l: LatihanSummary; nowMs: number }) {
  const status = windowStatus(l.openAt, l.closeAt, new Date(nowMs));
  const mntTutup = minutesUntilClose(l.closeAt, new Date(nowMs));
  const segeraTutup = status === 'open' && mntTutup !== null && mntTutup <= CLOSING_SOON_MINUTES;
  return (
    <>
      {l.requiresCode && (
        <span className="flex items-center gap-0.5 rounded-full bg-amber-700 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-white dark:bg-amber-600 dark:text-amber-950">
          <KeyRound className="h-2.5 w-2.5" aria-hidden /> Kode
        </span>
      )}
      {typeof l.timeLimit === 'number' && (
        <span className="flex items-center gap-0.5 rounded-full bg-rose-100 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
          <Timer className="h-2.5 w-2.5" aria-hidden /> {l.timeLimit} mnt
        </span>
      )}
      {status === 'scheduled' && l.openAt && (
        <span className="flex items-center gap-0.5 rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-slate-600 dark:bg-slate-700 dark:text-slate-300">
          Buka {formatTanggal(l.openAt)}
        </span>
      )}
      {status === 'closed' && (
        <span className="flex items-center gap-0.5 rounded-full bg-rose-600 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-white">
          Ditutup
        </span>
      )}
      {segeraTutup && mntTutup !== null && (
        <span
          className="anim-blink flex items-center gap-0.5 rounded-full bg-rose-600 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-white"
          aria-label={`Segera ditutup dalam ${formatMenit(mntTutup)}`}
        >
          <Timer className="h-2.5 w-2.5" aria-hidden /> Tutup {formatMenit(mntTutup)} lagi!
        </span>
      )}
    </>
  );
}

interface KelasProps {
  kelas: KelasId;
  dark: boolean;
  /** true bila guru sedang login — bisa memantau tampilan siswa */
  guruActive?: boolean;
  onToggleTheme: () => void;
  onBack: () => void;
  onOpenCustomMateri: (id: string, title: string) => void;
  /** mulai mengerjakan soal latihan/ulangan dari hub */
  onStartLatihan: (id: string, title: string) => void;
}

export default function Kelas({
  kelas,
  dark,
  guruActive = false,
  onToggleTheme,
  onBack,
  onOpenCustomMateri,
  onStartLatihan,
}: KelasProps) {
  const accent = KELAS_ACCENT[kelas];
  const [content, setContent] = useState<{ materi: CustomMateriSummary[] } | null>(null);
  const [latihan, setLatihan] = useState<LatihanKelasItem[] | null>(null);
  const [hasStudent, setHasStudent] = useState(false);
  const [loading, setLoading] = useState(true);
  /** jam "hidup" (epoch ms) — diperbarui tiap 30 detik supaya
   *  hitungan mundur "tutup dalam X mnt" ikut menyegarkan */
  const [nowMs, setNowMs] = useState(() => Date.now());
  /** dialog pemberitahuan jadwal: latihan belum dibuka / sudah lewat */
  const [windowDialog, setWindowDialog] = useState<{
    title: string;
    status: 'scheduled' | 'closed';
    openAt: string | null;
    closeAt: string | null;
  } | null>(null);
  /** dialog pemberitahuan batas: latihan sudah dikerjakan maksimal
   *  (latihan 2x / ulangan 1x) — tidak bisa dikerjakan lagi */
  const [limitDialog, setLimitDialog] = useState<{
    title: string;
    kind: LatihanKind;
    used: number;
    max: number;
    best: number | null;
  } | null>(null);

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  const loadContent = useCallback(async () => {
    setLoading(true);
    const stored = getStoredStudent();
    setHasStudent(!!stored);
    const [data, latihanList] = await Promise.all([
      fetchKelasContent(kelas),
      fetchLatihanByKelas(kelas, stored),
    ]);
    setContent(data);
    setLatihan(latihanList);
    setLoading(false);
  }, [kelas]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset daftar saat berganti kelas
    setContent(null);
    setLatihan(null);
    void loadContent();
  }, [loadContent]);

  /** kelompok latihan penilaian menurut materi & jenisnya (latihan / ulangan).
   *  Latihan dengan target 'umum' (tanpa materi) mendapat kelompok
   *  sendiri “Latihan Umum” / “Ulangan Umum” dan tampil paling atas. */
  const latihanGroups = useMemo(() => {
    if (!latihan || !content) return [];
    interface Group {
      target: string;
      label: string;
      icon: LucideIcon;
      solid: string;
      kind: LatihanKind;
      items: LatihanKelasItem[];
    }
    const groupMap = new Map<string, Group>();
    for (const l of latihan) {
      const key = `${l.kind}|${l.target}`;
      let g = groupMap.get(key);
      if (!g) {
        const isUmum = l.target === 'umum';
        const label = isUmum
          ? l.kind === 'ulangan'
            ? 'Ulangan Umum'
            : 'Latihan Umum'
          : content.materi.find((m) => `custom:${m.id}` === l.target)?.title ?? 'Materi';
        g = {
          target: l.target,
          label,
          icon: isUmum ? (l.kind === 'ulangan' ? Exam : ClipboardPen) : BookOpenText,
          solid: accent.grad,
          kind: l.kind,
          items: [],
        };
        groupMap.set(key, g);
      }
      g.items.push(l);
    }
    const order = (content?.materi ?? []).map((m) => `custom:${m.id}`);
    return [...groupMap.values()].sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === 'latihan' ? -1 : 1;
      // latihan mandiri (umum) tampil paling atas tiap seksi
      const rank = (t: string) => (t === 'umum' ? -1 : order.indexOf(t));
      return rank(a.target) - rank(b.target);
    });
  }, [latihan, content, accent.grad]);

  /** latihan biasa saja (bagian Latihan) */
  const groupsLatihan = useMemo(() => latihanGroups.filter((g) => g.kind === 'latihan'), [latihanGroups]);
  /** ulangan saja (bagian Ulangan) */
  const groupsUlangan = useMemo(() => latihanGroups.filter((g) => g.kind === 'ulangan'), [latihanGroups]);

  const latihanSelesai = latihan
    ? latihan.filter((l) => l.kind !== 'ulangan' && hasStudent && (l.attemptsUsed ?? 0) >= attemptsMax(l.kind)).length
    : 0;
  const ulanganSelesai = latihan
    ? latihan.filter((l) => l.kind === 'ulangan' && hasStudent && (l.attemptsUsed ?? 0) >= 1).length
    : 0;
  const jumlahUlangan = latihan?.filter((l) => l.kind === 'ulangan').length ?? 0;
  const jumlahLatihan = latihan ? latihan.length - jumlahUlangan : 0;
  /** KKM kelas ini — semua latihan sekelas, cukup ambil dari salah satunya */
  const kelasKkm = latihan?.find((l) => typeof l.kkm === 'number')?.kkm;
  const jumlahMateri = content?.materi.length ?? 0;
  /** apakah ada latihan berkode / bertimer di kelas ini — menentukan
   *  item kartu "Cara Mengerjakan" */
  const adaKode = latihan?.some((l) => l.requiresCode) ?? false;
  const adaTimer = latihan?.some((l) => typeof l.timeLimit === 'number') ?? false;

  /** latihan yang akan DITUTUP dalam ≤ 1 jam — dasar peringatan
   *  kelap-kelip merah di hub (siswa yang belum mengerjakan
   *  langsung terdorong mengerjakan sebelum ditutup) */
  const segeraTutupList = useMemo(() => {
    if (!latihan) return [];
    const now = new Date(nowMs);
    return latihan.filter((l) => isClosingSoon(l.openAt, l.closeAt, now));
  }, [latihan, nowMs]);

  return (
    <div className="relative flex min-h-dvh flex-col bg-page-grad dark:bg-slate-950">
      {/* dekorasi latar v3.1 — aurora lembut di atas halaman (segarkan
          tanpa mengganggu daftar materi/latihan). v7.0.2 PRISMA:
          serpihan prisma statis di tepi kanan, memudar ke kiri */}
      <div className="pointer-events-none absolute inset-0 z-0 select-none overflow-hidden" aria-hidden>
        <div className="bg-aurora-soft absolute inset-0" />
        <SeniLatarHalaman className="seni-latar opacity-50 dark:opacity-30" />
      </div>
      {/* header */}
      <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-slate-200/80 bg-surface/85 px-3 py-2.5 backdrop-blur-md backdrop-saturate-150 md:px-6 dark:border-slate-800 dark:bg-slate-900/85">
        {/* garis aksen gradien warna kelas di bawah header (v3.1) */}
        <span className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r ${accent.line}`} aria-hidden />
        <Button variant="ghost" size="icon" className="h-12 w-12 md:h-9 md:w-9" onClick={onBack} aria-label="Kembali ke pemilihan kelas">
          <ArrowLeft className="h-5 w-5" aria-hidden />
        </Button>
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-xl font-bold ring-2 ring-white/70 ${accent.grad} ${accent.onGrad} dark:ring-slate-900/70`}
            aria-hidden
          >
            {kelas}
          </span>
          <div className="min-w-0">
            <h1 className="text-base font-bold leading-tight text-slate-900 dark:text-slate-100 md:text-lg">
              Kelas {kelas}
            </h1>
            <p className="truncate text-xs font-semibold text-slate-500 dark:text-slate-400 md:text-xs">
              {jumlahMateri} materi
              {latihan ? ` · ${jumlahLatihan} latihan` : ''}
              {jumlahUlangan > 0 ? ` · ${jumlahUlangan} ulangan` : ''}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={dark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
            className="flex h-12 w-12 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-page hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 md:h-9 md:w-9"
          >
            {dark ? <Sun className="h-5 w-5" aria-hidden /> : <Moon className="h-5 w-5" aria-hidden />}
          </button>
        </div>
      </header>

      <main className="wrap-app relative z-10 flex-1 py-4 md:py-6">
        {/* badge mode guru — guru login memantau tampilan siswa.
            v4.17: strip ramping InfoStrip (±36px, dulu kartu tebal 60px) —
            pasif tanpa tombol, jadi role="status" aman dipertahankan */}
        {guruActive && (
          <InfoStrip
            role="status"
            tone="amber"
            icon={<ChalkboardTeacher className="h-4 w-4" aria-hidden />}
            lead="Mode Guru aktif"
            className="mb-4"
          >
            {' '}— kamu memantau tampilan siswa; semua materi terbuka untuk dipratinjau.
          </InfoStrip>
        )}

        {/* PERINGATAN latihan tutup dalam ≤ 1 jam — tetap KERAS (rose +
            kedip), kini dalam strip ramping konsisten dengan badge guru */}
        {segeraTutupList.length > 0 && (
          <InfoStrip
            role="alert"
            aria-live="polite"
            tone="rose"
            icon={<Timer className="anim-blink h-4 w-4 shrink-0" aria-hidden />}
            lead="Perhatian — akan segera ditutup!"
            className="anim-fade-up mb-4"
          >
            {' '}
            {segeraTutupList.length === 1
              ? 'Latihan'
              : `${segeraTutupList.length} latihan`}{' '}
            {segeraTutupList
              .slice(0, 2)
              .map((l) => `"${l.title}"`)
              .join(' dan ')}
            {segeraTutupList.length > 2 ? ` (dan ${segeraTutupList.length - 2} lainnya)` : ''} ditutup dalam
            kurang dari 1 jam.{' '}
            <span className="font-bold text-rose-700 dark:text-rose-300">Segera kerjakan sebelum ditutup!</span>
          </InfoStrip>
        )}

        {/* ============ 1. MATERI ============ */}
        <section aria-labelledby="judul-materi-kelas" className="anim-fade-up">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-600 to-blue-600 text-white" aria-hidden>
              <NotebookText className="h-5.5 w-5.5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="judul-materi-kelas" className="text-sm font-semibold uppercase tracking-[0.12em] text-slate-800 dark:text-slate-200">
                  Materi
                </h2>
                {content !== null && jumlahMateri > 0 && (
                  <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                    {jumlahMateri} materi
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* v4.9 — saat data belum tiba: KERANGKA KISI meniru kartu materi
              1:1 (tile · judul 2 baris · ikon) — tidak ada lompatan layout
              ketika data masuk, menggantikan loader lingkaran */}
          {content === null ? (
            <SkeletonGridMateri />
          ) : (
          <div className="anim-stagger mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {/* materi dari guru */}
            {content.materi.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  onOpenCustomMateri(m.id, m.title);
                }}
                aria-label={`Baca materi ${m.title}`}
                className="hover-lift group flex min-h-24 items-center gap-3 rounded-2xl border-2 border-slate-200 bg-surface p-3.5 text-left hover:border-emerald-300 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-emerald-700"
              >
                <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white dark:text-white ${accent.grad} ${accent.onGrad}`} aria-hidden>
                  <BookOpenText className="h-6 w-6" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block line-clamp-2 leading-snug text-sm font-semibold text-slate-900 md:text-base dark:text-slate-100">
                    {m.title}
                  </span>
                </span>
                <BookMarked className="h-5 w-5 shrink-0 text-slate-300 transition-colors group-hover:text-emerald-500 dark:text-slate-400 dark:group-hover:text-emerald-400" aria-hidden />
              </button>
            ))}
          </div>
          )}
          {content !== null && content.materi.length === 0 && (
            <p className="mt-2.5 rounded-xl border-2 border-dashed border-slate-300 p-4 text-center text-13 font-semibold text-slate-500 dark:border-slate-700 dark:text-slate-400">
              Belum ada materi untuk Kelas {kelas} — gurumu belum menambahkannya.
            </p>
          )}
        </section>

        {/* ============ v4.7 DUO PENGERJAAN — Latihan | Ulangan
            bersebelahan di laptop (lg+): dua zona tugas seimbang,
            kartu mengisi ruang secara proporsional & halaman lebih
            padat-rapi. Di bawah lg tetap bertumpuk (siswa HP-first). ============ */}
        <div className="mt-7 lg:grid lg:grid-cols-2 lg:items-start lg:gap-5 xl:gap-6 2xl:gap-8">

        {/* ============ 2. LATIHAN (dikelompokkan per materi) ============ */}
        <section
          aria-labelledby="judul-latihan-kelas"
          className="anim-fade-up"
        >
          <div className="flex items-center gap-2.5">
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-white ${accent.grad} ${accent.onGrad}`} aria-hidden>
              <ClipboardPen className="h-5.5 w-5.5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="judul-latihan-kelas" className="text-sm font-semibold uppercase tracking-[0.12em] text-slate-800 dark:text-slate-200">
                  Latihan
                </h2>
                {latihan !== null && jumlahLatihan > 0 && (
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold uppercase tracking-wide ${accent.chip}`}>
                    {jumlahLatihan} latihan · maks 2x
                  </span>
                )}
                {latihan && hasStudent && jumlahLatihan > 0 && (
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold uppercase tracking-wide ${accent.chip}`}>
                    {latihanSelesai}/{jumlahLatihan} selesai
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* kartu info: Cara Mengerjakan — KHUSUS seksi Latihan */}
          {latihan !== null && jumlahLatihan > 0 && (
            <CaraMengerjakan scope="latihan" adaKode={adaKode} adaTimer={adaTimer} kkm={kelasKkm} />
          )}

          {/* v4.9 — kerangka kelompok latihan meniru kartu grup (kepala +
              2 baris tugas) selama data dimuat */}
          {latihan === null && <SkeletonGrupTugas label="Memuat daftar latihan" />}
          {latihan !== null && jumlahLatihan === 0 && (
            <div className="mt-2.5 flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 bg-surface/60 p-5 text-center dark:border-slate-700 dark:bg-slate-900/40">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500" aria-hidden>
                <ClipboardPen className="h-6 w-6" />
              </span>
              <p className="text-13 font-semibold text-slate-600 dark:text-slate-300">
                {latihan.length === 0 ? `Belum ada latihan untuk Kelas ${kelas}` : `Belum ada latihan biasa untuk Kelas ${kelas}`}
              </p>
              <p className="text-xs font-semibold leading-relaxed text-slate-400 dark:text-slate-500">
                {latihan.length === 0 ? 'Gurumu belum menambahkannya — cek lagi nanti.' : 'Yang tersedia saat ini ulangan dari gurumu.'}
              </p>
            </div>
          )}

          {groupsLatihan.map((group) => (
            <div
              key={`latihan-${group.target}`}
              className="anim-fade-up mt-3 rounded-2xl border border-slate-200 bg-surface p-2.5 dark:border-slate-700 dark:bg-slate-900"
            >
              {/* kepala kelompok: nama materi + jumlah latihan */}
              <div className="flex items-center gap-2.5 px-1.5 py-1.5">
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white ${group.solid}`}
                  aria-hidden
                >
                  <group.icon className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-13 font-semibold leading-snug text-slate-800 dark:text-slate-100">
                    {group.label}
                  </p>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {group.items.length} latihan
                  </p>
                </div>
              </div>
              {/* kartu latihan dalam kelompok — v4.7: dalam kolom duo,
                  kartu satu kolom (2 kolom saat layar 2xl lega) */}
              <div className="grid grid-cols-1 gap-2 2xl:grid-cols-2">
                {group.items.map((l) => {
                  const used = l.attemptsUsed ?? 0;
                  const habis = hasStudent && used >= attemptsMax(l.kind);
                  const status = windowStatus(l.openAt, l.closeAt, new Date(nowMs));
                  const tertutup = status !== 'open';
                  const mntTutup = minutesUntilClose(l.closeAt, new Date(nowMs));
                  const segera = status === 'open' && mntTutup !== null && mntTutup <= CLOSING_SOON_MINUTES;
                  return (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => {
                        // sudah dikerjakan maksimal (2x) → pemberitahuan, tidak bisa dibuka lagi
                        if (habis) {
                          setLimitDialog({
                            title: group.target === 'umum' ? l.title : paketTitleInMateri(l.title, group.label),
                            kind: l.kind,
                            used,
                            max: attemptsMax(l.kind),
                            best: typeof l.bestAccuracy === 'number' ? l.bestAccuracy : null,
                          });
                          return;
                        }
                        // belum jam buka / sudah lewat jam tutup → popup pemberitahuan
                        if (tertutup) {
                          setWindowDialog({
                            title: group.target === 'umum' ? l.title : paketTitleInMateri(l.title, group.label),
                            status,
                            openAt: l.openAt ?? null,
                            closeAt: l.closeAt ?? null,
                          });
                          return;
                        }
                        onStartLatihan(l.id, l.title);
                      }}
                      aria-label={
                        habis
                          ? `Latihan selesai: ${l.title}`
                          : tertutup
                            ? status === 'scheduled'
                              ? `Latihan belum dibuka: ${l.title}`
                              : `Latihan sudah ditutup: ${l.title}`
                            : `Kerjakan ${l.title}: ${l.count} soal`
                      }
                      className={`group flex min-h-24 items-center gap-3 rounded-2xl border-2 bg-inset p-3.5 text-left dark:bg-slate-800 ${
                        segera && !habis
                          ? 'hover-lift border-rose-400 hover:border-rose-500 dark:border-rose-600 dark:hover:border-rose-500'
                          : habis || tertutup
                            ? 'cursor-not-allowed border-slate-200 opacity-70 dark:border-slate-700'
                            : 'hover-lift border-slate-200 hover:border-emerald-300 dark:border-slate-700 dark:hover:border-emerald-700'
                      }`}
                    >
                      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${accent.grad} ${accent.onGrad}`}>
                        {habis ? (
                          <CheckCircle2 className="h-6 w-6" aria-hidden />
                        ) : (
                          <ClipboardPen className="h-6 w-6" aria-hidden />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                            {l.count} soal
                          </span>
                          <LatihanBadges l={l} nowMs={nowMs} />
                        </span>
                        <span className="mt-0.5 block line-clamp-2 leading-snug text-sm font-semibold text-slate-900 md:text-base dark:text-slate-100">
                          {group.target === 'umum' ? l.title : paketTitleInMateri(l.title, group.label)}
                        </span>
                        <span
                          className={`block text-xs font-semibold ${
                            segera && !habis
                              ? 'font-bold text-rose-600 dark:text-rose-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {segera && mntTutup !== null && !habis
                            ? `Segera ditutup dalam ${formatMenit(mntTutup)} — kerjakan sekarang!`
                            : status === 'scheduled' && l.openAt
                              ? `Dibuka ${formatTanggal(l.openAt)}`
                              : status === 'closed'
                                ? 'Masa pengerjaan sudah ditutup'
                                : hasStudent
                                  ? habis
                                    ? `Selesai ${used}/${attemptsMax(l.kind)}x` +
                                      (typeof l.bestAccuracy === 'number' ? ` · nilai terbaik ${formatNilai(l.bestAccuracy)}` : '')
                                    : `${used}/${attemptsMax(l.kind)}x dikerjakan` +
                                      (typeof l.bestAccuracy === 'number' && used > 0
                                        ? ` · nilai terbaik ${formatNilai(l.bestAccuracy)}`
                                        : '')
                                  : `Maks ${attemptsMax(l.kind)}x pengerjaan`}
                        </span>
                      </span>
                      {habis ? (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" aria-label="Sudah selesai" />
                      ) : (
                        <span
                          className={`flex h-9 shrink-0 items-center gap-1 rounded-full px-3 text-xs font-bold ${
                            tertutup ? 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200' : 'bg-emerald-700 text-white transition-colors group-hover:bg-emerald-800'
                          }`}
                          aria-hidden
                        >
                          <Play className="h-3.5 w-3.5" /> {tertutup ? (status === 'scheduled' ? 'Belum dibuka' : 'Ditutup') : 'Mulai'}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </section>

        {/* ============ 2b. ULANGAN (evaluasi per materi, 1x pengerjaan) ============ */}
        <section
          aria-labelledby="judul-ulangan-kelas"
          className="anim-fade-up mt-7 lg:mt-0"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-violet-600 text-white" aria-hidden>
              <Exam className="h-5.5 w-5.5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="judul-ulangan-kelas" className="text-sm font-semibold uppercase tracking-[0.12em] text-slate-800 dark:text-slate-200">
                  Ulangan
                </h2>
                {latihan !== null && jumlahUlangan > 0 && (
                  <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                    {jumlahUlangan} ulangan · 1x pengerjaan
                  </span>
                )}
                {hasStudent && jumlahUlangan > 0 && (
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold uppercase tracking-wide ${accent.chip}`}>
                    {ulanganSelesai}/{jumlahUlangan} selesai
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* kartu info: Cara Mengerjakan — KHUSUS seksi Ulangan */}
          {latihan !== null && jumlahUlangan > 0 && (
            <CaraMengerjakan scope="ulangan" adaKode={adaKode} adaTimer={adaTimer} kkm={kelasKkm} />
          )}

          {/* v4.7 — empty state bertim (ubin ikon + judul + petunjuk):
              saat kolom duo kosong, kolom tetap tampak disengaja & rapi */}
          {latihan !== null && jumlahUlangan === 0 && (
            <div className="mt-2.5 flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 bg-surface/60 p-5 text-center dark:border-slate-700 dark:bg-slate-900/40">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500" aria-hidden>
                <Exam className="h-6 w-6" />
              </span>
              <p className="text-13 font-semibold text-slate-600 dark:text-slate-300">Belum ada ulangan untuk Kelas {kelas}</p>
              <p className="text-xs font-semibold leading-relaxed text-slate-400 dark:text-slate-500">Gurumu belum menambahkannya — cek lagi nanti.</p>
            </div>
          )}

          {/* v4.9 — kerangka kolom ulangan: kolom duo tak pernah tampak
              kosong melompong di laptop selama pemuatan */}
          {latihan === null && <SkeletonGrupTugas baris={1} label="Memuat daftar ulangan" />}

          {groupsUlangan.map((group) => (
            <div
              key={`ulangan-${group.target}`}
              className="anim-fade-up mt-3 rounded-2xl border border-violet-200 bg-surface p-2.5 dark:border-violet-900 dark:bg-slate-900"
            >
              {/* kepala kelompok: nama materi + jumlah ulangan */}
              <div className="flex items-center gap-2.5 px-1.5 py-1.5">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white"
                  aria-hidden
                >
                  <group.icon className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-13 font-semibold leading-snug text-slate-800 dark:text-slate-100">
                    {group.label}
                  </p>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {group.items.length} ulangan
                  </p>
                </div>
              </div>
              {/* kartu ulangan dalam kelompok — v4.7: satu kolom dalam
                  kolom duo (2 kolom saat layar 2xl lega) */}
              <div className="grid grid-cols-1 gap-2 2xl:grid-cols-2">
                {group.items.map((l) => {
                  const used = l.attemptsUsed ?? 0;
                  const habis = hasStudent && used >= 1;
                  const status = windowStatus(l.openAt, l.closeAt, new Date(nowMs));
                  const tertutup = status !== 'open';
                  const mntTutup = minutesUntilClose(l.closeAt, new Date(nowMs));
                  const segera = status === 'open' && mntTutup !== null && mntTutup <= CLOSING_SOON_MINUTES;
                  return (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => {
                        // ulangan sudah dikerjakan 1x → pemberitahuan, tidak bisa dibuka lagi
                        if (habis) {
                          setLimitDialog({
                            title: group.target === 'umum' ? l.title : paketTitleInMateri(l.title, group.label),
                            kind: l.kind,
                            used,
                            max: attemptsMax(l.kind),
                            best: typeof l.bestAccuracy === 'number' ? l.bestAccuracy : null,
                          });
                          return;
                        }
                        // belum jam buka / sudah lewat jam tutup → popup pemberitahuan
                        if (tertutup) {
                          setWindowDialog({
                            title: group.target === 'umum' ? l.title : paketTitleInMateri(l.title, group.label),
                            status,
                            openAt: l.openAt ?? null,
                            closeAt: l.closeAt ?? null,
                          });
                          return;
                        }
                        onStartLatihan(l.id, l.title);
                      }}
                      aria-label={
                        habis
                          ? `Ulangan selesai: ${l.title}`
                          : tertutup
                            ? status === 'scheduled'
                              ? `Ulangan belum dibuka: ${l.title}`
                              : `Ulangan sudah ditutup: ${l.title}`
                            : `Kerjakan ulangan ${l.title}: ${l.count} soal`
                      }
                      className={`group flex min-h-24 items-center gap-3 rounded-2xl border-2 bg-inset p-3.5 text-left dark:bg-slate-800 ${
                        segera && !habis
                          ? 'hover-lift border-rose-400 hover:border-rose-500 dark:border-rose-600 dark:hover:border-rose-500'
                          : habis || tertutup
                            ? 'cursor-not-allowed border-slate-200 opacity-70 dark:border-slate-700'
                            : 'hover-lift border-violet-200 hover:border-violet-400 dark:border-violet-800 dark:hover:border-violet-600'
                      }`}
                    >
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-600 text-white">
                        {habis ? <CheckCircle2 className="h-6 w-6" aria-hidden /> : <Exam className="h-6 w-6" aria-hidden />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                            {l.count} soal
                          </span>
                          <LatihanBadges l={l} nowMs={nowMs} />
                        </span>
                        <span className="mt-0.5 block line-clamp-2 leading-snug text-sm font-semibold text-slate-900 md:text-base dark:text-slate-100">
                          {group.target === 'umum' ? l.title : paketTitleInMateri(l.title, group.label)}
                        </span>
                        <span
                          className={`block text-xs font-semibold ${
                            segera && !habis
                              ? 'font-bold text-rose-600 dark:text-rose-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {segera && mntTutup !== null && !habis
                            ? `Segera ditutup dalam ${formatMenit(mntTutup)} — kerjakan sekarang!`
                            : status === 'scheduled' && l.openAt
                              ? `Dibuka ${formatTanggal(l.openAt)}`
                              : status === 'closed'
                                ? 'Masa pengerjaan sudah ditutup'
                                : 'Evaluasi · 1x pengerjaan' +
                                  (hasStudent
                                    ? habis
                                      ? ` · selesai${typeof l.bestAccuracy === 'number' ? ` · nilai ${formatNilai(l.bestAccuracy)}` : ''}`
                                      : ' · belum dikerjakan'
                                    : '')}
                        </span>
                      </span>
                      {habis ? (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" aria-label="Sudah selesai" />
                      ) : (
                        <span
                          className={`flex h-9 shrink-0 items-center gap-1 rounded-full px-3 text-xs font-bold ${
                            tertutup ? 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200' : 'bg-emerald-700 text-white transition-colors group-hover:bg-emerald-800'
                          }`}
                          aria-hidden
                        >
                          <Play className="h-3.5 w-3.5" /> {tertutup ? (status === 'scheduled' ? 'Belum dibuka' : 'Ditutup') : 'Mulai'}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </section>
        </div>{/* /v4.7 duo latihan|ulangan */}

        {/* status muat ulang — PIL RINGKAS (v4.9): kerangka tidak tampil
            di sini karena konten lama masih terlihat saat penyegaran */}
        {loading && content !== null && (
          <div className="mt-4 flex justify-center">
            <span
              role="status"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-slate-200 bg-surface px-4 text-xs font-semibold text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400"
            >
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Memuat data terbaru…
            </span>
          </div>
        )}
        {!loading && (
          <div className="mt-4 flex justify-center">
            <Button variant="ghost" size="sm" className="text-slate-500 hover:text-slate-800 dark:text-slate-400" onClick={() => void loadContent()}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden /> Muat ulang
            </Button>
          </div>
        )}
      </main>

      {/* footer seragam seluruh halaman dalam (v3.12) */}
      <SiteFooter />

      {/* dialog pemberitahuan jadwal: latihan BELUM dibuka / SUDAH lewat jamnya */}
      <Dialog open={windowDialog !== null} onOpenChange={(o) => !o && setWindowDialog(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {windowDialog?.status === 'scheduled' ? (
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-amber-950">
                  <CalendarBlank className="h-5 w-5" aria-hidden />
                </span>
              ) : (
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white">
                  <AlertTriangleIcon className="h-5 w-5" aria-hidden />
                </span>
              )}
              {windowDialog?.status === 'scheduled' ? 'Belum Dibuka' : 'Sudah Ditutup'}
            </DialogTitle>
            <DialogDescription>
              {windowDialog?.status === 'scheduled' ? (
                <>
                  Latihan <span className="font-bold text-slate-700 dark:text-slate-200">{windowDialog.title}</span> belum
                  bisa dikerjakan sekarang — baru dibuka{' '}
                  <span className="font-bold text-amber-700 dark:text-amber-300">
                    {windowDialog.openAt ? formatTanggal(windowDialog.openAt) : 'menunggu jadwal guru'}
                  </span>
                  . Kembali lagi setelah jam tersebut, ya!
                </>
              ) : (
                <>
                  Masa pengerjaan{' '}
                  <span className="font-bold text-slate-700 dark:text-slate-200">{windowDialog?.title}</span> sudah
                  berakhir
                  {windowDialog?.closeAt ? (
                    <>
                      {' '}
                      sejak{' '}
                      <span className="font-bold text-rose-700 dark:text-rose-300">
                        {formatTanggal(windowDialog.closeAt)}
                      </span>
                    </>
                  ) : null}
                  . Kamu tidak bisa membuka atau mengirim jawaban untuk latihan ini lagi.
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button className="w-full font-bold" onClick={() => setWindowDialog(null)}>
              Oke, Mengerti
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* dialog pemberitahuan batas: latihan SUDAH dikerjakan maksimal —
          latihan 2x / ulangan 1x — tidak bisa dikerjakan lagi */}
      <Dialog open={limitDialog !== null} onOpenChange={(o) => !o && setLimitDialog(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <CheckCircle2 className="h-5 w-5" aria-hidden />
              </span>
              Sudah Dikerjakan {limitDialog?.max}x
            </DialogTitle>
            <DialogDescription>
              Kamu sudah menyelesaikan{' '}
              <span className="font-bold text-slate-700 dark:text-slate-200">{limitDialog?.title}</span> sebanyak{' '}
              {limitDialog?.used}x
              {limitDialog?.best !== null && typeof limitDialog?.best === 'number'
                ? ` — nilai terbaikmu ${formatNilai(limitDialog.best)}`
                : ''}
              .{' '}
              {limitDialog?.kind === 'ulangan'
                ? 'Ulangan hanya punya 1 kesempatan pengerjaan.'
                : `Setiap latihan hanya bisa dikerjakan ${limitDialog?.max}x.`}{' '}
              Hasilmu sudah tersimpan untuk gurumu dan tidak bisa dikerjakan lagi — kesempatan tidak bisa
              ditambah dengan memakai nama lain. Bila kamu merasa ini keliru, minta gurumu menghapus
              salah satu riwayat percobaanmu di Panel Guru — kesempatanmu akan terbuka kembali.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button className="w-full font-bold" onClick={() => setLimitDialog(null)}>
              Oke, Mengerti
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
