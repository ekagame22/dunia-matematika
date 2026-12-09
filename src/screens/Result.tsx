'use client';

// ============================================================
// DUNIA MATEMATIKA — Layar hasil latihan/ulangan
// Nilai akhir 0–100 · identitas siswa · status pengiriman ke guru
// · status TUNTAS vs KKM. Nilai di bawah KKM tampil jujur:
// "Belum Optimal, Ayo Coba Lagi!" — tanpa teks pujian.
// ============================================================

import { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Medal,
  Send,
  ShieldAlert,
  Trophy,
  UserRound,
} from '@/lib/icons';
import { Button } from '@/components/ui/button';
import SiteFooter from '@/components/ui/SiteFooter';
import { DEFAULT_KKM, formatNilai, isTuntas, normalizeStudentKelas, titleCaseStudent } from '@/lib/content/types';
import { fireConfetti } from '@/lib/game/confetti';
import { SeniLatarHasil } from '@/components/ui/SeniPrisma';
import type { LevelResult } from '@/lib/quiz/types';

interface ResultProps {
  res: LevelResult;
  /** kembali ke halaman materi tempat latihan dikerjakan */
  onBackToMateri: () => void;
  /** kembali ke hub kelas */
  onBackToKelas: () => void;
  /** kerjakan ulang latihan yang sama (bila masih ada kesempatan) */
  onRetry?: () => void;
}

/** ============================================================
 * HITUNG NAIK HALUS (v3.3) — nilai berpindah dari 0 ke skor akhir
 * lewat rAF + kurva ease-out-cubic (±900ms): angka terasa
 * "terungkap" dengan mulus, bukan melompat mendadak. Perangkat
 * dengan preferensi gerak minim → langsung tampil nilai akhir.
 * ============================================================ */
function useCountUp(target: number, duration = 900): number {
  const [val, setVal] = useState(0);
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (reduce || !Number.isFinite(target) || target <= 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- penampilan instan (reduced-motion / nilai 0) sekali setelah mount
      setVal(target);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(target * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return val;
}

/** warna angka nilai per TINGKAT (di panel gelap — terang agar kontras):
 *  0–40 merah · 41–70 oren · 71–89 hijau · 90–100 emas
 *  (satu bahasa warna dengan Distribusi Nilai di dashboard guru) */
const TIER_TEXT: Record<'merah' | 'oren' | 'hijau' | 'emas', string> = {
  merah: 'text-[#fca5a5]',
  oren: 'text-[#fdba74]',
  hijau: 'text-[#86efac]',
  emas: 'text-[#f7dd7d]',
};

function tingkatNilai(score: number): 'merah' | 'oren' | 'hijau' | 'emas' {
  if (score < 41) return 'merah';
  if (score < 71) return 'oren';
  if (score < 90) return 'hijau';
  return 'emas';
}

export default function Result({ res, onBackToMateri, onBackToKelas, onRetry }: ResultProps) {
  const [showReview, setShowReview] = useState(false);
  // v3.3 — nilai ber-HITUNG NAIK HALUS dari 0 → skor akhir (kurva
  // ease-out 900ms); gerakan pegas kecil pada panel nilai membuat
  // momen "membuka hasil" terasa seperti membuka hadiah
  const countScore = useCountUp(res.score, 900);
  const displayScore = countScore;
  const tingkat = tingkatNilai(res.score);
  /** bobot per soal: total maksimal selalu 100 poin berapa pun jumlah soal */
  const bobot = res.total > 0 ? 100 / res.total : 0;
  const maxAttempts = res.latihanInfo?.maxAttempts ?? 2;
  const attemptsUsed = res.latihanInfo?.attemptsUsed ?? 0;
  const bestScore = res.latihanInfo?.bestScore;
  /** KKM kelas — nilai minimum agar latihan/ulangan TUNTAS */
  const kkm = res.latihanInfo?.kkm ?? DEFAULT_KKM;
  // v3.15.0: status tuntas murni dari NILAI vs KKM (konsisten dengan rekap
  // guru). Dulu soal yang tak sempat dijawab saat waktu habis juga membuat
  // "belum tuntas" — nilai 90 vs KKM 70 ditampilkan "masih di bawah KKM",
  // kontradiksi yang membingungkan siswa.
  const isUlangan = res.latihanInfo?.kind === 'ulangan';
  const passed = isTuntas(res.score, kkm) && res.total > 0;
  const belumDijawab = Math.max(0, res.total - res.records.length);

  // Judul: lulus = pujian singkat · di bawah KKM = jujur & memotivasi
  // ulang ("Belum Optimal, Ayo Coba Lagi!") — bukan teks manis.
  const judul = passed
    ? {
        title: 'TUNTAS!',
        sub:
          belumDijawab > 0
            ? `Nilaimu ${formatNilai(res.score)} — mencapai KKM ${kkm} meski ${belumDijawab} soal tidak sempat dijawab. Hasilnya tersimpan untuk gurumu.`
            : `Nilaimu ${formatNilai(res.score)} — mencapai KKM ${kkm}. Hasilnya tersimpan untuk gurumu.`,
      }
    : {
        title: 'Belum Optimal, Ayo Coba Lagi!',
        sub: `Nilaimu ${formatNilai(res.score)} — masih di bawah KKM ${kkm}. Pelajari lagi materinya, lalu kerjakan ulang bila masih ada kesempatan.`,
      };

  const tone = passed
    ? 'text-emerald-700 dark:text-emerald-400'
    : 'text-rose-600 dark:text-rose-400';

  // v3.3 — PERAYAAN TUNTAS: confetti ringan (canvas) meledak SEKALI
  // saat layar hasil muncul — meriah tapi sopan; perangkat "kurangi
  // gerak" otomatis dilewati ( dicek di dalam fireConfetti).
  useEffect(() => {
    if (passed) fireConfetti(130);
  }, [passed]);

  return (
    <div className="relative flex min-h-dvh flex-col bg-page-grad dark:bg-slate-950">
      {/* v7.0.3 PRISMA — motif khas HASIL: sinar pencapaian + medali
          segi-enam emas + bintang pengiring. Statis, layer GPU sendiri;
          confetti canvas berada DI ATAS motif ini tanpa saling ganggu */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[460px] select-none overflow-hidden" aria-hidden>
        <SeniLatarHasil className="seni-latar opacity-70" />
      </div>
      <div className="relative flex flex-1 items-center justify-center p-3 md:p-6">
      {/* v4.14 — LAYAR LEBAR 2 KOLOM: panel nilai di kiri, status
          pengiriman + tombol aksi di kanan (ponsel tetap 1 kolom
          seperti biasa — hemat gulir, semua muat sekali lihat)
          v4.16 — bahasa visual seragam: rounded-2xl + border + bayangan
          premium berlapis (satu anatomi kartu dengan seluruh aplikasi) */}
      <div className="anim-scale-in nice-scroll w-full max-w-md rounded-2xl border border-slate-200 bg-surface p-5 shadow-lg md:max-w-lg md:p-7 lg:max-w-3xl xl:max-w-4xl dark:border-slate-800 dark:bg-slate-900">
        <div className="text-center">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold tracking-wide ${
              passed
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
            }`}
          >
            <Trophy className="h-4 w-4" aria-hidden />
            {`${isUlangan ? 'ULANGAN' : 'LATIHAN'} · ${(res.latihanInfo?.title ?? '').toUpperCase()}`}
          </span>

          <h2 className={`mt-2 text-3xl font-bold md:text-4xl ${tone}`}>{judul.title}</h2>
          <p className="mt-1 text-13 leading-relaxed text-slate-500 md:text-sm dark:text-slate-400">
            {judul.sub}
          </p>
        </div>

        <div className="lg:grid lg:grid-cols-[1.05fr_1fr] lg:items-start lg:gap-6">
          <div className="text-center">
          {/* panel nilai — muncul dengan POP PEGAS lembut (v3.3):
              angka berhitung naik + warna per tingkat (merah/oren/
              hijau/emas — satu bahasa warna dengan dashboard guru)
              + bar nilai yang TERISI mengikuti hitungan */}
          <div className="anim-pop-spring mt-4 rounded-2xl bg-slate-900 px-4 py-3.5 dark:bg-slate-950 dark:ring-1 dark:ring-slate-800">
            <div className="text-xs font-semibold tracking-[0.2em] text-slate-400">
              NILAI AKHIR (MAKS 100)
            </div>
            <div className={`font-mono text-4xl font-bold tabular-nums md:text-5xl ${TIER_TEXT[tingkat]}`}>
              {formatNilai(displayScore)}
              <span className="text-xl font-bold text-slate-500 md:text-2xl"> / 100</span>
            </div>
            {/* bar nilai terisi mulus mengikuti angka hitung naik */}
            <div
              className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"
              role="progressbar"
              aria-label="Nilai akhir"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(res.score)}
            >
              <div
                className={`dist-${tingkat} h-full rounded-full`}
                style={{ width: `${Math.min(100, Math.max(0, displayScore))}%` }}
              />
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-xs font-semibold text-slate-400">
              <span>Bobot otomatis: {formatNilai(bobot)} poin per soal × {res.total} soal</span>
              {/* KKM — nilai minimum dari guru */}
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                  isTuntas(res.score, kkm)
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'bg-rose-500/15 text-rose-300'
                }`}
              >
                KKM {kkm}
              </span>
            </div>
          </div>
          </div>

          {/* identitas & status pengiriman latihan */}
          <div className="lg:mt-4">
          {res.latihanInfo && (
            <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 lg:mt-0 dark:border-emerald-800 dark:bg-emerald-950/50">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
                <UserRound className="h-4 w-4 shrink-0" aria-hidden />
                {titleCaseStudent(res.latihanInfo.studentName)} · Kelas {normalizeStudentKelas(res.latihanInfo.studentKelas)}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300" role="status">
                {res.latihanInfo.submitted === 'pending' && (
                  <>
                    <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" aria-hidden />
                    Mengirim hasil ke guru…
                  </>
                )}
                {res.latihanInfo.submitted === 'yes' && (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden /> Nilai kamu sudah terkirim ke gurumu
                  </>
                )}
                {res.latihanInfo.submitted === 'no' && (
                  <>
                    <Send className="h-3.5 w-3.5 shrink-0" aria-hidden /> Gagal mengirim ke guru — hasil tetap bisa kamu lihat di layar ini
                  </>
                )}
                {res.latihanInfo.submitted === 'limit' && (
                  <>
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden /> Tidak terkirim — batas pengerjaan {isUlangan ? 'ulangan (1x)' : 'latihan (2x)'} sudah tercapai
                  </>
                )}
              </p>
              {/* sisa kesempatan pengerjaan (latihan 2x / ulangan 1x).
                  v4.14: hanya tampil bila jumlahnya DIKETAHUI (pratinjau
                  optimistik saat masih mengirim / pasti setelah balasan
                  server) — dulu selama "pending" sempat salah menulis
                  "sudah habis (0/2x)" yang membingungkan. */}
              {res.latihanInfo.submitted !== 'no' && res.latihanInfo.submitted !== 'limit' && typeof res.latihanInfo.attemptsLeft === 'number' && (
                <p className="mt-1 text-xs font-semibold text-emerald-700/90 dark:text-emerald-300/90">
                  {res.latihanInfo.attemptsLeft > 0
                    ? `Kesempatan pengerjaan tersisa: ${res.latihanInfo.attemptsLeft}x lagi`
                    : `Kesempatan pengerjaan ${isUlangan ? 'ulangan' : 'latihan'} ini sudah habis (${attemptsUsed}/${maxAttempts}x).`}
                </p>
              )}
              {/* nilai terbaik dari seluruh percobaan (tersimpan untuk guru) —
                  v4.14: tampil SEJAK masih mengirim (pratinjau) karena nilai
                  terbaik tak pernah turun; angka diluruskan server nanti */}
              {typeof bestScore === 'number' && res.latihanInfo.submitted !== 'no' && res.latihanInfo.submitted !== 'limit' && (
                <p className="mt-1.5 flex flex-wrap items-center gap-1.5 rounded-lg bg-white/60 px-2 py-1 text-xs font-semibold text-emerald-800 dark:bg-slate-900/60 dark:text-emerald-200">
                  <Medal className="h-4 w-4 shrink-0 text-amber-800" aria-hidden />
                  Nilai terbaikmu: {formatNilai(bestScore)}/100
                  {attemptsUsed > 1 && (
                    <span className="font-semibold text-emerald-700/80 dark:text-emerald-300/80">
                      — nilai tertinggi dari {attemptsUsed}x percobaanmu yang terkirim ke guru
                    </span>
                  )}
                </p>
              )}
            </div>
          )}

          {/* PEMBAHASAN (v7.1.0) — daftar soal + jawabanmu + status
              benar/salah. Kunci jawaban TIDAK ditampilkan untuk jawaban
              yang salah (siswa hanya diberi tahu salah). */}
          {res.questions && res.questions.length > 0 && (
            <div className="mt-4 rounded-2xl border border-slate-200 bg-surface dark:border-slate-800 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setShowReview((v) => !v)}
                aria-expanded={showReview}
                className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left"
              >
                <span className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-slate-100">
                  <BookOpen className="h-4.5 w-4.5 text-emerald-700 dark:text-emerald-400" aria-hidden />
                  Pembahasan Jawabanmu
                </span>
                <span className="text-xs font-semibold text-slate-400">{showReview ? 'Sembunyikan' : 'Lihat'}</span>
              </button>
              {showReview && (
                <ol className="anim-fade-in divide-y divide-slate-100 border-t border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                  {res.questions.map((qq, i) => {
                    const rec = res.records[i];
                    const benar = rec?.outcome === 'correct';
                    return (
                      <li key={qq.id ?? i} className="px-4 py-3">
                        <div className="flex items-start gap-2.5">
                          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-inset text-xs font-bold tabular-nums text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                            {i + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-13 font-semibold leading-snug text-slate-800 dark:text-slate-100">
                              {qq.prompt}
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                Jawabanmu:{' '}
                                <b className="text-slate-700 dark:text-slate-200">
                                  {rec?.chosen != null ? String(rec.chosen) : '—'}
                                </b>
                              </span>
                              {rec ? (
                                <span
                                  className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                                    benar
                                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                      : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                                  }`}
                                >
                                  {benar ? 'Benar' : 'Salah'}
                                </span>
                              ) : (
                                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                                  Tidak dijawab
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
              {showReview && (
                <p className="border-t border-slate-100 px-4 py-2.5 text-xs leading-relaxed text-slate-400 dark:border-slate-800 dark:text-slate-500">
                  Kunci jawaban untuk soal yang salah tidak ditampilkan — pelajari lagi materinya, lalu kerjakan ulang bila masih ada kesempatan.
                </p>
              )}
            </div>
          )}

          {/* aksi */}
          <div className="mt-5 flex flex-col gap-2 lg:mt-4">
            {!passed && onRetry && (res.latihanInfo?.attemptsLeft ?? 0) > 0 && (
              <Button
                size="lg"
                className="h-12 w-full text-base font-bold"
                onClick={onRetry}
              >
                Kerjakan Ulang ({res.latihanInfo?.attemptsLeft}x kesempatan lagi)
              </Button>
            )}
            <Button
              size="lg"
              variant={onRetry && !passed ? 'outline' : 'default'}
              className="h-12 w-full text-base font-bold"
              onClick={onBackToMateri}
            >
              <BookOpen className="h-5 w-5" aria-hidden />
              {`Kembali ke ${res.latihanInfo?.backLabel ?? 'Materi'}`}
            </Button>
            <Button
              size="lg"
              variant="ghost"
              className="h-11 w-full text-sm font-semibold text-slate-600 dark:text-slate-300"
              onClick={onBackToKelas}
            >
              Kembali ke Hub Kelas
            </Button>
          </div>
          </div>
        </div>
      </div>
      </div>
      {/* footer seragam (v3.14) — sama dengan semua halaman */}
      <SiteFooter />
    </div>
  );
}
