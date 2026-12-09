'use client';

// ============================================================
// DUNIA MATEMATIKA — Layar RINGKAS sebelum mengerjakan soal
// Tampil SETELAH siswa memasukkan nama, kelas & kode akses.
// v4.15 — TIGA BAGIAN JELAS (permintaan guru): UCAPAN (sapaan
// penyemangat) · PERATURAN PENGERJAAN (daftar bernomor) ·
// PERINGATAN (kotak perhatian). Tetap ringkas — semua muat
// sekali lihat di ponsel.
// Siswa TIDAK otomatis dialanjutkan: harus menekan tombol sendiri.
// Bila ada DRAF pengerjaan sebelumnya, tombol utama berubah
// menjadi "LANJUTKAN" dan muncul opsi "Mulai dari Awal".
// ============================================================

import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  ClipboardPen,
  Exam,
  Heart,
  ListChecks,
  Play,
  Repeat,
  Timer,
} from '@/lib/icons';
import { Button } from '@/components/ui/button';

interface BriefingScreenProps {
  /** judul latihan */
  title: string;
  /** jenis latihan: latihan biasa (2x) / ulangan (1x) */
  kind: 'latihan' | 'ulangan';
  /** jumlah soal */
  count: number;
  /** batas waktu (menit) — null = tanpa timer */
  timeLimit: number | null;
  /** KKM kelas */
  kkm?: number;
  /** kesempatan pengerjaan (2x latihan / 1x ulangan) */
  maxAttempts: number;
  /** teks khusus guru (baris per poin) — null bila kosong */
  guruNotes?: string | null;
  /** draf tersedia: berapa soal sudah terjawab (null = tanpa draf) */
  draftAnswered?: number | null;
  /** sisa waktu draf (detik) — null bila tanpa timer */
  draftTimeLeft?: number | null;
  /** kembali tanpa mulai (batal) */
  onBack: () => void;
  /** mulai mengerjakan — LANJUTKAN draf bila ada (bawa AppShell) */
  onStart: () => void;
  /** mulai DARI AWAL — draf dibuang, hanya tampil bila ada draf */
  onRestart?: () => void;
}

function formatSisa(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export default function BriefingScreen({
  title,
  kind,
  count,
  timeLimit,
  kkm,
  maxAttempts,
  guruNotes,
  draftAnswered,
  draftTimeLeft,
  onBack,
  onStart,
  onRestart,
}: BriefingScreenProps) {
  const isUlangan = kind === 'ulangan';
  const hasDraft = typeof draftAnswered === 'number' && draftAnswered > 0;

  // ---- UCAPAN — sapaan penyemangat singkat ----
  const ucapan = isUlangan
    ? 'Semangat! Kerjakan dengan tenang, jujur, dan sungguh-sungguh — gurumu menantikan hasil terbaikmu.'
    : 'Semangat! Latihan ini untuk melatihmu — kerjakan dengan jujur dan teliti.';

  // ---- PERATURAN PENGERJAAN — daftar bernomor ringkas ----
  const peraturan: string[] = [
    isUlangan
      ? `Ulangan ini hanya bisa dikerjakan 1x — setelah dikirim tidak bisa dibuka lagi.`
      : `Latihan ini bisa dikerjakan maksimal ${maxAttempts}x — nilai terbaik yang disimpan.`,
  ];
  peraturan.push(
    'Jawab semua soal dulu, bebas loncat antar nomor — jawaban masih bisa kamu ubah sebelum dikirim.',
  );
  peraturan.push(
    'Tekan Kirim Jawaban di akhir: nilai dan pembahasan langsung muncul. Jawaban yang salah tidak menampilkan kunci jawaban.',
  );
  if (typeof timeLimit === 'number') {
    peraturan.push(
      `Waktu pengerjaan ${timeLimit} menit — tetap berjalan meski kamu keluar; saat habis jawaban terkirim otomatis (soal kosong dihitung salah).`,
    );
  } else {
    peraturan.push(
      'Keluar di tengah pengerjaan? Jawabanmu tersimpan otomatis sebagai draf — masuk lagi untuk melanjutkan.',
    );
  }
  if (typeof kkm === 'number') {
    peraturan.push(`Nilai minimal TUNTAS (KKM) kelas ini: ${kkm}.`);
  }
  peraturan.push('Nilai dihitung otomatis (0–100) dan langsung terkirim ke gurumu setelah dikirim.');

  // ---- PERINGATAN — hal yang paling tidak boleh terlewat ----
  const peringatan = isUlangan
    ? 'Peringatan: ulangan ini hanya 1x kesempatan — setelah dikirim tidak bisa dibuka atau diulang lagi. Pastikan kamu benar-benar siap sebelum menekan Mulai.'
    : typeof timeLimit === 'number'
      ? 'Peringatan: waktu terus berjalan meski kamu keluar dari web — jangan menunda pengerjaan.'
      : 'Peringatan: nilai terbaik dari seluruh percobaanmu yang terkirim ke guru — manfaatkan setiap kesempatan dengan baik.';

  // teks khusus guru MENGGANTI daftar peraturan bawaan bila diisi
  const guruLines = (guruNotes ?? '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const daftarAturan = guruLines.length > 0 ? guruLines : peraturan;

  const chip = 'flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold';

  return (
    <div className="flex min-h-dvh flex-col bg-page dark:bg-slate-950">
      {/* kepala: kembali + jenis latihan */}
      <header className="sticky top-0 z-20 flex-none border-b border-slate-200 bg-surface/95 px-2 py-2 backdrop-blur md:px-4 dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto flex max-w-2xl lg:max-w-3xl items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="Kembali tanpa mulai"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-page hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 md:h-9 md:w-9"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden />
          </button>
          <span
            className={`${chip} shrink-0 ${
              isUlangan
                ? 'bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300'
                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
            }`}
          >
            {isUlangan ? <Exam className="h-3.5 w-3.5" aria-hidden /> : <ClipboardPen className="h-3.5 w-3.5" aria-hidden />}
            {isUlangan ? 'Ulangan' : 'Latihan'}
          </span>
          <p className="truncate text-sm font-semibold text-slate-700 dark:text-slate-200">Sebelum Mulai</p>
        </div>
      </header>

      {/* isi ringkas — SATU layar tanpa gulir panjang */}
      <main className="mx-auto w-full max-w-2xl lg:max-w-3xl flex-1 px-3 pb-24 pt-4 md:px-4 md:pb-28">
        <div className="anim-fade-up">
          <h1 className="text-xl font-extrabold leading-tight text-slate-900 md:text-2xl dark:text-slate-50">{title}</h1>

          {/* chip info latihan */}
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            <span className={`${chip} bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300`}>
              <ClipboardCheck className="h-3.5 w-3.5" aria-hidden /> {count} soal
            </span>
            {typeof timeLimit === 'number' && (
              <span className={`${chip} bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300`}>
                <Timer className="h-3.5 w-3.5" aria-hidden /> {timeLimit} menit
              </span>
            )}
            {typeof kkm === 'number' && (
              <span className={`${chip} bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300`}>
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> KKM {kkm}
              </span>
            )}
            <span className={`${chip} bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300`}>
              <Repeat className="h-3.5 w-3.5" aria-hidden /> {isUlangan ? '1x' : `${maxAttempts}x`} kesempatan
            </span>
          </div>
        </div>

        {/* draf pengerjaan sebelumnya */}
        {hasDraft && (
          <div className="anim-fade-up mt-4 rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-3.5 dark:border-emerald-700 dark:bg-emerald-950/50">
            <div className="flex items-start gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <Repeat className="h-4.5 w-4.5" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-100">
                  Kamu punya draf pengerjaan — bisa langsung lanjut!
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-emerald-700 dark:text-emerald-300">
                  {draftAnswered}/{count} soal sudah dijawab
                  {typeof draftTimeLeft === 'number'
                    ? ` · sisa waktu ${formatSisa(draftTimeLeft)} (waktu terus berjalan)`
                    : ' · jawabanmu sebelumnya masih tersimpan'}
                  . Tekan LANJUTKAN di bawah.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ---- UCAPAN — sapaan penyemangat ---- */}
        <div
          className="anim-fade-up mt-4 flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 dark:border-emerald-800 dark:bg-emerald-950/40"
          aria-label="Ucapan"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white dark:bg-emerald-600">
            <Heart className="h-4.5 w-4.5" aria-hidden weight="fill" />
          </span>
          <p className="min-w-0 self-center text-13 font-semibold leading-relaxed text-emerald-900 dark:text-emerald-100">
            {ucapan}
          </p>
        </div>

        {/* ---- PERATURAN PENGERJAAN — satu kartu bernomor ----
            (teks GURU menggantikan daftar bawaan bila diisi) */}
        <section
          className="anim-fade-up mt-3 rounded-2xl border border-slate-200 bg-surface p-4 dark:border-slate-800 dark:bg-slate-900"
          aria-labelledby="briefing-peraturan"
        >
          <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-400">
            <ListChecks className="h-4 w-4" aria-hidden />{' '}
            <span id="briefing-peraturan">{guruLines.length > 0 ? 'Peraturan dari Gurumu' : 'Peraturan Pengerjaan'}</span>
          </h2>
          <ol className="mt-2.5 flex flex-col gap-2">
            {daftarAturan.map((t, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span
                  className="mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-semibold tabular-nums text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300"
                  aria-hidden
                >
                  {i + 1}
                </span>
                <span className="min-w-0 text-13 leading-relaxed text-slate-600 dark:text-slate-300">{t}</span>
              </li>
            ))}
          </ol>
        </section>

        {/* ---- PERINGATAN — kotak perhatian ---- */}
        <div
          className="anim-fade-up mt-3 flex items-start gap-2.5 rounded-2xl border-2 border-amber-300 bg-amber-50 p-3.5 dark:border-amber-700 dark:bg-amber-950/40"
          role="note"
          aria-label="Peringatan"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-amber-950">
            <AlertTriangle className="h-4.5 w-4.5" aria-hidden weight="fill" />
          </span>
          <p className="min-w-0 self-center text-13 font-semibold leading-relaxed text-amber-900 dark:text-amber-200">
            {peringatan}
          </p>
        </div>
      </main>

      {/* aksi mulai — menempel di bawah, TIDAK otomatis lanjut */}
      <footer className="sticky bottom-0 z-20 flex-none border-t-2 border-slate-200 bg-surface/95 px-3 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] backdrop-blur md:px-4 dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto flex max-w-2xl lg:max-w-3xl flex-col gap-2 sm:flex-row sm:items-center">
          <div className="flex flex-1 items-center gap-2">
            <Button variant="outline" className="h-12 flex-1 rounded-xl font-bold" onClick={onBack}>
              <ArrowLeft className="mr-0.5 h-5 w-5" aria-hidden /> Kembali
            </Button>
            {hasDraft && onRestart && (
              <Button
                variant="outline"
                className="h-12 flex-1 rounded-xl font-bold text-rose-600 dark:text-rose-400"
                onClick={onRestart}
                aria-label="Buang draf dan mulai dari soal pertama"
              >
                <Play className="mr-0.5 h-5 w-5" aria-hidden /> Mulai dari Awal
              </Button>
            )}
          </div>
          <Button
            className="h-12 rounded-xl text-base font-bold sm:flex-[2]"
            onClick={onStart}
            aria-label={hasDraft ? 'Lanjutkan pengerjaan dari draf' : 'Mulai mengerjakan sekarang'}
          >
            {hasDraft ? <Repeat className="h-5 w-5" aria-hidden /> : <Play className="h-5 w-5" aria-hidden />}
            {hasDraft ? `Lanjutkan (${draftAnswered}/${count})` : 'Mulai Mengerjakan'}
          </Button>
        </div>
      </footer>
    </div>
  );
}
