'use client';

// ============================================================
// DUNIA MATEMATIKA — RiwayatAnalisa (v4.8)
// Daftar hasil analisa butir yang pernah dijalankan guru di
// perangkat ini (disimpan lokal oleh lib/analisa/riwayat.ts).
//   • ketuk entri → hasil dibuka kembali TANPA menghitung ulang;
//   • hapus per entri (ikon X) atau hapus semua (konfirmasi dua
//     tahap ringan tanpa dialog);
//   • daftar ikut segar lewat event 'analisa-riwayat'.
// Dipakai di tab "Analisa Butir" panel guru (aside kanan di
// laptop, di bawah panel sumber di ponsel).
// ============================================================

import { useEffect, useState } from 'react';
import { History, Pencil, Trash2, Upload } from '@/lib/icons';
import { SkeletonRiwayat } from '@/components/ui/Skeleton';
import {
  hapusRiwayat,
  hapusSemuaRiwayat,
  muatRiwayat,
  onRiwayatChange,
  type RiwayatAnalisa as Entri,
} from '@/lib/analisa/riwayat';

interface RiwayatAnalisaProps {
  /** entri diketuk → buka hasil tersimpan */
  onBuka: (entri: Entri) => void;
}

/** chip kecil sumber data — warna selaras pemilih sumber di panel */
function ChipSumber({ sumber }: { sumber: Entri['sumber'] }) {
  const gaya =
    sumber === 'web'
      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
      : sumber === 'impor'
        ? 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
        : 'bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300';
  const ikon =
    sumber === 'web' ? <History className="h-3 w-3" aria-hidden /> : sumber === 'impor' ? <Upload className="h-3 w-3" aria-hidden /> : <Pencil className="h-3 w-3" aria-hidden />;
  const label = sumber === 'web' ? 'Web' : sumber === 'impor' ? 'Excel' : 'Langsung';
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold uppercase tracking-wide ${gaya}`}>
      {ikon} {label}
    </span>
  );
}

/** waktu relatif ringkas — "baru saja · 5 mnt · 3 jam · 27 Okt 14.05" */
function waktuRelatif(t: number): string {
  const detik = Math.floor((Date.now() - t) / 1000);
  if (detik < 60) return 'baru saja';
  if (detik < 3600) return `${Math.floor(detik / 60)} mnt lalu`;
  if (detik < 86400) return `${Math.floor(detik / 3600)} jam lalu`;
  return new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}

export default function RiwayatAnalisa({ onBuka }: RiwayatAnalisaProps) {
  const [daftar, setDaftar] = useState<Entri[] | null>(null);
  /** konfirmasi dua tahap untuk "Hapus semua" */
  const [konfirmHapus, setKonfirmHapus] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- pemuatan awal penyimpanan lokal saat komponen dipasang
    setDaftar(muatRiwayat());
    return onRiwayatChange(() => setDaftar(muatRiwayat()));
  }, []);

  // batalkan konfirmasi "hapus semua" setelah 4 detik tanpa aksi
  useEffect(() => {
    if (!konfirmHapus) return;
    const t = window.setTimeout(() => setKonfirmHapus(false), 4000);
    return () => window.clearTimeout(t);
  }, [konfirmHapus]);

  const reliabilitasTxt = (r: number | null): string =>
    r === null ? '—' : `r=${r.toFixed(2).replace('.', ',')}`;

  return (
    <section
      className="rounded-2xl border border-slate-200 bg-surface p-4 dark:border-slate-800 dark:bg-slate-900"
      aria-label="Riwayat analisa butir"
    >
      <div className="flex items-center gap-2">
        <History className="h-4.5 w-4.5 text-emerald-700 dark:text-emerald-400" aria-hidden />
        <h3 className="text-13 font-semibold text-slate-800 dark:text-slate-100">Riwayat Analisa</h3>
        {daftar && daftar.length > 0 && (
          <>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              {daftar.length}
            </span>
            <span className="min-w-0 flex-1" />
            <button
              type="button"
              onClick={() => {
                if (konfirmHapus) {
                  hapusSemuaRiwayat();
                  setKonfirmHapus(false);
                } else {
                  setKonfirmHapus(true);
                }
              }}
              className={`rounded-lg px-2 py-1 text-xs font-semibold transition-colors ${
                konfirmHapus
                  ? 'bg-rose-600 text-white'
                  : 'text-slate-400 hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-slate-800 dark:hover:text-rose-400'
              }`}
            >
              {konfirmHapus ? 'Yakin hapus?' : 'Hapus semua'}
            </button>
          </>
        )}
      </div>

      {daftar === null && <SkeletonRiwayat />}

      {daftar !== null && daftar.length === 0 && (
        <p className="mt-2.5 text-xs font-medium leading-relaxed text-slate-400 dark:text-slate-500">
          Analisa yang kamu jalankan di perangkat ini tercatat di sini — ketuk untuk membuka kembali hasilnya tanpa
          menghitung ulang.
        </p>
      )}

      {daftar !== null && daftar.length > 0 && (
        <ul className="nice-scroll mt-2.5 flex max-h-[420px] flex-col gap-1.5 overflow-y-auto pr-1">
          {daftar.map((e) => (
            <li key={e.id}>
              <div
                className={`group flex items-start gap-2 rounded-xl border p-2.5 transition-colors ${
                  konfirmHapus
                    ? 'border-slate-200 bg-inset dark:border-slate-700 dark:bg-slate-800'
                    : 'border-slate-200 bg-inset hover:border-emerald-300 hover:bg-emerald-50/50 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-emerald-700 dark:hover:bg-emerald-950/20'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onBuka(e)}
                  className="min-w-0 flex-1 text-left"
                  aria-label={`Buka hasil analisa ${e.judul}`}
                >
                  <span className="flex flex-wrap items-center gap-1.5">
                    <ChipSumber sumber={e.sumber} />
                    <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                      {waktuRelatif(e.waktu)}
                    </span>
                  </span>
                  <span className="mt-1 block truncate text-13 font-semibold text-slate-800 dark:text-slate-100" title={e.judul}>
                    {e.judul}
                  </span>
                  <span className="mt-0.5 block text-xs font-semibold text-slate-400 dark:text-slate-500">
                    {e.jumlahSiswa} siswa · {e.jumlahSoal} soal · {reliabilitasTxt(e.reliabilitas)}
                    {e.kelas ? ` · ${e.kelas}` : ''}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => hapusRiwayat(e.id)}
                  aria-label={`Hapus riwayat ${e.judul}`}
                  title="Hapus dari riwayat"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {daftar !== null && daftar.length > 0 && (
        <p className="mt-2.5 text-xs font-semibold leading-relaxed text-slate-400 dark:text-slate-500">
          Tersimpan di perangkat ini (maks. 20 analisa terbaru) — bukan di server.
        </p>
      )}
    </section>
  );
}
