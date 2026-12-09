'use client';

// ============================================================
// DUNIA MATEMATIKA — ImporTemplatePanel (v3.12)
// Panel "Unggah Template Excel" untuk analisa butir soal:
// unduh template → isi di Excel → unggah → pratinjau → Analisa.
// Dipakai BERSAMA oleh tab "Analisa Butir" panel guru dan alat
// mandiri di beranda (#/analisa) — alur & tampilan seragam.
// Semua proses terjadi DI PERAMBAN (tanpa unggah ke server —
// data jawaban siswa tidak pernah meninggalkan perangkat).
// ============================================================

import { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileXls,
  Loader2,
  Upload,
} from '@/lib/icons';
import { Button } from '@/components/ui/button';
import { JENIS_LABEL, type AnalisaInput } from '@/lib/analisa/butir';
// v4: pembaca template + generator .xlsx (±1.000 baris) dimuat
// MELENYAP saat tombol ditekan — halaman analisa terbuka jauh
// lebih ringan (chunk siswa tidak lagi membawa generator Excel).
import type { TemplateTerurai } from '@/lib/analisa/template';

interface ImporTemplatePanelProps {
  /** dipanggil saat guru menekan "Analisa" — menerima input siap hitung */
  onSelesai: (input: AnalisaInput, namaFile: string) => void;
}

export default function ImporTemplatePanel({ onSelesai }: ImporTemplatePanelProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [impor, setImpor] = useState<{ namaFile: string; data: TemplateTerurai } | null>(null);
  const [imporJudul, setImporJudul] = useState('');

  async function unduhTemplate() {
    const { buatTemplateBytes } = await import('@/lib/analisa/template');
    const bytes = buatTemplateBytes();
    const blob = new Blob([bytes.buffer as ArrayBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    // v4: nama singkat & padat
    a.download = 'Template-Analisa.xlsx';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  async function unggahFile(f: File) {
    setBusy(true);
    setError(null);
    setImpor(null);
    try {
      // v3.15.0: berkas raksasa (salah pilih workbook utuh) bisa membekukan
      // tab lama-lama — tolak dini dengan pesan ramah, bukan diam-diam.
      if (f.size > 10 * 1024 * 1024) {
        throw new Error('Berkas terlalu besar (maks 10 MB). Salin datamu ke template kosong, lalu unggah lagi.');
      }
      // v4: parser dimuat lenyap — hanya saat guru benar-benar mengunggah
      const [{ parseCsvTemplate, parseTemplate }, { bacaTabel }] = await Promise.all([
        import('@/lib/analisa/template'),
        import('@/lib/analisa/xlsx-read'),
      ]);
      const sheets = await bacaTabel(f);
      const data = f.name.toLowerCase().endsWith('.csv') ? parseCsvTemplate(sheets.get('CSV') ?? []) : parseTemplate(sheets);
      setImpor({ namaFile: f.name, data });
      setImporJudul(f.name.replace(/\.(xlsx|csv)$/i, '').replace(/[-_]+/g, ' ').trim() || 'Ulangan');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Berkas tidak dapat dibaca. Pastikan memakai template yang diunduh.');
    } finally {
      setBusy(false);
    }
  }

  function jalankan() {
    if (!impor) return;
    onSelesai(
      {
        judul: imporJudul.trim() || impor.namaFile,
        soal: impor.data.soal,
        siswa: impor.data.siswa,
      },
      impor.namaFile,
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-13 font-semibold text-slate-600 dark:text-slate-300">
        Unduh <b>Template Excel</b>, isi kunci + jawaban siswa (semua jenis soal, boleh campur), lalu unggah di sini.
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" className="h-9 rounded-xl px-4 font-bold" onClick={unduhTemplate}>
          <Download className="h-4 w-4" aria-hidden /> Unduh Template
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept=".xlsx,.csv"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void unggahFile(f);
            e.target.value = '';
          }}
        />
        <Button
          size="sm"
          className="h-9 rounded-xl px-4 font-bold"
          onClick={() => fileRef.current?.click()}
          disabled={busy}
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Upload className="h-4 w-4" aria-hidden />}
          Pilih Berkas (.xlsx / .csv)
        </Button>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-13 font-semibold text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span>{error}</span>
        </div>
      )}

      {impor && (
        <div className="space-y-2.5">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-13 font-semibold text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
            <b>{impor.namaFile}</b> berhasil dibaca: {impor.data.soal.length} soal ·{' '}
            {Object.entries(
              impor.data.soal.reduce<Record<string, number>>((a, s) => {
                a[JENIS_LABEL[s.jenis]] = (a[JENIS_LABEL[s.jenis]] ?? 0) + 1;
                return a;
              }, {}),
            )
              .map(([j, n]) => `${n} ${j}`)
              .join(' · ')}{' '}
            · {impor.data.siswa.length} siswa.
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={imporJudul}
              onChange={(e) => setImporJudul(e.target.value)}
              placeholder="Nama ulangan (untuk judul laporan)"
              className="h-9 min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-13 font-semibold text-slate-700 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            />
            <Button size="sm" className="h-9 rounded-xl px-4 font-bold" onClick={jalankan}>
              <CheckCircle2 className="h-4 w-4" aria-hidden /> Analisa
            </Button>
          </div>
        </div>
      )}

      <p className="flex items-start gap-1.5 text-xs font-medium text-slate-400 dark:text-slate-500">
        <FileXls className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
        Diproses sepenuhnya di perangkat — data siswa tidak diunggah ke server. Peramban lama dapat memakai CSV.
      </p>
    </div>
  );
}
