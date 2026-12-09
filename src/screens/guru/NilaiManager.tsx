'use client';

// ============================================================
// DUNIA MATEMATIKA — Tab "Nilai Siswa" panel guru (v4)
// Rekap nilai per SISWA × MATERI dalam TABEL HTML asli dengan
// FILTER GAYA EXCEL LANGSUNG DI HEADER TABEL:
//   • tiap kolom bisa DIURUTKAN (klik judul kolom ⇅)
//   • tiap kolom punya FILTER CORONG (funnel): daftar nilai
//     bercentang (ala AutoFilter), rentang angka (min–maks)
//   • baris pertama (Nama Siswa) BEKU saat menggulir ke samping
// FITur:
//   • seksi ULANGAN & LATIHAN dipisah (tab di atas tabel)
//   • jumlah PERCOBAAN · nilai TERTINGGI · status Tuntas vs KKM
//   • riwayat TIAP PERCOBAAN + detail jawaban per soal
//   • HAPUS PERCOBAAN = kesempatan siswa TERBUKA KEMBALI
//     (2 percobaan terhapus → siswa bisa mengerjakan 2x lagi)
//   • Ekspor rekap Excel/PDF (per siswa / per materi / per latihan)
//   • Log Atur Ulang · Atur KKM
// ============================================================

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowsUpDown,
  ChartColumn,
  Check,
  ChevronDown,
  Download,
  Funnel,
  History,
  Loader2,
  Pencil,
  RefreshCw,
  Save,
  Search,
  Target,
  Trash2,
  X,
} from '@/lib/icons';
import { Button } from '@/components/ui/button';
import { BrandLoader } from '@/components/ui/BrandLoader';
import { SkeletonNilai } from '@/components/ui/Skeleton';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import SegmentedTabs from '@/components/ui/SegmentedTabs';
import { StatCard } from '@/components/ui/StatCard';
import ExportNilai from '@/components/guru/nilai/ExportNilai';
import {
  attemptsMax,
  formatNilai,
  isTuntas,
  KKM_MAX,
  KKM_MIN,
  normalizeStudentKelas,
  normalizeStudentName,
  paketTitleInMateri,
  titleCaseStudent,
  type AttemptAnswer,
  type KelasId,
  type LatihanAttemptView,
  type LatihanKind,
  type LatihanWithAttempts,
  type ResetLogView,
} from '@/lib/content/types';
import { getKkmMap } from '@/lib/fb/data';
import { setKkmValue } from '@/lib/fb/guru-data';
import { deleteAttempt, getNilai, updateAttemptKelas } from '@/lib/fb/guru-nilai';
import { getIdentitas } from '@/lib/fb/app-settings';
import type { ExportIdentitas } from '@/lib/export/xlsx';

// ---------- gaya kecil ----------

function nilaiTone(score: number, kkm?: number): string {
  if (isTuntas(score, kkm)) return 'text-emerald-700 dark:text-emerald-300';
  return 'text-rose-700 dark:text-rose-300';
}

function statusChipTuntas(score: number, kkm?: number): string {
  return isTuntas(score, kkm)
    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
    : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300';
}

function statusChipBelum(): string {
  return 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300';
}

/** waktu relatif singkat */
function waktuLalu(iso: string): string {
  const d = new Date(iso);
  const diff = Date.now() - d.getTime();
  const mnt = Math.floor(diff / 60000);
  if (mnt < 1) return 'baru saja';
  if (mnt < 60) return `${mnt} mnt lalu`;
  const jam = Math.floor(mnt / 60);
  if (jam < 24) return `${jam} jam lalu`;
  const hari = Math.floor(jam / 24);
  if (hari === 1) return 'Kemarin';
  if (hari < 7) return `${hari} hari lalu`;
  return tanggalPendek(iso);
}

function tanggalPendek(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}

/** jumlah kolom tabel rekap (dipakai colSpan baris riwayat) */
const JUMLAH_KOLOM = 7;

// ---------- agregasi rekap ----------

/** satu baris rekap = satu siswa pada satu latihan/ulangan */
interface RekapRow {
  key: string;
  nama: string;
  kelasNorm: string;
  latihanId: string;
  latihanTitle: string;
  kind: LatihanKind;
  kkm?: number;
  percobaan: number;
  tertinggi: number;
  terakhirNilai: number;
  terakhirAt: string;
  attempts: LatihanAttemptView[]; // urut lama → baru
}

function susunRekap(data: LatihanWithAttempts[]): RekapRow[] {
  const rows: RekapRow[] = [];
  for (const l of data) {
    if (l.attempts.length === 0) continue;
    const perSiswa = new Map<string, LatihanAttemptView[]>();
    for (const a of l.attempts) {
      const key = `${normalizeStudentName(a.studentName)}__${normalizeStudentKelas(a.studentKelas)}`;
      const cur = perSiswa.get(key);
      if (cur) cur.push(a);
      else perSiswa.set(key, [a]);
    }
    for (const [key, list] of perSiswa) {
      const sorted = [...list].sort((a, b) => a.finishedAt.localeCompare(b.finishedAt));
      const last = sorted[sorted.length - 1];
      rows.push({
        key: `${key}__${l.id}`,
        nama: titleCaseStudent(last.studentName),
        kelasNorm: normalizeStudentKelas(last.studentKelas),
        latihanId: l.id,
        latihanTitle: l.title,
        kind: l.kind,
        kkm: l.kkm,
        percobaan: sorted.length,
        tertinggi: Math.max(...sorted.map((a) => a.score)),
        terakhirNilai: last.score,
        terakhirAt: last.finishedAt,
        attempts: sorted,
      });
    }
  }
  return rows;
}

// ---------- filter gaya Excel (per kolom, di header tabel) ----------

type SortKey = 'nama' | 'kelas' | 'latihan' | 'percobaan' | 'tertinggi';
type SortDir = 'asc' | 'desc';
type JenisTab = 'semua' | 'latihan' | 'ulangan';

interface FilterState {
  /** daftar nama terpilih — kosong = semua (ala centang AutoFilter) */
  nama: string[];
  /** daftar kelas terpilih — kosong = semua */
  kelas: string[];
  /** daftar latihan/ulangan terpilih — kosong = semua */
  latihanId: string[];
  /** daftar jumlah percobaan terpilih ("1", "2", …) — kosong = semua */
  percobaan: string[];
  /** rentang nilai tertinggi */
  tertinggi: { min: string; max: string };
  /** status terpilih — kosong = semua */
  status: string[];
  sortKey: SortKey;
  sortDir: SortDir;
}

const FILTER_AWAL: FilterState = {
  nama: [],
  kelas: [],
  latihanId: [],
  percobaan: [],
  tertinggi: { min: '', max: '' },
  status: [],
  sortKey: 'nama',
  sortDir: 'asc',
};

/** opsi daftar nilai untuk popover filter (label + jumlah baris) */
interface FilterOpsi {
  value: string;
  label: string;
  count: number;
}

// ============================================================

export default function NilaiManager() {
  const [data, setData] = useState<LatihanWithAttempts[] | null>(null);
  const [resetLogs, setResetLogs] = useState<ResetLogView[] | null>(null);
  const [identitas, setIdentitas] = useState<ExportIdentitas>({ namaSekolah: '', namaGuru: '', kota: '' });
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState<FilterState>({ ...FILTER_AWAL });
  /** seksi nilai: ULANGAN & LATIHAN dipisah — tab di atas tabel */
  const [jenisTab, setJenisTab] = useState<JenisTab>('semua');
  /** kolom yang popover-nya terbuka ('nama' | 'kelas' | 'latihan' | 'percobaan' | 'tertinggi' | 'status') */
  const [popover, setPopover] = useState<{ col: string; anchor: HTMLButtonElement } | null>(null);

  // ---------- dialog Atur KKM ----------
  const [kkmOpen, setKkmOpen] = useState(false);
  const [kkmValues, setKkmValues] = useState<Record<number, number> | null>(null);
  /** v7.2.0 — KKM SATU UNTUK SEMUA KELAS: satu masukan tunggal */
  const [kkmDrafts, setKkmDrafts] = useState<Record<number, string>>({});
  const [kkmBusy, setKkmBusy] = useState(false);
  const [kkmMsg, setKkmMsg] = useState<{ text: string; ok: boolean } | null>(null);

  // ---------- dialog ekspor / detail / konfirmasi / ubah kelas ----------
  const [exportOpen, setExportOpen] = useState(false);
  const [openRow, setOpenRow] = useState<string | null>(null);
  const [detailAttempt, setDetailAttempt] = useState<{ attempt: LatihanAttemptView; title: string; prompts: string[] } | null>(null);
  const [confirmDel, setConfirmDel] = useState<LatihanAttemptView | null>(null);
  const [logOpen, setLogOpen] = useState(false);
  /** dialog ubah kelas — koreksi salah ketik kelas siswa pada satu latihan/ulangan */
  const [ubahKelas, setUbahKelas] = useState<RekapRow | null>(null);

  const load = useCallback(async () => {
    setData(null);
    setResetLogs(null);
    try {
      const [json, ident] = await Promise.all([getNilai(), getIdentitas()]);
      if (json.ok && json.data) {
        setData(json.data);
        setResetLogs(json.resetLogs ?? []);
      } else {
        setMsg({ text: json.error ?? 'Nilai tidak dapat dimuat.', ok: false });
        setData([]);
      }
      setIdentitas(ident);
    } catch {
      setMsg({ text: 'Tidak dapat terhubung ke server.', ok: false });
      setData([]);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- pemuatan data sekali setelah mount (sumber eksternal Firestore)
    void load();
  }, [load]);

  // ---------- KKM ----------
  const loadKkm = useCallback(async () => {
    setKkmValues(null);
    setKkmMsg(null);
    try {
      const map = await getKkmMap();
      const values = ([7, 8, 9] as KelasId[]).map((kelas) => ({ kelas, value: map[kelas] }));
      setKkmValues(Object.fromEntries(values.map((d) => [d.kelas, d.value])));
      // v7.2.0: satu masukan — pakai nilai pertama yang terisi (biasanya sama semua)
      const pertama = values.find((d) => typeof d.value === 'number');
      setKkmDrafts({ 7: pertama ? String(pertama.value) : '' });
    } catch {
      setKkmValues({});
    }
  }, []);

  const bukaKkm = async () => {
    setKkmOpen(true);
    await loadKkm();
  };

  const simpanKkm = async () => {
    setKkmMsg(null);
    // v7.2.0 — SATU nilai untuk semua kelas (permintaan: KKM pasti sama)
    const raw = (kkmDrafts[7] ?? '').trim();
    const num = Number(raw);
    if (!/^\d{1,3}$/.test(raw) || !Number.isFinite(num) || num < KKM_MIN || num > KKM_MAX) {
      setKkmMsg({ text: `KKM harus angka ${KKM_MIN}–${KKM_MAX}.`, ok: false });
      return;
    }
    setKkmBusy(true);
    try {
      for (const k of [7, 8, 9] as KelasId[]) {
        if (kkmValues && kkmValues[k] === num) continue;
        const json = await setKkmValue(k, num);
        if (!json.ok) {
          setKkmMsg({ text: json.error ?? `Gagal menyimpan KKM Kelas ${k}.`, ok: false });
          setKkmBusy(false);
          return;
        }
        setKkmValues((v) => (v ? { ...v, [k]: num } : v));
      }
      setKkmMsg({ text: 'KKM sekolah tersimpan — berlaku untuk semua kelas.', ok: true });
      await load();
    } catch {
      setKkmMsg({ text: 'Tidak dapat terhubung ke server.', ok: false });
    }
    setKkmBusy(false);
  };

  // ---------- data turunan ----------
  const semuaLatihan = useMemo(
    () => (data ?? []).filter((l) => l.attempts.length > 0),
    [data],
  );
  const rekapAll = useMemo(() => susunRekap(data ?? []), [data]);

  /** opsi filter per kolom — dihitung dari seluruh rekap (ala AutoFilter Excel) */
  const opsiNama = useMemo<FilterOpsi[]>(() => {
    const m = new Map<string, number>();
    for (const r of rekapAll) m.set(r.nama, (m.get(r.nama) ?? 0) + 1);
    return [...m.entries()].map(([value, count]) => ({ value, label: value, count })).sort((a, b) => a.label.localeCompare(b.label, 'id'));
  }, [rekapAll]);

  const opsiKelas = useMemo<FilterOpsi[]>(() => {
    const m = new Map<string, number>();
    for (const r of rekapAll) m.set(r.kelasNorm, (m.get(r.kelasNorm) ?? 0) + 1);
    return [...m.entries()].map(([value, count]) => ({ value, label: value, count })).sort((a, b) => a.label.localeCompare(b.label));
  }, [rekapAll]);

  const opsiLatihan = useMemo<FilterOpsi[]>(() => {
    const rows = jenisTab === 'semua' ? rekapAll : rekapAll.filter((r) => r.kind === jenisTab);
    const m = new Map<string, { label: string; count: number }>();
    for (const r of rows) {
      const cur = m.get(r.latihanId);
      if (cur) cur.count += 1;
      else m.set(r.latihanId, { label: `${r.kind === 'ulangan' ? 'Ulangan' : 'Latihan'} — ${paketTitleInMateri(r.latihanTitle)}`, count: 1 });
    }
    return [...m.entries()].map(([value, v]) => ({ value, label: v.label, count: v.count })).sort((a, b) => a.label.localeCompare(b.label, 'id'));
  }, [rekapAll, jenisTab]);

  /** opsi jumlah percobaan — daftar centang seperti filter kelas */
  const opsiPercobaan = useMemo<FilterOpsi[]>(() => {
    const m = new Map<string, number>();
    for (const r of rekapAll) m.set(String(r.percobaan), (m.get(String(r.percobaan)) ?? 0) + 1);
    return [...m.entries()]
      .map(([value, count]) => ({ value, label: `${value}x percobaan`, count }))
      .sort((a, b) => Number(a.value) - Number(b.value));
  }, [rekapAll]);

  /** rekap sesuai JENIS TAB + SELURUH filter aktif */
  const rekapRows = useMemo(() => {
    const numAtau = (v: string): number | null => {
      const t = v.trim();
      if (t === '') return null;
      const n = Number(t);
      return Number.isFinite(n) ? n : null;
    };
    const nilaiMin = numAtau(filter.tertinggi.min);
    const nilaiMax = numAtau(filter.tertinggi.max);
    let rows = rekapAll.filter((r) => {
      if (jenisTab !== 'semua' && r.kind !== jenisTab) return false;
      if (filter.nama.length > 0 && !filter.nama.includes(r.nama)) return false;
      if (filter.kelas.length > 0 && !filter.kelas.includes(r.kelasNorm)) return false;
      if (filter.latihanId.length > 0 && !filter.latihanId.includes(r.latihanId)) return false;
      if (filter.percobaan.length > 0 && !filter.percobaan.includes(String(r.percobaan))) return false;
      if (nilaiMin !== null && r.tertinggi < nilaiMin) return false;
      if (nilaiMax !== null && r.tertinggi > nilaiMax) return false;
      if (filter.status.length > 0) {
        const tuntas = isTuntas(r.tertinggi, r.kkm);
        if (filter.status.includes('tuntas') !== tuntas && filter.status.includes('belum') !== !tuntas) return false;
      }
      return true;
    });
    const dir = filter.sortDir === 'asc' ? 1 : -1;
    rows = rows.sort((a, b) => {
      switch (filter.sortKey) {
        case 'kelas':
          return a.kelasNorm.localeCompare(b.kelasNorm) * (dir === 1 ? 1 : -1) || a.nama.localeCompare(b.nama, 'id');
        case 'latihan':
          return a.latihanTitle.localeCompare(b.latihanTitle, 'id') * (dir === 1 ? 1 : -1) || a.kelasNorm.localeCompare(b.kelasNorm) || a.nama.localeCompare(b.nama, 'id');
        case 'percobaan':
          return (a.percobaan - b.percobaan) * dir || a.nama.localeCompare(b.nama, 'id');
        case 'tertinggi':
          return (a.tertinggi - b.tertinggi) * dir || a.nama.localeCompare(b.nama, 'id');
        default:
          return a.kelasNorm === b.kelasNorm ? a.nama.localeCompare(b.nama, 'id') * (dir === 1 ? 1 : -1) : a.kelasNorm.localeCompare(b.kelasNorm);
      }
    });
    return rows;
  }, [rekapAll, filter, jenisTab]);

  const adaFilter =
    filter.nama.length > 0 ||
    filter.kelas.length > 0 ||
    filter.latihanId.length > 0 ||
    filter.percobaan.length > 0 ||
    filter.tertinggi.min.trim() !== '' ||
    filter.tertinggi.max.trim() !== '' ||
    filter.status.length > 0 ||
    filter.sortKey !== FILTER_AWAL.sortKey ||
    filter.sortDir !== FILTER_AWAL.sortDir;

  // ---------- ringkasan ----------
  // v4: empat angka ini dihitung SEKALI per data/filter berubah —
  // dulu diulang di setiap render (termasuk tiap ketikan filter)
  const { totalPengerjaan, totalSiswa, tuntasRows, persenTuntas } = useMemo(() => {
    const pengerjaan = rekapAll.reduce((n, r) => n + r.percobaan, 0);
    const siswa = new Set(rekapAll.map((r) => r.key.split('__').slice(0, 2).join('__'))).size;
    const tuntas = rekapRows.filter((r) => isTuntas(r.tertinggi, r.kkm)).length;
    return {
      totalPengerjaan: pengerjaan,
      totalSiswa: siswa,
      tuntasRows: tuntas,
      persenTuntas: rekapRows.length > 0 ? (tuntas / rekapRows.length) * 100 : null,
    };
  }, [rekapAll, rekapRows]);
  /** jumlah baris per jenis (untuk tab) */
  const jumlahPerJenis = useMemo(() => {
    const latihan = rekapAll.filter((r) => r.kind === 'latihan').length;
    return { semua: rekapAll.length, latihan, ulangan: rekapAll.length - latihan };
  }, [rekapAll]);

  // ---------- aksi ----------
  const hapusAttempt = async (id: string) => {
    setConfirmDel(null);
    setBusy(true);
    try {
      const json = await deleteAttempt(id);
      if (json.ok) {
        setMsg({
          text: 'Percobaan dihapus — kesempatan siswa terbuka kembali (tercatat di Log Atur Ulang).',
          ok: true,
        });
        await load();
      } else {
        setMsg({ text: json.error ?? 'Gagal menghapus percobaan.', ok: false });
      }
    } catch {
      setMsg({ text: 'Tidak dapat terhubung ke server.', ok: false });
    }
    setBusy(false);
  };

  const judulLatihan = (r: RekapRow) => paketTitleInMateri(r.latihanTitle);

  /** simpan kelas baru untuk satu baris rekap (semua percobaan siswa ikut pindah) */
  const simpanKelasBaru = async (r: RekapRow, kelasBaru: string) => {
    setBusy(true);
    try {
      const namaNorm = normalizeStudentName(r.attempts[0]?.studentName ?? r.nama);
      const json = await updateAttemptKelas(r.latihanId, namaNorm, r.kelasNorm, kelasBaru);
      if (json.ok) {
        setMsg({
          text: `Kelas ${titleCaseStudent(r.nama)} diperbaiki menjadi ${normalizeStudentKelas(kelasBaru)} — ${json.jumlah ?? 0} percobaan dipindah (tercatat di Log Atur Ulang).`,
          ok: true,
        });
        setUbahKelas(null);
        await load();
      } else {
        setMsg({ text: json.error ?? 'Gagal mengubah kelas.', ok: false });
      }
    } catch {
      setMsg({ text: 'Tidak dapat terhubung ke server.', ok: false });
    }
    setBusy(false);
  };

  const ubahFilter = (patch: Partial<FilterState>) => setFilter({ ...filter, ...patch });

  /** toggle urutan kolom — klik judul kolom (ala Excel: klik header = urutkan) */
  const toggleSort = (key: SortKey) => {
    if (filter.sortKey === key) {
      ubahFilter({ sortDir: filter.sortDir === 'asc' ? 'desc' : 'asc' });
    } else {
      ubahFilter({ sortKey: key, sortDir: key === 'tertinggi' || key === 'percobaan' ? 'desc' : 'asc' });
    }
  };

  // ---------- render ----------
  return (
    <div className="flex flex-col gap-4">
      <HeaderNilai
        onKkm={() => void bukaKkm()}
        onExport={() => setExportOpen(true)}
        onReload={() => void load()}
        bisaExport={rekapAll.length > 0}
      />

      {msg && (
        <p
          role="status"
          className={`rounded-xl px-3 py-2 text-xs font-semibold ${
            msg.ok
              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
              : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
          }`}
        >
          {msg.text}
        </p>
      )}

      {/* v4.9 — kerangka meniru kartu ringkasan + tabel rekap nilai */}
      {!data && <SkeletonNilai />}

      {data && (
        <>
          <RingkasanNilai
            totalSiswa={totalSiswa}
            totalPengerjaan={totalPengerjaan}
            tuntasRows={tuntasRows}
            totalRows={rekapRows.length}
            persenTuntas={persenTuntas}
          />

          {/* baris kendali ringkas: seksi jenis + CHIP KELAS PARALEL (v3.4 —
              pilih spesifik 7A/7B/… sekali klik, tanpa buka corong) +
              reset filter + jumlah baris. Filter lain tetap di header tabel. */}
          <div className="flex flex-wrap items-center gap-2">
            <SegmentedTabs
              value={jenisTab}
              onChange={(t) => {
                setJenisTab(t);
                // pilihan latihan dari seksi lain tidak berlaku lagi — bersihkan
                if (filter.latihanId.length > 0) setFilter({ ...filter, latihanId: [] });
              }}
              ariaLabel="Bagian nilai: semua, latihan, atau ulangan"
              size="sm"
              options={[
                { value: 'semua', label: 'Semua' },
                { value: 'latihan', label: `Latihan (${jumlahPerJenis.latihan})` },
                { value: 'ulangan', label: `Ulangan (${jumlahPerJenis.ulangan})` },
              ]}
            />
            {opsiKelas.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter cepat kelas paralel">
                {opsiKelas.map((o) => {
                  const aktif = filter.kelas.length === 1 && filter.kelas[0] === o.value;
                  return (
                    <button
                      key={o.value}
                      type="button"
                      onClick={() => ubahFilter({ kelas: aktif ? [] : [o.value] })}
                      aria-pressed={aktif}
                      title={`${o.count} baris di kelas ${o.label}`}
                      className={`rounded-xl px-2.5 py-1 text-xs font-semibold transition-colors ${
                        aktif
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700'
                      }`}
                    >
                      {o.label}
                    </button>
                  );
                })}
              </div>
            )}
            {adaFilter && (
              <Button
                variant="ghost"
                size="sm"
                className="h-8 shrink-0 rounded-xl px-3 text-xs font-semibold text-slate-500"
                onClick={() => setFilter({ ...FILTER_AWAL })}
              >
                <X className="h-3.5 w-3.5" aria-hidden /> Reset filter
              </Button>
            )}
            <span className="ml-auto hidden text-xs font-semibold text-slate-400 sm:block">
              {rekapRows.length} baris · klik judul kolom untuk mengurutkan · corong untuk memfilter
            </span>
          </div>

          {rekapRows.length === 0 ? (
            <p className="rounded-2xl border-2 border-dashed border-slate-300 p-6 text-center text-13 font-semibold text-slate-400 dark:border-slate-700 dark:text-slate-500">
              {rekapAll.length === 0
                ? 'Belum ada siswa yang mengumpulkan jawaban. Bagikan kode akses latihan/ulangan supaya siswa mulai mengerjakan.'
                : jenisTab === 'ulangan' && jumlahPerJenis.ulangan === 0
                  ? 'Belum ada nilai ULANGAN — belum ada siswa yang mengerjakan ulangan. Buat ulangan di tab Latihan, lalu bagikan kodenya.'
                  : jenisTab === 'latihan' && jumlahPerJenis.latihan === 0
                    ? 'Belum ada nilai LATIHAN — belum ada siswa yang mengerjakan latihan. Bagikan kode aksesnya ke siswamu.'
                    : 'Tidak ada baris yang cocok dengan filter — ubah atau reset filter di header tabel.'}
            </p>
          ) : (
            <TabelRekap
              rows={rekapRows}
              openKey={openRow}
              onToggleOpen={(k) => setOpenRow((cur) => (cur === k ? null : k))}
              onDetail={setDetailAttempt}
              onDelete={setConfirmDel}
              onUbahKelas={setUbahKelas}
              judulLatihan={judulLatihan}
              busy={busy}
              filter={filter}
              ubahFilter={ubahFilter}
              opsiNama={opsiNama}
              opsiKelas={opsiKelas}
              opsiLatihan={opsiLatihan}
              opsiPercobaan={opsiPercobaan}
              popover={popover}
              setPopover={setPopover}
              toggleSort={toggleSort}
            />
          )}

          {resetLogs && resetLogs.length > 0 && (
            <LogAturUlang logs={resetLogs} open={logOpen} onToggle={() => setLogOpen((v) => !v)} />
          )}
        </>
      )}

      {/* dialog KKM */}
      <DialogKkm
        open={kkmOpen}
        onOpenChange={setKkmOpen}
        values={kkmValues}
        drafts={kkmDrafts}
        setDrafts={setKkmDrafts}
        busy={kkmBusy}
        msg={kkmMsg}
        onSimpan={() => void simpanKkm()}
      />

      {/* dialog ekspor */}
      <ExportNilai open={exportOpen} onClose={() => setExportOpen(false)} data={semuaLatihan} identitas={identitas} />

      {/* detail jawaban */}
      {detailAttempt && (
        <DetailJawaban
          attempt={detailAttempt.attempt}
          title={detailAttempt.title}
          prompts={detailAttempt.prompts}
          kkm={semuaLatihan.find((l) => l.id === detailAttempt.attempt.latihanId)?.kkm}
          onClose={() => setDetailAttempt(null)}
        />
      )}

      {/* konfirmasi hapus satu percobaan — slot kesempatan TERBUKA KEMBALI */}
      <Dialog open={confirmDel !== null} onOpenChange={(o) => !o && setConfirmDel(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Hapus percobaan ini?</DialogTitle>
            <DialogDescription>
              {confirmDel ? (
                <>
                  Percobaan <b>{titleCaseStudent(confirmDel.studentName)}</b> ({confirmDel.studentKelas}) — nilai{' '}
                  {formatNilai(confirmDel.score)} akan dihapus permanen.{' '}
                  <b>Kesempatan siswa terbuka kembali otomatis</b>: 1 percobaan terhapus = siswa bisa mengerjakan{' '}
                  1x lagi; bila seluruh percobaannya terhapus, siswa bisa mengerjakan penuh dari awal. Tindakan ini
                  tercatat di Log Atur Ulang.
                </>
              ) : null}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setConfirmDel(null)}>
              Batal
            </Button>
            <Button variant="destructive" disabled={busy} onClick={() => confirmDel && void hapusAttempt(confirmDel.id)}>
              <Trash2 className="h-4 w-4" aria-hidden /> Hapus
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* dialog ubah kelas — koreksi salah ketik kelas siswa */}
      {ubahKelas && (
        <DialogUbahKelas
          row={ubahKelas}
          opsiKelas={opsiKelas.map((o) => o.value)}
          busy={busy}
          onSimpan={(kelasBaru) => void simpanKelasBaru(ubahKelas, kelasBaru)}
          onTutup={() => setUbahKelas(null)}
        />
      )}
    </div>
  );
}

// ============================================================
// SUBKOMPONEN — kepala, ringkasan, tabel + filter header, riwayat, log
// ============================================================

function HeaderNilai({ onKkm, onExport, onReload, bisaExport }: { onKkm: () => void; onExport: () => void; onReload: () => void; bisaExport: boolean }) {
  return (
    /* v4.18: flex-wrap — di layar sempit (≤360px) tombol aksi melipat
       rapi ke baris kedua, bukan meluber keluar layar (bug lama: grup
       tombol shrink-0 overflow 16px di 320px) */
    <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-600 text-white sm:h-11 sm:w-11 sm:rounded-2xl">
        <ChartColumn className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden />
      </span>
      <div className="min-w-0 flex-1 basis-40">
        <h2 className="text-15 font-bold leading-tight text-slate-900 sm:text-lg dark:text-slate-100">Nilai Siswa</h2>
      </div>
      <div className="flex shrink-0 gap-1.5">
        <Button
          size="sm"
          className="h-8 rounded-xl px-2.5 font-bold sm:h-9 sm:px-4"
          onClick={onKkm}
          title="Atur KKM (nilai minimum Tuntas) tiap kelas"
        >
          <Target className="h-4 w-4 sm:mr-1.5" aria-hidden />
          <span className="hidden sm:inline">Atur KKM</span>
          <span className="sm:hidden">KKM</span>
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="h-8 rounded-xl px-2.5 font-bold sm:h-9 sm:px-4"
          onClick={onExport}
          disabled={!bisaExport}
          title="Ekspor rekap nilai ke berkas Excel / PDF (per siswa / materi / latihan)"
        >
          <Download className="h-4 w-4 sm:mr-1.5" aria-hidden />
          <span className="hidden sm:inline">Ekspor Nilai</span>
          <span className="sm:hidden">Ekspor</span>
        </Button>
        <Button variant="ghost" size="sm" className="h-10 w-10 text-slate-400 md:h-9 md:w-9" onClick={onReload} aria-label="Muat ulang nilai">
          <RefreshCw className="h-4 w-4" aria-hidden />
        </Button>
      </div>
    </div>
  );
}

function RingkasanNilai({
  totalSiswa,
  totalPengerjaan,
  tuntasRows,
  totalRows,
  persenTuntas,
}: {
  totalSiswa: number;
  totalPengerjaan: number;
  tuntasRows: number;
  totalRows: number;
  persenTuntas: number | null;
}) {
  const cards = [
    { label: 'Siswa', value: String(totalSiswa), sub: 'nama berbeda' },
    { label: 'Percobaan', value: String(totalPengerjaan), sub: 'total pengumpulan' },
    { label: 'Tuntas', value: persenTuntas === null ? '—' : `${formatNilai(persenTuntas)}%`, sub: `${tuntasRows}/${totalRows} baris ≥ KKM` },
    { label: 'Baris Tampil', value: String(totalRows), sub: 'sesuai filter' },
  ];
  return (
    <div className="anim-stagger grid grid-cols-4 gap-2 sm:gap-2.5">
      {cards.map((c) => (
        <StatCard
          key={c.label}
          label={c.label}
          value={c.value}
          sub={c.sub}
          subClassName="hidden sm:block"
        />
      ))}
    </div>
  );
}

// ============================================================
// FILTER POPOVER — gaya AutoFilter Excel, dirender via portal
// supaya tidak terpotong wadah tabel yang bisa digulir
// ============================================================

function FilterPopover({
  anchor,
  title,
  onClose,
  children,
}: {
  anchor: HTMLButtonElement;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const popRef = useRef<HTMLDivElement>(null);
  const [pos] = useState(() => {
    const r = anchor.getBoundingClientRect();
    const W = 288; // lebar popover (w-72)
    const vw = window.innerWidth;
    const left = Math.min(Math.max(8, r.left + r.width / 2 - W / 2), vw - W - 8);
    const below = r.bottom + 6;
    // bila tak muat di bawah (perkiraan tinggi konten) → tampilkan ke atas
    const top = below + 340 > window.innerHeight ? Math.max(8, r.top - 346) : below;
    return { left, top };
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    // gulir DI LUAR popover (tabel/laman) menutup popover — seperti Excel,
    // dropdown terikat posisi header. Gulir DI DALAM popover (daftar nama
    // panjang) TIDAK menutup — itulah satu-satunya cara melihat daftar.
    const onScroll = (e: Event) => {
      if (popRef.current && e.target instanceof Node && popRef.current.contains(e.target)) return;
      onClose();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [onClose]);

  return createPortal(
    <>
      {/* lapisan penangkap klik di luar */}
      <div className="fixed inset-0 z-40" onClick={onClose} aria-hidden />
      <div
        ref={popRef}
        role="dialog"
        aria-label={`Filter ${title}`}
        className="fixed z-50 w-72 rounded-2xl border border-slate-200 bg-surface p-3 dark:border-slate-700 dark:bg-slate-900"
        style={{ left: pos.left, top: pos.top }}
      >
        <div className="mb-2 flex items-center gap-2">
          <Funnel className="h-4 w-4 text-emerald-700 dark:text-emerald-400" aria-hidden />
          <p className="min-w-0 flex-1 truncate text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
            Filter {title}
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup filter"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
        <div className="nice-scroll max-h-72 overflow-y-auto">{children}</div>
      </div>
    </>,
    document.body,
  );
}

/** daftar nilai bercentang + pencarian — ala AutoFilter Excel */
function OpsiCentang({
  opsi,
  terpilih,
  onToggle,
  onSemua,
  searchable = true,
  placeholder = 'Cari…',
}: {
  opsi: FilterOpsi[];
  terpilih: string[];
  onToggle: (v: string) => void;
  onSemua: () => void;
  searchable?: boolean;
  placeholder?: string;
}) {
  const [q, setQ] = useState('');
  const needle = q.trim().toLowerCase();
  const tampil = needle ? opsi.filter((o) => o.label.toLowerCase().includes(needle)) : opsi;
  const semuaOn = terpilih.length === 0;
  return (
    <div className="flex flex-col gap-2">
      {searchable && (
        <div className="relative">
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={placeholder}
            className="h-9 rounded-xl pl-8 text-13"
            aria-label={placeholder}
          />
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" aria-hidden />
        </div>
      )}
      <button
        type="button"
        onClick={onSemua}
        disabled={semuaOn}
        className="flex h-7 items-center justify-center gap-1 rounded-lg text-xs font-semibold text-slate-500 transition-colors hover:bg-slate-50 disabled:opacity-40 dark:hover:bg-slate-800/70"
      >
        <Check className="h-3.5 w-3.5" aria-hidden /> Tampilkan semua (tanpa filter)
      </button>
      <ul className="flex flex-col">
        {tampil.map((o) => {
          const aktif = terpilih.includes(o.value);
          return (
            <li key={o.value}>
              <label className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/70">
                <input
                  type="checkbox"
                  checked={aktif}
                  onChange={() => onToggle(o.value)}
                  className="h-4 w-4 cursor-pointer accent-emerald-600"
                />
                <span className="min-w-0 flex-1 truncate text-xs font-semibold text-slate-700 dark:text-slate-200" title={o.label}>
                  {o.label}
                </span>
                <span className="shrink-0 text-xs font-semibold tabular-nums text-slate-400">{o.count}</span>
              </label>
            </li>
          );
        })}
        {tampil.length === 0 && (
          <li className="px-2 py-2 text-center text-xs font-semibold text-slate-400">Tidak ada nilai yang cocok.</li>
        )}
      </ul>
      {terpilih.length > 0 && (
        <p className="px-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
          {terpilih.length} dipilih — sisanya disembunyikan
        </p>
      )}
    </div>
  );
}

/** rentang angka (min–maks) — ala Excel Number Filters */
function OpsiRentang({
  min,
  maks,
  labelSatuan,
  onTerapkan,
  onKosongkan,
}: {
  min: string;
  maks: string;
  labelSatuan: string;
  onTerapkan: (min: string, maks: string) => void;
  onKosongkan: () => void;
}) {
  const [dMin, setDMin] = useState(min);
  const [dMaks, setDMaks] = useState(maks);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <label className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">Minimum {labelSatuan}</span>
          <Input
            value={dMin}
            onChange={(e) => setDMin(e.target.value.replace(/[^\d]/g, '').slice(0, 3))}
            inputMode="numeric"
            placeholder="0"
            className="h-9 rounded-xl text-center text-13 font-semibold tabular-nums"
            aria-label={`Nilai minimum ${labelSatuan}`}
          />
        </label>
        <span className="mt-4 text-slate-300 dark:text-slate-400" aria-hidden>–</span>
        <label className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">Maksimum {labelSatuan}</span>
          <Input
            value={dMaks}
            onChange={(e) => setDMaks(e.target.value.replace(/[^\d]/g, '').slice(0, 3))}
            inputMode="numeric"
            placeholder="100"
            className="h-9 rounded-xl text-center text-13 font-semibold tabular-nums"
            aria-label={`Nilai maksimum ${labelSatuan}`}
          />
        </label>
      </div>
      <div className="flex gap-1.5">
        <Button size="sm" className="h-8 flex-1 rounded-xl text-xs font-semibold" onClick={() => onTerapkan(dMin, dMaks)}>
          Terapkan
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="h-8 rounded-xl text-xs font-semibold"
          onClick={() => {
            setDMin('');
            setDMaks('');
            onKosongkan();
          }}
        >
          Kosongkan
        </Button>
      </div>
    </div>
  );
}

// ============================================================
// HEADER KOLOM — urutkan (klik judul) + corong filter (popover)
// ============================================================

interface PopoverState {
  col: string;
  anchor: HTMLButtonElement;
}

/** tombol corong filter — terbuka popover per kolom */
function TombolCorong({
  col,
  label,
  aktif,
  popover,
  setPopover,
}: {
  col: string;
  label: string;
  aktif: number;
  popover: PopoverState | null;
  setPopover: (p: PopoverState | null) => void;
}) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        setPopover(popover?.col === col ? null : { col, anchor: e.currentTarget });
      }}
      aria-label={`Filter kolom ${label}`}
      aria-expanded={popover?.col === col}
      title={`Filter ${label}`}
      className={`relative flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-colors ${
        popover?.col === col
          ? 'bg-sky-100 text-sky-700 dark:bg-sky-900/60 dark:text-sky-300'
          : aktif > 0
            ? 'text-sky-700 dark:text-sky-400'
            : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
      }`}
    >
      <Funnel className="h-3.5 w-3.5" aria-hidden weight={aktif > 0 ? 'fill' : 'regular'} />
      {aktif > 0 && (
        <span className="absolute -right-1 -top-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-sky-600 px-0.5 text-xs font-semibold text-white dark:bg-sky-500">
          {aktif}
        </span>
      )}
    </button>
  );
}

/** kepala satu kolom: tombol urut + corong + popover isinya */
function KolomHeader({
  col,
  label,
  align = 'left',
  aktif,
  filter,
  popover,
  setPopover,
  onSort,
  children,
}: {
  col: SortKey;
  label: string;
  align?: 'left' | 'center';
  aktif: number;
  filter: FilterState;
  popover: PopoverState | null;
  setPopover: (p: PopoverState | null) => void;
  onSort: (key: SortKey) => void;
  children: React.ReactNode;
}) {
  const aktifSort = filter.sortKey === col;
  return (
    <div className="flex items-center gap-0.5">
      <button
        type="button"
        onClick={() => onSort(col)}
        title={`Urutkan menurut ${label}`}
        className={`flex min-w-0 items-center gap-1 rounded-md px-1 py-0.5 transition-colors hover:text-sky-700 dark:hover:text-sky-300 ${
          align === 'center' ? 'mx-auto justify-center' : ''
        } ${aktifSort ? 'text-sky-700 dark:text-sky-300' : ''}`}
      >
        <span className="truncate font-bold">{label}</span>
        {aktifSort ? (
          <ChevronDown className={`h-3 w-3 shrink-0 transition-transform ${filter.sortDir === 'asc' ? 'rotate-180' : ''}`} aria-hidden />
        ) : (
          <ArrowsUpDown className="h-3 w-3 shrink-0 opacity-40" aria-hidden />
        )}
      </button>
      <TombolCorong col={col} label={label} aktif={aktif} popover={popover} setPopover={setPopover} />
      {popover?.col === col && popover.anchor && (
        <FilterPopover anchor={popover.anchor} title={label} onClose={() => setPopover(null)}>
          {children}
        </FilterPopover>
      )}
    </div>
  );
}

// ============================================================
// TABEL REKAP — header beku + kolom nama beku + filter per kolom
// ============================================================

function TabelRekap({
  rows,
  openKey,
  onToggleOpen,
  onDetail,
  onDelete,
  onUbahKelas,
  judulLatihan,
  busy,
  filter,
  ubahFilter,
  opsiNama,
  opsiKelas,
  opsiLatihan,
  opsiPercobaan,
  popover,
  setPopover,
  toggleSort,
}: {
  rows: RekapRow[];
  openKey: string | null;
  onToggleOpen: (k: string) => void;
  onDetail: (a: { attempt: LatihanAttemptView; title: string; prompts: string[] }) => void;
  onDelete: (a: LatihanAttemptView) => void;
  onUbahKelas: (r: RekapRow) => void;
  judulLatihan: (r: RekapRow) => string;
  busy: boolean;
  filter: FilterState;
  ubahFilter: (patch: Partial<FilterState>) => void;
  opsiNama: FilterOpsi[];
  opsiKelas: FilterOpsi[];
  opsiLatihan: FilterOpsi[];
  opsiPercobaan: FilterOpsi[];
  popover: { col: string; anchor: HTMLButtonElement } | null;
  setPopover: (p: { col: string; anchor: HTMLButtonElement } | null) => void;
  toggleSort: (key: SortKey) => void;
}) {
  /** jumlah filter aktif per kolom (penanda pada corong) */
  const aktifKolom = {
    nama: filter.nama.length,
    kelas: filter.kelas.length,
    latihan: filter.latihanId.length,
    percobaan: filter.percobaan.length,
    tertinggi: (filter.tertinggi.min.trim() !== '' ? 1 : 0) + (filter.tertinggi.max.trim() !== '' ? 1 : 0),
    status: filter.status.length,
  };

  const thDasar = 'sticky top-0 z-10 bg-slate-100 px-2 py-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800 dark:text-slate-400';

  return (
    <div className="nice-scroll max-h-[68dvh] overflow-auto rounded-2xl border border-slate-200 bg-surface dark:border-slate-800 dark:bg-slate-900">
      {/* TABEL asli: header beku (atas) + kolom Nama beku (kiri) —
          semua kolom TAMPIL (gulir horizontal di HP, ala Excel) */}
      <table className="w-full min-w-[300px] border-collapse text-left md:min-w-0">
        <thead className="sticky top-0 z-20">
          <tr>
            <th scope="col" className={`${thDasar} sticky left-0 z-30 min-w-[170px] md:w-[210px]`}>
              <KolomHeader
                col="nama"
                label="Nama Siswa"
                aktif={aktifKolom.nama}
                filter={filter}
                popover={popover}
                setPopover={setPopover}
                onSort={toggleSort}
              >
                <OpsiCentang
                  opsi={opsiNama}
                  terpilih={filter.nama}
                  onToggle={(v) =>
                    ubahFilter({ nama: filter.nama.includes(v) ? filter.nama.filter((x) => x !== v) : [...filter.nama, v] })
                  }
                  onSemua={() => ubahFilter({ nama: [] })}
                  placeholder="Cari nama siswa…"
                />
              </KolomHeader>
            </th>
            <th scope="col" className={`${thDasar} min-w-[74px]`}>
              <KolomHeader
                col="kelas"
                label="Kelas"
                aktif={aktifKolom.kelas}
                filter={filter}
                popover={popover}
                setPopover={setPopover}
                onSort={toggleSort}
              >
                <OpsiCentang
                  opsi={opsiKelas}
                  terpilih={filter.kelas}
                  onToggle={(v) =>
                    ubahFilter({ kelas: filter.kelas.includes(v) ? filter.kelas.filter((x) => x !== v) : [...filter.kelas, v] })
                  }
                  onSemua={() => ubahFilter({ kelas: [] })}
                  searchable={false}
                />
              </KolomHeader>
            </th>
            <th scope="col" className={`${thDasar} min-w-[220px] md:w-[320px]`}>
              <KolomHeader
                col="latihan"
                label="Latihan / Ulangan"
                aktif={aktifKolom.latihan}
                filter={filter}
                popover={popover}
                setPopover={setPopover}
                onSort={toggleSort}
              >
                <OpsiCentang
                  opsi={opsiLatihan}
                  terpilih={filter.latihanId}
                  onToggle={(v) =>
                    ubahFilter({
                      latihanId: filter.latihanId.includes(v) ? filter.latihanId.filter((x) => x !== v) : [...filter.latihanId, v],
                    })
                  }
                  onSemua={() => ubahFilter({ latihanId: [] })}
                  placeholder="Cari latihan / ulangan…"
                />
              </KolomHeader>
            </th>
            <th scope="col" className={`${thDasar} min-w-[70px]`}>
              <KolomHeader
                col="percobaan"
                label="Perc."
                align="center"
                aktif={aktifKolom.percobaan}
                filter={filter}
                popover={popover}
                setPopover={setPopover}
                onSort={toggleSort}
              >
                <OpsiCentang
                  opsi={opsiPercobaan}
                  terpilih={filter.percobaan}
                  onToggle={(v) =>
                    ubahFilter({
                      percobaan: filter.percobaan.includes(v)
                        ? filter.percobaan.filter((x) => x !== v)
                        : [...filter.percobaan, v],
                    })
                  }
                  onSemua={() => ubahFilter({ percobaan: [] })}
                  searchable={false}
                />
              </KolomHeader>
            </th>
            <th scope="col" className={`${thDasar} min-w-[86px]`}>
              <KolomHeader
                col="tertinggi"
                label="Tertinggi"
                align="center"
                aktif={aktifKolom.tertinggi}
                filter={filter}
                popover={popover}
                setPopover={setPopover}
                onSort={toggleSort}
              >
                <OpsiRentang
                  min={filter.tertinggi.min}
                  maks={filter.tertinggi.max}
                  labelSatuan="nilai"
                  onTerapkan={(mn, mk) => ubahFilter({ tertinggi: { min: mn, max: mk } })}
                  onKosongkan={() => ubahFilter({ tertinggi: { min: '', max: '' } })}
                />
              </KolomHeader>
            </th>
            <th scope="col" className={`${thDasar} min-w-[96px]`}>
              <div className="flex items-center gap-0.5">
                <span className="truncate px-1 font-bold">Status</span>
                <TombolCorong
                  col="status"
                  label="Status"
                  aktif={aktifKolom.status}
                  popover={popover}
                  setPopover={setPopover}
                />
              </div>
              {popover?.col === 'status' && popover.anchor && (
                <FilterPopover anchor={popover.anchor} title="Status" onClose={() => setPopover(null)}>
                  <OpsiCentang
                    opsi={[
                      { value: 'tuntas', label: 'Tuntas (≥ KKM)', count: rows.filter((r) => isTuntas(r.tertinggi, r.kkm)).length },
                      { value: 'belum', label: 'Belum (< KKM)', count: rows.filter((r) => !isTuntas(r.tertinggi, r.kkm)).length },
                    ]}
                    terpilih={filter.status}
                    onToggle={(v) =>
                      ubahFilter({ status: filter.status.includes(v) ? filter.status.filter((x) => x !== v) : [...filter.status, v] })
                    }
                    onSemua={() => ubahFilter({ status: [] })}
                    searchable={false}
                  />
                </FilterPopover>
              )}
            </th>
            <th scope="col" className={`${thDasar} w-8`} aria-label="Buka riwayat" />
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
          {rows.map((r, i) => {
            const open = openKey === r.key;
            const tuntas = isTuntas(r.tertinggi, r.kkm);
            const zebra = i % 2 === 1;
            /** latar baris OPAC (bukan /transparan) — kolom nama BEKU
             *  harus menutupi sel yang menggulir di belakangnya */
            const rowBg = open
              ? 'bg-[#e4f0fd] dark:bg-[#152230]'
              : zebra
                ? 'bg-[#f1f6fc] dark:bg-[#1f2329]'
                : 'bg-surface dark:bg-slate-900';
            return (
              <Fragment key={r.key}>
                <tr
                  onClick={() => onToggleOpen(r.key)}
                  className={`cursor-pointer transition-colors ${rowBg} ${
                    open ? '' : 'hover:bg-[#e9f1fb] dark:hover:bg-[#262b32]'
                  }`}
                  aria-expanded={open}
                >
                  {/* nama — BEKU di kiri (tetap terlihat saat menggulir ke samping) */}
                  <td className={`sticky left-0 z-[5] max-w-[220px] px-2 py-2.5 ${rowBg}`}>
                    <span className="block truncate text-13 font-semibold text-slate-800 dark:text-slate-100" title={r.nama}>
                      {r.nama}
                    </span>
                  </td>
                  <td className="px-2 py-2.5 text-13 font-semibold text-slate-500 dark:text-slate-400">
                    {r.kelasNorm}
                  </td>
                  <td className="max-w-[320px] px-2 py-2.5">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span
                        className={`inline-block shrink-0 rounded-md px-1.5 py-0.5 text-xs font-semibold uppercase ${
                          r.kind === 'ulangan'
                            ? 'bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300'
                            : 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                        }`}
                      >
                        {r.kind === 'ulangan' ? 'Ulangan' : 'Latihan'}
                      </span>
                      <span className="truncate text-13 font-semibold text-slate-600 dark:text-slate-300" title={judulLatihan(r)}>
                        {judulLatihan(r)}
                      </span>
                    </span>
                  </td>
                  <td className="px-2 py-2.5 text-center text-13 font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                    {r.percobaan}x
                  </td>
                  <td className="px-2 py-2.5 text-center">
                    <span className={`block text-sm font-semibold tabular-nums md:text-15 ${nilaiTone(r.tertinggi, r.kkm)}`}>
                      {formatNilai(r.tertinggi)}
                    </span>
                  </td>
                  <td className="px-2 py-2.5 text-center">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${tuntas ? statusChipTuntas(r.tertinggi, r.kkm) : statusChipBelum()}`}>
                      {tuntas ? 'Tuntas' : 'Belum'}
                    </span>
                  </td>
                  <td className="px-2 py-2.5 text-slate-400">
                    <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
                  </td>
                </tr>
                {open && (
                  <tr key={`${r.key}-riwayat`} className="bg-[#eaf3fd] dark:bg-[#131e2a]">
                    <td colSpan={JUMLAH_KOLOM} className="p-0">
                      <RiwayatPercobaan row={r} onDetail={onDetail} onDelete={onDelete} onUbahKelas={onUbahKelas} judulLatihan={judulLatihan(r)} busy={busy} />
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function RiwayatPercobaan({
  row,
  onDetail,
  onDelete,
  onUbahKelas,
  judulLatihan,
  busy,
}: {
  row: RekapRow;
  onDetail: (a: { attempt: LatihanAttemptView; title: string; prompts: string[] }) => void;
  onDelete: (a: LatihanAttemptView) => void;
  onUbahKelas: (r: RekapRow) => void;
  judulLatihan: string;
  busy: boolean;
}) {
  const promptsTitle = row.latihanTitle;
  const maks = attemptsMax(row.kind);
  return (
    <div className="anim-slide-down border-t border-emerald-100 bg-inset px-3.5 py-3 dark:border-emerald-900/40 dark:bg-slate-800/60 max-md:px-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="min-w-0 flex-1 text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
          Riwayat percobaan — {judulLatihan}{' '}
          <span className="font-semibold normal-case tracking-normal text-slate-400">({row.percobaan}/{maks}x terpakai)</span>
        </p>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 shrink-0 rounded-xl px-2 text-xs font-semibold text-sky-700 dark:text-sky-400"
          disabled={busy}
          onClick={() => onUbahKelas(row)}
          title="Ubah kelas siswa ini (koreksi salah ketik kelas saat mengisi)"
        >
          <Pencil className="h-3.5 w-3.5" aria-hidden /> Kelas {row.kelasNorm}
        </Button>
      </div>
      <ol className="mt-2 flex flex-col gap-1.5">
        {row.attempts.map((a, i) => (
          <li key={a.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-surface px-3 py-2 dark:bg-slate-900">
            <span className="flex h-6 min-w-6 items-center justify-center rounded-lg bg-slate-200 px-1 text-xs font-semibold text-slate-500 dark:bg-slate-700 dark:text-slate-300">
              {i + 1}
            </span>
            <span className={`text-13 font-semibold tabular-nums ${nilaiTone(a.score, row.kkm)}`}>{formatNilai(a.score)}</span>
            <span className="text-xs font-semibold text-slate-400 tabular-nums">
              {a.correct}/{a.total} benar{typeof a.durationMin === 'number' && a.durationMin > 0 ? ` · ${a.durationMin} mnt` : ''}
            </span>
            <span className="flex-1" />
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{tanggalPendek(a.finishedAt)}</span>
            <Button variant="ghost" size="sm" className="h-7 rounded-xl px-2 text-xs font-semibold text-slate-500" onClick={() => onDetail({ attempt: a, title: promptsTitle, prompts: [] })}>
              Jawaban
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 rounded-xl px-2 text-xs font-semibold text-rose-600"
              disabled={busy}
              onClick={() => onDelete(a)}
              title="Hapus percobaan — kesempatan siswa terbuka kembali"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden />
            </Button>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-xs font-semibold text-slate-400">
        Nilai rekap memakai NILAI TERTINGGI. Menghapus percobaan membuka kembali kesempatan siswa — 1 dihapus = bisa
        mengerjakan 1x lagi; 2 dihapus = bisa mengerjakan 2x lagi.
      </p>
    </div>
  );
}

function LogAturUlang({ logs, open, onToggle }: { logs: ResetLogView[]; open: boolean; onToggle: () => void }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-surface dark:border-slate-800 dark:bg-slate-900">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-center gap-2 px-4 py-3 text-left">
        <History className="h-5 w-5 text-emerald-700 dark:text-emerald-400" aria-hidden />
        <span className="flex-1 text-base font-bold text-slate-900 dark:text-slate-100">Log Atur Ulang ({logs.length})</span>
        <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
      </button>
      {open && (
        <ul className="anim-slide-down nice-scroll max-h-[420px] divide-y divide-slate-100 overflow-y-auto border-t border-slate-200 dark:divide-slate-800/60 dark:border-slate-800">
          {logs.map((l) => (
            <li key={l.id} className="px-4 py-2.5 text-13">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-slate-800 dark:text-slate-100">
                  {titleCaseStudent(l.studentName)} <span className="font-semibold text-slate-400">· {l.studentKelas}</span>
                </span>
                {l.action === 'ulang' ? (
                  <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                    Kesempatan ulang
                  </span>
                ) : l.action === 'hapus' ? (
                  <span className="rounded-md bg-rose-100 px-1.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                    Hapus percobaan
                  </span>
                ) : l.action === 'kelas' ? (
                  <span className="rounded-md bg-sky-100 px-1.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-sky-700 dark:bg-sky-950/50 dark:text-sky-300">
                    Ubah kelas
                  </span>
                ) : (
                  <span className="rounded-md bg-slate-200 px-1.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                    Atur ulang lama
                  </span>
                )}
                {l.action === 'ulang' && l.extraChances ? (
                  <span className="font-bold tabular-nums text-amber-800 dark:text-amber-400">+{l.extraChances} kesempatan</span>
                ) : l.deletedCount > 0 ? (
                  <span className="font-bold tabular-nums text-rose-600 dark:text-rose-400">{l.deletedCount} dihapus</span>
                ) : null}
                <span className="min-w-0 flex-1" />
                <span className="text-xs font-semibold text-slate-400" title={l.guruEmail ? `Oleh ${l.guruEmail}` : undefined}>
                  {l.guruEmail ? `oleh ${l.guruEmail.split('@')[0]} · ` : ''}
                  {waktuLalu(l.resetAt)}
                </span>
              </div>
              <p className="mt-0.5 line-clamp-2 font-semibold text-slate-500 dark:text-slate-400" title={l.materi}>
                {l.materi}
              </p>
              {l.keterangan && (
                <p className="mt-0.5 text-xs font-semibold text-sky-700 dark:text-sky-400">{l.keterangan}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ============================================================
// DIALOG UBAH KELAS — koreksi salah ketik kelas siswa
// (semua percobaan siswa pada latihan/ulangan ini ikut pindah)
// ============================================================

function DialogUbahKelas({
  row,
  opsiKelas,
  busy,
  onSimpan,
  onTutup,
}: {
  row: RekapRow;
  opsiKelas: string[];
  busy: boolean;
  onSimpan: (kelasBaru: string) => void;
  onTutup: () => void;
}) {
  const [draft, setDraft] = useState(row.kelasNorm);
  const bersih = draft.replace(/\s+/g, '').toUpperCase().slice(0, 12);
  const berubah = bersih.length > 0 && bersih !== row.kelasNorm;
  const saran = [...new Set([row.kelasNorm, ...opsiKelas.filter((k) => k !== row.kelasNorm)])];
  return (
    <Dialog open onOpenChange={(o) => !o && onTutup()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Pencil className="h-5 w-5 text-sky-700 dark:text-sky-400" aria-hidden /> Ubah Kelas Siswa
          </DialogTitle>
          <DialogDescription>
            Untuk <b>{row.nama}</b> pada {row.kind === 'ulangan' ? 'ulangan' : 'latihan'}{' '}
            <b>{paketTitleInMateri(row.latihanTitle)}</b>. Semua <b>{row.percobaan} percobaannya</b> ikut dipindah ke
            kelas baru — dipakai saat siswa <b>salah menulis kelas</b> (mis. 7V seharusnya 7B).
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-inset px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800">
            <span className="text-xs font-semibold text-slate-400">Kelas saat ini</span>
            <span className="rounded-md bg-slate-200 px-2 py-0.5 text-13 font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
              {row.kelasNorm}
            </span>
            <span className="text-slate-400" aria-hidden>→</span>
            <Input
              value={draft}
              onChange={(e) => setDraft(e.target.value.replace(/\s+/g, '').toUpperCase().slice(0, 12))}
              placeholder="7B"
              className="h-9 w-24 rounded-xl text-center text-sm font-semibold"
              aria-label="Kelas baru"
            />
          </div>
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Pilih cepat</p>
            <div className="flex flex-wrap gap-1.5">
              {saran.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setDraft(k)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                    bersih === k
                      ? 'border-sky-400 bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300'
                      : 'border-slate-200 bg-surface text-slate-600 hover:border-sky-300 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onTutup}>
            Batal
          </Button>
          <Button disabled={busy || !berubah} onClick={() => onSimpan(bersih)}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Pencil className="h-4 w-4" aria-hidden />}
            Pindahkan ke {bersih || '…'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DialogKkm({
  open,
  onOpenChange,
  values,
  drafts,
  setDrafts,
  busy,
  msg,
  onSimpan,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  values: Record<number, number> | null;
  drafts: Record<number, string>;
  setDrafts: (d: Record<number, string>) => void;
  busy: boolean;
  msg: { text: string; ok: boolean } | null;
  onSimpan: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Target className="h-5 w-5 text-emerald-700 dark:text-emerald-400" aria-hidden /> Atur KKM Sekolah
          </DialogTitle>
          <DialogDescription>
            Nilai minimum agar pengerjaan dinyatakan <b>Tuntas</b> — satu angka, berlaku untuk <b>semua kelas (7, 8, 9)</b>. Rentang {KKM_MIN}–{KKM_MAX}.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2.5">
          {values === null ? (
            <BrandLoader size="sm" label="Memuat KKM…" />
          ) : (
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-inset px-3 py-3 dark:border-slate-700 dark:bg-slate-800">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-sm font-bold text-white" aria-hidden>
                7-9
              </span>
              <div className="min-w-0 flex-1">
                <label htmlFor="kkm-sekolah" className="block text-13 font-semibold text-slate-800 dark:text-slate-100">
                  KKM Sekolah (satu untuk semua kelas)
                </label>
                <p className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                  {values[7] !== undefined ? `saat ini ${values[7]} — dipakai semua kelas` : 'belum diatur'}
                </p>
              </div>
              <Input
                id="kkm-sekolah"
                inputMode="numeric"
                value={drafts[7] ?? ''}
                onChange={(e) => setDrafts({ ...drafts, 7: e.target.value.replace(/[^\d]/g, '').slice(0, 3) })}
                placeholder="70"
                className="h-11 w-24 shrink-0 rounded-xl text-center text-lg font-bold tabular-nums"
                aria-label="KKM sekolah untuk semua kelas"
              />
            </div>
          )}
          {msg && (
            <p
              role="status"
              className={`rounded-xl px-3 py-2 text-xs font-semibold ${
                msg.ok
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
              }`}
            >
              {msg.text}
            </p>
          )}
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Tutup
          </Button>
          <Button disabled={busy || values === null} onClick={onSimpan}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Save className="h-4 w-4" aria-hidden />}
            Simpan KKM
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================
// Detail jawaban satu percobaan (modal)
// ============================================================

function DetailJawaban({
  attempt,
  title,
  prompts,
  kkm,
  onClose,
}: {
  attempt: LatihanAttemptView;
  title: string;
  prompts: string[];
  kkm?: number;
  onClose: () => void;
}) {
  const answers: AttemptAnswer[] = attempt.answers;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Detail jawaban ${attempt.studentName}`}
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-0 backdrop-blur-sm sm:items-center sm:p-4 dark:bg-black/70"
    >
      <div className="anim-scale-in flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-surface shadow-xl sm:rounded-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-start gap-3 border-b border-slate-200 p-4 dark:border-slate-800">
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-base font-bold text-slate-900 dark:text-slate-100">{titleCaseStudent(attempt.studentName)}</h2>
            <p className="truncate text-xs font-semibold text-slate-400 dark:text-slate-500">
              {attempt.studentKelas} · {paketTitleInMateri(title)} · {waktuLalu(attempt.finishedAt)}
            </p>
            <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs font-semibold">
              <span className={`rounded-full px-2 py-0.5 ${isTuntas(attempt.score, kkm) ? statusChipTuntas(attempt.score, kkm) : statusChipBelum()}`}>
                {formatNilai(attempt.score)} · {isTuntas(attempt.score, kkm) ? 'Tuntas' : 'Belum'} (KKM {kkm ?? 70})
              </span>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 tabular-nums text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                {attempt.correct}/{attempt.total} benar
              </span>
              {typeof attempt.durationMin === 'number' && attempt.durationMin > 0 && (
                <span className="rounded-full bg-slate-100 px-2 py-0.5 tabular-nums text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  {attempt.durationMin} mnt
                </span>
              )}
            </p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Tutup detail">
            <X className="h-5 w-5" aria-hidden />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">Jawaban per soal</p>
          {answers.length === 0 && (
            <p className="text-13 font-semibold text-slate-400">Data jawaban tidak tersedia.</p>
          )}
          <ol className="flex flex-col gap-2">
            {answers.map((ans, i) => {
              const benar = ans.outcome === 'correct';
              return (
                <li
                  key={i}
                  className={`rounded-xl border-l-4 bg-inset p-3 dark:bg-slate-800 ${
                    benar ? 'border-emerald-500' : ans.outcome === 'timeout' ? 'border-amber-500' : 'border-rose-500'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="min-w-0 flex-1 text-13 font-semibold leading-relaxed text-slate-700 dark:text-slate-200">
                      <b className="mr-1.5 text-slate-400">{i + 1}.</b>
                      {prompts[i] ?? '(soal tidak tersedia)'}
                    </p>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold uppercase ${
                        benar
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                      }`}
                    >
                      {benar ? 'Benar' : ans.outcome === 'timeout' ? 'Waktu habis' : 'Salah'}
                    </span>
                  </div>
                  <p className="mt-1.5 flex flex-wrap gap-x-3 text-xs font-semibold">
                    <span className="text-slate-500 dark:text-slate-400">
                      Jawaban siswa: <b className={benar ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}>{ans.chosen ?? '—'}</b>
                    </span>
                    {!benar && (
                      <span className="text-slate-500 dark:text-slate-400">
                        Kunci: <b className="text-emerald-700 dark:text-emerald-300">{ans.correct}</b>
                      </span>
                    )}
                  </p>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="border-t border-slate-200 p-3 dark:border-slate-800">
          <Button className="w-full font-bold" onClick={onClose}>
            Tutup
          </Button>
        </div>
      </div>
    </div>
  );
}
