'use client';

// ============================================================
// DUNIA MATEMATIKA — Penampil materi tambahan dari guru
// Layout: SIDEBAR daftar sub-materi (desktop, lengket) + konten.
// Di ponsel: BAR MENEMPPEL di bawah header (posisi baca + lompatan
// cepat) — daftar sub-materi selalu terjangkau saat membaca.
// Mendukung dua mode:
// · SEKSI   — sub-materi bernomor (judul → penjelasan → rumus →
//             contoh soal berpembahasan)
// · HTML    — satu dokumen HTML utuh tempelan guru; daftar isi
//             otomatis dibangun dari judul <h2>-nya.
// Seksi yang sedang dibaca menyala di sidebar (scrollspy).
//
// v6.0 — HALAMAN BACA YANG LEBIH HIDUP:
//   • BILAH ALAT BACA di atas isi: ukuran huruf A−/A+ (87,5–137,5%,
//     tersimpan di perangkat) + "Salin tautan" (tiap materi kini punya
//     alamat sendiri: #/kelas/<k>/materi/<id>)
//   • NAVIGASI MATERI sebelumnya/berikutnya di akhir halaman
//   • status "Materi tidak ditemukan" yang jelas (tautan kadaluarsa)
//     — terpisah dari kegagalan jaringan (bisa "Coba Lagi")
//   • balasan pemuatan yang terlambat tidak lagi menimpa materi lain
//     (tiket pemuatan: pindah materi cepat dua kali aman)
// ============================================================

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, ArrowRight, BookOpenText, ChevronDown, Code, LinkIcon, ListNumbers, Moon, Sun, XCircle } from '@/lib/icons';
import { Button } from '@/components/ui/button';
import { SkeletonMateri } from '@/components/ui/Skeleton';
import SiteFooter from '@/components/ui/SiteFooter';
import LatihanSection from '@/components/quiz/LatihanSection';
import VideoYouTube from '@/components/materi/VideoYouTube';
import MateriToc, { useScrollSpy, type TocItem } from '@/components/materi/MateriToc';
import { CARD_CLS, ContohSoalCard, RumusBox, SectionHead } from '@/screens/materi/materi-ui';
import { getGuruSession } from '@/lib/guru';
import { sanitizeMateriHtmlDeep } from '@/lib/sanitize-html';
import { toast } from '@/lib/toast';
import { salinTeks } from '@/lib/clipboard';
import { alamatLengkap, tautanMateri } from '@/lib/tautan-materi';
import { bisaGeser, geserSkala, labelSkala, muatSkala, simpanSkala } from '@/lib/materi-skala';
import {
  parseYouTubeId,
  type ContohItem,
  type CustomMateri as CustomMateriData,
  type KelasId,
  type MateriBerandaItem,
  type MateriSection,
} from '@/lib/content/types';
import { getBerandaMateri, getMateriById } from '@/lib/fb/data';
import { SeniLatarMateri } from '@/components/ui/SeniPrisma';

interface CustomMateriProps {
  id: string;
  fallbackTitle: string;
  dark: boolean;
  onToggleTheme: () => void;
  onBack: () => void;
  /** mulai mengerjakan soal latihan */
  onStartLatihan: (id: string, title: string) => void;
  /** v6.0 — dipanggil setiap kali data materi selesai dimuat (judul &
   *  kelas sebenarnya diketahui → alamat halaman diluruskan) */
  onLoaded?: (info: { id: string; title: string; kelas: KelasId }) => void;
  /** v6.0 — buka materi lain (tombol sebelumnya/berikutnya) */
  onOpenMateri?: (m: MateriBerandaItem) => void;
}

type Tetangga = { sebelumnya: MateriBerandaItem | null; berikutnya: MateriBerandaItem | null };
const TANPA_TETANGGA: Tetangga = { sebelumnya: null, berikutnya: null };

/** tombol kecil bilah alat baca (A− / A+) */
const TOMBOL_ALAT_CLS =
  'flex h-9 min-w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-surface px-2.5 text-sm font-bold text-slate-700 transition-colors hover:border-emerald-400 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-slate-300 disabled:hover:text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-emerald-600 dark:hover:text-emerald-300 dark:disabled:hover:border-slate-700 dark:disabled:hover:text-slate-200';

export default function CustomMateri({
  id,
  fallbackTitle,
  dark,
  onToggleTheme,
  onBack,
  onStartLatihan,
  onLoaded,
  onOpenMateri,
}: CustomMateriProps) {
  const [data, setData] = useState<CustomMateriData | null>(null);
  const [error, setError] = useState('');
  /** true = materi memang tidak ada (tautan kadaluarsa), bukan gangguan jaringan */
  const [tidakAda, setTidakAda] = useState(false);
  /** panel daftar isi terbuka? (hanya tampilan ponsel) */
  const [tocOpen, setTocOpen] = useState(false);
  /** v6.0 — ukuran huruf isi materi (0,875 … 1,375) */
  const [skala, setSkala] = useState(1);
  /** v6.0 — materi sebelum & sesudah materi ini di kelas yang sama */
  const [tetangga, setTetangga] = useState<Tetangga>(TANPA_TETANGGA);
  const htmlRef = useRef<HTMLDivElement>(null);
  /** materi pertama yang dibuka di halaman ini — pemuatan ulangnya tidak menggulir */
  const idPertama = useRef(id);
  /** tiket pemuatan: hanya respons terbaru yang boleh menulis state */
  const tiketRef = useRef(0);

  // callback dari AppShell dibungkus ulang tiap render — disimpan di ref
  // supaya identitas `load` (dan efek pemuatan) hanya bergantung pada id
  const onLoadedRef = useRef(onLoaded);
  useEffect(() => {
    onLoadedRef.current = onLoaded;
  }, [onLoaded]);

  // v6.0 — skala tersimpan di perangkat dibaca setelah mount
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- preferensi tersimpan dibaca setelah mount (hindari mismatch hidrasi)
    setSkala(muatSkala());
  }, []);

  const load = useCallback(async () => {
    const tiket = ++tiketRef.current;
    setError('');
    setTidakAda(false);
    setData(null);
    setTetangga(TANPA_TETANGGA);
    setTocOpen(false);
    // pindah materi lewat tombol sebelumnya/berikutnya → mulai baca dari atas
    if (idPertama.current !== id) window.scrollTo({ top: 0 });
    try {
      // guru yang login boleh membuka materi yang belum ditampilkan
      // (pratinjau draf dari panel guru)
      const guru = getGuruSession();
      const result = await getMateriById(id, !!guru);
      if (tiket !== tiketRef.current) return; // sudah ada pemuatan yang lebih baru
      if (result.data) {
        const muat = result.data;
        setData(muat);
        onLoadedRef.current?.({ id, title: muat.title, kelas: muat.kelas });
        // v6.0 — materi tetangga (daftar yang sama dengan hub kelas)
        try {
          const daftar = (await getBerandaMateri()).filter((it) => it.kelas === muat.kelas);
          if (tiket !== tiketRef.current) return;
          const i = daftar.findIndex((it) => it.target === `custom:${id}`);
          setTetangga({ sebelumnya: i > 0 ? daftar[i - 1] : null, berikutnya: i >= 0 && i < daftar.length - 1 ? daftar[i + 1] : null });
        } catch {
          /* daftar tetangga opsional — navigasi cukup disembunyikan */
        }
      } else {
        setError(result.error ?? 'Materi tidak dapat dimuat.');
        setTidakAda(result.error === 'Materi tidak ditemukan');
      }
    } catch {
      if (tiket !== tiketRef.current) return;
      setError('Materi tidak dapat dimuat. Periksa koneksi lalu coba lagi.');
    }
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- pemuatan data sekali setelah mount / berganti id
    void load();
  }, [load]);

  /** v6.0 — perbesar / perkecil huruf satu langkah (1px pada huruf 16px) */
  const ubahSkala = (arah: -1 | 1) => {
    const v = geserSkala(skala, arah);
    if (v === skala) return;
    setSkala(v);
    simpanSkala(v);
  };

  /** v6.0 — salin alamat materi agar bisa dikirim ke siswa */
  const salinTautan = async () => {
    if (!data) return;
    const ok = await salinTeks(alamatLengkap(tautanMateri(data.kelas, id)));
    if (ok) toast('Tautan materi disalin — tinggal dikirim ke siswa.', 'success');
    else toast('Tautan gagal disalin. Salin alamatnya dari bilah alamat browser.', 'error');
  };

  const isHtmlMode = Boolean(data?.htmlFull && data.htmlFull.trim().length > 0);

  /** MODE HTML: suntikkan id pada tiap <h2> SEBELUM render agar
   *  daftar isi selalu cocok dengan elemen di DOM (aman terhadap
   *  re-render/re-mount). Dikerjakan di useMemo — hanya jalan di
   *  klien karena `data` dimuat lewat fetch (SSR merender loader). */
  const htmlProcessed = useMemo(() => {
    const full = data?.htmlFull;
    if (!full || full.trim().length === 0) return { html: '', items: [] as TocItem[] };
    const clean = sanitizeMateriHtmlDeep(full);
    if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
      return { html: clean, items: [] as TocItem[] };
    }
    try {
      const doc = new DOMParser().parseFromString(`<div id="dm-root">${clean}</div>`, 'text/html');
      const root = doc.getElementById('dm-root');
      if (!root) return { html: clean, items: [] as TocItem[] };
      const heads = Array.from(root.querySelectorAll('h2')) as HTMLHeadingElement[];
      const items: TocItem[] = heads.map((h, i) => {
        if (!h.id) h.id = `toc-h-${i + 1}`;
        return {
          id: h.id,
          no: i + 1,
          title: (h.textContent ?? `Bagian ${i + 1}`).trim().slice(0, 80),
        };
      });
      return { html: root.innerHTML, items };
    } catch {
      return { html: clean, items: [] as TocItem[] };
    }
  }, [data]);

  /** MODE SEKSI (v4): sanitasi berat tiap sub-materi HTML diprasetel
   *  di sini — dulu dijalankan ulang DI DALAM render untuk setiap
   *  seksi setiap kali scroll-spy mengubah state (N × DOMParser
   *  per perpindahan judul). Pola sama dengan mode htmlFull di atas. */
  const htmlPerSeksi = useMemo(
    () => (data?.sections ?? []).map((s: MateriSection) => (s.html ? sanitizeMateriHtmlDeep(s.html) : '')),
    [data],
  );

  /** daftar isi — dari seksi (mode seksi) atau judul h2 (mode HTML) */
  const tocItems: TocItem[] = useMemo(
    () =>
      isHtmlMode
        ? htmlProcessed.items
        : (data?.sections ?? []).map((s: MateriSection, i) => ({
            id: `sub-${i + 1}`,
            no: i + 1,
            title: s.judul,
          })),
    [isHtmlMode, htmlProcessed, data],
  );

  /** objek prop innerHTML stabil — React tidak me-render ulang
   *  konten HTML (video/iframes tidak ter-restart) saat state lain
   *  berubah (mis. buka/tutup panel daftar isi) */
  const htmlProp = useMemo(() => ({ __html: htmlProcessed.html }), [htmlProcessed]);

  const activeId = useScrollSpy(tocItems.map((t) => t.id));
  const activeIdx = Math.max(
    0,
    tocItems.findIndex((t) => t.id === activeId),
  );

  const tocNav = useMemo(
    () => (
      <MateriToc
        items={tocItems}
        activeId={activeId}
        onNavigate={() => setTocOpen(false)}
      />
    ),
    [tocItems, activeId],
  );

  // v6.0 — dibuka lewat tautan langsung: judul belum diketahui saat memuat.
  // Bila materi ternyata tidak ada / gagal dimuat, kepala halaman ikut
  // mengatakannya (bukan terus "Memuat materi…" selamanya).
  const title = data?.title ?? (fallbackTitle || (error ? (tidakAda ? 'Materi tidak ditemukan' : 'Materi gagal dimuat') : 'Memuat materi…'));

  // v6.0 — skala huruf diletakkan di <main> agar dibaca seluruh isi materi
  const gayaSkala: CSSProperties & Record<'--materi-skala', number> = { '--materi-skala': skala };

  return (
    <div className="relative flex min-h-dvh flex-col bg-page-grad dark:bg-slate-950">
      {/* v7.0.3 PRISMA — motif khas MATERI: sudut siku + busur derajat +
          garis bantu konstruksi ala buku geometri (tenang, tidak
          mengganggu membaca). Statis di layer GPU: menggulir artikel
          panjang tidak pernah menggambar ulang latar ini */}
      <div className="pointer-events-none absolute inset-0 z-0 select-none overflow-hidden" aria-hidden>
        <SeniLatarMateri className="seni-latar opacity-60" />
      </div>
      {/* header + bar sub-materi ponsel — keduanya MENEMPEL di atas
          layar sehingga daftar isi selalu terjangkau jempol siswa */}
      <div className="sticky top-0 z-30">
        <header className="flex items-center gap-2 border-b border-slate-200/80 bg-surface/85 px-3 py-2.5 backdrop-blur-md backdrop-saturate-150 md:px-6 dark:border-slate-800 dark:bg-slate-900/85">
        <Button variant="ghost" size="icon" className="h-12 w-12 md:h-9 md:w-9" onClick={onBack} aria-label="Kembali ke daftar materi">
          <ArrowLeft className="h-5 w-5" aria-hidden />
        </Button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-bold leading-tight text-slate-900 md:text-xl dark:text-slate-100" title={data ? title : undefined}>
            {title}
          </h1>
          <p className="truncate text-xs font-semibold text-slate-500 md:text-13 dark:text-slate-400">
            Dunia Matematika{data ? ` · Kelas ${data.kelas}` : ''}
            {tocItems.length > 1 ? ` · ${tocItems.length} sub-materi` : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={dark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
          className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-page hover:text-slate-800 md:h-9 md:w-9 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        >
          {dark ? <Sun className="h-5 w-5" aria-hidden /> : <Moon className="h-5 w-5" aria-hidden />}
        </button>
        </header>

        {/* ---- bar sub-materi HP: selalu terlihat di bawah header ----
            menampilkan posisi baca sekarang (mis. "3/13") + judul
            seksi aktif; disentuh → daftar lengkap meluncur turun */}
        {data && tocItems.length > 1 && (
          <div className="border-b border-slate-200/80 bg-surface/85 backdrop-blur-md backdrop-saturate-150 lg:hidden dark:border-slate-800 dark:bg-slate-900/85">
            <button
              type="button"
              onClick={() => setTocOpen((o) => !o)}
              aria-expanded={tocOpen}
              className="relative flex w-full cursor-pointer items-center gap-2.5 px-3 py-2 md:px-6"
            >
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-600 to-emerald-600 text-xs font-semibold text-white"
                aria-hidden
              >
                <ListNumbers className="h-4 w-4" />
              </span>
              <span className="shrink-0 rounded-md bg-emerald-100 px-1.5 py-0.5 text-xs font-semibold tabular-nums text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                {activeIdx + 1}/{tocItems.length}
              </span>
              <span className="text-slate-600 line-clamp-2 min-w-0 flex-1 text-left text-13 font-semibold leading-snug dark:text-slate-300">
                {tocItems[activeIdx]?.title ?? 'Daftar Sub-Materi'}
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${tocOpen ? 'rotate-180' : ''}`}
                aria-hidden
              />
              {/* v7.1.0 — bilah kemajuan lokal DIHAPUS: kemajuan membaca
                  sudah ditampilkan ProgresBaca di puncak layar (satu bilah
                  untuk seluruh halaman panjang — tidak ada lagi dobel) */}
            </button>
            {/* v7.3.0 — buka/tutup dianimasikan (collapse-grid) — dulu
                daftar isi "mentunglepak"; draf tinggi tetap dibatasi
                max-h agar panjang tetap menggulir di dalam */}
            <div
              className={`collapse-grid grid ${tocOpen ? 'opacity-100' : 'opacity-0'}`}
              style={{ gridTemplateRows: tocOpen ? '1fr' : '0fr' }}
            >
              <div className="overflow-hidden">
                <div className="max-h-[62dvh] overflow-y-auto nice-scroll px-2 pb-2 md:px-4">
                  <MateriToc items={tocItems} activeId={activeId} onNavigate={() => setTocOpen(false)} variant="inline" />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* konten: sidebar daftar isi (desktop) + isi materi */}
      {/* v4.4: lebar mengikuti kebutuhan BACA — proSe lega di 6xl/7xl
          dengan sidebar daftar isi melebar, bukan 1720px penuh
          (baris teks terlalu panjang melelahkan mata) */}
      <main
        className="mx-auto w-full max-w-5xl flex-1 px-4 py-4 md:px-6 md:py-6 lg:max-w-6xl 2xl:max-w-7xl"
        style={gayaSkala}
      >
        {error && (
          <div className="mx-auto flex w-full max-w-md flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-surface p-6 text-center dark:border-slate-800 dark:bg-slate-900">
            <span
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                tidakAda ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300' : 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-300'
              }`}
            >
              <XCircle className="h-6 w-6" aria-hidden />
            </span>
            <h2 className="text-lg font-bold leading-tight text-slate-900 dark:text-slate-100">
              {tidakAda ? 'Materi tidak ditemukan' : 'Materi gagal dimuat'}
            </h2>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {tidakAda
                ? 'Materi ini mungkin sudah dihapus atau disembunyikan oleh gurumu, sehingga tautannya tidak lagi berlaku.'
                : error}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {tidakAda ? (
                <Button onClick={onBack}>Kembali ke Daftar Materi</Button>
              ) : (
                <>
                  <Button onClick={() => void load()}>Coba Lagi</Button>
                  <Button variant="outline" onClick={onBack}>
                    Kembali ke Daftar Materi
                  </Button>
                </>
              )}
            </div>
          </div>
        )}

        {/* v4.9 — kerangka meniru anatomi isi materi (sidebar daftar isi +
            kartu seksi: kepala · paragraf · rumus · contoh soal) */}
        {!error && !data && <SkeletonMateri />}

        {/* v7.3.0 — entry halus saat materi dibuka (dulu langsung pop) */}
        {data && (
          <div className="anim-fade-up lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-6 xl:grid-cols-[260px_minmax(0,1fr)] 2xl:grid-cols-[280px_minmax(0,1fr)]">
            {/* ---- sidebar daftar sub-materi (desktop) ---- */}
            {tocItems.length > 0 && (
              <aside className="hidden lg:block">
                <div className="sticky top-[76px] max-h-[calc(100dvh-96px)] overflow-y-auto rounded-2xl border border-slate-200 bg-surface p-2 nice-scroll dark:border-slate-800 dark:bg-slate-900">
                  {tocNav}
                </div>
              </aside>
            )}

            <div className="flex min-w-0 flex-col gap-4">

              {/* v6.0 — BILAH ALAT BACA: ukuran huruf + salin tautan.
                  Diletakkan di atas isi (bukan di header) supaya judul
                  materi di ponsel tidak terpotong oleh banyak tombol */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-surface/80 px-2.5 py-2 dark:border-slate-800 dark:bg-slate-900/80">
                <div className="flex items-center gap-1.5" role="group" aria-label="Ukuran huruf materi">
                  <span id="label-ukuran-huruf" className="mr-1 hidden text-xs font-semibold text-slate-500 sm:inline dark:text-slate-400">
                    Ukuran huruf
                  </span>
                  <button
                    type="button"
                    aria-label="Perkecil huruf materi"
                    aria-describedby="label-ukuran-huruf"
                    disabled={!bisaGeser(skala, -1)}
                    onClick={() => ubahSkala(-1)}
                    className={TOMBOL_ALAT_CLS}
                  >
                    A−
                  </button>
                  <span className="min-w-12 text-center text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300" aria-live="polite">
                    {labelSkala(skala)}
                  </span>
                  <button
                    type="button"
                    aria-label="Perbesar huruf materi"
                    aria-describedby="label-ukuran-huruf"
                    disabled={!bisaGeser(skala, 1)}
                    onClick={() => ubahSkala(1)}
                    className={TOMBOL_ALAT_CLS}
                  >
                    A+
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => void salinTautan()}
                  className="flex h-9 cursor-pointer items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-13 font-semibold text-emerald-800 transition-colors hover:border-emerald-400 hover:text-emerald-900 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-200 dark:hover:border-emerald-700 dark:hover:text-emerald-100"
                >
                  <LinkIcon className="h-4.5 w-4.5" aria-hidden />
                  Salin tautan
                </button>
              </div>

              {isHtmlMode ? (
                /* MODE MATERI HTML PENUH: satu dokumen HTML utuh tempelan
                   guru (dari AI lain) untuk SELURUH materi — disanitasi
                   ulang di sisi render sebagai lapisan pengaman kedua */
                <section className={`${CARD_CLS}`} aria-label="Materi HTML penuh">
                  <div ref={htmlRef} className="materi-html" dangerouslySetInnerHTML={htmlProp} />
                </section>
              ) : (
                <>
                  {data.sections.map((s: MateriSection, i: number) => {
                    const videoId = s.videoUrl ? parseYouTubeId(s.videoUrl) : null;
                    // rumus dari guru/AI berformat "rumus — arti singkat" (arti opsional)
                    const rumusItems = (s.rumus ?? []).map((r) => {
                      const cut = r.indexOf(' — ');
                      return cut > 0
                        ? { rumus: r.slice(0, cut).trim(), arti: r.slice(cut + 3).trim() }
                        : { rumus: r };
                    });
                    // sub-materi HTML (tempelan guru dari AI lain) — hasil
                    // sanitasi sudah DIPRASETEL di htmlPerSeksi (useMemo)
                    const htmlOk = htmlPerSeksi[i] ?? '';
                    return (
                      <section
                        key={i}
                        id={`sub-${i + 1}`}
                        className={`${CARD_CLS} scroll-mt-[128px] lg:scroll-mt-24`}
                        aria-label={`Sub-materi ${i + 1}: ${s.judul}`}
                      >
                      <SectionHead icon={htmlOk ? <Code className="h-5 w-5" aria-hidden /> : <BookOpenText className="h-5 w-5" aria-hidden />} no={i + 1} title={s.judul} accent="emerald" />
                      {htmlOk ? (
                    /* MODE HTML (ala blogspot): konten tempelan guru —
                       styling dasar diberikan kelas .materi-html di CSS */
                        <div
                          className="materi-html mt-3"
                          dangerouslySetInnerHTML={{ __html: htmlOk }}
                        />
                      ) : (
                        <>
                    {/* v3.13 — paragraf penjelasan 16px + tinta gelap:
                        permukaan baca utama siswa, senyaman SectionIntro.
                        v6.0 — ukurannya ikut pengaturan A−/A+ */}
                      <p className="text-slate-700 mt-3 text-[length:calc(1rem*var(--materi-skala,1))] leading-[1.8] whitespace-pre-line dark:text-slate-300">
                        {s.penjelasan}
                      </p>
                      {/* rumus penting sub-materi ini (dari guru / hasil generate AI) */}
                      {rumusItems.length > 0 && <RumusBox accent="emerald" items={rumusItems} />}
                      {/* video YouTube dari guru (bila ada) — pemutar ringan */}
                      {videoId && (
                        <div className="mt-3.5">
                          <VideoYouTube videoId={videoId} title={`Video sub-materi ${i + 1}: ${s.judul}`} accent="emerald" />
                        </div>
                      )}
                      {/* gambar sematan guru (bila ada) — diagram/ilustrasi materi */}
                      {s.image && (
                        <img
                          src={s.image}
                          alt={`Ilustrasi sub-materi ${i + 1}: ${s.judul}`}
                          className="mx-auto mt-3.5 max-h-72 w-auto max-w-full rounded-xl border border-slate-200 bg-inset object-contain p-1.5 dark:border-slate-700 dark:bg-slate-800"
                          loading="lazy"
                        />
                      )}
                      {s.contoh.length > 0 && (
                        <div className="mt-4 flex flex-col gap-3">
                          {s.contoh.map((c: ContohItem, j: number) => (
                            <ContohSoalCard
                              key={j}
                              no={j + 1}
                              accent="emerald"
                              data={{ soal: c.soal, caraBaca: c.caraBaca, langkah: c.langkah, jawaban: c.jawaban }}
                            />
                          ))}
                        </div>
                      )}
                    </>
                      )}
                    </section>
                    );
                  })}
                </>
              )}

              {/* ============ Soal Latihan ============ */}
              <LatihanSection target={`custom:${id}`} accent="emerald" onStart={onStartLatihan} />

              {/* v6.0 — materi sebelumnya / berikutnya di kelas yang sama:
                  lanjut membaca tanpa harus kembali ke daftar */}
              {onOpenMateri && (tetangga.sebelumnya || tetangga.berikutnya) && (
                <nav aria-label="Materi lain di kelas ini" className="grid gap-2 sm:grid-cols-2">
                  {tetangga.sebelumnya ? (
                    <button
                      type="button"
                      onClick={() => onOpenMateri(tetangga.sebelumnya as MateriBerandaItem)}
                      className="group flex h-full min-w-0 cursor-pointer flex-col gap-1 rounded-2xl border border-slate-200 bg-surface p-3.5 text-left transition-colors hover:border-emerald-400 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-600"
                    >
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 group-hover:text-emerald-700 dark:text-slate-400 dark:group-hover:text-emerald-300">
                        <ArrowLeft className="h-4 w-4" aria-hidden /> Sebelumnya
                      </span>
                      <span className="text-slate-900 line-clamp-2 text-sm font-bold leading-snug dark:text-slate-100">
                        {tetangga.sebelumnya.title}
                      </span>
                    </button>
                  ) : (
                    <span className="hidden sm:block" aria-hidden />
                  )}
                  {tetangga.berikutnya && (
                    <button
                      type="button"
                      onClick={() => onOpenMateri(tetangga.berikutnya as MateriBerandaItem)}
                      className="group flex h-full min-w-0 cursor-pointer flex-col gap-1 rounded-2xl border border-slate-200 bg-surface p-3.5 text-right transition-colors hover:border-emerald-400 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-600"
                    >
                      <span className="flex items-center justify-end gap-1.5 text-xs font-semibold text-slate-500 group-hover:text-emerald-700 dark:text-slate-400 dark:group-hover:text-emerald-300">
                        Berikutnya <ArrowRight className="h-4 w-4" aria-hidden />
                      </span>
                      <span className="text-slate-900 line-clamp-2 text-sm font-bold leading-snug dark:text-slate-100">
                        {tetangga.berikutnya.title}
                      </span>
                    </button>
                  )}
                </nav>
              )}
            </div>
          </div>
        )}
      </main>

      {/* footer seragam seluruh halaman dalam (v3.12) */}
      <SiteFooter />
    </div>
  );
}
