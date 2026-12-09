#!/usr/bin/env python3
"""NilaiManager: kartu rekap siswa dengan predikat + status bimbingan,
AttemptRow bernomor percobaan, baris penguasaan ber-preview soal."""
import io

P = 'src/screens/guru/NilaiManager.tsx'
src = io.open(P, encoding='utf-8').read()

def rep(old, new):
    global src
    assert old in src, f'TIDAK KETEMU: {old[:70]!r}'
    src = src.replace(old, new, 1)

# ---- 1. Kartu rekap siswa: border bimbingan + chip status ----
rep('''          const distinctLatihan = new Set(s.attempts.map((x) => x.latihan.id)).size;
          return (
            <section
              key={s.key}
              aria-labelledby={`siswa-${s.key}`}
              className="rounded-2xl border border-slate-200 bg-surface p-4 shadow-sm md:p-5 dark:border-slate-800 dark:bg-slate-900"
            >''',
'''          const distinctLatihan = new Set(s.attempts.map((x) => x.latihan.id)).size;
          const bimbingan = avg < 60;
          const predikat = predikatOf(avg);
          return (
            <section
              key={s.key}
              aria-labelledby={`siswa-${s.key}`}
              className={`rounded-2xl border bg-surface p-4 shadow-sm md:p-5 dark:bg-slate-900 ${
                bimbingan
                  ? 'border-rose-200 dark:border-rose-800'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >''')

# ---- 2. Chip kelas + status perlu bimbingan ----
rep('''                    <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[9px] font-black uppercase tracking-wide text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                      {s.kelas}
                    </span>
                  </span>
                  <span className="mt-0.5 block truncate text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                    {distinctLatihan} latihan berbeda · {s.attempts.length}x pengerjaan · terakhir {lastStr}
                  </span>
                </span>
                <span className={`shrink-0 text-sm font-black tabular-nums ${toneOf(avg)}`} title="Rata-rata akurasi">
                  {avg}%
                </span>''',
'''                    <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[9px] font-black uppercase tracking-wide text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                      {s.kelas}
                    </span>
                    {bimbingan && (
                      <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[9px] font-black uppercase tracking-wide text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                        Perlu Bimbingan
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 block truncate text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                    {distinctLatihan} latihan berbeda · {s.attempts.length}x pengerjaan · terakhir {lastStr}
                  </span>
                  <span className="mt-1 flex flex-wrap items-center gap-1.5">
                    <span className="rounded-lg bg-page px-1.5 py-0.5 text-[10px] font-black text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      Rata-rata {avg}% · Terbaik {best}%
                    </span>
                    <span className={`rounded-lg px-1.5 py-0.5 text-[10px] font-black text-white ${predikat.chip}`}>
                      Predikat {predikat.label} — {predikat.keterangan}
                    </span>
                  </span>
                </span>
                <PredikatBadge acc={avg} size="md" />''')

# ---- 3. Hapus chip lama Rata-rata/Terbaik di dalam detail + nomor percobaan ----
rep('''              {expanded && (
                <div id={`siswa-detail-${s.key}`} className="mt-3 flex flex-col gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    <span className="rounded-lg bg-page px-2 py-1 text-[11px] font-black text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                      Rata-rata: {avg}%
                    </span>
                    <span className="rounded-lg bg-page px-2 py-1 text-[11px] font-black text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                      Terbaik: {best}%
                    </span>
                  </div>
                  {s.attempts
                    .slice()
                    .reverse()
                    .map(({ attempt, latihan }) => (
                      <AttemptRow
                        key={attempt.id}
                        attempt={attempt}
                        latihanTitle={''',
'''              {expanded && (
                <div id={`siswa-detail-${s.key}`} className="mt-3 flex flex-col gap-2">
                  {s.attempts
                    .slice()
                    .reverse()
                    .map(({ attempt, latihan }, idx) => (
                      <AttemptRow
                        key={attempt.id}
                        attempt={attempt}
                        attemptNumber={s.attempts.length - idx}
                        latihanTitle={''')

# ---- 4. Signature AttemptRow: tambah attemptNumber ----
rep('''function AttemptRow({
  attempt,
  latihanTitle,
  expanded,
  prompts,
  onToggle,
  onDelete,
  busy,
}: {
  attempt: LatihanAttemptView;
  latihanTitle: string;
  expanded: boolean;
  prompts: string[];
  onToggle: () => void;
  onDelete: () => void;
  busy: boolean;
}) {''',
'''function AttemptRow({
  attempt,
  attemptNumber,
  latihanTitle,
  expanded,
  prompts,
  onToggle,
  onDelete,
  busy,
}: {
  attempt: LatihanAttemptView;
  /** percobaan ke berapa (kronologis) untuk latihan siswa ini */
  attemptNumber: number;
  latihanTitle: string;
  expanded: boolean;
  prompts: string[];
  onToggle: () => void;
  onDelete: () => void;
  busy: boolean;
}) {''')

# ---- 5. Isi AttemptRow: label percobaan + predikat ----
rep('''      <button type="button" className="flex w-full items-center gap-2.5 text-left" onClick={onToggle} aria-expanded={expanded}>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-black text-slate-700 dark:text-slate-200">{latihanTitle}</span>
          <span className="mt-0.5 block text-[11px] font-semibold text-slate-400 dark:text-slate-500">
            {attempt.correct}/{attempt.total} benar · skor {attempt.score} · {dateStr}
          </span>
        </span>
        <span className={`shrink-0 text-sm font-black tabular-nums ${toneOf(acc)}`}>{acc}%</span>''',
'''      <button type="button" className="flex w-full items-center gap-2.5 text-left" onClick={onToggle} aria-expanded={expanded}>
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[10px] font-black ${
            attemptNumber >= 2
              ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
              : 'bg-page text-slate-500 dark:bg-slate-800 dark:text-slate-400'
          }`}
          title={attemptNumber >= 2 ? 'Percobaan ke-2 (terakhir)' : 'Percobaan pertama'}
          aria-label={`Percobaan ke-${attemptNumber}`}
        >
          #{attemptNumber}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-black text-slate-700 dark:text-slate-200">{latihanTitle}</span>
          <span className="mt-0.5 block text-[11px] font-semibold text-slate-400 dark:text-slate-500">
            {attempt.correct}/{attempt.total} benar · skor {attempt.score} · {dateStr}
          </span>
        </span>
        <span className={`shrink-0 text-sm font-black tabular-nums ${toneOf(acc)}`}>{acc}%</span>
        <PredikatBadge acc={acc} />''')

# ---- 6. AttemptCard (tampilan per latihan): predikat ----
rep('''        <span className={`shrink-0 text-sm font-black tabular-nums ${toneOf(acc)}`}>{acc}%</span>
        {expanded ? (
          <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
        )}
      </button>

      {expanded && (
        <div className="mt-2.5 flex flex-col gap-2">
          <div className="flex flex-wrap gap-1.5">
            <span className="rounded-lg bg-surface px-2 py-1 text-[11px] font-black text-slate-700 shadow-sm dark:bg-slate-900 dark:text-slate-200">
              Skor: {attempt.score}
            </span>''',
'''        <span className={`shrink-0 text-sm font-black tabular-nums ${toneOf(acc)}`}>{acc}%</span>
        <PredikatBadge acc={acc} />
        {expanded ? (
          <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
        )}
      </button>

      {expanded && (
        <div className="mt-2.5 flex flex-col gap-2">
          <div className="flex flex-wrap gap-1.5">
            <span className="rounded-lg bg-surface px-2 py-1 text-[11px] font-black text-slate-700 shadow-sm dark:bg-slate-900 dark:text-slate-200">
              Predikat: {predikatOf(acc).label} ({predikatOf(acc).keterangan})
            </span>
            <span className="rounded-lg bg-surface px-2 py-1 text-[11px] font-black text-slate-700 shadow-sm dark:bg-slate-900 dark:text-slate-200">
              Skor: {attempt.score}
            </span>''')

# ---- 7. Baris penguasaan soal: preview pertanyaan via title ----
rep('''                        {perSoal.map((ps, i) => (
                          <div key={i} className="flex items-center gap-2">
                            <span className="w-12 shrink-0 text-[11px] font-black tabular-nums text-slate-500 dark:text-slate-400">
                              Soal {i + 1}
                            </span>''',
'''                        {perSoal.map((ps, i) => (
                          <div key={i} className="flex items-center gap-2" title={l.prompts[i] ?? undefined}>
                            <span className="w-12 shrink-0 text-[11px] font-black tabular-nums text-slate-500 dark:text-slate-400">
                              Soal {i + 1}
                            </span>''')

io.open(P, 'w', encoding='utf-8').write(src)
print('OK — 7 pengeditan diterapkan')
