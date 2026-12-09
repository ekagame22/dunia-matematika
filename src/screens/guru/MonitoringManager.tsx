'use client';

// ============================================================
// DUNIA MATEMATIKA — Tab "Statistik" panel guru (v3.5 · v3.11 · v4.8)
// Tiga lapis analisa:
//   1. DISTRIBUSI NILAI — 4 tingkat warna (merah/oren/hijau/emas)
//      memakai NILAI TERTINGGI tiap siswa; bisa dilihat SEMUA,
//      PER KELAS (7A/7B…), atau PER LATIHAN/ULANGAN.
//   2. ANALISA PER KELAS — agregat tiap kelas paralel (rombel):
//      siswa, pengerjaan, ketuntasan, rata-rata, distribusi mini.
//   3. ANALISA PER SISWA — cari nama ATAU pilih dari DAFTAR SISWA
//      PER KELAS (v3.5) → seluruh riwayat pengerjaan lintas
//      latihan/ulangan (detail).
// (v3.5) seksi "Rincian per Latihan/Ulangan" DIHAPUS atas permintaan.
// (v4.8) seksi "GRAFIK NILAI" DIHAPUS atas permintaan — distribusi
//      nilai 4 tingkat sudah merangkum gambaran nilai keseluruhan.
// Data diperbarui LANGSUNG saat siswa mengirim hasil (onSnapshot)
// — termasuk saat guru mengoreksi kelas siswa yang salah ketik:
// rombel lama yang jadi kosong OTOMATIS HILANG (v3.4).
// (v3.2) HP < 640px: KARTU BERTUMPUK (tanpa gulir horizontal).
// ============================================================

import { useEffect, useMemo, useState } from 'react';
import {
  ChartColumn,
  Gauge,
  RefreshCw,
  Search,
  UsersRound,
  X,
} from '@/lib/icons';
import { Button } from '@/components/ui/button';
import { BrandLoader } from '@/components/ui/BrandLoader';
import SegmentedTabs from '@/components/ui/SegmentedTabs';
import { formatNilai, isTuntas, type LatihanKind } from '@/lib/content/types';
import { subscribeMonitoring, type MonitorItem } from '@/lib/fb/guru-monitor';

type KelasFilter = 'semua' | 7 | 8 | 9;
type JenisFilter = 'semua' | 'latihan' | 'ulangan';
type DistMode = 'semua' | 'kelas' | 'latihan';

const KIND_CHIP = (kind: string) =>
  kind === 'ulangan'
    ? 'bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300'
    : 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300';

/** tingkat warna nilai — 0–40 merah · 41–70 oren · 71–89 hijau · 90–100 emas */
function tingkatNilai(score: number): 'merah' | 'oren' | 'hijau' | 'emas' {
  if (score < 41) return 'merah';
  if (score < 71) return 'oren';
  if (score < 90) return 'hijau';
  return 'emas';
}

const TINGKAT_LIST = ['merah', 'oren', 'hijau', 'emas'] as const;
const TINGKAT_LABEL: Record<(typeof TINGKAT_LIST)[number], string> = {
  merah: '0 – 40',
  oren: '41 – 70',
  hijau: '71 – 89',
  emas: '90 – 100',
};

// ============================================================
// agregat siswa — dibangun dari statistik per latihan
// ============================================================

interface SiswaDetailRow {
  latihanId: string;
  kind: LatihanKind;
  title: string;
  kkm: number;
  attempts: number;
  best: number;
  lastAt: string;
}

interface SiswaAgg {
  key: string;
  name: string;
  kelas: string;
  /** total percobaan lintas latihan */
  pengerjaan: number;
  /** berapa latihan/ulangan berbeda yang sudah dikerjakan */
  latihanDikerjakan: number;
  /** berapa dari latihan itu yang TUNTAS (nilai tertinggi ≥ KKM) */
  tuntas: number;
  /** nilai tertinggi dari semua latihan yang dikerjakan */
  bestOverall: number;
  /** rata-rata nilai tertinggi per latihan */
  avgBest: number;
  detail: SiswaDetailRow[];
}

interface KelasAgg {
  rombel: string;
  siswa: number;
  pengerjaan: number;
  tuntas: number;
  latihanPairs: number;
  avgBest: number | null;
  dist: Record<(typeof TINGKAT_LIST)[number], number>;
}

/** bangun agregat siswa + kelas dari daftar latihan terfilter */
function agregat(items: MonitorItem[]) {
  const siswaMap = new Map<string, SiswaAgg>();
  for (const it of items) {
    for (const r of it.perRombel) {
      for (const s of r.siswa) {
        const key = `${s.key}`;
        const row: SiswaDetailRow = {
          latihanId: it.latihanId,
          kind: it.kind,
          title: it.title,
          kkm: it.kkm,
          attempts: s.attempts,
          best: s.bestScore,
          lastAt: s.lastAt,
        };
        const cur = siswaMap.get(key);
        if (cur) {
          cur.pengerjaan += s.attempts;
          cur.latihanDikerjakan += 1;
          if (s.bestScore >= it.kkm) cur.tuntas += 1;
          cur.bestOverall = Math.max(cur.bestOverall, s.bestScore);
          cur.detail.push(row);
        } else {
          siswaMap.set(key, {
            key,
            name: s.name,
            kelas: r.rombel,
            pengerjaan: s.attempts,
            latihanDikerjakan: 1,
            tuntas: s.bestScore >= it.kkm ? 1 : 0,
            bestOverall: s.bestScore,
            avgBest: 0,
            detail: [row],
          });
        }
      }
    }
  }
  const siswa = [...siswaMap.values()].map((s) => ({
    ...s,
    avgBest: s.latihanDikerjakan > 0 ? Math.round((s.detail.reduce((n, d) => n + d.best, 0) / s.latihanDikerjakan) * 10) / 10 : 0,
  }));

  const kelasMap = new Map<string, KelasAgg & { sumBest: number }>();
  for (const s of siswa) {
    const cur =
      kelasMap.get(s.kelas) ??
      ({
        rombel: s.kelas,
        siswa: 0,
        pengerjaan: 0,
        tuntas: 0,
        latihanPairs: 0,
        avgBest: null,
        dist: { merah: 0, oren: 0, hijau: 0, emas: 0 },
        sumBest: 0,
      } as KelasAgg & { sumBest: number });
    cur.siswa += 1;
    cur.pengerjaan += s.pengerjaan;
    cur.latihanPairs += s.latihanDikerjakan;
    cur.tuntas += s.tuntas;
    cur.sumBest += s.bestOverall;
    cur.dist[tingkatNilai(s.bestOverall)] += 1;
    kelasMap.set(s.kelas, cur);
  }
  const kelas: KelasAgg[] = [...kelasMap.values()].map(({ sumBest, ...k }) => ({
    ...k,
    /** rata-rata nilai TERTINGGI tiap siswa pada kelas ini */
    avgBest: k.siswa > 0 ? Math.round((sumBest / k.siswa) * 10) / 10 : null,
  }));
  return { siswa, kelas };
}

export default function MonitoringManager() {
  const [items, setItems] = useState<MonitorItem[] | null>(null);
  const [kelas, setKelas] = useState<KelasFilter>('semua');
  const [jenis, setJenis] = useState<JenisFilter>('semua');
  const [reloadKey, setReloadKey] = useState(0);

  // ---------- (v3.5) daftar siswa per kelas (analisa per siswa) ----------
  const [rosterKelas, setRosterKelas] = useState<string | null>(null);

  // ---------- (v3.4) distribusi: mode & pilihan ----------
  const [distMode, setDistMode] = useState<DistMode>('semua');
  const [distRombel, setDistRombel] = useState<string | null>(null);
  const [distLatihan, setDistLatihan] = useState<string | null>(null);

  // ---------- (v3.4) analisa per siswa ----------
  const [cariSiswa, setCariSiswa] = useState('');
  const [siswaKey, setSiswaKey] = useState<string | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset data lama saat mulai berlangganan sumber eksternal (Firestore)
    setItems(null);
    const stop = subscribeMonitoring((rows) => setItems(rows));
    return () => stop();
  }, [reloadKey]);

  const filtered = useMemo(() => {
    if (!items) return [];
    return items.filter(
      (it) => (kelas === 'semua' || it.kelas === kelas) && (jenis === 'semua' || it.kind === jenis),
    );
  }, [items, kelas, jenis]);

  const adaPengerjaan = (items ?? []).some((it) => it.totalAttempts > 0);

  /** agregat siswa + kelas (dari latihan terfilter) */
  const agg = useMemo(() => agregat(filtered), [filtered]);
  const adaSiswa = agg.siswa.length > 0;

  /** daftar rombel unik yang ada pengerjaannya (untuk mode Per Kelas) */
  const rombelOpsi = useMemo(() => {
    const set = new Set<string>();
    for (const s of agg.siswa) set.add(s.kelas);
    return [...set].sort();
  }, [agg]);

  /** jumlah siswa per rombel — angka kecil pada chip daftar siswa (v3.5) */
  const rombelJumlah = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of agg.siswa) m.set(s.kelas, (m.get(s.kelas) ?? 0) + 1);
    return m;
  }, [agg]);

  /** siswa pada kelas daftar terpilih — urut nama (v3.5) */
  const rosterSiswa = useMemo(() => {
    if (!rosterKelas) return [];
    return agg.siswa
      .filter((s) => s.kelas === rosterKelas)
      .sort((a, b) => a.name.localeCompare(b.name, 'id'));
  }, [agg, rosterKelas]);

  /** pilihan distribusi yang MASIH VALID (dihitung langsung — tanpa
   *  setState di effect: bila filter berubah, pilihan tak-valid otomatis
   *  dianggap kosong); distNilai & render memakai nilai efektif ini */
  const distRombelEfektif = distRombel !== null && rombelOpsi.includes(distRombel) ? distRombel : null;
  const distLatihanEfektif =
    distLatihan !== null && filtered.some((x) => x.latihanId === distLatihan) ? distLatihan : null;

  /** nilai-nilai yang jadi dasar distribusi sesuai mode */
  const distNilai = useMemo<number[]>(() => {
    if (distMode === 'kelas' && distRombelEfektif) {
      return agg.siswa.filter((s) => s.kelas === distRombelEfektif).map((s) => s.bestOverall);
    }
    if (distMode === 'latihan' && distLatihanEfektif) {
      const it = filtered.find((x) => x.latihanId === distLatihanEfektif);
      if (!it) return [];
      return it.perRombel.flatMap((r) => r.siswa.map((s) => s.bestScore));
    }
    return agg.siswa.map((s) => s.bestOverall);
  }, [distMode, distRombelEfektif, distLatihanEfektif, agg, filtered]);

  const distJumlah = useMemo(() => {
    const out: Record<(typeof TINGKAT_LIST)[number], number> = { merah: 0, oren: 0, hijau: 0, emas: 0 };
    for (const v of distNilai) out[tingkatNilai(v)] += 1;
    return out;
  }, [distNilai]);

  /** siswa terpilih untuk analisa per siswa */
  const siswaTerpilih = useMemo(() => agg.siswa.find((s) => s.key === siswaKey) ?? null, [agg, siswaKey]);

  /** hasil pencarian siswa (maks 8 — biar ringkas) */
  const hasilCari = useMemo(() => {
    const q = cariSiswa.trim().toLowerCase();
    if (!q) return [];
    return agg.siswa
      .filter((s) => s.name.toLowerCase().includes(q) || s.kelas.toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name, 'id'))
      .slice(0, 8);
  }, [cariSiswa, agg]);

  return (
    <div className="flex flex-col gap-4">
      {/* kepala — v4.6: pola kanon manager (tile h-9→sm:h-11 ·
          judul 15px→sm:text-lg, seragam di semua tab panel guru) */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-600 to-sky-600 text-white sm:h-11 sm:w-11 sm:rounded-2xl">
          <Gauge className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-15 font-bold leading-tight text-slate-900 sm:text-lg dark:text-slate-100">Statistik</h2>
        </div>
        <Button variant="ghost" size="sm" className="h-9 text-slate-500 dark:text-slate-400" onClick={() => setReloadKey((k) => k + 1)} aria-label="Muat ulang statistik">
          <RefreshCw className="h-4 w-4" aria-hidden />
        </Button>
      </div>

      {/* filter */}
      <section className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-surface p-3.5 dark:border-slate-800 dark:bg-slate-900">
        <SegmentedTabs
          value={kelas}
          onChange={setKelas}
          ariaLabel="Filter kelas statistik"
          size="sm"
          options={[
            { value: 'semua', label: 'Semua Kelas' },
            { value: 7, label: 'Kelas 7' },
            { value: 8, label: 'Kelas 8' },
            { value: 9, label: 'Kelas 9' },
          ]}
        />
        <SegmentedTabs
          value={jenis}
          onChange={setJenis}
          ariaLabel="Filter jenis statistik"
          size="sm"
          options={[
            { value: 'semua', label: 'Semua Jenis' },
            { value: 'latihan', label: 'Latihan' },
            { value: 'ulangan', label: 'Ulangan' },
          ]}
        />
      </section>

      {!items && <BrandLoader size="md" label="Memuat statistik…" />}

      {items && filtered.length === 0 && (
        <p className="rounded-2xl border-2 border-dashed border-slate-300 p-6 text-center text-13 font-semibold text-slate-400 dark:border-slate-700 dark:text-slate-500">
          Belum ada latihan/ulangan {kelas !== 'semua' ? `di Kelas ${kelas}` : ''}. Buat dulu di tab Latihan.
        </p>
      )}

      {items && filtered.length > 0 && !adaPengerjaan && (
        <p className="rounded-2xl border-2 border-dashed border-slate-300 p-6 text-center text-13 font-semibold text-slate-400 dark:border-slate-700 dark:text-slate-500">
          Belum ada siswa yang mengerjakan latihan/ulangan terpilih — statistik akan terisi otomatis begitu ada pengerjaan.
        </p>
      )}

      {items && filtered.length > 0 && adaSiswa && (
        <>
          {/* ============ 1. DISTRIBUSI NILAI (v3.4 · v4.8 full lebar
              setelah Grafik Nilai dihapus) ============ */}
          <section className="rounded-2xl border border-slate-200 bg-surface p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
                <ChartColumn className="h-5 w-5 text-emerald-700 dark:text-emerald-400" aria-hidden /> Distribusi Nilai
              </h3>
              <span className="text-xs font-semibold text-slate-400">
                nilai tertinggi tiap siswa · {distNilai.length} siswa
              </span>
            </div>

            {/* mode lihat */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <SegmentedTabs
                value={distMode}
                onChange={(m) => setDistMode(m)}
                ariaLabel="Mode lihat distribusi nilai"
                size="sm"
                options={[
                  { value: 'semua', label: 'Semua' },
                  { value: 'kelas', label: 'Per Kelas' },
                  { value: 'latihan', label: 'Per Latihan' },
                ]}
              />
            </div>

            {/* pilihan rombel (mode Per Kelas) */}
            {distMode === 'kelas' && (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                {rombelOpsi.length === 0 && <p className="text-xs font-semibold text-slate-400">belum ada kelas paralel dengan pengerjaan</p>}
                {rombelOpsi.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setDistRombel(distRombelEfektif === r ? null : r)}
                    aria-pressed={distRombelEfektif === r}
                    className={`rounded-xl px-2.5 py-1 text-xs font-semibold transition-colors ${
                      distRombelEfektif === r
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            )}

            {/* pilihan latihan (mode Per Latihan) — hanya yang ada pengerjaannya */}
            {distMode === 'latihan' && (
              <div className="nice-scroll mt-2.5 flex max-h-28 flex-wrap items-center gap-1.5 overflow-y-auto">
                {filtered
                  .filter((it) => it.totalAttempts > 0)
                  .map((it) => (
                  <button
                    key={it.latihanId}
                    type="button"
                    onClick={() => setDistLatihan(distLatihanEfektif === it.latihanId ? null : it.latihanId)}
                    aria-pressed={distLatihanEfektif === it.latihanId}
                    className={`flex max-w-full items-center gap-1.5 rounded-xl px-2.5 py-1 text-left text-xs font-semibold transition-colors ${
                      distLatihanEfektif === it.latihanId
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700'
                    }`}
                  >
                    <span className={`shrink-0 rounded-md px-1 py-0.5 text-xs font-semibold uppercase ${distLatihanEfektif === it.latihanId ? 'bg-white/20 text-white' : KIND_CHIP(it.kind)}`}>
                      {it.kind === 'ulangan' ? 'U' : 'L'}
                    </span>
                    <span className="max-w-[200px] truncate">{it.title}</span>
                  </button>
                ))}
              </div>
            )}

            {/* batang distribusi — v4.8: batang lebih tegas (h-3) karena
                kini tampil full lebar tanpa pasangan Grafik Nilai */}
            <div className="mt-3.5 flex flex-col gap-3">
              {TINGKAT_LIST.map((t) => {
                const total = Math.max(1, distNilai.length);
                const jumlah = distJumlah[t];
                const persen = Math.round((jumlah / total) * 1000) / 10;
                return (
                  <div key={t} className="flex items-center gap-3">
                    <span className="w-20 shrink-0 text-xs font-semibold text-slate-500 dark:text-slate-400">{TINGKAT_LABEL[t]}</span>
                    <span className="h-3 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" aria-hidden>
                      <span
                        className={`block h-full rounded-full dist-${t} transition-[width] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]`}
                        style={{ width: `${Math.max(2, persen)}%` }}
                      />
                    </span>
                    <span className={`w-[74px] shrink-0 text-right text-13 font-semibold tabular-nums tone-${t}`}>{formatNilai(persen)}%</span>
                    <span className="w-10 shrink-0 text-right text-xs font-semibold tabular-nums text-slate-400">{jumlah}</span>
                  </div>
                );
              })}
            </div>
            <p className="mt-3 text-xs font-semibold text-slate-400 dark:text-slate-500">
              {distMode === 'latihan'
                ? 'Nilai tertinggi tiap siswa pada kegiatan terpilih.'
                : distMode === 'kelas'
                  ? 'Nilai tertinggi tiap siswa pada kelas paralel terpilih.'
                  : 'Nilai tertinggi tiap siswa dari seluruh latihan/ulangan.'}{' '}
              Merah perlu pendampingan · oren perlu latihan lagi · hijau sudah baik ·{' '}
              <span className="tone-emas">emas (90–100) prestasi terbaik</span>.
            </p>
          </section>

          {/* ============ 2. ANALISA PER KELAS (v3.4) ============ */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-surface dark:border-slate-800 dark:bg-slate-900">
            <h3 className="flex items-center gap-2 border-b border-slate-200 px-4 py-3 text-base font-bold text-slate-900 dark:border-slate-800 dark:text-slate-100">
              <UsersRound className="h-5 w-5 text-sky-700 dark:text-sky-400" aria-hidden /> Analisa per Kelas
              <span className="ml-auto text-xs font-semibold text-slate-400">nilai tertinggi tiap siswa</span>
            </h3>

            {/* HP: kartu per kelas */}
            <ul className="anim-stagger flex flex-col divide-y divide-slate-100 sm:hidden dark:divide-slate-800/60">
              {agg.kelas.map((k) => (
                <li key={k.rombel} className="px-4 py-3.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Kelas {k.rombel}</p>
                    <span className="rounded-full bg-inset px-2 py-0.5 text-xs font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                      {k.siswa} siswa · {k.pengerjaan} pengerjaan
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-3 gap-1.5 text-center">
                    <div className="rounded-xl bg-inset py-1.5 dark:bg-slate-800">
                      <p className="text-13 font-semibold leading-tight tabular-nums text-slate-700 dark:text-slate-200">{k.latihanPairs}</p>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Dikerjakan</p>
                    </div>
                    <div className="rounded-xl bg-inset py-1.5 dark:bg-slate-800">
                      <p className="text-13 font-semibold leading-tight tabular-nums text-emerald-700 dark:text-emerald-300">{k.tuntas}</p>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Tuntas</p>
                    </div>
                    <div className="rounded-xl bg-inset py-1.5 dark:bg-slate-800">
                      <p className="text-13 font-semibold leading-tight tabular-nums text-slate-700 dark:text-slate-200">
                        {k.avgBest === null ? '—' : formatNilai(k.avgBest)}
                      </p>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Rata-rata</p>
                    </div>
                  </div>
                  {/* distribusi mini 4 titik */}
                  <div className="mt-2.5 flex items-center gap-2">
                    {TINGKAT_LIST.map((t) => (
                      <span key={t} className="flex items-center gap-1" title={`${TINGKAT_LABEL[t]}: ${k.dist[t]} siswa`}>
                        <span className={`h-2 w-2 rounded-full dist-dot-${t}`} aria-hidden />
                        <span className="text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">{k.dist[t]}</span>
                      </span>
                    ))}
                  </div>
                </li>
              ))}
            </ul>

            {/* Tablet & laptop: tabel */}
            <div className="nice-scroll hidden overflow-x-auto sm:block">
              <table className="w-full min-w-[560px] text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-400 dark:border-slate-800 dark:text-slate-500">
                    <th className="px-4 py-2.5">Kelas</th>
                    <th className="px-2 py-2.5 text-center">Siswa</th>
                    <th className="px-2 py-2.5 text-center">Pengerjaan</th>
                    <th className="px-2 py-2.5 text-center">Dikerjakan</th>
                    <th className="px-2 py-2.5 text-center">Tuntas</th>
                    <th className="px-2 py-2.5 text-center">Rata-rata tertinggi</th>
                    <th className="px-4 py-2.5">Distribusi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {agg.kelas.map((k) => (
                    <tr key={k.rombel} className="border-b border-slate-100 last:border-0 dark:border-slate-800/60">
                      <th className="px-4 py-3 font-bold text-slate-800 dark:text-slate-100" scope="row">Kelas {k.rombel}</th>
                      <td className="px-2 py-3 text-center font-bold tabular-nums text-slate-600 dark:text-slate-300">{k.siswa}</td>
                      <td className="px-2 py-3 text-center font-bold tabular-nums text-slate-600 dark:text-slate-300">{k.pengerjaan}</td>
                      <td className="px-2 py-3 text-center font-bold tabular-nums text-slate-600 dark:text-slate-300">{k.latihanPairs}</td>
                      <td className="px-2 py-3 text-center font-bold tabular-nums text-emerald-700 dark:text-emerald-300">{k.tuntas}</td>
                      <td className="px-2 py-3 text-center font-bold tabular-nums text-slate-700 dark:text-slate-200">
                        {k.avgBest === null ? '—' : formatNilai(k.avgBest)}
                      </td>
                      <td className="px-4 py-3">
                        <span className="flex items-center gap-2.5">
                          {TINGKAT_LIST.map((t) => (
                            <span key={t} className="flex items-center gap-1" title={`${TINGKAT_LABEL[t]}: ${k.dist[t]} siswa`}>
                              <span className={`h-2 w-2 rounded-full dist-dot-${t}`} aria-hidden />
                              <span className="text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">{k.dist[t]}</span>
                            </span>
                          ))}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="border-t border-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-400 dark:border-slate-800 dark:text-slate-500">
              &quot;Dikerjakan&quot; = pasangan siswa×kegiatan · &quot;Tuntas&quot; = dikerjakan dengan nilai tertinggi ≥ KKM kegiatan · rata-rata
              memakai nilai tertinggi tiap siswa. Kelas tanpa pengerjaan tidak ditampilkan.
            </p>
          </section>

          {/* ============ 3. ANALISA PER SISWA (v3.4 · daftar kelas v3.5) ============ */}
          <section className="rounded-2xl border border-slate-200 bg-surface p-4 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
              <Search className="h-5 w-5 text-violet-600 dark:text-violet-400" aria-hidden /> Analisa per Siswa
            </h3>
            <p className="mt-1 text-xs font-semibold text-slate-400 dark:text-slate-500">
              Cari nama siswa — atau pilih kelas lalu ketuk nama dari daftar — untuk melihat seluruh riwayat pengerjaannya
            </p>

            <div className="relative mt-3">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
              <input
                type="search"
                value={cariSiswa}
                onChange={(e) => {
                  setCariSiswa(e.target.value);
                  setSiswaKey(null);
                }}
                placeholder="Ketik nama siswa…"
                aria-label="Cari siswa untuk analisa"
                className="h-10 w-full rounded-xl border border-slate-200 bg-inset pl-9 pr-3 text-13 font-semibold text-slate-800 placeholder:font-semibold placeholder:text-slate-400 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:ring-sky-900"
              />
            </div>

            {/* (v3.5) daftar siswa per kelas — pilih tanpa perlu mengingat nama */}
            {!cariSiswa.trim() && !siswaTerpilih && (
              <div className="anim-fade-up mt-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Daftar siswa per kelas
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {rombelOpsi.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRosterKelas(rosterKelas === r ? null : r)}
                      aria-pressed={rosterKelas === r}
                      className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-xs font-semibold transition-colors ${
                        rosterKelas === r
                          ? 'bg-violet-600 text-white'
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700'
                      }`}
                    >
                      {r}
                      <span className={`text-xs font-semibold tabular-nums ${rosterKelas === r ? 'text-white/70' : 'text-slate-400'}`}>
                        {rombelJumlah.get(r) ?? 0}
                      </span>
                    </button>
                  ))}
                </div>
                {rosterKelas && (
                  <div className="nice-scroll mt-2.5 grid max-h-56 grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-3">
                    {rosterSiswa.length === 0 && (
                      <p className="col-span-2 py-2 text-xs font-semibold text-slate-400 sm:col-span-3">
                        Tidak ada siswa terdata di kelas ini.
                      </p>
                    )}
                    {rosterSiswa.map((s) => (
                      <button
                        key={s.key}
                        type="button"
                        onClick={() => setSiswaKey(s.key)}
                        className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-200 bg-inset px-2.5 py-2 text-left transition-colors hover:border-violet-300 hover:bg-violet-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-violet-700 dark:hover:bg-violet-950/30"
                        title={`Kelas ${s.kelas} · nilai tertinggi ${formatNilai(s.bestOverall)}`}
                      >
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-semibold tabular-nums nilai-b-${tingkatNilai(s.bestOverall)}`}
                          aria-hidden
                        >
                          {Math.round(s.bestOverall)}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-xs font-semibold text-slate-700 dark:text-slate-200">{s.name}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* hasil pencarian */}
 {cariSiswa.trim() && !siswaTerpilih && (
              <ul className="mt-2 flex flex-col divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 dark:divide-slate-800/60 dark:border-slate-700">
                {hasilCari.length === 0 && (
                  <li className="px-3 py-2.5 text-xs font-semibold text-slate-400">Tidak ada siswa yang cocok.</li>
                )}
                {hasilCari.map((s) => (
                  <li key={s.key}>
                    <button
                      type="button"
                      onClick={() => setSiswaKey(s.key)}
                      className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60"
                    >
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-semibold tabular-nums nilai-b-${tingkatNilai(s.bestOverall)}`} aria-hidden>
                        {Math.round(s.bestOverall)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-13 font-semibold text-slate-800 dark:text-slate-100">{s.name}</span>
                        <span className="block text-xs font-semibold text-slate-400">
                          {s.kelas} · {s.latihanDikerjakan} kegiatan · {s.pengerjaan} pengerjaan
                        </span>
                      </span>
                      <ChevronButton />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {/* detail siswa terpilih */}
            {siswaTerpilih && (
              <div className="anim-fade-up mt-3 flex flex-col gap-3 rounded-xl border border-violet-200 bg-violet-50/40 p-3.5 dark:border-violet-700 dark:bg-violet-950/20">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-sm font-semibold tabular-nums nilai-b-${tingkatNilai(siswaTerpilih.bestOverall)}`} aria-hidden>
                    {Math.round(siswaTerpilih.bestOverall)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-15 font-bold text-slate-900 dark:text-slate-100">{siswaTerpilih.name}</p>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Kelas {siswaTerpilih.kelas} · nilai tertinggi {formatNilai(siswaTerpilih.bestOverall)} · rata-rata {formatNilai(siswaTerpilih.avgBest)}
                    </p>
                  </div>
                  <Button variant="ghost" size="sm" className="h-8 shrink-0 text-slate-400" onClick={() => setSiswaKey(null)} aria-label="Tutup detail siswa">
                    <X className="h-4 w-4" aria-hidden />
                  </Button>
                </div>

                {/* statistik mini */}
                <div className="grid grid-cols-3 gap-1.5 text-center">
                  <div className="rounded-xl bg-surface py-1.5 dark:bg-slate-900">
                    <p className="text-13 font-semibold leading-tight tabular-nums text-slate-700 dark:text-slate-200">{siswaTerpilih.pengerjaan}</p>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Pengerjaan</p>
                  </div>
                  <div className="rounded-xl bg-surface py-1.5 dark:bg-slate-900">
                    <p className="text-13 font-semibold leading-tight tabular-nums text-slate-700 dark:text-slate-200">{siswaTerpilih.latihanDikerjakan}</p>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Kegiatan</p>
                  </div>
                  <div className="rounded-xl bg-surface py-1.5 dark:bg-slate-900">
                    <p className="text-13 font-semibold leading-tight tabular-nums text-emerald-700 dark:text-emerald-300">
                      {siswaTerpilih.tuntas}/{siswaTerpilih.latihanDikerjakan}
                    </p>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Tuntas</p>
                  </div>
                </div>

                {/* tabel riwayat per kegiatan */}
                <div className="nice-scroll overflow-x-auto rounded-xl border border-slate-200 bg-surface dark:border-slate-700 dark:bg-slate-900">
                  <table className="w-full min-w-[420px] text-left">
                    <thead>
                      <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-400 dark:border-slate-800 dark:text-slate-500">
                        <th className="px-3 py-2">Kegiatan</th>
                        <th className="px-2 py-2 text-center">Percobaan</th>
                        <th className="px-2 py-2 text-center">Tertinggi</th>
                        <th className="px-3 py-2 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-13 dark:divide-slate-800/70">
                      {siswaTerpilih.detail
                        .slice()
                        .sort((a, b) => b.lastAt.localeCompare(a.lastAt))
                        .map((d) => {
                          const tuntas = isTuntas(d.best, d.kkm);
                          return (
                            <tr key={d.latihanId}>
                              <td className="max-w-[220px] px-3 py-2">
                                <span className="flex items-center gap-1.5">
                                  <span className={`shrink-0 rounded-md px-1 py-0.5 text-xs font-semibold uppercase ${KIND_CHIP(d.kind)}`}>
                                    {d.kind === 'ulangan' ? 'Ulg' : 'Lat'}
                                  </span>
                                  <span className="truncate font-bold text-slate-700 dark:text-slate-200" title={d.title}>
                                    {d.title}
                                  </span>
                                </span>
                              </td>
                              <td className="px-2 py-2 text-center font-semibold tabular-nums text-slate-500 dark:text-slate-400">{d.attempts}x</td>
                              <td className={`px-2 py-2 text-center font-bold tabular-nums nilai-b-${tingkatNilai(d.best)}`}>{formatNilai(d.best)}</td>
                              <td className="px-3 py-2 text-center">
                                <span
                                  className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                                    tuntas
                                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                      : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                                  }`}
                                >
                                  {tuntas ? `Tuntas ≥ ${d.kkm}` : `Belum < ${d.kkm}`}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
                <p className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                  Urut dari pengerjaan terbaru · status memakai KKM kegiatan masing-masing.
                </p>
              </div>
            )}
          </section>
        </>
      )}

    </div>
  );
}

/** ikon panah kecil untuk hasil pencarian siswa */
function ChevronButton() {
  return (
    <svg className="h-4 w-4 shrink-0 text-slate-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
      <path d="m9 18 6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
