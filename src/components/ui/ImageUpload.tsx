'use client';

// ============================================================
// DUNIA MATEMATIKA — Unggah gambar (materi & soal)
// Widget bersama untuk guru: pilih file → dikompres otomatis
// (maks 720px, JPEG kualitas 72%) → disimpan sebagai data URL
// di dalam konten. Ringan untuk database & loading siswa.
// ============================================================

import { useRef, useState } from 'react';
import { Image as ImageIcon, Trash2, Upload } from '@/lib/icons';
import { Button } from '@/components/ui/button';
import { IMAGE_MAX_CHARS } from '@/lib/content/types';

/** dimensi maksimum sisi gambar setelah kompresi */
const MAX_DIM = 720;
/** kualitas JPEG hasil kompresi (0–1) */
const QUALITY = 0.72;
/** batas ukuran file mentah yang diterima (5 MB) */
const RAW_MAX_BYTES = 5 * 1024 * 1024;

interface ImageUploadProps {
  /** data URL gambar saat ini (undefined = kosong) */
  value?: string;
  onChange: (dataUrl: string | undefined) => void;
  /** label singkat di atas widget, mis. "Gambar Bantuan Soal" */
  label?: string;
  /** teks tombol unggah — mis. "Unggah tanda tangan" (default: teks soal) */
  tombolLabel?: string;
  /** teks kecil keterangan di bawah tombol */
  tombolHint?: string;
  disabled?: boolean;
}

/** Kompres gambar di klien: ubah ukuran + JPEG — hasil ringan (±40–120 KB) */
async function compressImage(file: File): Promise<string> {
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

  const scale = Math.min(1, MAX_DIM / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl; // peramban tanpa canvas — pakai apa adanya
  // latar putih supaya PNG transparan tetap terbaca setelah jadi JPEG
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const out = canvas.toDataURL('image/jpeg', QUALITY);
  return out.length < dataUrl.length ? out : dataUrl;
}

export default function ImageUpload({
  value,
  onChange,
  label = 'Gambar (opsional)',
  tombolLabel = 'Unggah gambar untuk membantu siswa',
  tombolHint = 'JPG/PNG · otomatis diperkecil (maks 720px) · gambar diagram/foto soal',
  disabled = false,
}: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    if (!file.type.startsWith('image/')) {
      setError('Berkas harus berupa gambar (JPG/PNG/WebP).');
      return;
    }
    if (file.size > RAW_MAX_BYTES) {
      setError('Berkas terlalu besar — maksimal 5 MB sebelum kompresi.');
      return;
    }
    setBusy(true);
    try {
      const compressed = await compressImage(file);
      if (compressed.length > IMAGE_MAX_CHARS) {
        setError('Gambar masih terlalu besar setelah dikompres — potong/coba resolusi lebih kecil.');
      } else {
        onChange(compressed);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memproses gambar.');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">{label}</p>

      {value ? (
        <div className="relative overflow-hidden rounded-xl border-2 border-emerald-200 bg-inset dark:border-emerald-800 dark:bg-slate-800">
          <img src={value} alt="Pratinjau gambar" className="mx-auto max-h-48 w-auto object-contain p-1.5" />
          <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-surface px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-900">
            <p className="text-xs font-semibold text-slate-400 dark:text-slate-500">
              {Math.round((value.length * 3) / 4 / 1024)} KB · tersemat
            </p>
            <div className="flex gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 px-2.5 text-xs font-semibold"
                disabled={disabled || busy}
                onClick={() => inputRef.current?.click()}
              >
                <Upload className="h-3.5 w-3.5" aria-hidden /> Ganti
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 px-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/60"
                disabled={disabled || busy}
                onClick={() => onChange(undefined)}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden /> Hapus
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled || busy}
          onClick={() => inputRef.current?.click()}
          className="flex items-center gap-3 rounded-xl border-2 border-dashed border-slate-300 bg-inset px-3 py-3 text-left transition-colors hover:border-emerald-400 hover:bg-emerald-50/50 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-800 dark:hover:border-emerald-600 dark:hover:bg-emerald-950/30"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface text-emerald-600 dark:bg-slate-900 dark:text-emerald-400">
            {busy ? <Upload className="h-5 w-5 animate-pulse" aria-hidden /> : <ImageIcon className="h-5 w-5" aria-hidden />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-13 font-semibold text-slate-700 dark:text-slate-200">
              {busy ? 'Memproses gambar…' : tombolLabel}
            </span>
            <span className="block text-xs font-semibold text-slate-400 dark:text-slate-500">
              {tombolHint}
            </span>
          </span>
        </button>
      )}

      {error && <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{error}</p>}

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => void pick(e.target.files?.[0])}
        aria-label="Pilih berkas gambar"
      />
    </div>
  );
}
