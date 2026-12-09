'use client';

// ============================================================
// DUNIA MATEMATIKA — Manajer soal latihan & ulangan (tab "Latihan")
// Setiap latihan dipasang pada satu materi buatan guru dan punya:
//  • KODE AKSES 4 karakter — siswa memasukkannya sebelum
//    mengerjakan (kelas terbuka umum, gerbang per latihan)
//  • TIMER pengerjaan (menit, opsional) — terkirim otomatis saat
//    waktu habis (ala Google Form)
//  • JADWAL buka/tutup (opsional — mis. hanya 1 hari)
// Soal bisa ditulis manual atau dari draf hasil Generate AI.
// ============================================================

import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpenCheck,
  CalendarBlank,
  ClipboardPen,
  Code,
  Copy,
  Download,
  Exam,
  Eye,
  Info,
  EyeOff,
  KeyRound,
  Loader2,
  Pencil,
  Pin,
  Plus,
  RefreshCw,
  Save,
  Share2,
  Target,
  Timer,
  Trash2,
  X,
  ArrowsClockwise,
  ArrowDown,
  ArrowUp,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  ListNumbers,
} from '@/lib/icons';
import { Button } from '@/components/ui/button';
import { BrandLoader } from '@/components/ui/BrandLoader';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import ImageUpload from '@/components/ui/ImageUpload';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import PratinjauPdf from '@/components/ui/PratinjauPdf';
import KelasTabs, { useGuruKelas } from '@/components/guru/KelasTabs';
import ShareLatihan, { type ShareLatihanInfo } from '@/components/guru/ShareLatihan';
import { salinTeks } from '@/lib/clipboard';
import Pilih from '@/components/ui/Pilih';
import SegmentedTabs, { type SegmentedOption } from '@/components/ui/SegmentedTabs';
import { KELAS_ACCENT } from '@/screens/Kelas';
import type { QuizItem } from '@/lib/content/types';
import {
  deleteLatihan,
  getGuruData,
  patchLatihan,
  saveLatihan,
  updateLatihan,
} from '@/lib/fb/guru-data';
import {
  ACCESS_CODE_LENGTH,
  attemptsMax,
  generateAccessCode,
  IMAGE_MAX_CHARS,
  normalizeAccessCode,
  windowStatus,
  paketTitleInMateri,
  TARGET_UMUM,
  type CustomMateri,
  type KelasId,
  type Latihan,
  type LatihanDraft,
  type LatihanKind,
} from '@/lib/content/types';
import { toast } from '@/lib/toast';
// v4: pipeline ekspor soal (generator Excel/PDF) dimuat MELENYAP
// saat tombol ekspor ditekan — chunk daftar latihan lebih ringan.

// ---------- bentuk form ----------

interface ItemForm {
  prompt: string;
  context: string;
  /** true bila textarea KALIMAT CERITA dibuka (v3.4: soal cerita
   *  tidak langsung tampil — muncul lewat tombol "Tambah kalimat
   *  cerita"; hanya state UI, tidak ikut tersimpan) */
  ceritaOpen: boolean;
  /** true = prompt ditulis sebagai HTML kaya (tersanitasi saat render siswa) */
  promptHtml: boolean;
  /** gambar pendukung soal (data URL) */
  image: string;
  /** gambar per OPSI A–D (data URL, '' = opsi teks biasa) — v3.4 */
  optionImages: string[];
  options: string[]; // tepat 4
  answerIndex: number;
  steps: string; // satu langkah per baris
}

interface LatihanForm {
  id: string | null;
  kelas: KelasId;
  title: string;
  target: string;
  published: boolean;
  /** jenis latihan: latihan biasa (2x) atau ulangan/evaluasi (1x) */
  kind: LatihanKind;
  /** kode akses 4 karakter — kosong = bebas dikerjakan tanpa kode */
  accessCode: string;
  /** timer dalam menit (string agar input kosong mudah) */
  timeLimit: string;
  /** jadwal buka (nilai datetime-local) */
  openAt: string;
  /** jadwal tutup (nilai datetime-local) */
  closeAt: string;
  /** petunjuk & peraturan khusus dari guru — tampil di layar
   *  briefing sebelum siswa mulai (baris per poin) */
  briefing: string;
  items: ItemForm[];
}

/** opsi segmented tab — jenis latihan (latihan / ulangan) */
const KIND_TAB_OPTIONS: SegmentedOption<LatihanKind>[] = [
  { value: 'latihan', label: 'Latihan', title: 'Latihan biasa — maks 2x pengerjaan' },
  { value: 'ulangan', label: 'Ulangan', icon: <Exam className="h-4.5 w-4.5" aria-hidden />, title: 'Evaluasi materi — 1x pengerjaan', indicatorClass: 'bg-gradient-to-r from-violet-600 to-violet-700', activeTextClass: 'text-white' },
];

/** opsi segmented tab — kelas (highlight memakai gradien aksen kelas) */
const KELAS_TAB_OPTIONS: SegmentedOption<KelasId>[] = ([7, 8, 9] as KelasId[]).map((k) => ({
  value: k,
  label: `Kelas ${k}`,
  indicatorClass: KELAS_ACCENT[k].grad,
  activeTextClass: KELAS_ACCENT[k].onGrad,
}));

/** huruf opsi A–D — konsisten dengan tampilan siswa */
const OPSI_HURUF = ['A', 'B', 'C', 'D'];

/** Tukar posisi dua soal dalam daftar (atur urutan pengerjaan) */
function tukarSoal(items: ItemForm[], a: number, b: number): ItemForm[] {
  if (a < 0 || b < 0 || a >= items.length || b >= items.length) return items;
  const next = [...items];
  [next[a], next[b]] = [next[b], next[a]];
  return next;
}

/** Teks Petunjuk & Peraturan BAWAAN yang dilihat siswa di layar
 *  briefing (sebelum menekan tombol mulai). Guru bisa mengeditnya
 *  — teks hasil edit MENGGANTI teks bawaan (peringatan tetap). */
const DEFAULT_BRIEFING_LINES: string[] = [
  'Kerjakan dengan tenang dan fokus — baca setiap soal sampai selesai.',
  'Pilihanmu langsung berubah BIRU (benar) atau MERAH (salah) — jawaban benar tidak ditunjukkan.',
  'Pindah soal kapan saja lewat daftar nomor di atas soal; jawaban yang sudah terkunci tidak bisa diubah.',
  'Nilai dihitung otomatis (0–100) dan langsung terkirim ke gurumu setelah kamu menekan "Kirim".',
  'Tuliskan nama & kelas dengan benar — hasil pengerjaan dilihat gurumu.',
  'Jawaban yang sudah dikunci tidak bisa diganti — pikirkan dulu sebelum memilih.',
];
const DEFAULT_BRIEFING_TEXT = DEFAULT_BRIEFING_LINES.join('\n');

function emptyItem(): ItemForm {
  return { prompt: '', context: '', ceritaOpen: false, promptHtml: false, image: '', optionImages: ['', '', '', ''], options: ['', '', '', ''], answerIndex: 0, steps: '' };
}

function emptyForm(kelas: KelasId, target: string, kind: LatihanKind = 'latihan'): LatihanForm {
  return {
    id: null,
    kelas,
    title: '',
    target,
    published: true,
    kind,
    accessCode: generateAccessCode(), // kode awal acak — guru bisa regenerasi/mengosongkan
    timeLimit: '',
    openAt: '',
    closeAt: '',
    briefing: '',
    items: [emptyItem()],
  };
}

/** ISO string ↔ nilai input datetime-local (zona waktu perangkat) */
function isoToLocalInput(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function localInputToIso(v: string): string | null {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** Format tanggal & jam Indonesia: "12 Jun 2026 · 08.00" */
function formatTanggal(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const tgl = `${d.getDate()} ${bulan[d.getMonth()]} ${d.getFullYear()}`;
  const jam = `${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`;
  return `${tgl} · ${jam}`;
}

/** soal dari Bank/Generate (QuizItem) ke bentuk ItemForm untuk diedit */
function fromQuizItem(it: QuizItem): ItemForm {
  return {
    prompt: it.prompt,
    context: it.context ?? '',
    ceritaOpen: Boolean(it.context),
    promptHtml: it.promptHtml === true,
    image: it.image ?? '',
    optionImages: OPSI_HURUF.map((_, i) => it.optionImages?.[i] ?? ''),
    options: [...it.options],
    answerIndex: it.answerIndex,
    steps: (it.steps ?? []).join('\n'),
  };
}

function toForm(l: Latihan | (LatihanDraft & { id?: '' })): LatihanForm {
  return {
    id: l.id || null,
    kelas: l.kelas,
    title: l.title,
    target: l.target,
    published: l.published,
    kind: l.kind,
    accessCode: l.accessCode ?? '',
    timeLimit: typeof l.timeLimit === 'number' && l.timeLimit > 0 ? String(l.timeLimit) : '',
    openAt: isoToLocalInput(l.openAt),
    closeAt: isoToLocalInput(l.closeAt),
    briefing: l.briefing ?? '',
    items: l.items.map((it) => ({
      prompt: it.prompt,
      context: it.context ?? '',
      ceritaOpen: Boolean(it.context),
      promptHtml: it.promptHtml === true,
      image: it.image ?? '',
      optionImages: OPSI_HURUF.map((_, i) => it.optionImages?.[i] ?? ''),
      options: [...it.options],
      answerIndex: it.answerIndex,
      steps: (it.steps ?? []).join('\n'),
    })),
  };
}

function toPayload(f: LatihanForm): Record<string, unknown> {
  const code = normalizeAccessCode(f.accessCode);
  return {
    id: f.id ?? undefined,
    kelas: f.kelas,
    title: f.title.trim(),
    target: f.target,
    published: f.published,
    kind: f.kind,
    accessCode: code.length === ACCESS_CODE_LENGTH ? code : '',
    timeLimit: f.timeLimit.trim() ? Number(f.timeLimit.trim()) : null,
    openAt: localInputToIso(f.openAt),
    closeAt: localInputToIso(f.closeAt),
    briefing: f.briefing.trim() || '',
    items: f.items
      .filter((it) => it.prompt.trim())
      .map((it) => {
        /** kumpulkan gambar opsi yang terisi (sejajar index opsi) */
        const gambarOpsi = it.optionImages.map((g) => g || '');
        const adaGambarOpsi = gambarOpsi.some((g) => g.length > 0);
        return {
          prompt: it.prompt.trim(),
          context: it.context.trim() || undefined,
          promptHtml: it.promptHtml ? true : undefined,
          image: it.image || undefined,
          /** hanya disimpan bila ada minimal satu opsi bergambar */
          optionImages: adaGambarOpsi ? gambarOpsi : undefined,
          options: it.options.map((o) => o.trim()),
          answerIndex: it.answerIndex,
          steps: it.steps
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean),
        };
      }),
  };
}

function validateForm(f: LatihanForm): string {
  const jenis = f.kind === 'ulangan' ? 'Ulangan' : 'Latihan';
  if (!f.title.trim()) return `Judul ${jenis.toLowerCase()} wajib diisi.`;
  if (!f.target) return 'Pilih dulu penempatan latihannya (materi atau tanpa materi).';
  const code = normalizeAccessCode(f.accessCode);
  if (code.length > 0 && code.length !== ACCESS_CODE_LENGTH) {
    return `Kode akses harus tepat ${ACCESS_CODE_LENGTH} karakter (huruf/angka) — atau kosongkan agar latihan bebas dikerjakan.`;
  }
  const tl = f.timeLimit.trim();
  if (tl) {
    const n = Number(tl);
    if (!/^\d+$/.test(tl) || !Number.isFinite(n) || n < 1 || n > 300) {
      return 'Timer harus berupa menit antara 1–300 (atau kosongkan untuk tanpa timer).';
    }
  }
  const openIso = localInputToIso(f.openAt);
  const closeIso = localInputToIso(f.closeAt);
  if (openIso && closeIso && new Date(closeIso) <= new Date(openIso)) {
    return 'Waktu tutup harus SETELAH waktu buka.';
  }
  const filled = f.items.filter((it) => it.prompt.trim());
  if (filled.length === 0) return 'Minimal 1 soal dengan pertanyaan terisi.';
  let no = 0;
  for (const it of f.items) {
    if (!it.prompt.trim()) continue;
    no++;
    if (it.options.some((o) => !o.trim())) {
      return `Soal ${no}: keempat opsi jawaban wajib diisi semua.`;
    }
    if (new Set(it.options.map((o) => o.trim())).size !== 4) {
      return `Soal ${no}: ada opsi jawaban yang sama — buat semuanya berbeda.`;
    }
  }
  return '';
}

/** salin teks ke clipboard dengan fallback — kini util bersama lib/clipboard.ts */

// ============================================================

export default function LatihanManager({
  draft,
  onDraftConsumed,
  onPreviewLatihan,
}: {
  /** draf hasil Generate AI — langsung dibuka di formulir untuk diedit guru */
  draft?: LatihanDraft | null;
  onDraftConsumed?: () => void;
  /** buka pratinjau soal mode guru (tanpa kode akses) */
  onPreviewLatihan?: (id: string, title: string) => void;
}) {
  const [list, setList] = useState<Latihan[] | null>(null);
  const [materi, setMateri] = useState<CustomMateri[]>([]);
  const [form, setForm] = useState<LatihanForm | null>(null);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  /** v4.18 — item yang akan dihapus (id + judul): dialog menyebut
   *  judulnya & toast mengonfirmasi setelah terhapus */
  const [confirmItem, setConfirmItem] = useState<{ id: string; title: string } | null>(null);
  /** latihan yang sedang DIBAGIKAN (dialog pesan siap salin + tautan) */
  const [shareInfo, setShareInfo] = useState<ShareLatihanInfo | null>(null);
  /** latihan yang akan DIEKSPOR (dialog pilih isi + format) */
  const [eksporLatihan, setEksporLatihan] = useState<Latihan | null>(null);
  /** isi berkas ekspor soal: dengan kunci jawaban atau hanya soal (v3.11) */
  const [eksporKunci, setEksporKunci] = useState(true);
  const [eksporDone, setEksporDone] = useState<string | null>(null);
  /** v4.1: byte PDF lembar soal untuk dialog pratinjau (unduh/cetak dari dialog) */
  const [pratinjauSoal, setPratinjauSoal] = useState<{ bytes: Uint8Array; nama: string } | null>(null);
  /** kode yang barusan tersalin (umpan balik tombol salin) */
  const [copiedId, setCopiedId] = useState<string | null>(null);
  // kelas aktif — soal DIPISAH per kelas agar tidak tercampur;
  // pilihan tersimpan di localStorage (konsisten antar-tab panel guru)
  const [kelasAktif, setKelasAktif] = useGuruKelas();

  // draf AI / bank baru → buka formulir terisi penuh
  useEffect(() => {
    if (!draft) return;
    const f = toForm({ ...draft, id: '' });
    // draf dari Bank/AI tanpa kode → buat kode acak supaya tiap latihan
    // siap punya kode akses (guru bisa mengosongkan bila tak mau)
    if (!f.accessCode) f.accessCode = generateAccessCode();
    // target lama/tidak sah (mis. 'custom:' tanpa id) → latihan mandiri
    if (!f.target || f.target === 'custom:') f.target = TARGET_UMUM;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- memuat draf eksternal (Bank/AI) ke form saat draf baru diterima
    setForm(f);
    setMsg({
      text: draft.items.length > 0 && !draft.target
        ? 'Soal dimuat — atur kode akses/timer bila perlu, lalu simpan.'
        : 'Draf dimuat — periksa tiap soal, lalu simpan.',
      ok: true,
    });
  }, [draft]);

  const load = useCallback(async () => {
    setList(null);
    try {
      const json = await getGuruData();
      setList(json.ok && json.latihan ? json.latihan : []);
      setMateri(json.materi ?? []);
    } catch {
      setList([]);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- pemuatan daftar latihan sekali setelah mount (setState awal menandai "memuat")
    void load();
  }, [load]);

  const save = async () => {
    if (!form || busy) return;
    const err = validateForm(form);
    if (err) {
      setMsg({ text: err, ok: false });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      const payload = toPayload(form);
      const { id, ...draft } = payload as { id?: string } & (LatihanDraft & { accessCode?: string });
      const json = id ? await updateLatihan(id, draft) : await saveLatihan(draft);
      if (json.ok) {
        const jenis = form.kind === 'ulangan' ? 'Ulangan' : 'Latihan';
        const kode = normalizeAccessCode(form.accessCode);
        // v4.18: konfirmasi tersimpan via TOAST (form langsung tertutup)
        toast(
          `${jenis} “${form.title.trim()}” tersimpan — maks ${attemptsMax(form.kind)}x pengerjaan, nilai otomatis 0–100 masuk ke Nilai Siswa.` +
            (kode.length === ACCESS_CODE_LENGTH ? ` Kode akses untuk siswa: ${kode}.` : ''),
        );
        setForm(null);
        onDraftConsumed?.();
        await load();
      } else {
        setMsg({ text: json.error ?? 'Gagal menyimpan latihan.', ok: false });
      }
    } catch {
      setMsg({ text: 'Tidak dapat terhubung ke server.', ok: false });
    }
    setBusy(false);
  };

  const remove = async (id: string, title: string) => {
    setConfirmItem(null);
    setBusy(true);
    try {
      const json = await deleteLatihan(id);
      if (json.ok) {
        await load();
        toast(`Latihan “${title}” telah dihapus (beserta hasil siswanya).`);
      } else {
        toast(json.error ?? 'Gagal menghapus latihan.', 'error');
      }
    } catch {
      toast('Gagal menghapus latihan.', 'error');
    }
    setBusy(false);
  };

  /** Tampilkan / sembunyikan satu latihan (latihan maupun ulangan) dari siswa */
  const togglePublished = async (id: string, published: boolean, title: string) => {
    setBusy(true);
    try {
      const json = await patchLatihan(id, { published });
      if (json.ok) {
        setList((prev) => (prev ? prev.map((l) => (l.id === id ? { ...l, published } : l)) : prev));
        toast(
          published
            ? `“${title}” ditampilkan kembali — siswa bisa mengerjakannya.`
            : `“${title}” disembunyikan — siswa tidak melihat latihan ini.`,
        );
      } else {
        toast('Gagal mengubah tampilan latihan.', 'error');
      }
    } catch {
      toast('Tidak dapat terhubung ke server.', 'error');
    }
    setBusy(false);
  };

  /** Ganti kode akses satu latihan dari daftar (tombol regenerasi) */
  const regenerateCode = async (id: string) => {
    setBusy(true);
    try {
      const json = await patchLatihan(id, { regenerateCode: true });
      if (json.ok && json.accessCode) {
        setList((prev) => (prev ? prev.map((l) => (l.id === id ? { ...l, accessCode: json.accessCode ?? '' } : l)) : prev));
        toast(`Kode akses baru: ${json.accessCode} — bagikan ke siswamu.`);
      } else {
        toast('Gagal mengganti kode akses.', 'error');
      }
    } catch {
      toast('Tidak dapat terhubung ke server.', 'error');
    }
    setBusy(false);
  };

  const salinKode = async (id: string, code: string) => {
    const ok = await salinTeks(code);
    if (ok) {
      setCopiedId(id);
      setTimeout(() => setCopiedId((c) => (c === id ? null : c)), 1600);
    }
  };

  // ---------- kelompok latihan menurut materi tujuannya ----------
  // (dihitung sebelum early-return form agar hook selalu terpanggil)
  const latihanGroups = useMemo(() => {
    if (!list) return [];
    const materiOrder = materi.map((m) => `custom:${m.id}`);
    const map = new Map<string, { kelas: KelasId; target: string; label: string; items: Latihan[] }>();
    for (const l of list) {
      // hanya kelas yang sedang dipilih — soal terpisah per kelas
      if (l.kelas !== kelasAktif) continue;
      const key = `${l.kelas}|${l.target}`;
      let g = map.get(key);
      if (!g) {
        g = { kelas: l.kelas, target: l.target, label: targetLabel(l.target, materi), items: [] };
        map.set(key, g);
      }
      g.items.push(l);
    }
    return [...map.values()].sort((a, b) => {
      // latihan tanpa materi (umum) selalu di urutan teratas
      const rank = (t: string) => {
        if (t === TARGET_UMUM) return -1;
        const i = materiOrder.indexOf(t);
        return i >= 0 ? i : 999;
      };
      return rank(a.target) - rank(b.target);
    });
  }, [list, materi, kelasAktif]);

  if (form) {
    return (
      <LatihanFormView
        form={form}
        // adaptor: state induk bisa null (tampilan daftar), tapi view
        // hanya hidup saat form ada — pemanggilan selalu aman di sini.
        setForm={(aksi) => setForm(aksi as React.SetStateAction<LatihanForm | null>)}
        materi={materi}
        busy={busy}
        msg={msg}
        setMsg={setMsg}
        onSave={() => void save()}
        onCancel={() => {
          setForm(null);
          setMsg(null);
          onDraftConsumed?.();
        }}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* v4.8 KEPALA KANON — pola sama dengan seluruh tab panel guru;
          tidak lagi membungkus seluruh halaman dalam satu kartu raksasa */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 basis-80 items-center gap-2.5 sm:gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-600 text-white sm:h-11 sm:w-11 sm:rounded-2xl">
            <ClipboardPen className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden />
          </span>
          <div className="min-w-0">
            <h2 className="text-15 font-bold leading-tight text-slate-900 sm:text-lg dark:text-slate-100">Latihan &amp; Ulangan</h2>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => void load()} aria-label="Muat ulang daftar">
            <RefreshCw className="h-4 w-4" aria-hidden />
          </Button>
          <Button
            size="sm"
            className="border-2 border-violet-400 bg-violet-50 font-bold text-violet-700 hover:bg-violet-100 dark:border-violet-600 dark:bg-violet-950/50 dark:text-violet-300 dark:hover:bg-violet-900/50"
            onClick={() => {
              setMsg(null);
              setForm(emptyForm(kelasAktif, topikAwal(kelasAktif, materi), 'ulangan'));
            }}
            title="Susun ulangan (evaluasi per materi) secara manual"
          >
            <Exam className="h-4 w-4" aria-hidden /> <span className="hidden sm:inline">Ulangan Baru</span>
            <span className="sm:hidden">Ulangan</span>
          </Button>
          <Button
            size="sm"
            className="font-bold"
            onClick={() => {
              setMsg(null);
              setForm(emptyForm(kelasAktif, topikAwal(kelasAktif, materi)));
            }}
          >
            <Plus className="h-4 w-4" aria-hidden /> <span className="hidden sm:inline">Latihan Baru</span>
            <span className="sm:hidden">Latihan</span>
          </Button>
        </div>
      </div>

      {/* pemilih kelas + ringkasan jumlah — satu kartu filter ringkas */}
      <section className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-surface p-3.5 dark:border-slate-800 dark:bg-slate-900">
        <KelasTabs kelas={kelasAktif} onChange={setKelasAktif} label="Pilih kelas daftar soal" />
        {list && latihanGroups.length > 0 && (
          <p className="text-xs font-semibold text-slate-400 dark:text-slate-500">
            {latihanGroups.reduce((n, g) => n + g.items.length, 0)} kegiatan ·{' '}
            {latihanGroups.reduce((n, g) => n + g.items.reduce((s, l) => s + l.items.length, 0), 0)} soal
          </p>
        )}
      </section>

        {/* v4.18 — pesan aksi kini via TOAST; pesan inline hanya di formulir */}

        {!list && <BrandLoader size="sm" label="Memuat…" />}

        {list && latihanGroups.length === 0 && (
          <div className="rounded-2xl border-2 border-dashed border-slate-300 p-8 text-center dark:border-slate-700">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300" aria-hidden>
              <ClipboardPen className="h-6 w-6" />
            </span>
            <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">Belum ada latihan/ulangan Kelas {kelasAktif}</p>
            <p className="mx-auto mt-1 max-w-sm text-13 font-medium leading-relaxed text-slate-400 dark:text-slate-500">
              Buat lewat tombol “Latihan Baru”, susun ulangan, atau generate drafnya di tab Generate AI.
            </p>
          </div>
        )}

        {list && latihanGroups.length > 0 && (
          <div className="flex flex-col gap-3">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
              <span className={`inline-block h-2 w-2 rounded-full ${KELAS_ACCENT[kelasAktif].softBg}`} aria-hidden />
              Kelas {kelasAktif} · {latihanGroups.reduce((n, g) => n + g.items.length, 0)} latihan
            </p>
            {latihanGroups.map((group) => (
              <div key={`${group.kelas}|${group.target}`} className="rounded-2xl border border-slate-200 bg-surface p-3 dark:border-slate-700 dark:bg-slate-900">
                {/* kepala kelompok: materi tujuan / latihan mandiri */}
                <div className="flex items-center gap-2.5 px-1.5 pb-2 pt-1">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white ${
                      group.target === TARGET_UMUM ? 'bg-gradient-to-br from-emerald-500 to-emerald-600' : 'bg-gradient-to-br from-fuchsia-500 to-fuchsia-600'
                    }`}
                    aria-hidden
                  >
                    {group.target === TARGET_UMUM ? <ClipboardPen className="h-4.5 w-4.5" /> : <Pin className="h-4.5 w-4.5" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-13 font-semibold text-slate-800 dark:text-slate-100">{group.label}</p>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                      {group.items.length} latihan
                    </p>
                  </div>
                </div>
                {/* v5.0 KARTU LATIHAN — bersih & jelas (selaras kartu
                    Materi): JUDUL tanpa baris deskripsi di bawahnya
                    (jumlah soal pindah ke chip meta atas; jadwal
                    lengkap ada di tooltip chip status). Status
                    tampil/sembunyi dibedakan WARNA: TAMPIL = rel
                    emerald/violet per jenis · SEMBUNYI = kartu abu-abu
                    (rel, nomor & judul kelabu) — sekali lirik langsung
                    ketahuan mana yang belum dirilis ke siswa. */}
                <div className="grid grid-cols-1 gap-2 md:grid-cols-2 2xl:grid-cols-3">
                  {group.items.map((l, i) => {
                    const kode = l.accessCode && l.accessCode.length === ACCESS_CODE_LENGTH ? l.accessCode : '';
                    const status = windowStatus(l.openAt, l.closeAt);
                    const isUlangan = l.kind === 'ulangan';
                    return (
                      <div
                        key={l.id}
                        className={`hover-lift group relative flex flex-col overflow-hidden rounded-2xl border transition-colors dark:border-slate-700 ${
                          l.published
                            ? 'border-slate-200 bg-surface dark:bg-slate-900'
                            : 'border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800/50'
                        }`}
                      >
                        {/* rel aksen kiri — warna per jenis saat TAMPIL,
                            kelabu saat SEMBUNYI */}
                        <span
                          className={`absolute inset-y-0 left-0 w-1 ${
                            !l.published
                              ? 'bg-slate-300 dark:bg-slate-600'
                              : isUlangan
                                ? 'bg-gradient-to-b from-violet-400 to-violet-600'
                                : 'bg-gradient-to-b from-emerald-400 to-emerald-600'
                          }`}
                          aria-hidden
                        />
                        <div className="flex flex-1 items-start gap-3 py-3.5 pr-3.5 pl-5">
                          {/* nomor urut besar */}
                          <span
                            className={`mt-0.5 shrink-0 text-2xl leading-none font-extrabold tabular-nums transition-colors ${
                              !l.published
                                ? 'text-slate-300 dark:text-slate-400'
                                : `text-slate-200 dark:text-slate-400 ${
                                    isUlangan
                                      ? 'group-hover:text-violet-300 dark:group-hover:text-violet-500/50'
                                      : 'group-hover:text-emerald-300 dark:group-hover:text-emerald-500/50'
                                  }`
                            }`}
                            aria-hidden
                          >
                            {String(i + 1).padStart(2, '0')}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`rounded-full px-2 py-0.5 text-xs font-semibold uppercase tracking-wide ${
                                  !l.published
                                    ? 'bg-slate-200 text-slate-500 dark:bg-slate-700 dark:text-slate-400'
                                    : isUlangan
                                      ? 'bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300'
                                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                                }`}
                              >
                                {isUlangan ? 'Ulangan · 1x' : 'Latihan · 2x'}
                              </span>
                              {/* v5.0 — jumlah soal jadi chip meta (dulu
                                  baris deskripsi kecil di bawah judul) */}
                              <span className="flex items-center gap-0.5 rounded-full bg-sky-100 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                                <ListNumbers className="h-2.5 w-2.5" aria-hidden /> {l.items.length} soal
                              </span>
                              {typeof l.timeLimit === 'number' && (
                                <span className="flex items-center gap-0.5 rounded-full bg-rose-100 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                                  <Timer className="h-2.5 w-2.5" aria-hidden /> {l.timeLimit} mnt
                                </span>
                              )}
                              {status !== 'open' && (
                                <span
                                  title={`Jadwal: buka ${l.openAt ? formatTanggal(l.openAt) : '—'} · tutup ${l.closeAt ? formatTanggal(l.closeAt) : '—'}`}
                                  className={`flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold uppercase tracking-wide ${
                                    status === 'closed'
                                      ? 'bg-rose-600 text-white'
                                      : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                                  }`}>
                                  <CalendarBlank className="h-2.5 w-2.5" aria-hidden />
                                  {status === 'closed' ? 'Ditutup' : 'Terjadwal'}
                                </span>
                              )}
                            </div>
                            <p
                              className={`mt-1 truncate text-15 font-bold leading-snug ${
                                l.published ? 'text-slate-800 dark:text-slate-100' : 'text-slate-400 dark:text-slate-500'
                              }`}
                            >
                              {paketTitleInMateri(l.title, group.label)}
                            </p>
                          </div>
                        </div>

                        {/* kode akses: menonjol + salin + regenerasi */}
                        <div className="px-3.5 pl-5">
                        {kode ? (
                          <div className="flex items-center gap-1.5 self-start rounded-xl border-2 border-slate-700 bg-slate-900 px-2.5 py-1.5 dark:border-slate-600 dark:bg-slate-800">
                            <KeyRound className="h-4 w-4 text-amber-400" aria-hidden />
                            <span className="font-mono text-base font-bold tracking-[0.2em] text-white">{kode}</span>
                            <button
                              type="button"
                              onClick={() => void salinKode(l.id, kode)}
                              aria-label={`Salin kode akses ${kode}`}
                              title="Salin kode"
                              className="ml-1 flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800 hover:text-white dark:hover:bg-slate-700"
                            >
                              {copiedId === l.id ? <BookOpenCheck className="h-4 w-4 text-emerald-400" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
                            </button>
                            <button
                              type="button"
                              onClick={() => void regenerateCode(l.id)}
                              disabled={busy}
                              aria-label="Ganti kode akses dengan kode acak baru"
                              title="Ganti kode baru"
                              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800 hover:text-white disabled:opacity-50 dark:hover:bg-slate-700"
                            >
                              <ArrowsClockwise className="h-4 w-4" aria-hidden />
                            </button>
                          </div>
                        ) : (
                          <span className="self-start rounded-xl bg-slate-100 px-2.5 py-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400 dark:bg-slate-800 dark:text-slate-500">
                            Tanpa kode
                          </span>
                        )}
                        </div>

                        {/* aksi — tombol ghost ringan di baris bawah */}
                        <div className="mt-2.5 flex flex-wrap items-center justify-end gap-0.5 border-t border-slate-100 px-2.5 py-1.5 dark:border-slate-800">
                          {/* BAGIKAN: pesan siap salin + tautan otomatis */}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-10 w-10 rounded-xl text-sky-700 hover:bg-sky-50 dark:text-sky-400 dark:hover:bg-sky-950/60 md:h-9 md:w-9"
                            onClick={() =>
                              setShareInfo({
                                id: l.id,
                                title: l.title,
                                kelas: l.kelas,
                                kind: l.kind,
                                count: l.items.length,
                                accessCode: kode,
                                timeLimit: typeof l.timeLimit === 'number' ? l.timeLimit : null,
                                openAt: l.openAt ?? null,
                                closeAt: l.closeAt ?? null,
                              })
                            }
                            aria-label={`Bagikan ${l.title} ke siswa`}
                            title="Bagikan ke siswa — pesan siap salin + tautan latihan"
                          >
                            <Share2 className="h-4 w-4" aria-hidden />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-10 w-10 rounded-xl text-sky-700 hover:bg-sky-50 dark:text-sky-400 dark:hover:bg-sky-950/60 md:h-9 md:w-9"
                            onClick={() => {
                              setEksporDone(null);
                              setEksporLatihan(l);
                            }}
                            aria-label={`Ekspor soal ${l.title}`}
                            title="Ekspor soal + kunci ke Excel / PDF (siap cetak)"
                          >
                            <Download className="h-4 w-4" aria-hidden />
                          </Button>
                          {onPreviewLatihan && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-10 w-10 rounded-xl text-violet-600 hover:bg-violet-50 dark:text-violet-400 dark:hover:bg-violet-950/60 md:h-9 md:w-9"
                              onClick={() => onPreviewLatihan(l.id, l.title)}
                              aria-label={`Pratinjau soal ${l.title}`}
                              title="Pratinjau soal mode guru (kunci jawaban terlihat)"
                            >
                              <Exam className="h-4 w-4" aria-hidden />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            className={`h-10 w-10 rounded-xl md:h-9 md:w-9 ${
                              l.published
                                ? 'text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/60'
                                : 'text-slate-400 hover:bg-slate-100 dark:text-slate-500 dark:hover:bg-slate-700'
                            }`}
                            disabled={busy}
                            onClick={() => void togglePublished(l.id, !l.published, l.title)}
                            aria-label={l.published ? `Sembunyikan ${l.title}` : `Tampilkan ${l.title}`}
                            title={l.published ? 'Tampil ke siswa — klik untuk menyembunyikan' : 'Disembunyikan — klik untuk menampilkan'}
                          >
                            {l.published ? <Eye className="h-4 w-4" aria-hidden /> : <EyeOff className="h-4 w-4" aria-hidden />}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-10 w-10 rounded-xl text-slate-500 hover:text-slate-900 md:h-9 md:w-9 dark:text-slate-400 dark:hover:text-white"
                            onClick={() => setForm(toForm(l))}
                            aria-label={`Ubah latihan ${l.title}`}
                          >
                            <Pencil className="h-4 w-4" aria-hidden />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-10 w-10 rounded-xl text-rose-700 hover:bg-rose-50 hover:text-rose-600 md:h-9 md:w-9 dark:text-rose-400 dark:hover:bg-rose-950/60"
                            onClick={() => setConfirmItem({ id: l.id, title: l.title })}
                            aria-label={`Hapus latihan ${l.title}`}
                          >
                            <Trash2 className="h-4 w-4" aria-hidden />
                          </Button>
                        </div>
                      </div>
                    );
                  })}

                  {/* v4.8 KARTU TAMBAH — sel terakhir tiap kelompok:
                      latihan baru dengan penempatan kelompok ini */}
                  <button
                    type="button"
                    onClick={() => {
                      setMsg(null);
                      setForm(emptyForm(group.kelas, group.target));
                    }}
                    className="group flex min-h-28 flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-slate-300 p-4 text-center transition-colors hover:border-emerald-400 hover:bg-emerald-50/50 dark:border-slate-600 dark:hover:border-emerald-500 dark:hover:bg-emerald-950/20"
                    aria-label={`Buat latihan baru ${group.target === TARGET_UMUM ? 'mandiri di hub kelas' : `di ${group.label}`}`}
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition-colors group-hover:bg-emerald-100 group-hover:text-emerald-600 dark:bg-slate-800 dark:group-hover:bg-emerald-950/60 dark:group-hover:text-emerald-300">
                      <Plus className="h-5 w-5" aria-hidden />
                    </span>
                    <span className="text-13 font-semibold text-slate-500 group-hover:text-emerald-600 dark:text-slate-400 dark:group-hover:text-emerald-300">Buat Latihan</span>
                    <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                      {group.target === TARGET_UMUM ? 'mandiri — tampil di hub kelas' : 'terpasang di materi ini'}
                    </span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

      {/* dialog ekspor soal — pilih isi (dengan/hanya kunci) + format */}
      <Dialog open={eksporLatihan !== null} onOpenChange={(o) => !o && setEksporLatihan(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Ekspor Soal</DialogTitle>
            <DialogDescription>
              {eksporLatihan ? `${eksporLatihan.title} — ${eksporLatihan.items.length} soal` : ''}. Pilih isi berkas
              lalu format unduhannya.
            </DialogDescription>
          </DialogHeader>
          {eksporDone && (
            <p className="rounded-xl bg-emerald-50 px-3.5 py-2.5 text-13 font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
              {eksporDone}
            </p>
          )}
          {/* isi berkas: dengan kunci / hanya soal (v3.11) */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">Isi</span>
            <div className="flex-1">
              <SegmentedTabs
                value={eksporKunci ? 'kunci' : 'soal'}
                onChange={(v) => setEksporKunci(v === 'kunci')}
                ariaLabel="Isi berkas ekspor soal"
                size="sm"
                fill
                options={[
                  { value: 'kunci', label: 'Soal + Kunci' },
                  { value: 'soal', label: 'Hanya Soal' },
                ]}
              />
            </div>
          </div>
          <DialogFooter className="flex-row gap-2">
            <Button
              variant="outline"
              className="flex-1 rounded-xl font-bold"
              onClick={() => {
                if (!eksporLatihan) return;
                void (async () => {
                  try {
                    const { eksporSoalXlsx } = await import('@/lib/analisa/ekspor');
                    eksporSoalXlsx(eksporLatihan, eksporKunci);
                    setEksporDone('Berkas Excel berhasil diunduh.');
                  } catch {
                    setEksporDone('Gagal membuat berkas Excel.');
                  }
                })();
              }}
            >
              <Download className="h-4 w-4" aria-hidden /> Excel (.xlsx)
            </Button>
            <Button
              className="flex-1 rounded-xl font-bold"
              onClick={() => {
                if (!eksporLatihan) return;
                void (async () => {
                  try {
                    // v4.1: PDF lembar soal dibuka sebagai PRATINJAU
                    // (dialog besar) — unduh/cetak dari dalam dialog;
                    // sel soal kini berbalut multi-baris (utuh di cetak)
                    const [{ buatSoalPdfDoc }, { buildPdf }] = await Promise.all([
                      import('@/lib/analisa/ekspor'),
                      import('@/lib/export/pdf'),
                    ]);
                    const doc = buatSoalPdfDoc(eksporLatihan, eksporKunci);
                    setEksporDone(null);
                    setPratinjauSoal({ bytes: buildPdf(doc), nama: doc.namaFile });
                  } catch {
                    setEksporDone('Gagal membuat berkas PDF.');
                  }
                })();
              }}
            >
              <Download className="h-4 w-4" aria-hidden /> PDF
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* dialog konfirmasi hapus — menyebut judul latihannya (v4.18) */}
      <Dialog open={confirmItem !== null} onOpenChange={(o) => !o && setConfirmItem(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Hapus latihan ini?</DialogTitle>
            <DialogDescription>
              {confirmItem && (
                <>
                  Latihan <b>“{confirmItem.title}”</b> beserta seluruh hasil pengerjaan siswa akan dihapus dan tidak
                  bisa dikembalikan.
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setConfirmItem(null)}>
              Batal
            </Button>
            <Button variant="destructive" onClick={() => confirmItem && void remove(confirmItem.id, confirmItem.title)}>
              <Trash2 className="h-4 w-4" aria-hidden /> Hapus
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* dialog bagikan: pesan berformat siap salin + kode + tautan */}
      <ShareLatihan open={shareInfo !== null} onClose={() => setShareInfo(null)} info={shareInfo} />

      {/* v4.1: dialog pratinjau PDF lembar soal — unduh/cetak dari sini */}
      <PratinjauPdf
        open={pratinjauSoal !== null}
        onClose={() => setPratinjauSoal(null)}
        bytes={pratinjauSoal?.bytes ?? null}
        namaFile={pratinjauSoal?.nama ?? 'Soal'}
        judul={pratinjauSoal ? 'Pratinjau Lembar Soal' : 'Pratinjau'}
        deskripsi={pratinjauSoal?.nama ?? undefined}
      />
    </div>
  );
}

/** Target default form baru: latihan mandiri tanpa materi (umum) —
 *  guru memasangnya ke materi hanya bila mau. */
function topikAwal(_kelas: KelasId, _materi: CustomMateri[]): string {
  return TARGET_UMUM;
}

/** Label penempatan latihan untuk tampilan daftar */
function targetLabel(target: string, materi: CustomMateri[]): string {
  if (target === TARGET_UMUM) return 'Tanpa Materi';
  const id = target.slice(7);
  return materi.find((m) => m.id === id)?.title ?? 'Materi';
}


// ============================================================
// ItemEditor (v4) — kartu editor SATU soal, di-memo.
// Menget di soal nomor 17 tidak lagi merender ulang 24 kartu soal
// lain: patcher state fungsional tidak membuat ulang objek soal lain,
// dan semua callback beridentitas stabil (useCallback) sehingga memo
// benar-benar memotong render.
// ============================================================
interface ItemEditorProps {
  it: ItemForm;
  i: number;
  /** total baris soal saat ini */
  total: number;
  gambarBusy: boolean;
  gambarErr: string;
  onPatch: (i: number, patch: Partial<ItemForm>) => void;
  onPatchOption: (i: number, oi: number, value: string) => void;
  onPatchOpsiGambar: (i: number, oi: number, dataUrl: string) => void;
  onBukaGambar: (i: number, oi: number) => void;
  onMove: (i: number, arah: -1 | 1) => void;
  onDuplicate: (i: number) => void;
  onHapus: (i: number) => void;
}

const ItemEditor = memo(function ItemEditor({
  it,
  i,
  total,
  gambarBusy,
  gambarErr,
  onPatch,
  onPatchOption,
  onPatchOpsiGambar,
  onBukaGambar,
  onMove,
  onDuplicate,
  onHapus,
}: ItemEditorProps) {
return (
      <section className="rounded-2xl border border-slate-200 bg-surface p-4 md:p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Soal {i + 1}
              {it.prompt.trim() ? null : <span className="ml-1.5 rounded-md bg-slate-100 px-1.5 py-0.5 text-xs font-semibold uppercase text-slate-400 dark:bg-slate-800 dark:text-slate-500">belum diisi</span>}
            </h3>
            <div className="flex flex-wrap items-center gap-1.5">
              {/* atur posisi soal — tukar dengan soal di atas/bawahnya */}
              <Button
                variant="outline"
                size="sm"
                className="h-8"
                disabled={i === 0}
                onClick={() => onMove(i, -1)}
                aria-label={`Pindahkan soal ${i + 1} ke atas (jadi soal ${i})`}
                title="Pindah ke atas"
              >
                <ArrowUp className="h-3.5 w-3.5" aria-hidden />
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-8"
                disabled={i === total - 1}
                onClick={() => onMove(i, 1)}
                aria-label={`Pindahkan soal ${i + 1} ke bawah (jadi soal ${i + 2})`}
                title="Pindah ke bawah"
              >
                <ArrowDown className="h-3.5 w-3.5" aria-hidden />
              </Button>
              {/* salin soal — duplikat lengkap (cerita, opsi, gambar, kunci) */}
              <Button
                variant="outline"
                size="sm"
                className="h-8"
                disabled={total >= 25}
                onClick={() => onDuplicate(i)}
                aria-label={`Salin soal ${i + 1} (jadi soal ${i + 2})`}
                title="Salin soal ini"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden />
              </Button>
              {total > 1 && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-rose-600 dark:text-rose-400"
                  onClick={() => onHapus(i)}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden /> Hapus
                </Button>
              )}
            </div>
          </div>

          <div className="mt-3 flex flex-col gap-3">
            {/* ============ KALIMAT CERITA (v3.4) ============
                Tidak langsung tampil saat menambah soal — muncul lewat
                tombol "Tambah kalimat cerita". Begitu terisi teks, field
                tetap terbuka; bisa dilepas bila kosong. */}
            {it.ceritaOpen || it.context.trim() ? (
              <div className="flex flex-col gap-1.5 rounded-xl border border-dashed border-violet-300 bg-violet-50/40 p-2.5 dark:border-violet-700 dark:bg-violet-950/20">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label htmlFor={`lat-${i}-context`} className="text-violet-700 dark:text-violet-300">
                    <BookOpen className="mr-1 inline h-3.5 w-3.5" aria-hidden /> Kalimat Cerita <span className="font-semibold text-slate-400">(opsional)</span>
                  </Label>
                  {it.context.trim() === '' && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs font-semibold text-slate-400"
                      onClick={() => onPatch(i, { ceritaOpen: false })}
                    >
                      <X className="h-3.5 w-3.5" aria-hidden /> Lepas
                    </Button>
                  )}
                </div>
                <Textarea
                  id={`lat-${i}-context`}
                  value={it.context}
                  onChange={(e) => onPatch(i, { context: e.target.value })}
                  placeholder="Kalimat cerita (boleh panjang, baris baru tetap terjaga)"
                  rows={3}
                  className="min-h-[72px] rounded-xl leading-relaxed"
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onPatch(i, { ceritaOpen: true })}
                className="flex items-center gap-2 self-start rounded-xl border-2 border-dashed border-violet-300 px-3 py-2 text-xs font-semibold text-violet-600 transition-colors hover:border-violet-400 hover:bg-violet-50/60 dark:border-violet-700 dark:text-violet-300 dark:hover:border-violet-600 dark:hover:bg-violet-950/30"
                aria-label={`Tambah kalimat cerita pada soal ${i + 1}`}
              >
                <Plus className="h-4 w-4" aria-hidden /> Tambah kalimat cerita
              </button>
            )}

            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label htmlFor={`lat-${i}-prompt`}>{it.promptHtml ? 'Soal (HTML)' : 'Soal'}</Label>
                <button
                  type="button"
                  role="switch"
                  aria-checked={it.promptHtml}
                  onClick={() => onPatch(i, { promptHtml: !it.promptHtml })}
                  className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
                    it.promptHtml
                      ? 'bg-violet-600 text-white'
                      : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700'
                  }`}
                  title="Mode HTML: tempel soal kaya (pecahan, tabel, gambar) — akan tersanitasi otomatis"
                >
                  <Code className="h-3.5 w-3.5" aria-hidden />
                  {it.promptHtml ? 'Mode HTML aktif' : 'Mode HTML'}
                </button>
              </div>
              {it.promptHtml ? (
                <Textarea
                  id={`lat-${i}-prompt`}
                  value={it.prompt}
                  onChange={(e) => onPatch(i, { prompt: e.target.value })}
                  placeholder="Soal dalam format HTML"
                  rows={4}
                  className="min-h-24 font-mono text-13"
                />
              ) : (
                <Textarea
                  id={`lat-${i}-prompt`}
                  value={it.prompt}
                  onChange={(e) => onPatch(i, { prompt: e.target.value })}
                  placeholder="Soal — boleh panjang; soal cerita panjang otomatis tampil rata kiri ukuran nyaman"
                  rows={2}
                  className="min-h-[64px] rounded-xl font-semibold leading-relaxed"
                />
              )}
              {it.promptHtml && (
                <p className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                  Boleh tempel HTML dari AI lain (tag aman saja yang dirender — otomatis disaring).
                </p>
              )}
            </div>

            {/* gambar pendukung soal (opsional) — diagram/foto soal untuk siswa */}
            <ImageUpload
              label={`Gambar Soal ${i + 1} (opsional)`}
              value={it.image || undefined}
              onChange={(v) => onPatch(i, { image: v ?? '' })}
            />

            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label>4 Opsi Jawaban (A–D) — pilih kunci yang benar</Label>
                <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                  klik <ImageIcon className="inline h-3 w-3" aria-hidden /> untuk opsi bergambar
                </span>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {it.options.map((o, oi) => (
                  <div
                    key={oi}
                    className={`rounded-xl border-2 p-1.5 transition-colors ${
                      it.answerIndex === oi
                        ? 'border-emerald-500 bg-emerald-50 dark:border-emerald-600 dark:bg-emerald-950/40'
                        : 'border-slate-200 bg-inset hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800'
                    }`}
                  >
                    <label className="flex cursor-pointer items-start gap-2">
                      <input
                        type="radio"
                        name={`lat-answer-${i}`}
                        checked={it.answerIndex === oi}
                        onChange={() => onPatch(i, { answerIndex: oi })}
                        className="ml-1 mt-2 h-4 w-4 accent-emerald-600"
                        aria-label={`Opsi ${OPSI_HURUF[oi]} adalah jawaban benar`}
                      />
                      <span className={`mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-semibold ${
                        it.answerIndex === oi
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-200 text-slate-500 dark:bg-slate-700 dark:text-slate-300'
                      }`} aria-hidden>
                        {OPSI_HURUF[oi]}
                      </span>
                      <Textarea
                        value={o}
                        onChange={(e) => onPatchOption(i, oi, e.target.value)}
                        placeholder={`Opsi ${OPSI_HURUF[oi]} — jawaban panjang otomatis 1 kolom`}
                        rows={2}
                        className="min-h-[56px] rounded-lg font-bold leading-snug"
                        aria-label={`Teks opsi jawaban ${OPSI_HURUF[oi]} soal ${i + 1}`}
                      />
                    </label>
                    {/* gambar opsi (v3.4) — unggah gambar pada pilihan jawaban
                        (mis. bangun datar / grafik); opsional per opsi */}
                    {it.optionImages[oi] ? (
                      <div className="relative mt-1 overflow-hidden rounded-lg border border-slate-200 bg-surface dark:border-slate-700 dark:bg-slate-900">
                        <img src={it.optionImages[oi]} alt={`Gambar opsi ${OPSI_HURUF[oi]}`} className="mx-auto max-h-24 w-auto object-contain p-1" />
                        <button
                          type="button"
                          onClick={() => onPatchOpsiGambar(i, oi, '')}
                          className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-lg bg-surface/90 text-rose-700 backdrop-blur-sm transition-colors hover:bg-rose-50 dark:bg-slate-900/90"
                          aria-label={`Hapus gambar opsi ${OPSI_HURUF[oi]}`}
                        >
                          <X className="h-3.5 w-3.5" aria-hidden />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onBukaGambar(i, oi)}
                        disabled={gambarBusy}
                        className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 py-1.5 text-xs font-semibold text-slate-400 transition-colors hover:border-emerald-400 hover:text-emerald-600 dark:border-slate-600 dark:text-slate-500 dark:hover:border-emerald-500 dark:hover:text-emerald-300"
                        aria-label={`Unggah gambar untuk opsi ${OPSI_HURUF[oi]} soal ${i + 1}`}
                      >
                        <ImageIcon className="h-3.5 w-3.5" aria-hidden /> Opsi bergambar
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {/* input file gambar opsi — satu untuk semua soal (ada di bawah daftar) */}
              {(gambarErr || gambarBusy) && (
                <p className={`text-xs font-semibold ${gambarErr ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'}`} role="status">
                  {gambarErr || 'Memproses gambar…'}
                </p>
              )}
            </div>
          </div>
        </section>
);
});

function LatihanFormView({
  form,
  setForm,
  materi,
  busy,
  msg,
  setMsg,
  onSave,
  onCancel,
}: {
  form: LatihanForm;
  setForm: (f: LatihanForm | ((prev: LatihanForm) => LatihanForm)) => void;
  materi: CustomMateri[];
  busy: boolean;
  msg: { text: string; ok: boolean } | null;
  setMsg: (m: { text: string; ok: boolean } | null) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  /** konfirmasi batal — hanya bila form sudah terisi sesuatu */
  const [confirmBatal, setConfirmBatal] = useState(false);
  /** konfirmasi HAPUS SATU SOAL (v3.4) — index soal yang mau dihapus */
  const [confirmHapusSoal, setConfirmHapusSoal] = useState<number | null>(null);
  /** kode form tersalin (umpan balik) */
  const [codeCopied, setCodeCopied] = useState(false);
  /** pengaturan pengerjaan dilipat/dibuka — default TERLIPAT supaya
   *  form tidak terlalu panjang; ringkasan tetap terlihat di kepala */
  const [setelanOpen, setSetelanOpen] = useState(false);

  const update = (patch: Partial<LatihanForm>) => setForm({ ...form, ...patch });
  // v4: patcher per-soal kini FUNGSIONAL + identitas stabil — soal lain
  // tidak dibuat ulang (memo ItemEditor tetap diam) dan tidak ada lagi
  // risiko closure basi saat proses gambar berjalan lama.
  const updateItem = useCallback((i: number, patch: Partial<ItemForm>) => {
    setForm((prev) => ({ ...prev, items: prev.items.map((it, j) => (j === i ? { ...it, ...patch } : it)) }));
  }, []);
  const updateOption = useCallback((i: number, oi: number, value: string) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((it, j) => (j === i ? { ...it, options: it.options.map((o, k) => (k === oi ? value : o)) } : it)),
    }));
  }, []);
  /** ganti/lepas gambar satu OPSI jawaban (v3.4) */
  const updateOpsiGambar = useCallback((i: number, oi: number, dataUrl: string) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((it, j) => (j === i ? { ...it, optionImages: it.optionImages.map((g, k) => (k === oi ? dataUrl : g)) } : it)),
    }));
  }, []);
  /** pindahkan soal ke atas/bawah (v4: fungsional & stabil utk memo) */
  const moveSoal = useCallback((i: number, arah: -1 | 1) => {
    setForm((prev) => ({ ...prev, items: tukarSoal(prev.items, i, i + arah) }));
  }, []);
  /** salin soal (duplikat lengkap — cerita, opsi, gambar, kunci) */
  const duplikatSoal = useCallback((i: number) => {
    setForm((prev) => {
      if (prev.items.length >= 25 || i < 0 || i >= prev.items.length) return prev;
      const it = prev.items[i];
      const sisip = { ...it, options: [...it.options], optionImages: [...it.optionImages] };
      return { ...prev, items: [...prev.items.slice(0, i + 1), sisip, ...prev.items.slice(i + 1)] };
    });
  }, []);
  /** minta konfirmasi hapus satu soal */
  const mintaHapusSoal = useCallback((i: number) => setConfirmHapusSoal(i), []);

  /** input file gambar opsi (v3.4) — satu input tersembunyi bersama;
   *  target soal+opsi disimpan sebelum dialog file terbuka */
  const gambarInputRef = useRef<HTMLInputElement>(null);
  const gambarTargetRef = useRef<{ i: number; oi: number } | null>(null);
  const [gambarBusy, setGambarBusy] = useState(false);
  const [gambarErr, setGambarErr] = useState('');

  const bukaPilihGambarOpsi = useCallback((i: number, oi: number) => {
    gambarTargetRef.current = { i, oi };
    setGambarErr('');
    gambarInputRef.current?.click();
  }, []);

  /** file dipilih → kompres (maks 720px JPEG) → tempel ke opsi target */
  const prosesGambarOpsi = async (file: File | undefined) => {
    const target = gambarTargetRef.current;
    if (!file || !target) return;
    setGambarErr('');
    if (!file.type.startsWith('image/')) {
      setGambarErr('Berkas harus berupa gambar (JPG/PNG/WebP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setGambarErr('Berkas terlalu besar — maksimal 5 MB sebelum kompresi.');
      return;
    }
    setGambarBusy(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Gagal membaca berkas.'));
        reader.readAsDataURL(file);
      });
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Berkas ini bukan gambar yang bisa dibaca.'));
        el.src = dataUrl;
      });
      const scale = Math.min(1, 720 / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      let out = dataUrl;
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const jpeg = canvas.toDataURL('image/jpeg', 0.72);
        out = jpeg.length < dataUrl.length ? jpeg : dataUrl;
      }
      if (out.length > IMAGE_MAX_CHARS) {
        setGambarErr('Gambar masih terlalu besar setelah dikompres — coba resolusi lebih kecil.');
      } else {
        updateOpsiGambar(target.i, target.oi, out);
      }
    } catch (e) {
      setGambarErr(e instanceof Error ? e.message : 'Gagal memproses gambar.');
    } finally {
      setGambarBusy(false);
      gambarTargetRef.current = null;
      if (gambarInputRef.current) gambarInputRef.current.value = '';
    }
  };

  /** total soal TERISI (prompt tidak kosong) — dipakai penghitung soal */
  const totalSoalTerisi = form.items.filter((it) => it.prompt.trim()).length;

  /** opsi penempatan latihan: tanpa materi (umum) + materi guru kelas terpilih */
  const targetOptions = [
    { value: TARGET_UMUM, label: 'Tanpa Materi', ket: 'tampil di hub kelas' },
    ...materi
      .filter((m) => m.kelas === form.kelas)
      .map((m) => ({ value: `custom:${m.id}`, label: m.title, ket: `materi Kelas ${m.kelas}` })),
  ];

  /** salin kode akses form */
  const salinKodeForm = async () => {
    const ok = await salinTeks(normalizeAccessCode(form.accessCode));
    if (ok) {
      setCodeCopied(true);
      setTimeout(() => setCodeCopied(false), 1600);
    }
  };

  /** preset jadwal: buka sekarang, tutup akhir hari ini (1 hari penuh) */
  const presetSatuHari = () => {
    const now = new Date();
    const akhir = new Date(now);
    akhir.setHours(23, 59, 0, 0);
    update({ openAt: isoToLocalInput(now.toISOString()), closeAt: isoToLocalInput(akhir.toISOString()) });
  };

  /** preset jadwal: hanya selama hari ini jam 07.00–17.00 */
  const presetJamSekolah = () => {
    const now = new Date();
    const mulai = new Date(now);
    mulai.setHours(7, 0, 0, 0);
    const akhir = new Date(now);
    akhir.setHours(17, 0, 0, 0);
    update({ openAt: isoToLocalInput(mulai.toISOString()), closeAt: isoToLocalInput(akhir.toISOString()) });
  };

  const kodeValid = (() => {
    const c = normalizeAccessCode(form.accessCode);
    return c.length === 0 || c.length === ACCESS_CODE_LENGTH;
  })();

  return (
    <div className="flex flex-col gap-4">
      {/* v4.5 DUA KOLOM (laptop): info dasar (kiri) + pengaturan
          pengerjaan (kanan) BERDAMPINGAN — form tidak lagi memanjang
          selebar layar dengan tiap isian kosong melar; di HP tetap
          satu kolom berurutan seperti biasa. */}
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
      <section className="rounded-2xl border border-slate-200 bg-surface p-4 md:p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
            {form.kind === 'ulangan' ? (
              <>
                <Exam className="h-5 w-5 text-violet-600" aria-hidden />
                {form.id ? 'Ubah Ulangan' : 'Ulangan Baru'}
              </>
            ) : (
              <>
                <ClipboardPen className="h-5 w-5 text-emerald-700" aria-hidden />
                {form.id ? 'Ubah Latihan' : 'Latihan Baru'}
              </>
            )}
          </h2>
          <Button variant="ghost" size="icon" onClick={onCancel} aria-label="Batal dan kembali ke daftar">
            <X className="h-5 w-5" aria-hidden />
          </Button>
        </div>

        <div className="mt-4 flex flex-col gap-3">
          {/* jenis latihan: latihan (2x) / ulangan evaluasi (1x) */}
          <div className="flex flex-col gap-1.5">
            <Label id="latihan-kind-label">Jenis</Label>
            <SegmentedTabs
              options={KIND_TAB_OPTIONS}
              value={form.kind}
              onChange={(id) => update({ kind: id })}
              ariaLabel="Jenis"
              size="lg"
              fill
              className="max-w-sm"
            />
            <p className="text-xs font-semibold text-slate-400 dark:text-slate-500">
              {form.kind === 'ulangan'
                ? 'Ulangan muncul di seksi Ulangan (hub kelas & halaman materi) — dikerjakan 1x, cocok untuk evaluasi akhir materi.'
                : 'Latihan muncul di seksi Latihan — maksimal 2x pengerjaan, nilai terbaik yang disimpan.'}
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Untuk Kelas</Label>
            <SegmentedTabs
              options={KELAS_TAB_OPTIONS}
              value={form.kelas}
              onChange={(k) => {
                // ganti kelas → pastikan target masih milik kelas itu
                const customs = materi.filter((m) => m.kelas === k).map((m) => `custom:${m.id}`);
                const target = customs.includes(form.target) ? form.target : (customs[0] ?? '');
                update({ kelas: k, target });
              }}
              ariaLabel="Pilih kelas"
              size="lg"
              fill
              className="max-w-md"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="latihan-target">
              <Target className="mr-1 inline h-3.5 w-3.5" aria-hidden /> Dipasang di Materi <span className="font-normal text-slate-400">(opsional)</span>
            </Label>
            <Pilih
              id="latihan-target"
              value={form.target}
              onChange={(v) => update({ target: v })}
              options={targetOptions}
              panelWidth={360}
              ariaLabel="Dipasang di materi"
            />
            <p className="text-xs font-semibold text-slate-400 dark:text-slate-500">
              Tanpa materi: latihan tampil langsung di hub kelas (seksi {form.kind === 'ulangan' ? 'Ulangan' : 'Latihan'}).
              Pilih materi: latihan juga muncul di halaman materi itu.
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="latihan-title">Judul</Label>
            <Input
              id="latihan-title"
              value={form.title}
              onChange={(e) => update({ title: e.target.value })}
              placeholder="Judul latihan"
              maxLength={90}
              className="h-11 rounded-xl"
            />
          </div>

          <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-inset p-3 dark:border-slate-700 dark:bg-slate-800">
            <input
              type="checkbox"
              checked={form.published}
              onChange={(e) => update({ published: e.target.checked })}
              className="h-4.5 w-4.5 accent-emerald-600"
            />
            <span className="text-13 font-semibold text-slate-700 dark:text-slate-200">
              Tampilkan ke siswa {form.published ? '(tampil sekarang)' : '(disembunyikan)'}
            </span>
          </label>
        </div>
      </section>

      {/* ============ pengaturan pengerjaan: kode akses · timer · jadwal ============
          BISA DISEMBUNYIKAN (fold) supaya form tidak terlalu panjang —
          ringkasan pengaturan tetap terlihat di kepala sebagai chip.
          v4.5: berdiri sebagai kolom kanan di laptop. */}
      <section className="rounded-2xl border border-slate-200 bg-surface p-4 md:p-5 dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          className="flex w-full items-center justify-between gap-2 text-left"
          onClick={() => setSetelanOpen((o) => !o)}
          aria-expanded={setelanOpen}
          aria-controls="latihan-setelan-body"
        >
          <span className="flex min-w-0 flex-wrap items-center gap-2">
            <span className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
              <KeyRound className="h-5 w-5 text-emerald-700" aria-hidden /> Pengaturan Pengerjaan
            </span>
            {/* ringkasan singkat — selalu terlihat walau terlipat */}
            <span className="flex flex-wrap items-center gap-1.5">
              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${normalizeAccessCode(form.accessCode).length === ACCESS_CODE_LENGTH ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300' : 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500'}`}>
                {normalizeAccessCode(form.accessCode).length === ACCESS_CODE_LENGTH ? `Kode ${normalizeAccessCode(form.accessCode)}` : 'Tanpa kode'}
              </span>
              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${form.timeLimit ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300' : 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500'}`}>
                {form.timeLimit ? `${form.timeLimit} mnt` : 'Tanpa timer'}
              </span>
              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${form.openAt || form.closeAt ? 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300' : 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500'}`}>
                {form.openAt || form.closeAt ? 'Terjadwal' : 'Selalu terbuka'}
              </span>
              {form.briefing.trim() && (
                <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                  Petunjuk khusus
                </span>
              )}
            </span>
          </span>
          {setelanOpen ? (
            <ChevronUp className="h-5 w-5 shrink-0 text-slate-400" aria-hidden />
          ) : (
            <ChevronDown className="h-5 w-5 shrink-0 text-slate-400" aria-hidden />
          )}
        </button>

        {setelanOpen && (
          <>
            <p className="mt-2 text-13 leading-relaxed text-slate-500 dark:text-slate-400">
              Aturan akses &amp; waktu latihan ini (ala Google Form). Semua opsional — tanpa kode, tanpa
              timer, dan tanpa jadwal berarti latihan bisa dikerjakan kapan saja.
            </p>

            <div id="latihan-setelan-body" className="mt-4 flex flex-col gap-4">
          {/* kode akses 4 karakter */}
          <div className="rounded-xl border border-slate-200 bg-inset p-3 dark:border-slate-700 dark:bg-slate-800">
            <Label htmlFor="latihan-code" className="text-13">
              <KeyRound className="mr-1 inline h-3.5 w-3.5" aria-hidden /> Kode Akses (4 karakter)
            </Label>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <Input
                id="latihan-code"
                value={form.accessCode}
                onChange={(e) => {
                  // huruf besar otomatis, hanya huruf/angka, maks 4
                  const v = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
                  update({ accessCode: v });
                }}
                placeholder="ABCD"
                maxLength={4}
                className="h-12 w-36 rounded-xl text-center font-mono text-xl font-extrabold uppercase tracking-[0.3em]"
                aria-describedby="latihan-code-help"
              />
              <Button
                variant="outline"
                className="h-12 rounded-xl font-bold"
                onClick={() => update({ accessCode: generateAccessCode() })}
                title="Buat kode acak baru"
              >
                <ArrowsClockwise className="h-4.5 w-4.5" aria-hidden /> Acak
              </Button>
              <Button
                variant="outline"
                className="h-12 rounded-xl font-bold"
                onClick={() => void salinKodeForm()}
                disabled={normalizeAccessCode(form.accessCode).length !== ACCESS_CODE_LENGTH}
                title="Salin kode untuk dibagikan"
              >
                {codeCopied ? <BookOpenCheck className="h-4.5 w-4.5 text-emerald-700" aria-hidden /> : <Copy className="h-4.5 w-4.5" aria-hidden />}
                {codeCopied ? 'Tersalin' : 'Salin'}
              </Button>
              <Button
                variant="ghost"
                className="h-12 rounded-xl font-bold text-slate-500"
                onClick={() => update({ accessCode: '' })}
                disabled={!form.accessCode}
                title="Kosongkan — latihan bisa dikerjakan tanpa kode"
              >
                Tanpa kode
              </Button>
            </div>
            <p id="latihan-code-help" className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              {kodeValid
                ? form.accessCode.trim()
                  ? 'Siswa memasukkan kode ini sebelum mengerjakan — tuliskan di papan atau kirim ke grup kelas.'
                  : 'Kode kosong: siswa langsung bisa mengerjakan tanpa memasukkan kode.'
                : `Kode harus tepat ${ACCESS_CODE_LENGTH} karakter huruf/angka.`}
            </p>
          </div>

          {/* timer */}
          <div className="rounded-xl border border-slate-200 bg-inset p-3 dark:border-slate-700 dark:bg-slate-800">
            <Label htmlFor="latihan-timer" className="text-13">
              <Timer className="mr-1 inline h-3.5 w-3.5" aria-hidden /> Batas Waktu (menit)
            </Label>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <Input
                id="latihan-timer"
                type="number"
                inputMode="numeric"
                min={1}
                max={300}
                value={form.timeLimit}
                onChange={(e) => update({ timeLimit: e.target.value.replace(/[^\d]/g, '').slice(0, 3) })}
                placeholder="menit"
                className="h-12 w-32 rounded-xl text-center text-lg font-bold tabular-nums"
                aria-describedby="latihan-timer-help"
              />
              {[
                { label: '10 mnt', v: '10' },
                { label: '20 mnt', v: '20' },
                { label: '30 mnt', v: '30' },
                { label: '60 mnt', v: '60' },
              ].map((p) => (
                <button
                  key={p.v}
                  type="button"
                  onClick={() => update({ timeLimit: form.timeLimit === p.v ? '' : p.v })}
                  className={`h-11 rounded-xl px-3.5 text-13 font-semibold transition-colors ${
                    form.timeLimit === p.v
                      ? 'bg-rose-600 text-white'
                      : 'bg-surface text-slate-600 hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {p.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => update({ timeLimit: '' })}
                className={`h-11 rounded-xl px-3.5 text-13 font-semibold transition-colors ${
                  !form.timeLimit ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900' : 'bg-surface text-slate-600 hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                Tanpa timer
              </button>
            </div>
            <p id="latihan-timer-help" className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              {form.timeLimit
                ? 'Hitung mundur berjalan saat soal pertama tampil — saat waktu habis jawaban terkirim otomatis (soal kosong dihitung salah).'
                : 'Tanpa batas waktu — siswa mengerjakan santai.'}
            </p>
          </div>

          {/* jadwal buka/tutup */}
          <div className="rounded-xl border border-slate-200 bg-inset p-3 dark:border-slate-700 dark:bg-slate-800">
            <Label className="text-13">
              <CalendarBlank className="mr-1 inline h-3.5 w-3.5" aria-hidden /> Jadwal Buka / Tutup (opsional)
            </Label>
            <div className="mt-1.5 grid gap-2.5 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">Dibuka mulai</span>
                <Input
                  type="datetime-local"
                  value={form.openAt}
                  onChange={(e) => update({ openAt: e.target.value })}
                  className="h-11 rounded-xl"
                  aria-label="Waktu dibuka"
                />
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">Ditutup sejak</span>
                <Input
                  type="datetime-local"
                  value={form.closeAt}
                  onChange={(e) => update({ closeAt: e.target.value })}
                  className="h-11 rounded-xl"
                  aria-label="Waktu ditutup"
                />
              </div>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={presetSatuHari}
                className="h-10 rounded-xl bg-surface px-3.5 text-13 font-semibold text-slate-700 transition-colors hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Hanya hari ini (1 hari)
              </button>
              <button
                type="button"
                onClick={presetJamSekolah}
                className="h-10 rounded-xl bg-surface px-3.5 text-13 font-semibold text-slate-700 transition-colors hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Jam sekolah (07.00–17.00)
              </button>
              <button
                type="button"
                onClick={() => update({ openAt: '', closeAt: '' })}
                className="h-10 rounded-xl bg-surface px-3.5 text-13 font-semibold text-slate-700 transition-colors hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Selalu terbuka
              </button>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Di luar jadwal, siswa tidak bisa membuka atau mengirim latihan ini — cocok untuk ulangan
              yang hanya boleh dikerjakan pada hari tertentu. Saat tinggal kurang dari 1 jam sebelum
              tutup, kartu latihan di halaman kelas memunculkan PERINGATAN KELAP-KELIP MERAH supaya
              siswa yang belum mengerjakan buruan mengerjakan.
            </p>
          </div>

          {/* petunjuk & peraturan siswa — DEFAULT terlihat isinya,
              guru bisa mengedit kata-katanya lewat tombol Edit */}
          <div className="rounded-xl border border-slate-200 bg-inset p-3 dark:border-slate-700 dark:bg-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label htmlFor="latihan-briefing" className="text-13">
                <Info className="mr-1 inline h-3.5 w-3.5" aria-hidden /> Petunjuk &amp; Peraturan Siswa
              </Label>
              {form.briefing.trim() ? (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8"
                  onClick={() => update({ briefing: '' })}
                  title="Kosongkan — siswa kembali melihat teks bawaan"
                >
                  <ArrowsClockwise className="h-3.5 w-3.5" aria-hidden /> Kembalikan ke Bawaan
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8"
                  onClick={() => update({ briefing: DEFAULT_BRIEFING_TEXT })}
                  title="Isi teks bawaan ke kotak edit — lalu ubah kata-katanya"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden /> Edit Teks Bawaan
                </Button>
              )}
            </div>

            {form.briefing.trim() ? (
              <>
                <Textarea
                  id="latihan-briefing"
                  value={form.briefing}
                  onChange={(e) => update({ briefing: e.target.value.slice(0, 600) })}
                  rows={6}
                  maxLength={600}
                  className="mt-1.5 min-h-[130px] rounded-xl text-13 leading-relaxed"
                  aria-describedby="latihan-briefing-help"
                />
                <div className="mt-1.5 flex items-start justify-between gap-2">
                  <p id="latihan-briefing-help" className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    Teks kustom AKTIF — ini <b>mengganti</b> teks bawaan pada layar siswa (peringatan
                    waktu tetap tampil). Satu baris = satu poin; baris kosong diabaikan.
                  </p>
                  <span className={`shrink-0 text-xs font-semibold tabular-nums ${form.briefing.length >= 560 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-400 dark:text-slate-500'}`}>
                    {form.briefing.length}/600
                  </span>
                </div>
              </>
            ) : (
              <div className="mt-2 rounded-xl border border-dashed border-slate-300 bg-surface p-3 dark:border-slate-600 dark:bg-slate-900">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                  Siswa melihat teks bawaan ini (belum diedit):
                </p>
                <ul className="mt-1.5 flex flex-col gap-1">
                  {DEFAULT_BRIEFING_LINES.map((t) => (
                    <li key={t} className="flex items-start gap-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400 dark:bg-slate-500" aria-hidden />
                      <span>{t}</span>
                    </li>
                  ))}
                  <li className="flex items-start gap-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400 dark:bg-slate-500" aria-hidden />
                    <span>
                      {form.kind === 'ulangan'
                        ? 'Ini ULANGAN — hanya bisa dikerjakan 1x.'
                        : `Latihan ini hanya bisa dikerjakan maksimal ${attemptsMax(form.kind)}x — nilai terbaik yang disimpan.`}
                    </span>
                  </li>
                </ul>
              </div>
            )}
          </div>
            </div>
          </>
        )}
      </section>
      </div>{/* /grid dua kolom: info dasar + pengaturan */}

      {/* ============ daftar soal ============ */}
      {/* penghitung soal (v3.4) — total soal terisi terlihat SEJAK AWAL
          saat guru menyusun soal; penghitung melekat di atas daftar */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-sky-200 bg-sky-50/70 px-4 py-2.5 dark:border-sky-800 dark:bg-sky-950/30">
        <ListNumbers className="h-4.5 w-4.5 text-sky-700 dark:text-sky-400" aria-hidden />
        <p className="text-13 font-semibold text-sky-800 dark:text-sky-200">
          Total soal: <span className="font-bold tabular-nums">{totalSoalTerisi}</span> terisi
          <span className="font-semibold text-sky-600/80 dark:text-sky-400"> · {form.items.length} baris soal tersusun</span>
        </p>
        <span className="ml-auto text-xs font-semibold text-sky-600/80 dark:text-sky-400">
          {totalSoalTerisi === 0 ? 'minimal 1 soal untuk menyimpan' : `maks 25 soal · tersisa ${25 - totalSoalTerisi} slot`}
        </span>
      </div>
      {/* v4.5 EDITOR SOAL 2 KOLOM di monitor lebar (2xl): daftar 15–25
          soal tidak lagi memanjang satu kolom penuh — setengah gulir. */}
      <div className="grid gap-3 2xl:grid-cols-2 2xl:items-start">
      {form.items.map((it, i) => (
        <ItemEditor
          key={i}
          it={it}
          i={i}
          total={form.items.length}
          gambarBusy={gambarBusy}
          gambarErr={gambarErr}
          onPatch={updateItem}
          onPatchOption={updateOption}
          onPatchOpsiGambar={updateOpsiGambar}
          onBukaGambar={bukaPilihGambarOpsi}
          onMove={moveSoal}
          onDuplicate={duplikatSoal}
          onHapus={mintaHapusSoal}
        />
      ))}
      </div>

      {/* input file gambar opsi (v3.4) — SATU input tersembunyi di luar
          daftar soal supaya ref tidak tertimpa per soal */}
      <input
        ref={gambarInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        aria-hidden
        tabIndex={-1}
        onChange={(e) => void prosesGambarOpsi(e.target.files?.[0])}
      />

      {/* dialog konfirmasi HAPUS SATU SOAL (v3.4) */}
      <Dialog open={confirmHapusSoal !== null} onOpenChange={(o) => !o && setConfirmHapusSoal(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Hapus soal ini?</DialogTitle>
            <DialogDescription>
              {confirmHapusSoal !== null && form.items[confirmHapusSoal] ? (
                <>
                  Soal <b>{confirmHapusSoal + 1}</b>
                  {form.items[confirmHapusSoal].prompt.trim() ? (
                    <> — “{form.items[confirmHapusSoal].prompt.trim().slice(0, 60)}{form.items[confirmHapusSoal].prompt.trim().length > 60 ? '…' : ''}”</>
                  ) : null}{' '}
                  akan dihapus dari draf. Soal lain tidak terpengaruh.
                </>
              ) : null}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setConfirmHapusSoal(null)}>
              Batal
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (confirmHapusSoal !== null) {
                  update({ items: form.items.filter((_, j) => j !== confirmHapusSoal) });
                }
                setConfirmHapusSoal(null);
              }}
            >
              <Trash2 className="h-4 w-4" aria-hidden /> Hapus Soal
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* aksi form */}
      <div className="sticky bottom-3 z-10 flex flex-col gap-2 rounded-2xl border border-slate-200 bg-surface/95 p-3 backdrop-blur dark:border-slate-700 dark:bg-slate-900/95">
        {msg && (
          <p
            role="status"
            className={`text-center text-xs font-semibold ${msg.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}
          >
            {msg.text}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {/* batal — buang draf & kembali ke daftar (tidak ada yang disimpan) */}
          <Button
            variant="outline"
            className="h-12 rounded-xl font-bold text-rose-600 dark:text-rose-400"
            onClick={() => {
              if (
                form.id ||
                form.title.trim() ||
                form.items.some((it) => it.prompt.trim())
              ) {
                setConfirmBatal(true);
              } else {
                onCancel();
              }
            }}
          >
            <X className="h-5 w-5" aria-hidden /> Batal
          </Button>
          
          <Button
            variant="outline"
            className="h-12 flex-1 rounded-xl font-bold"
            disabled={form.items.length >= 25}
            onClick={() => {
              setMsg(null);
              update({ items: [...form.items, emptyItem()] });
            }}
          >
            <Plus className="h-5 w-5" aria-hidden /> Soal Baru <span className="tabular-nums opacity-60">({totalSoalTerisi}/{form.items.length})</span>
          </Button>
          <Button className="h-12 flex-1 rounded-xl font-bold" onClick={onSave} disabled={busy}>
            {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Save className="h-5 w-5" aria-hidden />}
            Simpan
          </Button>
        </div>
        {form.items.length >= 25 && (
          <p className="text-center text-xs font-semibold text-amber-800 dark:text-amber-400">
            Batas maksimal 25 soal per latihan tercapai.
          </p>
        )}
      </div>

      <p className="px-1 text-center text-xs font-semibold text-slate-400 dark:text-slate-500">
        <BookOpenCheck className="mr-1 inline h-3.5 w-3.5" aria-hidden />
        Siswa mengisi nama + kelas sebelum mengerjakan; jawaban benar/salah ditandai warna saja —
        nilai &amp; status Tuntas (vs KKM) muncul setelah dikumpulkan.
      </p>

      {/* dialog konfirmasi batal — cegah kehilangan draf tak sengaja */}
      <Dialog open={confirmBatal} onOpenChange={setConfirmBatal}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Batalkan {form.id ? 'perubahan' : 'pembuatan latihan'}?</DialogTitle>
            <DialogDescription>
              {form.id
                ? 'Perubahan yang belum disimpan akan dibuang dan kamu kembali ke daftar. Latihan yang sudah tersimpan tidak terpengaruh.'
                : 'Seluruh isian form (soal, kode, timer, jadwal) akan dibuang dan tidak tersimpan. Kamu kembali ke daftar latihan.'}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setConfirmBatal(false)}>
              Lanjut Mengisi
            </Button>
            <Button variant="destructive" onClick={() => { setConfirmBatal(false); onCancel(); }}>
              Ya, Batalkan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      
    </div>
  );
}
