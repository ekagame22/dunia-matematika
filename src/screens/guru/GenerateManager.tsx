'use client';

// ============================================================
// DUNIA MATEMATIKA — Tab "Generate AI" panel guru
// Guru menuliskan judul + permintaan khusus → AI menyusun DRAF materi / soal latihan
// lengkap → draf ditinjau → dibuka di formulir untuk diedit &
// disimpan. (Tambahan selektif per sub-materi / contoh soal ada
// di form Materi saat mengedit.)
// Permintaan berjalan ASINKRON: POST memulai pekerjaan dan balas
// jobId SEGERA, lalu formulir melakukan polling tiap 2,5 detik.
// (Pipeline AI memakan 30–90 detik; polling singkat terhindar
// dari pemutusan sambungan gateway.)
// ============================================================

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ClipboardCheck,
  Exam,
  Loader2,
  Pencil,
  RefreshCw,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from '@/lib/icons';
import { Button } from '@/components/ui/button';
import Pilih from '@/components/ui/Pilih';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import SegmentedTabs, { type SegmentedOption } from '@/components/ui/SegmentedTabs';
import { fetchKelasContent } from '@/lib/kelas';
import { getGuruData } from '@/lib/fb/guru-data';
import { kelasTersimpanGuru } from '@/components/guru/KelasTabs';
import { TARGET_UMUM, type CustomMateriSummary, type KelasId, type LatihanDraft, type MateriDraft } from '@/lib/content/types';
import { getGuruIdToken } from '@/lib/fb/guru';

type Kind = 'materi' | 'latihan' | 'ulangan';

type GenResult =
  | { kind: 'materi'; draft: MateriDraft }
  | { kind: 'latihan'; draft: LatihanDraft }
  | { kind: 'ulangan'; draft: LatihanDraft };

const TOPIC_IDEAS: Record<KelasId, string[]> = {
  7: ['Bilangan Bulat', 'Bilangan Rasional', 'Bentuk Aljabar', 'Rasio', 'Kesebangunan', 'Data dan Diagram'],
  8: ['Bilangan Berpangkat', 'Teorema Pythagoras', 'Persamaan dan Pertidaksamaan Linear Satu Variabel', 'Relasi dan Fungsi', 'Persamaan Garis Lurus', 'Statistika'],
  9: ['Barisan dan Deret Aritmetika', 'Bangun Ruang Sisi Lengkung', 'Statistika: Mean Median Modus', 'Peluang Kejadian'],
};

const COUNT_OPTIONS = [5, 10, 15, 20, 25];

/** v4.18 — tingkat kesulitan paket soal (diteruskan ke AI) */
type Difficulty = 'ringan' | 'seimbang' | 'menantang';
const DIFFICULTY_OPTIONS: SegmentedOption<Difficulty>[] = [
  { value: 'ringan', label: 'Ringan', indicatorClass: 'bg-gradient-to-r from-emerald-600 to-emerald-700', activeTextClass: 'text-white' },
  { value: 'seimbang', label: 'Seimbang', indicatorClass: 'bg-gradient-to-r from-sky-600 to-sky-700', activeTextClass: 'text-white' },
  { value: 'menantang', label: 'Menantang', indicatorClass: 'bg-gradient-to-r from-violet-600 to-violet-700', activeTextClass: 'text-white' },
];
const DIFFICULTY_KET: Record<Difficulty, string> = {
  ringan: 'Mayoritas soal satu langkah + angka sederhana — penguatan dasar untuk siswa yang baru mengenal materi.',
  seimbang: 'Campuran ±40% mudah · ±40% sedang · ±20% menantang — pas untuk latihan umum.',
  menantang: 'Mayoritas dua langkah ke atas: soal cerita, penalaran terbalik & multi-konsep (HOTS).',
};

/** opsi jenis konten — highlight aktif bergradasi lembut per jenis */
const KIND_OPTIONS: SegmentedOption<Kind>[] = [
  { value: 'materi', label: 'Materi', icon: <BookOpen className="h-4.5 w-4.5" aria-hidden />, indicatorClass: 'bg-gradient-to-r from-emerald-600 to-emerald-700', activeTextClass: 'text-white' },
  { value: 'latihan', label: 'Latihan Materi', icon: <ClipboardCheck className="h-4.5 w-4.5" aria-hidden />, indicatorClass: 'bg-gradient-to-r from-emerald-600 to-emerald-700', activeTextClass: 'text-white' },
  { value: 'ulangan', label: 'Ulangan', icon: <Exam className="h-4.5 w-4.5" aria-hidden />, indicatorClass: 'bg-gradient-to-r from-violet-600 to-violet-700', activeTextClass: 'text-white' },
];

/** opsi kelas — gradien aksen kelas */
const KELAS_OPTIONS: SegmentedOption<KelasId>[] = ([7, 8, 9] as KelasId[]).map((k) => ({
  value: k,
  label: `Kelas ${k}`,
}));

const COUNT_OPTIONS_TABS: SegmentedOption<number>[] = COUNT_OPTIONS.map((c) => ({ value: c, label: c }));

const BUSY_STEPS = [
  'Membaca kurikulum…',
  'Menyusun soal & sub-materi…',
  'Menulis pembahasan langkah demi langkah…',
  'Memeriksa ulang semua perhitungan…',
  'Merapikan format…',
];

const POLL_MS = 1200; // responsif: kemajuan server terlihat hampir seketika
const POLL_TIMEOUT_MS = 5 * 60 * 1000; // berhenti setelah 5 menit

export default function GenerateManager({
  onUseMateri,
  onUseLatihan,
}: {
  onUseMateri: (draft: MateriDraft) => void;
  onUseLatihan: (draft: LatihanDraft) => void;
}) {
  const [kind, setKind] = useState<Kind>('materi');
  // mulai dari kelas terakhir dipilih guru (konsisten dengan tab Materi/Latihan/Soal)
  const [kelas, setKelas] = useState<KelasId>(kelasTersimpanGuru);
  const [topic, setTopic] = useState('');
  const [notes, setNotes] = useState('');
  const [count, setCount] = useState(10);
  /** v4.18 — tingkat kesulitan paket soal (latihan/ulangan) */
  const [difficulty, setDifficulty] = useState<Difficulty>('seimbang');
  /** penempatan latihan/ulangan — OPSIONAL:
   *  TARGET_UMUM = mandiri tanpa materi; atau materi guru kelas terpilih */
  const [target, setTarget] = useState(TARGET_UMUM);
  const [guruMateri, setGuruMateri] = useState<CustomMateriSummary[]>([]);
  /** v7.1.0 — ringkasan materi acuan (judul + sub-materi + rumus) untuk
   *  materi tujuan terpilih: membuat soal AI selaras isi materi guru */
  const [materiHint, setMateriHint] = useState<{ id: string; text: string } | null>(null);
  const materiHintCache = useRef<Map<string, string>>(new Map());
  const [busy, setBusy] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [error, setError] = useState('');
  const [result, setResult] = useState<GenResult | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  /** indikator kemajuan generate AI (0–100) — server tahap + simulasi halus */
  const [progress, setProgress] = useState(0);
  /** deskripsi tahap dari server (lebih akurat) — jatuh ke teks berputar bila kosong */
  const [stage, setStage] = useState('');

  // muat daftar materi guru untuk kelas terpilih (opsi penempatan latihan);
  // target 'umum' (tanpa materi) selalu sah — tidak perlu auto-pilih
  useEffect(() => {
    let cancelled = false;
    void fetchKelasContent(kelas).then((c) => {
      if (cancelled) return;
      setGuruMateri(c.materi);
      setTarget((t) => (t === TARGET_UMUM || c.materi.some((m) => `custom:${m.id}` === t) ? t : TARGET_UMUM));
    });
    return () => {
      cancelled = true;
    };
  }, [kelas]);

  // v7.1.0 — bangun MATERI ACUAN saat guru memilih materi tujuan:
  // sub-materi + rumus kunci dikirim ke AI agar soal mencakup seluruh isi
  useEffect(() => {
    const id = target.startsWith('custom:') ? target.slice('custom:'.length) : '';
    if (!id) return; // tanpa materi tujuan → tanpa acuan (dijaga saat pemakaian)
    const cached = materiHintCache.current.get(id);
    if (cached) {
      setMateriHint({ id, text: cached });
      return;
    }
    let cancelled = false;
    void getGuruData().then((r) => {
      if (cancelled || !r.ok || !r.materi) return;
      const m = r.materi.find((x) => x.id === id);
      if (!m) return;
      const bagian = m.sections
        .map((s, i) => `${i + 1}. ${s.judul}`)
        .slice(0, 12)
        .join('\n');
      const rumus = m.sections
        .flatMap((s) => s.rumus ?? [])
        .slice(0, 10)
        .map((x) => `- ${x}`)
        .join('\n');
      const text = `Judul materi: ${m.title}\nSub-materi:\n${bagian}${rumus ? `\nRumus kunci:\n${rumus}` : ''}`.slice(0, 1800);
      materiHintCache.current.set(id, text);
      setMateriHint({ id, text });
    });
    return () => {
      cancelled = true;
    };
  }, [target]);

  // ganti status "sedang mengerjakan apa" + majukan progress halus selama menunggu AI
  useEffect(() => {
    if (!busy) return;
    const id = setInterval(() => {
      setStepIdx((i) => (i + 1) % BUSY_STEPS.length);
      // simulasi kemajuan: mendekati 92% secara asimptotik — persis 100%
      // hanya saat server menyatakan selesai (menghindari "bohong" 100% lalu macet)
      setProgress((p) => Math.min(92, p + Math.max(0.12, (92 - p) * 0.014)));
    }, 420);
    return () => clearInterval(id);
  }, [busy]);

  // bersihkan polling saat unmount
  useEffect(
    () => () => {
      if (pollRef.current) clearInterval(pollRef.current);
    },
    [],
  );

  /** opsi penempatan latihan: tanpa materi (umum) + materi guru kelas terpilih */
  const targetOptions = [
    { value: TARGET_UMUM, label: 'Tanpa Materi', ket: 'tampil di hub kelas' },
    ...guruMateri.map((m) => ({ value: `custom:${m.id}`, label: m.title })),
  ];

  /** pastikan target masih sah untuk kelas terpilih ('umum' selalu sah) */
  const ensureTarget = useCallback(
    (_k: KelasId, current: string): string => {
      if (current === TARGET_UMUM) return current;
      const valid = guruMateri.map((m) => `custom:${m.id}`);
      return valid.includes(current) ? current : TARGET_UMUM;
    },
    [guruMateri],
  );

  const generate = useCallback(async () => {
    const t = topic.trim();
    if (t.length < 3) {
      setError('Tuliskan dulu judulnya (minimal 3 karakter).');
      return;
    }
    setBusy(true);
    setError('');
    setResult(null);
    setStepIdx(0);
    setProgress(4);
    setStage('Memulai — membaca kurikulum…');

    const cleanup = () => {
      if (pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
    };

    try {
      // idToken Firebase segar — route server memverifikasi identitas guru
      const idToken = await getGuruIdToken();
      if (!idToken) {
        setError('Sesi guru berakhir — silakan login ulang.');
        setBusy(false);
        return;
      }
      // 1) mulai pekerjaan (balas cepat — jobId)
      const start = await fetch('/api/guru/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
        body: JSON.stringify({
          kind,
          kelas,
          topic: t,
          notes: notes.trim() || undefined,
          count: kind === 'materi' ? undefined : count,
          difficulty: kind === 'materi' ? undefined : difficulty,
          target: kind === 'materi' ? undefined : target,
          materiHint:
            kind === 'materi' || !target.startsWith('custom:')
              ? undefined
              : materiHint?.id === target.slice('custom:'.length)
                ? materiHint.text || undefined
                : undefined,
        }),
      });
      const startJson = (await start.json()) as { ok: boolean; jobId?: string; error?: string };
      if (!startJson.ok || !startJson.jobId) {
        setError(startJson.error ?? 'Gagal memulai generate. Coba lagi.');
        setBusy(false);
        return;
      }
      const jobId = startJson.jobId;
      const t0 = Date.now();

      // 2) polling status sampai selesai / gagal / kehabisan waktu
      await new Promise<void>((resolve) => {
        const poll = async () => {
          if (Date.now() - t0 > POLL_TIMEOUT_MS) {
            cleanup();
            setError('AI terlalu lama — coba lagi atau persingkat judul dan permintaannya.');
            resolve();
            return;
          }
          try {
            const res = await fetch(`/api/guru/generate?jobId=${encodeURIComponent(jobId)}`, {
              headers: { Authorization: `Bearer ${idToken}` },
            });
            const json = (await res.json()) as {
              ok: boolean;
              status?: string;
              error?: string;
              progress?: number;
              stage?: string;
              materi?: MateriDraft;
              latihan?: LatihanDraft;
            };
            if (json.status === 'running') {
              // kemajuan dari server lebih akurat — pakai nilai tertinggi,
              // jangan mundur karena simulasi klien bisa lebih maju sesaat
              if (typeof json.progress === 'number') {
                const srv = Math.min(99, json.progress);
                setProgress((p) => Math.max(p, srv));
              }
              if (json.stage) setStage(json.stage);
              return; // masih berjalan — cek lagi pada interval berikutnya
            }
            if (json.status === 'done') {
              cleanup();
              setProgress(100);
              if (json.materi) setResult({ kind: 'materi', draft: json.materi });
              else if (json.latihan)
                setResult({ kind: json.latihan.kind === 'ulangan' ? 'ulangan' : 'latihan', draft: json.latihan });
              else setError('Draf tidak terbaca. Coba generate ulang.');
              resolve();
              return;
            }
            if (json.status === 'error' || !json.ok) {
              cleanup();
              setError(json.error ?? 'Gagal membuat draf. Coba lagi.');
              resolve();
              return;
            }
            // masih berjalan — cek lagi pada interval berikutnya
          } catch {
            // jaringan tersendat sesaat → lanjut polling
          }
        };
        pollRef.current = setInterval(() => void poll(), POLL_MS);
        void poll(); // cek langsung sekali
      });
    } catch {
      cleanup();
      setError('Tidak dapat terhubung ke server. Coba lagi.');
    }
    setBusy(false);
  }, [kind, kelas, topic, notes, count, difficulty, target]);

  const resetInput = (patch: { kind?: Kind; kelas?: KelasId; count?: number }) => {
    if (patch.kind) setKind(patch.kind);
    if (patch.count) setCount(patch.count);
    if (patch.kelas) {
      setKelas(patch.kelas);
      setTarget(ensureTarget(patch.kelas, target));
    }
    setError('');
    setResult(null);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* ---------- formulir permintaan ---------- */}
      <section className="rounded-2xl border border-slate-200 bg-surface p-4 md:p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-fuchsia-600 text-white sm:h-11 sm:w-11 sm:rounded-2xl">
            <Wand2 className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-15 font-bold leading-tight text-slate-900 sm:text-lg dark:text-slate-100">Buat dengan AI</h2>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3">
          {/* v4.5 DUA KOLOM: jenis & kelas berdampingan di laptop —
              formulir generate tidak lagi memanjang sempit ke bawah.
              v6.0 — grid-cols-1 (trek minmax(0,1fr)): tanpa ini trek
              implicit "auto" melebar mengikuti lebar minimum label tab
              dan mendorong halaman melebar 32px di ponsel */}
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {/* jenis */}
            <div className="flex min-w-0 flex-col gap-1.5">
              <Label>Saya ingin membuat</Label>
              <SegmentedTabs
                options={KIND_OPTIONS}
                value={kind}
                onChange={(k) => resetInput({ kind: k })}
                ariaLabel="Jenis konten"
                size="lg"
                fill
              />
            </div>

            {/* kelas */}
            <div className="flex min-w-0 flex-col gap-1.5">
              <Label>Untuk Kelas</Label>
              <SegmentedTabs
                options={KELAS_OPTIONS}
                value={kelas}
                onChange={(k) => resetInput({ kelas: k })}
                ariaLabel="Pilih kelas"
                size="lg"
                fill
              />
            </div>
          </div>

          {/* judul */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="gen-topic">Judul</Label>
            <Input
              id="gen-topic"
              value={topic}
              onChange={(e) => {
                setTopic(e.target.value);
                setError('');
              }}
              onKeyDown={(e) => e.key === 'Enter' && !busy && void generate()}
              placeholder="Judul"
              maxLength={120}
              className="h-11 rounded-xl"
            />
            <div className="flex flex-wrap gap-1.5">
              {TOPIC_IDEAS[kelas].map((idea) => (
                <button
                  key={idea}
                  type="button"
                  onClick={() => {
                    setTopic(idea);
                    setError('');
                    setResult(null);
                  }}
                  className="rounded-full border border-slate-200 bg-inset px-2.5 py-1 text-xs font-semibold text-slate-500 transition-colors hover:border-fuchsia-300 hover:text-fuchsia-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:border-fuchsia-600 dark:hover:text-fuchsia-400"
                >
                  {idea}
                </button>
              ))}
            </div>
          </div>

          {/* v4.5 jumlah soal & penempatan berdampingan di laptop;
              v4.18 + pemilih TINGKAT SOAL (AI menyesuaikan sebaran
              kesulitan sesuai pilihan guru) */}
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {/* jumlah soal (latihan & ulangan) */}
            {kind !== 'materi' && (
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label>Jumlah Soal</Label>
                <SegmentedTabs
                  options={COUNT_OPTIONS_TABS}
                  value={count}
                  onChange={(c) => resetInput({ count: c })}
                  ariaLabel="Jumlah soal"
                  size="lg"
                  fill
                />
              </div>
            )}

            {/* tingkat soal (latihan & ulangan) — v4.18 */}
            {kind !== 'materi' && (
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label id="gen-diff-label">Tingkat Soal</Label>
                <SegmentedTabs
                  options={DIFFICULTY_OPTIONS}
                  value={difficulty}
                  onChange={(d) => {
                    setDifficulty(d);
                    setError('');
                  }}
                  ariaLabel="Tingkat kesulitan soal"
                  size="lg"
                  fill
                />
                <p className="text-xs font-semibold leading-relaxed text-slate-400 dark:text-slate-500" aria-live="polite">
                  {DIFFICULTY_KET[difficulty]}
                </p>
              </div>
            )}

          {/* penempatan latihan (latihan & ulangan) — opsional */}
          {(kind === 'latihan' || kind === 'ulangan') && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="gen-target">
                Dipasang di Materi <span className="font-normal text-slate-400">(opsional)</span>
              </Label>
              <Pilih
                id="gen-target"
                value={target}
                onChange={(v) => {
                  setTarget(v);
                  setError('');
                }}
                options={targetOptions}
                panelWidth={360}
                ariaLabel="Dipasang di materi"
              />
              <p className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                {kind === 'ulangan'
                  ? 'Ulangan muncul di menu Ulangan hub kelas (dan halaman materi bila dipilih) — dikerjakan siswa 1x.'
                  : 'Latihan muncul di bagian Latihan hub kelas (dan halaman materi bila dipilih) — siswa mengisi nama & kelas, hasilnya masuk ke Nilai Siswa.'}
              </p>
            </div>
          )}
          </div>{/* /grid jumlah soal + penempatan */}

          {/* materi / permintaan khusus */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="gen-notes">Materi khusus atau permintaan khusus</Label>
            <Textarea
              id="gen-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Tulis materi yang diinginkan atau permintaan khusus"
              rows={2}
              className="min-h-16"
              maxLength={400}
            />
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
              {error}
            </p>
          )}

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              size="lg"
              className="h-12 flex-1 rounded-xl text-base font-bold"
              onClick={() => void generate()}
              disabled={busy}
            >
              {busy ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Menyusun draf…
                </>
              ) : (
                <>
                  <Sparkles className="h-5 w-5" aria-hidden /> Generate{' '}
                  {kind === 'materi' ? 'Materi' : kind === 'ulangan' ? 'Ulangan' : 'Latihan'}
                </>
              )}
            </Button>
            {/* batal & bersihkan — reset seluruh form + buang hasil */}
            <Button
              variant="outline"
              size="lg"
              className="h-12 rounded-xl text-base font-bold text-rose-600 dark:text-rose-400"
              disabled={busy}
              onClick={() => {
                setKind('materi');
                setTopic('');
                setNotes('');
                setCount(10);
                setDifficulty('seimbang');
                setTarget(TARGET_UMUM);
                setError('');
                setResult(null);
              }}
              title="Kosongkan form & buang hasil generate"
            >
              <X className="h-5 w-5" aria-hidden /> Batal &amp; Bersihkan
            </Button>
          </div>
          {busy && (
            <div className="rounded-2xl border border-fuchsia-200 bg-fuchsia-50/70 p-3 dark:border-fuchsia-800 dark:bg-fuchsia-950/30" role="status" aria-live="polite">
              {/* bilah kemajuan + persentase — guru tahu prosesnya berjalan */}
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-fuchsia-700 dark:text-fuchsia-300">
                  {stage || BUSY_STEPS[stepIdx]}
                </p>
                <p className="shrink-0 text-sm font-semibold tabular-nums text-fuchsia-700 dark:text-fuchsia-300">
                  {Math.round(progress)}%
                </p>
              </div>
              <div className="mt-2 h-3 overflow-hidden rounded-full bg-white/80 dark:bg-slate-900" aria-hidden>
                <div
                  className="h-full rounded-full bg-gradient-to-r from-fuchsia-500 to-violet-500 transition-[width] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]"
                  style={{ width: `${Math.max(4, Math.min(100, progress))}%` }}
                />
              </div>
              <p className="mt-1.5 text-xs font-semibold text-fuchsia-600/80 dark:text-fuchsia-400/80">
                {BUSY_STEPS[stepIdx]} — bisa memakan waktu hingga 1–2 menit, jangan tutup tab ini.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* ---------- pratinjau hasil ---------- */}
      {result && result.kind === 'materi' && (
        <MateriPreview draft={result.draft} onUse={onUseMateri} onRegenerate={() => void generate()} onDiscard={() => setResult(null)} busy={busy} />
      )}
      {result && (result.kind === 'latihan' || result.kind === 'ulangan') && (
        <LatihanPreview draft={result.draft} onUse={onUseLatihan} onRegenerate={() => void generate()} onDiscard={() => setResult(null)} busy={busy} />
      )}
    </div>
  );
}

// ============================================================
// Pratinjau draf materi
// ============================================================

function MateriPreview({
  draft,
  onUse,
  onRegenerate,
  onDiscard,
  busy,
}: {
  draft: MateriDraft;
  onUse: (d: MateriDraft) => void;
  onRegenerate: () => void;
  onDiscard: () => void;
  busy: boolean;
}) {
  const totalContoh = draft.sections.reduce((n, s) => n + s.contoh.length, 0);
  const totalRumus = draft.sections.reduce((n, s) => n + (s.rumus?.length ?? 0), 0);
  const sample =
    draft.sections.flatMap((s) => s.contoh.map((c) => ({ sec: s.judul, c })))[0] ?? null;
  const rumusSample = draft.sections.flatMap((s) => (s.rumus ?? []).map((r) => ({ sec: s.judul, r })))[0] ?? null;

  return (
    <section className="rounded-2xl border-2 border-fuchsia-200 bg-surface p-4 md:p-5 dark:border-fuchsia-900 dark:bg-slate-900">
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-fuchsia-600 text-white">
          <Sparkles className="h-4.5 w-4.5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-bold text-slate-900 dark:text-slate-100">{draft.title}</h3>
          <p className="text-xs font-semibold text-fuchsia-600 dark:text-fuchsia-400">
            Draf AI · Kelas {draft.kelas} · {draft.sections.length} sub-materi · {totalRumus} rumus · {totalContoh} contoh soal dengan pembahasan
          </p>
        </div>
      </div>

      <p className="mt-2 text-xs leading-relaxed font-semibold text-slate-500 dark:text-slate-400">
        Belum tersimpan — periksa draf di bawah, lalu buka di formulir untuk mengedit sebelum disimpan.
      </p>

      <ul className="mt-3 flex flex-col gap-1.5">
        {draft.sections.map((s, i) => (
          <li key={i} className="flex items-center gap-2 rounded-xl bg-inset px-3 py-2 dark:bg-slate-800">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-xs font-semibold text-slate-600 dark:bg-slate-700 dark:text-slate-300">
              {i + 1}
            </span>
            <span className="min-w-0 flex-1 truncate text-13 font-semibold text-slate-700 dark:text-slate-200">{s.judul}</span>
            {(s.rumus?.length ?? 0) > 0 && (
              <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                {s.rumus!.length} rumus
              </span>
            )}
            <span className="shrink-0 text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
              {s.contoh.length} contoh
            </span>
          </li>
        ))}
      </ul>

      {rumusSample && (
        <div className="mt-3 rounded-xl border border-dashed border-emerald-300 p-3 dark:border-emerald-800">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            Contoh tampilan rumus
          </p>
          <p className="mt-1 text-center text-base font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {rumusSample.r.split(' — ')[0]}
          </p>
          {rumusSample.r.includes(' — ') && (
            <p className="mt-0.5 text-center text-xs text-slate-500 dark:text-slate-400">
              {rumusSample.r.split(' — ').slice(1).join(' — ')}
            </p>
          )}
        </div>
      )}

      {sample && (
        <div className="mt-3 rounded-xl border border-dashed border-fuchsia-300 p-3 dark:border-fuchsia-800">
          <p className="text-xs font-semibold uppercase tracking-wider text-fuchsia-600 dark:text-fuchsia-400">
            Contoh tampilan contoh soal
          </p>
          <p className="mt-1 text-13 font-semibold text-slate-800 dark:text-slate-100">{sample.c.soal}</p>
          {sample.c.caraBaca && (
            <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Cara baca: {sample.c.caraBaca}
            </p>
          )}
          <ol className="mt-1.5 flex flex-col gap-1">
            {sample.c.langkah.slice(0, 3).map((l, j) => (
              <li key={j} className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                <span className="font-bold text-slate-400 dark:text-slate-500">{j + 1}.</span> {l}
              </li>
            ))}
          </ol>
          <p className="mt-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            Jawaban: {sample.c.jawaban}
          </p>
        </div>
      )}

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Button className="h-12 flex-1 rounded-xl font-bold" onClick={() => onUse(draft)}>
          <Pencil className="h-5 w-5" aria-hidden /> Buka &amp; Edit di Formulir Materi
        </Button>
        <Button variant="outline" className="h-12 rounded-xl font-bold" onClick={onRegenerate} disabled={busy}>
          <RefreshCw className="h-4.5 w-4.5" aria-hidden /> Generate Ulang
        </Button>
        <Button variant="ghost" className="h-12 rounded-xl font-bold text-rose-600 dark:text-rose-400" onClick={onDiscard}>
          <Trash2 className="h-4.5 w-4.5" aria-hidden /> Buang
        </Button>
      </div>
    </section>
  );
}

// ============================================================
// Pratinjau draf latihan materi
// ============================================================

function LatihanPreview({
  draft,
  onUse,
  onRegenerate,
  onDiscard,
  busy,
}: {
  draft: LatihanDraft;
  onUse: (d: LatihanDraft) => void;
  onRegenerate: () => void;
  onDiscard: () => void;
  busy: boolean;
}) {
  const shown = draft.items.slice(0, 6);
  const rest = draft.items.length - shown.length;
  const isUlangan = draft.kind === 'ulangan';

  return (
    <section className={`rounded-2xl border-2 bg-surface p-4 md:p-5 dark:bg-slate-900 ${
      isUlangan ? 'border-violet-200 dark:border-violet-800' : 'border-emerald-200 dark:border-emerald-900'
    }`}>
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white ${
            isUlangan ? 'bg-violet-600' : 'bg-emerald-600'
          }`}
        >
          {isUlangan ? <Exam className="h-4.5 w-4.5" aria-hidden /> : <ClipboardCheck className="h-4.5 w-4.5" aria-hidden />}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-bold text-slate-900 dark:text-slate-100">{draft.title}</h3>
          <p className={`text-xs font-semibold ${isUlangan ? 'text-violet-600 dark:text-violet-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
            Draf AI · Kelas {draft.kelas} · {draft.items.length} soal {isUlangan ? 'ulangan' : 'latihan'} ·{' '}
            {isUlangan ? 'evaluasi 1x pengerjaan' : 'latihan 2x pengerjaan'}
          </p>
        </div>
      </div>

      <p className="mt-2 text-xs leading-relaxed font-semibold text-slate-500 dark:text-slate-400">
        Belum tersimpan — periksa tiap soal (jawaban benar ditandai), lalu buka di formulir untuk
        mengedit. Siswa akan mengisi nama &amp; kelas sebelum mengerjakannya.
      </p>

      <ul className="mt-3 flex flex-col gap-1.5">
        {shown.map((it, i) => (
          <li key={i} className="rounded-xl bg-inset px-3 py-2 dark:bg-slate-800">
            <p className="text-13 font-semibold leading-snug text-slate-700 dark:text-slate-200">
              {i + 1}. {it.prompt}
            </p>
            <p className="mt-0.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Jawaban benar:{' '}
              <span className="font-bold text-emerald-700 dark:text-emerald-400">{it.options[it.answerIndex]}</span>
            </p>
          </li>
        ))}
        {rest > 0 && (
          <li className="px-3 text-xs font-semibold text-slate-400 dark:text-slate-500">+ {rest} soal lagi…</li>
        )}
      </ul>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Button className="h-12 flex-1 rounded-xl font-bold" onClick={() => onUse(draft)}>
          <Pencil className="h-5 w-5" aria-hidden /> Buka &amp; Edit di Formulir Latihan
        </Button>
        <Button variant="outline" className="h-12 rounded-xl font-bold" onClick={onRegenerate} disabled={busy}>
          <RefreshCw className="h-4.5 w-4.5" aria-hidden /> Generate Ulang
        </Button>
        <Button variant="ghost" className="h-12 rounded-xl font-bold text-rose-600 dark:text-rose-400" onClick={onDiscard}>
          <Trash2 className="h-4.5 w-4.5" aria-hidden /> Buang
        </Button>
      </div>
    </section>
  );
}
