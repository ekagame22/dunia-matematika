'use client';

// ============================================================
// DUNIA MATEMATIKA — Manajer materi guru (tab "Materi")
// Buat / ubah / hapus materi per kelas. Sub-materi punya 2 MODE:
// 1. TERSTRUKTUR — judul · penjelasan · rumus · contoh soal
// 2. HTML (ala blogspot) — guru menempel HTML dari AI lain
//    langsung; tersedia TEMPLATE siap-salin + pratinjau.
// Saat MENGEDIT, guru bisa memakai AI secara SELEKTIF: tambah
// satu sub-materi baru atau tambah contoh soal untuk satu
// sub-materi saja — tanpa generate ulang seluruh materi.
// ============================================================

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, CheckCircle2, ClipboardText, Code, Copy, Eye, EyeOff, Loader2, Pencil, Plus, RefreshCw, Save, Sparkles, Trash2, Wand2, X, XCircle, YoutubeLogo } from '@/lib/icons';
import { Button } from '@/components/ui/button';
import { BrandLoader } from '@/components/ui/BrandLoader';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import ImageUpload from '@/components/ui/ImageUpload';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import KelasTabs, { useGuruKelas } from '@/components/guru/KelasTabs';
import { sanitizeMateriHtmlDeep } from '@/lib/sanitize-html';
import { parseYouTubeId, type ContohItem, type CustomMateri, type KelasId, type MateriBerandaItem, type MateriDraft, type MateriSection } from '@/lib/content/types';
import { getGuruIdToken } from '@/lib/fb/guru';
import { deleteMateri, getGuruData, saveMateri, swapMateriOrder, updateMateri } from '@/lib/fb/guru-data';
import { toast } from '@/lib/toast';

// ---------- bentuk form (semua string agar mudah diedit) ----------

interface ContohForm {
  soal: string;
  langkah: string; // satu pembahasan per baris
  jawaban: string;
}

/** Mode isi sub-materi */
type SectionMode = 'terstruktur' | 'html';

interface SectionForm {
  judul: string;
  mode: SectionMode;
  penjelasan: string;
  /** isi HTML utuh (mode 'html') — tempelan dari AI lain */
  html: string;
  /** rumus penting sub-materi ini — satu rumus per baris */
  rumus: string;
  /** gambar semat (data URL) — ditampilkan setelah penjelasan */
  image: string;
  /** tautan video YouTube (opsional) — diputar siswa lewat pemutar ringan */
  videoUrl: string;
  contoh: ContohForm[];
}

/** Mode isi MATERI: terstruktur (bagian per bagian) atau SATU HTML penuh */
type MateriMode = 'terstruktur' | 'html-full';

interface MateriForm {
  id: string | null;
  kelas: KelasId;
  title: string;
  published: boolean;
  /** mode materi: bagian-bagian terstruktur vs satu dokumen HTML penuh */
  mode: MateriMode;
  /** isi HTML utuh untuk mode 'html-full' — menggantikan sections */
  htmlFull: string;
  sections: SectionForm[];
}

function emptyContoh(): ContohForm {
  return { soal: '', langkah: '', jawaban: '' };
}

function emptySection(mode: SectionMode = 'terstruktur'): SectionForm {
  return { judul: '', mode, penjelasan: '', html: '', rumus: '', image: '', videoUrl: '', contoh: [emptyContoh()] };
}

function emptyForm(kelas: KelasId): MateriForm {
  return { id: null, kelas, title: '', published: true, mode: 'terstruktur', htmlFull: '', sections: [emptySection()] };
}

function toForm(m: CustomMateri | (MateriDraft & { id?: '' })): MateriForm {
  const htmlFull = (m.htmlFull ?? '').trim();
  return {
    id: m.id || null,
    kelas: m.kelas,
    title: m.title,
    published: m.published,
    mode: htmlFull ? 'html-full' : 'terstruktur',
    htmlFull,
    sections: htmlFull ? [] : m.sections.map((s) => ({
      judul: s.judul,
      mode: s.html ? 'html' : 'terstruktur',
      penjelasan: s.penjelasan ?? '',
      html: s.html ?? '',
      rumus: (s.rumus ?? []).join('\n'),
      image: s.image ?? '',
      videoUrl: s.videoUrl ?? '',
      contoh: (s.contoh ?? []).map((c) => ({
        soal: c.soal,
        langkah: c.langkah.join('\n'),
        jawaban: c.jawaban,
      })),
    })),
  };
}

function toPayload(f: MateriForm): Record<string, unknown> {
  return {
    id: f.id ?? undefined,
    kelas: f.kelas,
    title: f.title.trim(),
    published: f.published,
    // mode HTML penuh: satu dokumen HTML utuh menggantikan sections
    htmlFull: f.mode === 'html-full' && f.htmlFull.trim() ? f.htmlFull : undefined,
    sections: f.mode === 'html-full' ? [] : f.sections.map((s) => ({
      judul: s.judul.trim(),
      penjelasan: s.judul ? s.penjelasan.trim() : s.penjelasan,
      // mode HTML: kirim isi HTML (disanitasi skema API sebelum disimpan)
      html: s.mode === 'html' && s.html.trim() ? s.html : undefined,
      rumus: (() => {
        if (s.mode === 'html') return undefined;
        const lines = s.rumus
          .split('\n')
          .map((r) => r.trim())
          .filter(Boolean)
          .slice(0, 10);
        return lines.length > 0 ? lines : undefined;
      })(),
      image: s.mode === 'html' ? undefined : s.image || undefined,
      videoUrl: s.mode === 'html' ? undefined : s.videoUrl.trim() || undefined,
      contoh:
        s.mode === 'html'
          ? []
          : s.contoh
              .filter((c) => c.soal.trim())
              .map((c) => ({
                soal: c.soal.trim(),
                langkah: c.langkah
                  .split('\n')
                  .map((l) => l.trim())
                  .filter(Boolean),
                jawaban: c.jawaban.trim(),
              })),
    })),
  };
}

/** Validasi ringan sisi klien (pesan ramah untuk guru) */
function validateForm(f: MateriForm): string {
  if (!f.title.trim()) return 'Judul materi wajib diisi.';
  if (f.mode === 'html-full') {
    if (!f.htmlFull.trim()) return 'Tempel dulu HTML materi penuhnya (atau salin template lalu edit).';
    return '';
  }
  let no = 0;
  for (const s of f.sections) {
    no++;
    if (!s.judul.trim()) return `Sub-materi ${no}: judul sub-materi wajib diisi.`;
    if (s.mode === 'html') {
      if (!s.html.trim()) return `Sub-materi ${no}: tempel dulu HTML-nya (atau salin template lalu edit).`;
      continue;
    }
    if (!s.penjelasan.trim()) return `Sub-materi ${no}: penjelasan wajib diisi.`;
    if (s.videoUrl.trim() && !parseYouTubeId(s.videoUrl)) {
      return `Sub-materi ${no}: tautan video belum benar — tempel tautan YouTube (youtube.com/watch?v=… atau youtu.be/…).`;
    }
    let cno = 0;
    for (const c of s.contoh) {
      if (!c.soal.trim()) continue; // contoh kosong dilewati
      cno++;
      if (!c.jawaban.trim()) return `Sub-materi ${no} contoh ${cno}: jawaban wajib diisi.`;
      if (c.langkah.split('\n').every((l) => !l.trim())) {
        return `Sub-materi ${no} contoh ${cno}: isi minimal satu baris pembahasan.`;
      }
    }
  }
  return '';
}

// ============================================================
// Template HTML materi — guru menyalinnya sebagai titik awal,
// atau menempel HTML dari AI lain langsung. Tampilan siswa sudah
// BERTINGKAT otomatis (kelas .materi-html di globals.css):
//   h2 = kartu judul sub-materi · h3 = sub-bagian bertanda titik
//   .dm-rumus = kotak rumus · .dm-soal = kartu contoh soal
//   .dm-jawaban = strip jawaban · .dm-label = pil label
//   .dm-tips / blockquote = tips emas · .dm-penting = info biru
// HTML tanpa kelas tetap rapi (h2/h3/h4/table diberi gaya sendiri).
// ============================================================

export const MATERI_HTML_TEMPLATE = `<h2>Judul Sub-materi</h2>
<p>Tulis <b>penjelasan konsep</b> dengan bahasa sederhana di sini. Guru bisa menempel
seluruh materi dari AI lain (ChatGPT, Gemini, dsb.) langsung ke kotak ini —
tampilan otomatis rapi: judul jadi kartu biru, rumus jadi kotak khusus.</p>

<h3>Penjelasan / Pengertian</h3>
<p>Bagian penjelasan diberi judul kecil bertanda titik biru. Gunakan beberapa
paragraf agar siswa nyaman membaca.</p>

<div class="dm-rumus">
  <span class="dm-label">Rumus Penting</span>
  <p>Luas persegi = s × s — sisi dikali sisi</p>
  <p>Keliling persegi = 4 × s — empat kali sisi</p>
</div>

<div class="dm-soal">
  <span class="dm-label">Contoh Soal</span>
  <p>Sebuah persegi memiliki sisi 7 cm. Berapa luasnya?</p>
  <ol>
    <li>Luas = s × s</li>
    <li>Luas = 7 × 7 = 49</li>
  </ol>
  <span class="dm-jawaban">Jawaban: 49 cm²</span>
</div>

<h3>Ringkasan Tabel</h3>
<table>
  <tr><th>Bangun</th><th>Rumus Luas</th></tr>
  <tr><td>Persegi</td><td>s × s</td></tr>
  <tr><td>Persegi panjang</td><td>p × l</td></tr>
</table>

<div class="dm-penting">Penting: hafalkan kedua rumus di atas sebelum lanjut.</div>

<blockquote>Tips: kerjakan latihan di bawah tanpa melihat rumus dulu — ukur seberapa paham kamu.</blockquote>

<h4>Bagian Penutup</h4>
<p>Ganti seluruh isi template ini dengan materimu sendiri.</p>`;

// ============================================================
// Jalankan permintaan generate AI SELEKTIF (sub-materi / contoh)
// — memakai sistem job + polling yang sama dengan Generate AI.
// ============================================================

type ExtraResult =
  | { kind: 'submateri'; section: MateriSection }
  | { kind: 'contoh'; contoh: ContohItem[] };

async function runGenerateExtra(
  payload: Record<string, unknown>,
  onStage: (stage: string, progress: number) => void,
): Promise<ExtraResult | { error: string }> {
  try {
    // idToken Firebase segar — route server memverifikasi identitas guru
    const idToken = await getGuruIdToken();
    if (!idToken) return { error: 'Sesi guru berakhir — silakan login ulang.' };
    const start = await fetch('/api/guru/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
      body: JSON.stringify(payload),
    });
    const startJson = (await start.json()) as { ok: boolean; jobId?: string; error?: string };
    if (!startJson.ok || !startJson.jobId) {
      return { error: startJson.error ?? 'Gagal memulai permintaan AI.' };
    }
    const jobId = startJson.jobId;
    const t0 = Date.now();
    for (;;) {
      if (Date.now() - t0 > 5 * 60 * 1000) return { error: 'AI terlalu lama — coba lagi.' };
      await new Promise((r) => setTimeout(r, 1200));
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
          section?: MateriSection;
          contoh?: ContohItem[];
        };
        if (json.status === 'running') {
          onStage(json.stage ?? 'Menyusun…', json.progress ?? 40);
          continue;
        }
        if (json.status === 'error' || !json.ok) {
          return { error: json.error ?? 'Gagal membuat draf.' };
        }
        if (json.section) return { kind: 'submateri', section: json.section };
        if (json.contoh && json.contoh.length > 0) return { kind: 'contoh', contoh: json.contoh };
        return { error: 'AI tidak menghasilkan apa pun — coba lagi.' };
      } catch {
        // jaringan tersendat sesaat → lanjut polling
      }
    }
  } catch {
    return { error: 'Tidak dapat terhubung ke server.' };
  }
}

// ============================================================

export default function MateriManager({
  draft,
  onDraftConsumed,
  onPreviewMateri,
}: {
  /** draf hasil Generate AI — langsung dibuka di formulir untuk diedit guru */
  draft?: MateriDraft | null;
  onDraftConsumed?: () => void;
  /** ketuk baris materi → pratinjau materi seperti tampilan siswa
   *  (tombol kembali dari halaman materi mengantar kembali ke panel) */
  onPreviewMateri: (m: MateriBerandaItem) => void;
}) {
  const [list, setList] = useState<CustomMateri[] | null>(null);
  const [form, setForm] = useState<MateriForm | null>(null);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  /** v4.18 — item yang akan dihapus (id + judul): dialog konfirmasi
   *  menyebut judulnya & toast mengonfirmasi setelah terhapus */
  const [confirmItem, setConfirmItem] = useState<{ id: string; title: string } | null>(null);
  // kelas aktif — materi DIPISAH per kelas agar tidak tercampur;
  // pilihan tersimpan di localStorage (konsisten antar-tab panel guru)
  const [kelasAktif, setKelasAktif] = useGuruKelas();
  /** materi kelas aktif saja */
  const listKelas = useMemo(
    () => (list ? list.filter((m) => m.kelas === kelasAktif) : null),
    [list, kelasAktif],
  );

  // draf AI baru → buka formulir terisi penuh
  useEffect(() => {
    if (!draft) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- pembukaan draf AI hasil aksi eksplisit guru
    setForm(toForm({ ...draft, id: '' }));
    setMsg({ text: 'Draf AI dimuat — periksa, edit sesukamu, lalu simpan.', ok: true });
  }, [draft]);

  const load = useCallback(async () => {
    setList(null);
    try {
      const json = await getGuruData();
      setList(json.ok && json.materi ? json.materi : []);
    } catch {
      setList([]);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- pemuatan data sekali setelah mount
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
      const { id, ...draft } = payload as { id?: string } & MateriDraft;
      const json = id ? await updateMateri(id, draft) : await saveMateri(draft);
      if (json.ok) {
        // v4.18: konfirmasi tersimpan via TOAST (form langsung tertutup,
        // pesan inline tak akan terlihat)
        toast(
          form.id
            ? `Materi “${form.title.trim()}” berhasil diperbarui.`
            : `Materi “${form.title.trim()}” tersimpan — siswa bisa membacanya di kelasnya.`,
        );
        setForm(null);
        onDraftConsumed?.();
        await load();
      } else {
        setMsg({ text: json.error ?? 'Gagal menyimpan materi.', ok: false });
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
      const json = await deleteMateri(id);
      if (json.ok) {
        await load();
        toast(`Materi “${title}” telah dihapus.`);
      } else {
        toast(json.error ?? 'Gagal menghapus materi.', 'error');
      }
    } catch {
      toast('Gagal menghapus materi.', 'error');
    }
    setBusy(false);
  };

  /** Naikkan / turunkan urutan materi — urutan ini yang dilihat siswa
   *  di beranda & hub kelas (otomatis mengikuti); hasil langsung terlihat
   *  di daftar — hanya kejadian "sudah di ujung" yang diberi toast info */
  const moveMateri = async (id: string, dir: 'up' | 'down') => {
    setBusy(true);
    try {
      const json = await swapMateriOrder(id, dir);
      if (json.ok) {
        await load();
        if (json.swapped === false) {
          toast('Materi sudah di ujung daftar.', 'info');
        }
      } else {
        toast(json.error ?? 'Gagal mengubah urutan materi.', 'error');
      }
    } catch {
      toast('Tidak dapat terhubung ke server.', 'error');
    }
    setBusy(false);
  };

  /** Tampilkan / sembunyikan satu materi dari siswa (flag published) */
  const togglePublish = async (m: CustomMateri) => {
    setBusy(true);
    try {
      const json = await updateMateri(m.id, {
        kelas: m.kelas,
        title: m.title,
        published: !m.published,
        sections: m.sections,
        htmlFull: m.htmlFull,
      });
      if (json.ok) {
        setList((prev) => (prev ? prev.map((x) => (x.id === m.id ? { ...x, published: !m.published } : x)) : prev));
        toast(
          m.published
            ? `Materi “${m.title}” disembunyikan — siswa tidak lagi melihatnya.`
            : `Materi “${m.title}” ditampilkan kembali ke siswa.`,
        );
      } else {
        toast('Gagal mengubah tampilan materi.', 'error');
      }
    } catch {
      toast('Tidak dapat terhubung ke server.', 'error');
    }
    setBusy(false);
  };

  // ---------- tampilan ----------
  if (form) {
    return (
      <MateriFormView
        form={form}
        setForm={setForm}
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
      {/* v4.8 KEPALA KANON — pola sama dengan seluruh tab panel guru
          (tile ikon + judul + tombol aksi); tidak lagi membungkus
          seluruh halaman dalam satu kartu raksasa */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 basis-72 items-center gap-2.5 sm:gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-fuchsia-500 to-fuchsia-600 text-white sm:h-11 sm:w-11 sm:rounded-2xl">
            <BookOpen className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden />
          </span>
          <div className="min-w-0">
            <h2 className="text-15 font-bold leading-tight text-slate-900 sm:text-lg dark:text-slate-100">Materi</h2>
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button variant="outline" size="sm" onClick={() => void load()} aria-label="Muat ulang daftar materi">
            <RefreshCw className="h-4 w-4" aria-hidden />
          </Button>
          <Button
            size="sm"
            className="font-bold"
            onClick={() => {
              setMsg(null);
              setForm(emptyForm(kelasAktif));
            }}
          >
            <Plus className="h-4 w-4" aria-hidden /> Materi Baru
          </Button>
        </div>
      </div>

      {/* pemilih kelas + ringkasan jumlah — satu kartu filter ringkas */}
      <section className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-surface p-3.5 dark:border-slate-800 dark:bg-slate-900">
        <KelasTabs kelas={kelasAktif} onChange={setKelasAktif} label="Pilih kelas materi" />
        {listKelas && listKelas.length > 0 && (
          <p className="text-xs font-semibold text-slate-400 dark:text-slate-500">
            {listKelas.length} materi ·{' '}
            <span className="text-emerald-700 dark:text-emerald-400">{listKelas.filter((m) => m.published).length} tampil</span>
            {' · '}
            {listKelas.filter((m) => !m.published).length} disembunyikan
          </p>
        )}
      </section>

        {/* v4.18 — pesan aksi kini via TOAST (terlihat jelas di mana
            pun guru berada); pesan inline hanya dipakai di formulir */}

        {!list && <BrandLoader size="sm" label="Memuat…" />}

        {listKelas && listKelas.length === 0 && (
          <div className="rounded-2xl border-2 border-dashed border-slate-300 p-8 text-center dark:border-slate-700">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-fuchsia-100 text-fuchsia-600 dark:bg-fuchsia-950/60 dark:text-fuchsia-300" aria-hidden>
              <BookOpen className="h-6 w-6" />
            </span>
            <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">Belum ada materi Kelas {kelasAktif}</p>
            <p className="mx-auto mt-1 max-w-sm text-13 font-medium leading-relaxed text-slate-400 dark:text-slate-500">
              Susun materi pertamamu — tulis terstruktur, tempel HTML dari AI lain, atau buat draf lewat Generate AI.
            </p>
            <Button
              size="sm"
              className="mt-3.5 font-bold"
              onClick={() => {
                setMsg(null);
                setForm(emptyForm(kelasAktif));
              }}
            >
              <Plus className="h-4 w-4" aria-hidden /> Materi Baru
            </Button>
          </div>
        )}

        {/* v5.0 KARTU MATERI — bersih & jelas:
            · JUDUL SAJA tanpa chip deskripsi di bawahnya (permintaan
              guru: hapus deskripsi di tiap judul);
            · status tampil/sembunyi dibedakan WARNA kartu: TAMPIL =
              rel fuchsia penuh warna · SEMBUNYI = kartu abu-abu
              (rel & nomor kelabu, judul meredup) — terlihat sekali
              lirik mana yang belum dirilis ke siswa;
            · aksi tetap warna (tombolnya tetap berfungsi walau
              disembunyikan). Grid 2 kolom laptop · 3 monitor lebar. */}
        {listKelas && listKelas.length > 0 && (
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 2xl:grid-cols-3">
            {listKelas.map((m, i) => (
              <div
                key={m.id}
                className={`hover-lift group relative flex flex-col overflow-hidden rounded-2xl border transition-colors dark:border-slate-700 ${
                  m.published
                    ? 'border-slate-200 bg-surface dark:bg-slate-900'
                    : 'border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800/50'
                }`}
              >
                {/* rel aksen kiri — fuchsia saat TAMPIL, kelabu saat
                    SEMBUNYI (sinyal warna utama kartu) */}
                <span
                  className={`absolute inset-y-0 left-0 w-1 ${
                    m.published
                      ? 'bg-gradient-to-b from-fuchsia-400 to-fuchsia-600'
                      : 'bg-slate-300 dark:bg-slate-600'
                  }`}
                  aria-hidden
                />
                <div className="flex flex-1 items-start gap-3 py-3.5 pr-3.5 pl-5">
                  {/* nomor urut besar — kelabu redup saat disembunyikan */}
                  <span
                    className={`mt-0.5 shrink-0 text-2xl leading-none font-extrabold tabular-nums transition-colors ${
                      m.published
                        ? 'text-slate-200 group-hover:text-fuchsia-300 dark:text-slate-400 dark:group-hover:text-fuchsia-500/50'
                        : 'text-slate-300 dark:text-slate-400'
                    }`}
                    aria-hidden
                  >
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1">
                    {/* ketuk judul materi → pratinjau tampilan siswa
                        (v5.0: tanpa chip deskripsi di bawah judul) */}
                    <button
                      type="button"
                      onClick={() =>
                        onPreviewMateri({
                          target: `custom:${m.id}`,
                          kelas: m.kelas,
                          title: m.title,
                          ringkasan: '',
                        })
                      }
                      aria-label={`Pratinjau materi ${m.title}${m.published ? '' : ' (disembunyikan dari siswa)'} — tampilan siswa`}
                      className="group/judul block w-full rounded-lg text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-500"
                    >
                      <span
                        className={`line-clamp-2 text-15 leading-snug font-bold transition-colors ${
                          m.published
                            ? 'text-slate-800 group-hover/judul:text-fuchsia-700 dark:text-slate-100 dark:group-hover/judul:text-fuchsia-300'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {m.title}
                      </span>
                    </button>
                  </div>
                </div>
                {/* aksi — tombol ghost ringan, satu baris rapat di bawah */}
                <div className="flex items-center justify-end gap-0.5 border-t border-slate-100 px-2.5 py-1.5 dark:border-slate-800">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-10 w-10 rounded-xl text-slate-500 hover:text-slate-900 md:h-9 md:w-9 dark:text-slate-400 dark:hover:text-white"
                    disabled={busy || i === 0}
                    onClick={() => void moveMateri(m.id, 'up')}
                    aria-label={`Naikkan urutan materi ${m.title}`}
                    title="Naikkan urutan (tampil lebih awal ke siswa)"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="h-4.5 w-4.5"><path d="M12 19V5M5 12l7-7 7 7" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-10 w-10 rounded-xl text-slate-500 hover:text-slate-900 md:h-9 md:w-9 dark:text-slate-400 dark:hover:text-white"
                    disabled={busy || i === listKelas.length - 1}
                    onClick={() => void moveMateri(m.id, 'down')}
                    aria-label={`Turunkan urutan materi ${m.title}`}
                    title="Turunkan urutan (tampil lebih akhir ke siswa)"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="h-4.5 w-4.5"><path d="M12 5v14M19 12l-7 7-7-7" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </Button>
                  <span className="mx-1 h-5 w-px shrink-0 bg-slate-200 dark:bg-slate-700" aria-hidden />
                  <Button
                    variant="ghost"
                    size="icon"
                    className={`h-10 w-10 rounded-xl md:h-9 md:w-9 ${
                      m.published
                        ? 'text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/60'
                        : 'text-slate-400 hover:bg-slate-100 dark:text-slate-500 dark:hover:bg-slate-700'
                    }`}
                    disabled={busy}
                    onClick={() => void togglePublish(m)}
                    aria-label={m.published ? `Sembunyikan materi ${m.title}` : `Tampilkan materi ${m.title}`}
                    title={m.published ? 'Tampil ke siswa — klik untuk menyembunyikan' : 'Disembunyikan — klik untuk menampilkan'}
                  >
                    {m.published ? <Eye className="h-4.5 w-4.5" aria-hidden /> : <EyeOff className="h-4.5 w-4.5" aria-hidden />}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-10 w-10 rounded-xl text-slate-500 hover:text-slate-900 md:h-9 md:w-9 dark:text-slate-400 dark:hover:text-white"
                    onClick={() => setForm(toForm(m))}
                    aria-label={`Ubah materi ${m.title}`}
                    title="Ubah isi materi"
                  >
                    <Pencil className="h-4.5 w-4.5" aria-hidden />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-10 w-10 rounded-xl text-rose-700 hover:bg-rose-50 hover:text-rose-600 md:h-9 md:w-9 dark:text-rose-400 dark:hover:bg-rose-950/60"
                    onClick={() => setConfirmItem({ id: m.id, title: m.title })}
                    aria-label={`Hapus materi ${m.title}`}
                    title="Hapus materi"
                  >
                    <Trash2 className="h-4.5 w-4.5" aria-hidden />
                  </Button>
                </div>
              </div>
            ))}

            {/* v4.8 KARTU TAMBAH — sel terakhir grid bergaris putus:
                ruang kosong jadi pintasan membuat materi baru */}
            <button
              type="button"
              onClick={() => {
                setMsg(null);
                setForm(emptyForm(kelasAktif));
              }}
              className="group flex min-h-28 flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-slate-300 p-4 text-center transition-colors hover:border-fuchsia-400 hover:bg-fuchsia-50/50 dark:border-slate-600 dark:hover:border-fuchsia-500 dark:hover:bg-fuchsia-950/20"
              aria-label="Buat materi baru"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-400 transition-colors group-hover:bg-fuchsia-100 group-hover:text-fuchsia-600 dark:bg-slate-800 dark:group-hover:bg-fuchsia-950/60 dark:group-hover:text-fuchsia-300">
                <Plus className="h-5 w-5" aria-hidden />
              </span>
              <span className="text-13 font-semibold text-slate-500 group-hover:text-fuchsia-600 dark:text-slate-400 dark:group-hover:text-fuchsia-300">Materi Baru</span>
              <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">ketuk untuk menyusun</span>
            </button>
          </div>
        )}

      <Dialog open={confirmItem !== null} onOpenChange={(o) => !o && setConfirmItem(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Hapus materi ini?</DialogTitle>
            <DialogDescription>
              {confirmItem && (
                <>
                  Materi <b>“{confirmItem.title}”</b> akan hilang dari kelas terkait dan tidak bisa dikembalikan.
                  Latihan yang terpasang pada materi ini juga ikut terhapus.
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
    </div>
  );
}

// ============================================================
// Tampilan form (buat/ubah)
// ============================================================

/** Input tautan video YouTube dengan umpan balik langsung:
 *  tautan dikenali → chip hijau “siap diputar”; tidak dikenali →
 *  pesan perbaikan. Kosong = tanpa video. */
function VideoUrlInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const trimmed = value.trim();
  const ok = trimmed ? parseYouTubeId(trimmed) !== null : false;
  const bad = trimmed ? !ok : false;
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">{label}</p>
      <div className="relative">
        <YoutubeLogo
          className="pointer-events-none absolute left-3 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-rose-600"
          weight="fill"
          aria-hidden
        />
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Tempel tautan YouTube"
          maxLength={300}
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          aria-label={label}
          className={`h-11 rounded-xl pl-10 pr-10 ${
            bad
              ? 'border-rose-400 focus-visible:ring-rose-400 dark:border-rose-600'
              : ok
                ? 'border-emerald-400 focus-visible:ring-emerald-400 dark:border-emerald-600'
                : ''
          }`}
        />
        {trimmed && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Hapus tautan video"
            className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        )}
      </div>
      {ok && (
        <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden /> Tautan dikenali — siswa memutarnya langsung di halaman materi.
        </p>
      )}
      {bad && (
        <p className="flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
          <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden /> Tautan belum dikenali — gunakan tautan YouTube (youtube.com/watch?v=… atau youtu.be/…).
        </p>
      )}
    </div>
  );
}

function MateriFormView({
  form,
  setForm,
  busy,
  msg,
  setMsg,
  onSave,
  onCancel,
}: {
  form: MateriForm;
  setForm: (f: MateriForm) => void;
  busy: boolean;
  msg: { text: string; ok: boolean } | null;
  setMsg: (m: { text: string; ok: boolean } | null) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  const update = (patch: Partial<MateriForm>) => setForm({ ...form, ...patch });
  const updateSection = (i: number, patch: Partial<SectionForm>) => {
    const sections = form.sections.map((s, j) => (j === i ? { ...s, ...patch } : s));
    update({ sections });
  };
  const updateContoh = (si: number, ci: number, patch: Partial<ContohForm>) => {
    const sections = form.sections.map((s, j) =>
      j === si ? { ...s, contoh: s.contoh.map((c, k) => (k === ci ? { ...c, ...patch } : c)) } : s,
    );
    update({ sections });
  };

  // ---------- generate AI selektif ----------
  /** 'submateri' | index sub-materi untuk 'contoh' */
  const [aiDialog, setAiDialog] = useState<{ kind: 'submateri' } | { kind: 'contoh'; sectionIdx: number } | null>(null);
  /** konfirmasi batal — hanya bila form sudah terisi sesuatu */
  const [confirmBatal, setConfirmBatal] = useState(false);
  const [aiFocus, setAiFocus] = useState('');
  const [aiCount, setAiCount] = useState(2);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiStage, setAiStage] = useState('');
  const [aiProgress, setAiProgress] = useState(0);
  const aiTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(
    () => () => {
      if (aiTimerRef.current) clearInterval(aiTimerRef.current);
    },
    [],
  );

  /** jalankan permintaan AI selektif → tempel hasilnya ke form */
  const runAiExtra = async () => {
    if (!aiDialog || aiBusy) return;
    const judulMateri = form.title.trim();
    if (judulMateri.length < 3) {
      setMsg({ text: 'Isi dulu Judul Materi (minimal 3 karakter) — AI memakainya sebagai konteks.', ok: false });
      return;
    }
    if (aiDialog.kind === 'contoh' && !form.sections[aiDialog.sectionIdx]?.judul.trim()) {
      setMsg({ text: 'Isi dulu judul sub-materi tujuan sebelum minta contoh soal AI.', ok: false });
      return;
    }
    setAiBusy(true);
    setAiStage('Memulai…');
    setAiProgress(8);
    // simulasi kemajuan halus selagi menunggu server
    if (aiTimerRef.current) clearInterval(aiTimerRef.current);
    aiTimerRef.current = setInterval(() => {
      setAiProgress((p) => Math.min(90, p + Math.max(0.4, (90 - p) * 0.02)));
    }, 500);

    const payload =
      aiDialog.kind === 'submateri'
        ? {
            kind: 'submateri',
            kelas: form.kelas,
            topic: judulMateri,
            existingTitles: form.sections.map((s) => s.judul.trim()).filter(Boolean),
            notes: aiFocus.trim() || undefined,
          }
        : {
            kind: 'contoh',
            kelas: form.kelas,
            topic: judulMateri,
            sectionJudul: form.sections[aiDialog.sectionIdx].judul.trim(),
            sectionPenjelasan: form.sections[aiDialog.sectionIdx].penjelasan.trim() || undefined,
            existingSoal: form.sections[aiDialog.sectionIdx].contoh.map((c) => c.soal.trim()).filter(Boolean),
            count: aiCount,
            notes: aiFocus.trim() || undefined,
          };

    const result = await runGenerateExtra(payload, (stage, p) => {
      setAiStage(stage);
      setAiProgress((prev) => Math.max(prev, Math.min(95, p)));
    });
    if (aiTimerRef.current) {
      clearInterval(aiTimerRef.current);
      aiTimerRef.current = null;
    }
    setAiBusy(false);

    if ('error' in result) {
      setMsg({ text: result.error, ok: false });
      return;
    }
    if (result.kind === 'submateri') {
      // tempel sebagai sub-materi baru (mode terstruktur)
      const newSection: SectionForm = {
        judul: result.section.judul,
        mode: 'terstruktur',
        penjelasan: result.section.penjelasan,
        html: '',
        rumus: (result.section.rumus ?? []).join('\n'),
        image: result.section.image ?? '',
        videoUrl: result.section.videoUrl ?? '',
        contoh: (result.section.contoh ?? []).map((c) => ({
          soal: c.soal,
          langkah: c.langkah.join('\n'),
          jawaban: c.jawaban,
        })),
      };
      if (newSection.contoh.length === 0) newSection.contoh = [emptyContoh()];
      setForm({ ...form, sections: [...form.sections, newSection] });
      setMsg({ text: `Sub-materi baru “${result.section.judul}” dari AI ditempelkan di bawah — periksa & edit sesukamu.`, ok: true });
    } else {
      // tempel contoh soal ke sub-materi tujuan
      const si = (aiDialog as { kind: 'contoh'; sectionIdx: number }).sectionIdx;
      const added = result.contoh.map((c) => ({
        soal: c.soal,
        langkah: c.langkah.join('\n'),
        jawaban: c.jawaban,
      }));
      const sections = form.sections.map((s, j) =>
        j === si ? { ...s, contoh: [...s.contoh.filter((c) => c.soal.trim()), ...added] } : s,
      );
      setForm({ ...form, sections });
      setMsg({ text: `${added.length} contoh soal baru dari AI ditempelkan ke sub-materi “${form.sections[si].judul}” — periksa jawabannya.`, ok: true });
    }
    setAiDialog(null);
    setAiFocus('');
  };

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-2xl border border-slate-200 bg-surface p-4 md:p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
            <BookOpen className="h-5 w-5 text-fuchsia-600" aria-hidden />
            {form.id ? 'Ubah Materi' : 'Materi Baru'}
          </h2>
          <Button variant="ghost" size="icon" onClick={onCancel} aria-label="Batal dan kembali ke daftar">
            <X className="h-5 w-5" aria-hidden />
          </Button>
        </div>

        {/* pengaturan dasar — v4.5: kelas & judul BERSEBELAHAN di laptop
            (dua isian pendek tidak perlu bertumpuk memakan tinggi) */}
        <div className="mt-4 flex flex-col gap-3">
          <div className="grid gap-3 lg:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label>Untuk Kelas</Label>
              <div className="flex gap-2" role="radiogroup" aria-label="Pilih kelas">
              {([7, 8, 9] as KelasId[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={form.kelas === k}
                  onClick={() => update({ kelas: k })}
                  className={`h-11 flex-1 rounded-xl text-sm font-semibold transition-colors ${
                    form.kelas === k
                      ? 'bg-emerald-600 text-white'
                      : 'bg-page text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  Kelas {k}
                </button>
              ))}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="materi-title">Judul Materi</Label>
              <Input
                id="materi-title"
                value={form.title}
                onChange={(e) => update({ title: e.target.value })}
                placeholder="Judul materi"
                maxLength={90}
                className="h-11 rounded-xl"
              />
            </div>
          </div>

          {/* format isi materi: terstruktur vs satu HTML penuh */}
          <div className="flex flex-col gap-1.5">
            <Label id="materi-mode-label">Format Isi Materi</Label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" role="radiogroup" aria-labelledby="materi-mode-label">
              {(
                [
                  { id: 'terstruktur' as MateriMode, label: 'Terstruktur', desc: 'Bagian per bagian: penjelasan, rumus, contoh soal' },
                  { id: 'html-full' as MateriMode, label: 'HTML Penuh', desc: 'Satu dokumen HTML utuh — tempelan dari AI lain' },
                ]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={form.mode === m.id}
                  title={m.desc}
                  onClick={() => update({ mode: m.id })}
                  className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-13 font-semibold transition-colors ${
                    form.mode === m.id
                      ? 'bg-emerald-600 text-white'
                      : 'bg-page text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {m.id === 'html-full' ? <Code className="mr-1 inline h-4 w-4" aria-hidden /> : null}
                  {m.label}
                </button>
              ))}
            </div>
            <p className="text-xs font-semibold text-slate-400 dark:text-slate-500">
              {form.mode === 'html-full'
                ? 'Seluruh materi menjadi SATU halaman HTML — cocok menempel materi jadi dari AI lain. Sub-materi terstruktur dinonaktifkan.'
                : 'Materi tersusun bagian per bagian — penjelasan, rumus, video, dan contoh soal per sub-materi.'}
            </p>
            {form.mode === 'html-full' && form.sections.length > 0 && (
              <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold leading-relaxed text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                Perhatian: sub-materi terstruktur yang sudah kamu tulis TIDAK ikut tersimpan selama
                mode HTML Penuh aktif. Kembali ke mode Terstruktur bila tidak ingin kehilangan isinya.
              </p>
            )}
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

      {/* mode HTML penuh: satu dokumen HTML utuh untuk seluruh materi */}
      {form.mode === 'html-full' && (
        <section className="rounded-2xl border border-slate-200 bg-surface p-4 md:p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <Code className="h-4.5 w-4.5 text-violet-600" aria-hidden />
              Materi HTML Penuh
              <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                1 halaman utuh
              </span>
            </h3>
          </div>
          <p className="mt-1 text-13 leading-relaxed text-slate-500 dark:text-slate-400">
            Tempel seluruh materi (dari AI lain atau template) sebagai satu dokumen HTML. Siswa melihat
            tampilan bertingkat otomatis: <b>h2</b> jadi kartu judul, <b>h3</b> sub-bagian; kartu khusus:{' '}
            <b>dm-rumus</b>, <b>dm-soal</b>, <b>dm-jawaban</b>, <b>dm-label</b>, <b>dm-tips</b>,{' '}
            <b>dm-penting</b>. Soal latihan tetap bisa dipasang seperti biasa.
          </p>
          <div className="mt-3">
            <HtmlSectionEditor index={0} value={form.htmlFull} onChange={(v) => update({ htmlFull: v })} fullLabel="HTML materi penuh" />
          </div>
        </section>
      )}

      {/* sub-materi */}
      {form.mode !== 'html-full' && form.sections.map((s, i) => (
        <section key={i} className="rounded-2xl border border-slate-200 bg-surface p-4 md:p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              {s.mode === 'html' ? <Code className="h-4.5 w-4.5 text-violet-600" aria-hidden /> : null}
              Sub-materi {i + 1}
              {s.mode === 'html' && (
                <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                  Mode HTML
                </span>
              )}
            </h3>
            <div className="flex gap-1.5">
              {/* AI selektif: tambah contoh soal untuk sub-materi INI saja */}
              <Button
                variant="outline"
                size="sm"
                className="h-8 font-bold text-fuchsia-700 dark:text-fuchsia-300"
                onClick={() => {
                  setAiFocus('');
                  setAiCount(2);
                  setAiDialog({ kind: 'contoh', sectionIdx: i });
                }}
                title="AI menambahkan contoh soal untuk sub-materi ini saja — bagian lain tidak diubah"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden /> Contoh Soal (AI)
              </Button>
              {form.sections.length > 1 && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-rose-600 dark:text-rose-400"
                  onClick={() => update({ sections: form.sections.filter((_, j) => j !== i) })}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden /> Hapus
                </Button>
              )}
            </div>
          </div>

          <div className="mt-3 flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`sec-${i}-judul`}>Judul Sub-materi</Label>
              <Input
                id={`sec-${i}-judul`}
                value={s.judul}
                onChange={(e) => updateSection(i, { judul: e.target.value })}
                placeholder="Judul sub-materi"
                maxLength={80}
                className="h-11 rounded-xl"
              />
            </div>

            {/* pilih mode isi: terstruktur vs HTML tempelan */}
            <div className="flex flex-col gap-1.5">
              <Label>Isi Sub-materi</Label>
              <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Mode isi sub-materi">
                <button
                  type="button"
                  role="radio"
                  aria-checked={s.mode === 'terstruktur'}
                  onClick={() => updateSection(i, { mode: 'terstruktur' })}
                  className={`h-11 rounded-xl text-13 font-semibold transition-colors ${
                    s.mode === 'terstruktur'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-page text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  Terstruktur (form)
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={s.mode === 'html'}
                  onClick={() => updateSection(i, { mode: 'html' })}
                  className={`h-11 rounded-xl text-13 font-semibold transition-colors ${
                    s.mode === 'html'
                      ? 'bg-violet-600 text-white'
                      : 'bg-page text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  HTML (tempel dari AI)
                </button>
              </div>
              <p className="text-xs leading-relaxed text-slate-400 dark:text-slate-500">
                {s.mode === 'html'
                  ? 'Tempel HTML dari AI lain — tampilan siswa otomatis bertingkat (h2 kartu judul, h3 sub-bagian). Kartu khusus: <b>dm-rumus</b> (rumus), <b>dm-soal</b> (contoh soal), <b>dm-jawaban</b>, <b>dm-label</b>, <b>dm-tips</b>, <b>dm-penting</b>. Ada template siap-salin di bawah.'
                  : 'Isi lewat form: penjelasan, rumus, gambar, video & contoh soal berpembahasan.'}
              </p>
            </div>

            {s.mode === 'html' ? (
              <HtmlSectionEditor
                index={i}
                value={s.html}
                onChange={(v) => updateSection(i, { html: v })}
              />
            ) : (
              <>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={`sec-${i}-penjelasan`}>Penjelasan</Label>
                  <Textarea
                    id={`sec-${i}-penjelasan`}
                    value={s.penjelasan}
                    onChange={(e) => updateSection(i, { penjelasan: e.target.value })}
                    placeholder="Penjelasan"
                    rows={4}
                    className="min-h-24"
                  />
                </div>
                {/* rumus penting (opsional) — tampil sebagai kotak rumus di siswa */}
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={`sec-${i}-rumus`}>Rumus Penting (opsional)</Label>
                  <Textarea
                    id={`sec-${i}-rumus`}
                    value={s.rumus}
                    onChange={(e) => updateSection(i, { rumus: e.target.value })}
                    placeholder={'Satu rumus per baris'}
                    rows={3}
                    className="min-h-20 font-mono text-13"
                  />
                  <p className="text-xs leading-relaxed text-slate-400 dark:text-slate-500">
                    Siswa melihat rumus ini di kotak “Rumus Penting” — tulis dengan notasi biasa (− × ÷ √ ² ³), maks 10 baris.
                  </p>
                </div>
                {/* gambar semat (opsional) — diagram/ilustrasi untuk membantu siswa */}
                <ImageUpload
                  label={`Gambar Sub-materi ${i + 1} (opsional)`}
                  value={s.image || undefined}
                  onChange={(v) => updateSection(i, { image: v ?? '' })}
                />

                {/* tautan video YouTube (opsional) — diputar siswa lewat pemutar ringan */}
                <VideoUrlInput
                  label={`Video YouTube Sub-materi ${i + 1} (opsional)`}
                  value={s.videoUrl}
                  onChange={(v) => updateSection(i, { videoUrl: v })}
                />

                {/* contoh soal dalam sub-materi ini */}
                <div className="flex flex-col gap-2.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Contoh Soal ({s.contoh.length})
                  </p>
                  {s.contoh.map((c, j) => (
                    <div key={j} className="rounded-xl border border-slate-200 bg-inset p-3 dark:border-slate-700 dark:bg-slate-800">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">Contoh {j + 1}</span>
                        {s.contoh.length > 1 && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-rose-600 dark:text-rose-400"
                            onClick={() => updateSection(i, { contoh: s.contoh.filter((_, k) => k !== j) })}
                            aria-label={`Hapus contoh ${j + 1}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden />
                          </Button>
                        )}
                      </div>
                      <div className="mt-2 flex flex-col gap-2">
                        <Input
                          value={c.soal}
                          onChange={(e) => updateContoh(i, j, { soal: e.target.value })}
                          placeholder="Soal"
                          className="h-10 rounded-xl font-bold"
                          aria-label={`Soal contoh ${j + 1} sub-materi ${i + 1}`}
                        />
                        <Textarea
                          value={c.langkah}
                          onChange={(e) => updateContoh(i, j, { langkah: e.target.value })}
                          placeholder={'Pembahasan\nSatu langkah per baris'}
                          rows={3}
                          className="min-h-20"
                          aria-label={`Pembahasan contoh ${j + 1} sub-materi ${i + 1}`}
                        />
                        <Input
                          value={c.jawaban}
                          onChange={(e) => updateContoh(i, j, { jawaban: e.target.value })}
                          placeholder="Jawaban"
                          className="h-10 rounded-xl font-bold"
                          aria-label={`Jawaban contoh ${j + 1} sub-materi ${i + 1}`}
                        />
                      </div>
                    </div>
                  ))}
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-9 self-start font-bold"
                    onClick={() => updateSection(i, { contoh: [...s.contoh, emptyContoh()] })}
                  >
                    <Plus className="h-4 w-4" aria-hidden /> Tambah Contoh Soal
                  </Button>
                </div>
              </>
            )}
          </div>
        </section>
      ))}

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
        <div className="flex flex-col gap-2 sm:flex-row">
          {/* batal — buang draf & kembali ke daftar materi */}
          <Button
            variant="outline"
            className="h-12 rounded-xl font-bold text-rose-600 dark:text-rose-400"
            onClick={() => {
              if (form.id || form.title.trim() || form.sections.some((s) => s.judul.trim() || s.penjelasan.trim())) {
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
            className="h-12 flex-1 rounded-xl font-bold text-fuchsia-700 dark:text-fuchsia-300"
            onClick={() => {
              setAiFocus('');
              setAiDialog({ kind: 'submateri' });
            }}
            title="AI menambahkan SATU sub-materi baru di akhir — materi lain tidak diubah"
          >
            <Wand2 className="h-5 w-5" aria-hidden /> Sub-materi Baru (AI)
          </Button>
          <Button
            variant="outline"
            className="h-12 flex-1 rounded-xl font-bold"
            onClick={() => {
              setMsg(null);
              update({ sections: [...form.sections, emptySection()] });
            }}
          >
            <Plus className="h-5 w-5" aria-hidden /> Sub-materi Baru (form)
          </Button>
          <Button className="h-12 flex-1 rounded-xl font-bold sm:flex-none sm:px-8" onClick={onSave} disabled={busy}>
            {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Save className="h-5 w-5" aria-hidden />}
            Simpan Materi
          </Button>
        </div>
      </div>

      {/* dialog konfirmasi batal — cegah kehilangan draf tak sengaja */}
      <Dialog open={confirmBatal} onOpenChange={setConfirmBatal}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Batalkan {form.id ? 'perubahan' : 'pembuatan materi'}?</DialogTitle>
            <DialogDescription>
              {form.id
                ? 'Perubahan yang belum disimpan akan dibuang dan kamu kembali ke daftar. Materi yang sudah tersimpan tidak terpengaruh.'
                : 'Seluruh isian form materi (judul, sub-materi, contoh soal) akan dibuang dan tidak tersimpan.'}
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

      {/* dialog AI selektif (sub-materi baru / contoh soal) */}
      <Dialog open={aiDialog !== null} onOpenChange={(o) => !aiBusy && !o && setAiDialog(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wand2 className="h-5 w-5 text-fuchsia-600" aria-hidden />
              {aiDialog?.kind === 'submateri' ? 'Tambah Sub-materi dengan AI' : 'Tambah Contoh Soal dengan AI'}
            </DialogTitle>
            <DialogDescription>
              {aiDialog?.kind === 'submateri'
                ? 'AI menuliskan SATU sub-materi baru (judul, penjelasan, rumus, contoh soal) yang ditempelkan di akhir materi — bagian lain TIDAK diubah. Setelah ditempel, kamu tetap bisa mengedit semuanya.'
                : `AI menambahkan contoh soal untuk sub-materi ${
                    aiDialog && aiDialog.kind === 'contoh' ? `“${form.sections[aiDialog.sectionIdx]?.judul || `(belum berjudul)`}”` : 'ini'
                  } saja — bagian lain TIDAK diubah.`}
            </DialogDescription>
          </DialogHeader>

          {aiDialog?.kind === 'contoh' && (
            <div className="flex flex-col gap-1.5">
              <Label>Jumlah contoh baru</Label>
              <div className="flex gap-2" role="radiogroup" aria-label="Jumlah contoh">
                {[1, 2, 3, 4].map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={aiCount === n}
                    onClick={() => setAiCount(n)}
                    className={`h-10 flex-1 rounded-xl text-sm font-semibold transition-colors ${
                      aiCount === n
                        ? 'bg-fuchsia-600 text-white'
                        : 'bg-page text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ai-focus">
              Arah / Fokus <span className="font-semibold text-slate-400">(opsional)</span>
            </Label>
            <Textarea
              id="ai-focus"
              value={aiFocus}
              onChange={(e) => setAiFocus(e.target.value)}
              placeholder="Permintaan khusus (opsional)"
              rows={2}
              maxLength={400}
            />
          </div>

          {aiBusy && (
            <div role="status" aria-live="polite">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-fuchsia-700 dark:text-fuchsia-300">{aiStage || 'Menyusun…'}</p>
                <p className="text-sm font-semibold tabular-nums text-fuchsia-700 dark:text-fuchsia-300">{Math.round(aiProgress)}%</p>
              </div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-fuchsia-500 to-violet-500 transition-[width] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]"
                  style={{ width: `${Math.max(4, Math.min(100, aiProgress))}%` }}
                />
              </div>
              <p className="mt-1.5 text-xs font-semibold text-fuchsia-600/80 dark:text-fuchsia-400/80">
                Bisa memakan waktu hingga 1 menit — jangan tutup tab ini.
              </p>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setAiDialog(null)} disabled={aiBusy}>
              Batal
            </Button>
            <Button className="font-bold" onClick={() => void runAiExtra()} disabled={aiBusy}>
              {aiBusy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Sparkles className="h-4 w-4" aria-hidden />}
              {aiBusy ? 'Menyusun…' : 'Generate'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============================================================
// Editor HTML sub-materi (mode "tempel dari AI lain")
// ============================================================

function HtmlSectionEditor({
  index,
  value,
  onChange,
  fullLabel,
}: {
  index: number;
  value: string;
  onChange: (v: string) => void;
  /** label a11y bila dipakai untuk materi HTML penuh (bukan sub-materi) */
  fullLabel?: string;
}) {
  const [showPreview, setShowPreview] = useState(false);
  const [copied, setCopied] = useState(false);

  /** Isi kotak HTML dengan template LANGSUNG (tanpa clipboard) —
   *  jauh lebih praktis: guru tinggal mengedit isinya. */
  const gunakanTemplate = () => {
    if (value.trim() && value.trim() !== MATERI_HTML_TEMPLATE.trim()) {
      const ganti = window.confirm('Ganti isi kotak HTML dengan template? Tulisan yang sudah ada akan tertimpa.');
      if (!ganti) return;
    }
    onChange(MATERI_HTML_TEMPLATE);
    setShowPreview(true); // langsung tunjukkan bentuk jadinya
  };

  /** Salin template ke clipboard — untuk diedit di AI lain dulu. */
  const copyTemplate = async () => {
    try {
      await navigator.clipboard.writeText(MATERI_HTML_TEMPLATE);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard tidak tersedia — isi kotak langsung sebagai cadangan
      gunakanTemplate();
    }
  };

  const safeHtml = useMemo(() => sanitizeMateriHtmlDeep(value), [value]);

  return (
    <div className="flex flex-col gap-2.5">
      {/* bilah alat: gunakan template + salin + pratinjau */}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          className="h-9 rounded-xl font-bold"
          onClick={gunakanTemplate}
          title="Isi kotak dengan template struktur HTML siap edit (judul, rumus, contoh soal)"
        >
          <ClipboardText className="h-4 w-4" aria-hidden /> Gunakan Template
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-9 rounded-xl font-bold text-slate-500"
          onClick={() => void copyTemplate()}
          title="Salin template ke clipboard — tempel ke AI lain (ChatGPT/Gemini) untuk diedit dulu"
        >
          {copied ? (
            <>
              <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden /> Tersalin!
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" aria-hidden /> Salin
            </>
          )}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-9 rounded-xl font-bold text-slate-500"
          onClick={() => setShowPreview((p) => !p)}
          aria-expanded={showPreview}
        >
          {showPreview ? 'Sembunyikan Pratinjau' : 'Pratinjau'}
        </Button>
        {value.trim() && (
          <Button
            variant="ghost"
            size="sm"
            className="h-9 rounded-xl font-bold text-rose-600 dark:text-rose-400"
            onClick={() => onChange('')}
            title="Kosongkan kotak HTML"
          >
            <Trash2 className="h-4 w-4" aria-hidden /> Kosongkan
          </Button>
        )}
      </div>

      {/* kotak tempel HTML */}
      <Textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={'Tempel HTML di sini — hasil dari AI lain (ChatGPT, Gemini, dsb.) bisa langsung ditempel, formatnya otomatis dirapikan saat tampil ke siswa. Atau klik “Salin Template” di atas sebagai titik awal.'}
        rows={12}
        maxLength={40_000}
        spellCheck={false}
        aria-label={fullLabel ?? `HTML sub-materi ${index + 1}`}
        className="min-h-56 font-mono text-13 leading-relaxed"
      />
      <p className="flex items-center gap-1.5 text-xs leading-relaxed text-slate-400 dark:text-slate-500">
        <Code className="h-3.5 w-3.5 shrink-0" aria-hidden />
        Elemen berbahaya (script, iframe, event handler) otomatis dibuang saat disimpan. Teks biasa
        tanpa tag juga boleh — tetap tampil rapi. Maks 40.000 karakter.
      </p>

      {/* pratinjau — seperti tampilan siswa */}
      {showPreview && (
        <div className="rounded-2xl border-2 border-dashed border-violet-300 p-3.5 dark:border-violet-800">
          <p className="text-xs font-semibold uppercase tracking-wider text-violet-600 dark:text-violet-400">
            Pratinjau (seperti tampilan siswa)
          </p>
          {safeHtml ? (
            <div className="materi-html mt-2 rounded-xl bg-inset p-3 dark:bg-slate-800" dangerouslySetInnerHTML={{ __html: safeHtml }} />
          ) : (
            <p className="mt-2 text-xs font-semibold text-slate-400 dark:text-slate-500">
              Belum ada HTML untuk dipratinjau — tempel dulu di kotak atas.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
