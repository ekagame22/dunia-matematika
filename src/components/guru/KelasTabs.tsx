'use client';

// ============================================================
// DUNIA MATEMATIKA — Pemilih kelas untuk panel guru
// Materi dan latihan / ulangan DIPISAHKAN per kelas agar tidak tercampur
// dalam satu daftar.
// Pilihan guru disimpan di localStorage sehingga konsisten
// antar-tab (materi → latihan → latihan / ulangan).
// Sekarang memakai SegmentedTabs: tombol kelas aktif mendapat
// highlight gradien aksen kelasnya (fade + scale halus).
// ============================================================

import { useCallback, useState } from 'react';
import type { KelasId } from '@/lib/content/types';
import { KELAS_ACCENT } from '@/screens/Kelas';
import SegmentedTabs, { type SegmentedOption } from '@/components/ui/SegmentedTabs';
/** kunci penyimpanan pilihan kelas aktif panel guru */
export const GURU_KELAS_KEY = 'materi-mtk-guru-kelas-v1';

function bacaKelasTersimpan(): KelasId {
  try {
    const raw = localStorage.getItem(GURU_KELAS_KEY);
    if (raw === '7' || raw === '8' || raw === '9') return Number(raw) as KelasId;
  } catch {
    // abaikan — localStorage tidak tersedia
  }
  return 7;
}

/** baca kelas aktif terakhir pilihan guru (tanpa menulis ulang) */
export function kelasTersimpanGuru(): KelasId {
  return bacaKelasTersimpan();
}

/** state kelas aktif panel guru — tersimpan lintas tab & kunjungan */
export function useGuruKelas(): [kelas: KelasId, setKelas: (k: KelasId) => void] {
  const [kelas, setKelasState] = useState<KelasId>(bacaKelasTersimpan);
  const setKelas = useCallback((k: KelasId) => {
    setKelasState(k);
    try {
      localStorage.setItem(GURU_KELAS_KEY, String(k));
    } catch {
      // abaikan
    }
  }, []);
  return [kelas, setKelas];
}

interface KelasTabsProps {
  /** kelas yang sedang aktif */
  kelas: KelasId;
  onChange: (k: KelasId) => void;
  /** label a11y untuk radiogroup */
  label?: string;
}

/** opsi kelas untuk SegmentedTabs — highlight memakai gradien aksen kelas */
const KELAS_OPTIONS: SegmentedOption<KelasId>[] = ([7, 8, 9] as KelasId[]).map((k) => ({
  value: k,
  label: `Kelas ${k}`,
  indicatorClass: KELAS_ACCENT[k].grad,
  activeTextClass: KELAS_ACCENT[k].onGrad,
}));

/** Segmen pilihan kelas (7/8/9) — dipakai di kepala tiap manajer
 *  panel guru untuk memisahkan konten per kelas */
export default function KelasTabs({ kelas, onChange, label = 'Pilih kelas' }: KelasTabsProps) {
  return (
    <SegmentedTabs
      options={KELAS_OPTIONS}
      value={kelas}
      onChange={(k) => {
        if (k === kelas) return;
        onChange(k);
      }}
      ariaLabel={label}
      fill
      className="max-w-md"
    />
  );
}
