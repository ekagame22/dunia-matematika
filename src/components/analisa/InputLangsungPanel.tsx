'use client';

// ============================================================
// DUNIA MATEMATIKA — InputLangsungPanel (v4.13 rombak)
// "Isi data analisa" — SATU baris DUA tab, dipakai BERSAMA oleh
// tab "Analisa Butir" panel guru dan alat mandiri di beranda
// (#/analisa). v4.13: mode TABEL RINCI DIHAPUS (permintaan guru —
// semua kebutuhannya tercakup Ketik Cepat yang jauh lebih ringkas),
// pilihan cara menyusut dari 3 → 2:
//   ⚡ KETIK CEPAT (default) — kunci diketik rapat ("BCAD" /
//      campuran "BCA--") & jawaban siswa ditempel dari Excel/
//      notes satu baris per siswa TANPA NAMA (nama otomatis
//      "Siswa 1, 2, 3…"); jenis soal boleh campur (pola PPPEE);
//      jumlah soal TERDETEKSI OTOMATIS dari data yang ditempel.
//   ▦ UNGGAH EXCEL — unduh template, isi di komputer, unggah.
// Semua data hanya di memori peramban — tidak disimpan.
// ============================================================

import { useState, type ReactNode } from 'react';
import { ClipboardPen, FileXls } from '@/lib/icons';
import SegmentedTabs, { type SegmentedOption } from '@/components/ui/SegmentedTabs';
import type { AnalisaInput } from '@/lib/analisa/butir';
import ImporTemplatePanel from '@/components/analisa/ImporTemplatePanel';
import PanelCepat from './input-langsung/PanelCepat';

type Mode = 'cepat' | 'excel';

const MODE_OPTIONS: SegmentedOption<Mode>[] = [
  {
    value: 'cepat',
    label: 'Ketik Cepat',
    icon: <ClipboardPen className="h-4 w-4" aria-hidden />,
    title: 'Tempel dari Excel / ketik — paling cepat',
  },
  {
    value: 'excel',
    label: 'Unggah Excel',
    icon: <FileXls className="h-4 w-4" aria-hidden />,
    title: 'Unduh template, isi di Excel, lalu unggah',
  },
];

/** kalimat penjelas per tab — satu baris, langsung mengarahkan */
const KETERANGAN: Record<Mode, ReactNode> = {
  cepat: (
    <>
      Tempel jawaban dari Excel/notes — <b className="text-slate-500 dark:text-slate-400">satu baris per siswa, cukup jawabannya</b>{' '}
      (nama otomatis Siswa 1, 2, 3…). Jenis soal boleh <b className="text-slate-500 dark:text-slate-400">campur</b> — PG, esai,
      benar–salah, mencocokkan.
    </>
  ),
  excel: (
    <>
      Unduh <b className="text-slate-500 dark:text-slate-400">template Excel</b>, isi kunci + jawaban siswa di komputer, lalu
      unggah — cocok untuk data yang sudah rapi di Excel.
    </>
  ),
};

interface InputLangsungPanelProps {
  /** dipanggil saat mode Ketik Cepat selesai (data valid) */
  onSelesai: (input: AnalisaInput) => void;
  /** dipanggil saat template Excel selesai diurai */
  onSelesaiImpor: (input: AnalisaInput, namaFile: string) => void;
}

export default function InputLangsungPanel({ onSelesai, onSelesaiImpor }: InputLangsungPanelProps) {
  const [mode, setMode] = useState<Mode>('cepat');

  return (
    <div className="space-y-4">
      <SegmentedTabs
        options={MODE_OPTIONS}
        value={mode}
        onChange={setMode}
        ariaLabel="Pilih cara mengisi data"
        role="tablist"
        fill
        size="md"
      />
      <p className="-mt-1 text-xs font-medium leading-relaxed text-slate-400 dark:text-slate-500">{KETERANGAN[mode]}</p>
      {mode === 'cepat' ? <PanelCepat onSelesai={onSelesai} /> : <ImporTemplatePanel onSelesai={onSelesaiImpor} />}
    </div>
  );
}
