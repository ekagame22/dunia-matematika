'use client';

// ============================================================
// DUNIA MATEMATIKA — PratinjauPdf (v4.1)
// Dialog pratinjau PDF BESAR (hampir seluruh layar) — guru
// memeriksa tampilan cetak SEBELUM berkas diunduh:
//   • byte PDF (buildPdf) ditampilkan lewat iframe blob URL
//   • tombol UNDUH memakai byte yang sama persis (bukan rebuild)
//   • CETAK langsung dari pratinjau · BUKA DI TAB BARU untuk
//     peramban HP yang tak bisa merender PDF dalam iframe
// Dipakai: HasilAnalisa (analisa lanskap), ExportNilai (rekap
// nilai), dialog ekspor soal LatihanManager.
// CATATAN EFISIENSI (v4): komponen ini sengaja TIDAK mengimpor
// generator pdf.ts — byte dibangun pemanggil lewat dynamic import;
// unduhan di sini cukup anchor + blob URL yang sudah ada.
// ============================================================

import { useEffect, useMemo, useRef, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ArrowSquareOut, CheckCircle2, Download, FilePdf, Printer, X } from '@/lib/icons';
import { slugFile } from '@/lib/export/naming';

interface PratinjauPdfProps {
  open: boolean;
  onClose: () => void;
  /** byte PDF hasil buildPdf — null saat masih disiapkan */
  bytes: Uint8Array | null;
  /** nama berkas (dislug otomatis + .pdf saat diunduh) */
  namaFile: string;
  /** judul pada header dialog, mis. "Pratinjau Analisa Butir Soal" */
  judul: string;
  /** keterangan kecil di bawah judul (opsional) */
  deskripsi?: string;
}

export default function PratinjauPdf({ open, onClose, bytes, namaFile, judul, deskripsi }: PratinjauPdfProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [terunduh, setTerunduh] = useState(false);

  // blob URL dibuat saat dialog terbuka + byte siap; dicabut otomatis
  // saat byte berganti / dialog ditutup / komponen lepas
  const url = useMemo(() => {
    if (!open || !bytes || bytes.byteLength === 0) return '';
    return URL.createObjectURL(new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' }));
  }, [bytes, open]);

  useEffect(() => {
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [url]);

  // tutup = reset konfirmasi unduh + umpan balik ke pemanggil — semua
  // jalur penutupan (tombol X / overlay / Escape) lewat sini sehingga
  // state bersih untuk berkas berikutnya TANPA setState dalam effect
  const tutup = () => {
    setTerunduh(false);
    onClose();
  };

  const unduh = () => {
    if (!url || !bytes) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slugFile(namaFile)}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTerunduh(true);
  };

  const cetak = () => {
    try {
      const w = iframeRef.current?.contentWindow;
      if (w) {
        w.focus();
        w.print();
        return;
      }
    } catch {
      // sebagian peramban memblokir print iframe — jatuh ke tab baru
    }
    if (url) window.open(url, '_blank');
  };

  const bukaTab = () => {
    if (url) window.open(url, '_blank');
  };

  const namaBerkas = `${slugFile(namaFile)}.pdf`;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && tutup()}>
      {/* BESAR: 92% tinggi layar, lebar hingga 1080px — pratinjau
          harus lega agar detail dokumen lanskap terbaca jelas */}
      <DialogContent
        showCloseButton={false}
        className="flex h-[92svh] max-w-[min(96vw,1080px)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[min(96vw,1080px)]"
      >
        <DialogHeader className="flex-row items-center border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <DialogTitle className="flex min-w-0 flex-1 items-center gap-3 text-left text-15 font-bold text-slate-900 dark:text-slate-100">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white"
              aria-hidden
            >
              <FilePdf className="h-5 w-5" />
            </span>
            <span className="min-w-0">
              <span className="block truncate">{judul}</span>
              <DialogDescription className="mt-0.5 truncate text-xs font-semibold text-slate-400">
                {deskripsi ?? namaBerkas}
              </DialogDescription>
            </span>
          </DialogTitle>
          <button
            type="button"
            onClick={tutup}
            aria-label="Tutup pratinjau"
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </DialogHeader>

        {/* area iframe — sebesar mungkin; latar kelabu ala pembaca PDF */}
        <div className="relative min-h-0 flex-1 bg-slate-200/70 p-3 dark:bg-slate-950/60">
          {url ? (
            <iframe
              ref={iframeRef}
              src={url}
              title={`Pratinjau ${namaBerkas}`}
              className="h-full w-full rounded-lg border border-slate-300 bg-white dark:border-slate-700"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-slate-300 dark:border-slate-700">
              <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-slate-300 border-t-rose-500" aria-hidden />
              <p className="text-13 font-semibold text-slate-500 dark:text-slate-400">Menyiapkan pratinjau…</p>
            </div>
          )}
        </div>

        {/* bilah aksi */}
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 px-5 py-3 dark:border-slate-800">
          <p className="hidden min-w-0 flex-1 self-center truncate text-xs font-semibold text-slate-400 sm:block">
            {terunduh ? (
              <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" aria-hidden /> {namaBerkas} berhasil diunduh.
              </span>
            ) : (
              'Pratinjau tampilan cetak — unduh bila sudah pas.'
            )}
          </p>
          <div className="flex flex-1 flex-wrap items-center justify-end gap-2 sm:flex-none">
            <Button
              variant="ghost"
              className="h-9 rounded-xl px-3 text-13 font-semibold text-slate-500"
              onClick={bukaTab}
              disabled={!url}
            >
              <ArrowSquareOut className="h-4 w-4" aria-hidden /> <span className="hidden sm:inline">Buka di Tab Baru</span>
              <span className="sm:hidden">Tab Baru</span>
            </Button>
            <Button variant="outline" className="h-9 rounded-xl px-3.5 text-13 font-semibold" onClick={cetak} disabled={!url}>
              <Printer className="h-4 w-4" aria-hidden /> Cetak
            </Button>
            <Button className="h-9 rounded-xl bg-rose-600 px-4 text-13 font-semibold hover:bg-rose-700" onClick={unduh} disabled={!url}>
              <Download className="h-4 w-4" aria-hidden /> Unduh PDF
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
