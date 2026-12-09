'use client';

// ============================================================
// DUNIA MATEMATIKA — Bagian "Soal Latihan & Ulangan" di halaman
// materi siswa. Latihan maks 2x (nilai terbaik disimpan);
// ULANGAN (evaluasi per materi) dikerjakan 1x. Sebelum mengerjakan
// siswa mengisi nama & kelas; hasil terkirim ke Panel Guru dengan
// nilai otomatis 0–100 (bobot 100/jumlah soal).
// CATATAN PENILAIAN: siswa LANGSUNG tahu tiap jawabannya BENAR
// (biru) atau SALAH (merah) — tapi jawaban yang benar tidak
// ditunjukkan dan tidak ada pembahasan; nilai + status Tuntas
// (vs KKM kelas) muncul setelah semua soal dikumpulkan.
// ============================================================

import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ClipboardPen, Exam, KeyRound, Play, RefreshCw, Target, Timer } from '@/lib/icons';
import { Button } from '@/components/ui/button';
import { SkeletonLatihanList } from '@/components/ui/Skeleton';
import { CARD_CLS, type Accent } from '@/screens/materi/materi-ui';
import { attemptsMax, fetchLatihanList, getStoredStudent } from '@/lib/latihan';
import { formatNilai, paketTitleInMateri, windowStatus, type LatihanSummary } from '@/lib/content/types';
const ACCENT_BG: Record<Accent, string> = {
  emerald: 'bg-emerald-600',
  amber: 'bg-amber-500',
  teal: 'bg-teal-600',
  rose: 'bg-rose-600',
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

/** Badge kode akses + timer + jadwal pada baris latihan */
function LatihanBadges({ l }: { l: LatihanSummary }) {
  const status = windowStatus(l.openAt, l.closeAt);
  return (
    <>
      {l.requiresCode && (
        <span className="flex items-center gap-0.5 rounded-full bg-slate-800 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-white dark:bg-slate-700">
          <KeyRound className="h-2.5 w-2.5" aria-hidden /> Kode
        </span>
      )}
      {typeof l.timeLimit === 'number' && (
        <span className="flex items-center gap-0.5 rounded-full bg-rose-100 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
          <Timer className="h-2.5 w-2.5" aria-hidden /> {l.timeLimit} mnt
        </span>
      )}
      {status === 'scheduled' && (
        <span className="flex items-center gap-0.5 rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-slate-600 dark:bg-slate-700 dark:text-slate-300">
          {l.openAt ? `Buka ${formatTanggal(l.openAt)}` : 'Terjadwal'}
        </span>
      )}
      {status === 'closed' && (
        <span className="flex items-center gap-0.5 rounded-full bg-rose-600 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-white">
          Ditutup
        </span>
      )}
    </>
  );
}

interface LatihanSectionProps {
  /** target materi, mis. "topic:bulat" atau "custom:abc123" */
  target: string;
  accent?: Accent;
  onStart: (id: string, title: string) => void;
}

export default function LatihanSection({ target, accent = 'emerald', onStart }: LatihanSectionProps) {
  const [list, setList] = useState<LatihanSummary[] | null>(null);
  const [hasStudent, setHasStudent] = useState(false);

  const load = useCallback(async () => {
    setList(null);
    const stored = getStoredStudent();
    setHasStudent(!!stored);
    const data = await fetchLatihanList(target, stored);
    setList(data);
  }, [target]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- pemuatan data sekali setelah mount
    void load();
  }, [load]);

  const listLatihan = list?.filter((l) => l.kind !== 'ulangan') ?? [];
  const listUlangan = list?.filter((l) => l.kind === 'ulangan') ?? [];
  /** KKM kelas dari latihan pertama (semua latihan sekelas) */
  const kkm = list?.find((l) => typeof l.kkm === 'number')?.kkm;

  return (
    <section className={CARD_CLS} aria-labelledby="latihan-section-title">
      <div className="flex items-center gap-2.5">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white ${ACCENT_BG[accent]}`}>
          <ClipboardPen className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <div className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
            Penilaian oleh guru
          </div>
          <h2 id="latihan-section-title" className="text-base font-bold leading-tight text-slate-900 dark:text-slate-100 md:text-lg">
            Soal Latihan &amp; Ulangan
          </h2>
        </div>
        {typeof kkm === 'number' && (
          <span
            className="ml-auto flex shrink-0 items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300"
            title="Nilai minimum agar Tuntas — diatur gurumu"
          >
            <Target className="h-3 w-3" aria-hidden /> KKM {kkm}
          </span>
        )}
      </div>
      <p className="mt-2 text-13 leading-relaxed text-slate-600 dark:text-slate-300">
        Kerjakan <b>Latihan</b> (maks 2x, nilai terbaik disimpan) dan{' '}
        <b>Ulangan</b> evaluasi tiap materi (1x). Sebelum mulai kamu mengisi <strong>nama &amp; kelasmu</strong>;
        tiap jawaban langsung ditandai <b className="text-emerald-700 dark:text-emerald-400">benar</b>
        {' / '}
        <b className="text-rose-600 dark:text-rose-400">salah</b> — tanpa menampilkan jawaban yang benar — dan{' '}
        <b>nilai 0–100 + status Tuntas</b> baru muncul setelah semua soal dikumpulkan, lalu langsung terkirim ke
        gurumu.
      </p>

      {/* v4.9 — kerangka baris latihan (tile · judul+badge · tombol) */}
      {list === null && <SkeletonLatihanList />}

      {list !== null && list.length === 0 && (
        <div className="mt-3 rounded-xl border-2 border-dashed border-slate-300 p-4 text-center dark:border-slate-700">
          <p className="text-13 font-semibold text-slate-500 dark:text-slate-400">
            Belum ada latihan atau ulangan untuk materi ini — gurumu belum menambahkannya.
          </p>
        </div>
      )}

      {/* ---------- latihan biasa (maks 2x) ---------- */}
      {listLatihan.length > 0 && (
        <div className="mt-3 flex flex-col gap-2.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Latihan · maks 2x pengerjaan
          </p>
          {listLatihan.map((l) => {
            const used = l.attemptsUsed ?? 0;
            const habis = hasStudent && used >= attemptsMax(l.kind);
            const tertutup = windowStatus(l.openAt, l.closeAt) !== 'open';
            return (
              <div
                key={l.id}
                className={`flex flex-wrap items-center gap-3 rounded-xl border p-3 ${
                  habis
                    ? 'border-slate-200 bg-inset opacity-80 dark:border-slate-700 dark:bg-slate-800'
                    : 'border-slate-200 bg-inset dark:border-slate-700 dark:bg-slate-800'
                }`}
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-600 text-white">
                  {habis ? (
                    <CheckCircle2 className="h-5 w-5" aria-hidden />
                  ) : (
                    <ClipboardPen className="h-5 w-5" aria-hidden />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{paketTitleInMateri(l.title)}</span>
                    <LatihanBadges l={l} />
                  </p>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {l.count} soal
                    {hasStudent && (
                      <>
                        {' '}·{' '}
                        {habis ? (
                          <span className="font-bold text-emerald-700 dark:text-emerald-400">
                            selesai ({used}/{attemptsMax(l.kind)}x)
                          </span>
                        ) : (
                          <span>
                            {used}/{attemptsMax(l.kind)}x dikerjakan
                            {typeof l.bestAccuracy === 'number' && used > 0 ? ` · nilai terbaik ${formatNilai(l.bestAccuracy)}` : ''}
                          </span>
                        )}
                      </>
                    )}
                  </p>
                </div>
                {habis ? (
                  <span className="flex h-10 items-center rounded-xl bg-emerald-600/10 px-4 text-xs font-semibold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
                    Selesai
                  </span>
                ) : (
                  <Button
                    size="sm"
                    className="h-12 rounded-xl px-4 font-bold md:h-10"
                    disabled={tertutup}
                    onClick={() => {
                      if (tertutup) return;
                      onStart(l.id, l.title);
                    }}
                  >
                    <Play className="h-4 w-4" aria-hidden />
                    <span className="hidden sm:inline">{tertutup ? 'Belum dibuka' : 'Kerjakan'}</span>
                    <span className="sm:hidden">{tertutup ? 'Tertutup' : 'Mulai'}</span>
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ---------- ulangan / evaluasi (1x) ---------- */}
      {listUlangan.length > 0 && (
        <div className="mt-4 flex flex-col gap-2.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-violet-600 dark:text-violet-400">
            <Exam className="h-4 w-4" aria-hidden /> Ulangan · evaluasi 1x pengerjaan
          </p>
          {listUlangan.map((l) => {
            const used = l.attemptsUsed ?? 0;
            const habis = hasStudent && used >= attemptsMax(l.kind);
            const tertutup = windowStatus(l.openAt, l.closeAt) !== 'open';
            return (
              <div
                key={l.id}
                className={`flex flex-wrap items-center gap-3 rounded-xl border-2 p-3 ${
                  habis
                    ? 'border-slate-200 bg-inset opacity-80 dark:border-slate-700 dark:bg-slate-800'
                    : 'border-violet-200 bg-violet-50/60 dark:border-violet-800 dark:bg-violet-950/30'
                }`}
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white">
                  {habis ? <CheckCircle2 className="h-5 w-5" aria-hidden /> : <Exam className="h-5 w-5" aria-hidden />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{paketTitleInMateri(l.title)}</span>
                    <LatihanBadges l={l} />
                  </p>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {l.count} soal · evaluasi materi · 1x pengerjaan
                    {hasStudent && (
                      <>
                        {' '}·{' '}
                        {habis ? (
                          <span className="font-bold text-emerald-700 dark:text-emerald-400">
                            selesai
                            {typeof l.bestAccuracy === 'number' ? ` · nilai ${formatNilai(l.bestAccuracy)}` : ''}
                          </span>
                        ) : (
                          <span>belum dikerjakan</span>
                        )}
                      </>
                    )}
                  </p>
                </div>
                {habis ? (
                  <span className="flex h-10 items-center rounded-xl bg-emerald-600/10 px-4 text-xs font-semibold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
                    Selesai
                  </span>
                ) : (
                  <Button
                    size="sm"
                    className="h-12 rounded-xl bg-violet-600 px-4 font-bold hover:bg-violet-700 disabled:opacity-70 dark:bg-violet-500 dark:hover:bg-violet-400 md:h-10"
                    disabled={tertutup}
                    onClick={() => {
                      if (tertutup) return;
                      onStart(l.id, l.title);
                    }}
                  >
                    <Play className="h-4 w-4" aria-hidden />
                    <span className="hidden sm:inline">{tertutup ? 'Belum dibuka' : 'Kerjakan Ulangan'}</span>
                    <span className="sm:hidden">{tertutup ? 'Tertutup' : 'Mulai'}</span>
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {list !== null && list.length > 0 && !hasStudent && (
        <p className="mt-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
          Status pengerjaan muncul setelah kamu mengisi nama &amp; kelas saat pertama kali mengerjakan.
        </p>
      )}

      <Button variant="ghost" size="sm" className="mt-2 h-11 px-4 text-slate-400 md:h-8 md:px-3" onClick={() => void load()}>
        <RefreshCw className="h-3.5 w-3.5" aria-hidden /> Muat ulang
      </Button>
    </section>
  );
}
