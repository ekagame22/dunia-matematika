'use client';

// ============================================================
// DUNIA MATEMATIKA — Dialog "Bagikan Latihan/Ulangan"
// Klik BAGIKAN pada baris latihan → popup berisi PESAN SIAP
// SALIN (TEKS POLOS tanpa emoji) + QR CODE v3.0. Isi pesan
// mengikuti TEMPLATE yang bisa diatur guru di Pengaturan →
// Teks Bagikan (placeholder {judul}, {kode}, {tautan}, dll.
// terisi otomatis — {maks} hanya "2x"/"1x", {kode} kode saja).
// Guru tinggal salin & kirim ke siswa (WhatsApp / grup kelas),
// tekan tombol WhatsApp, ATAU tampilkan/unduh QR agar siswa
// memindai langsung lewat kamera HP.
// ============================================================

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpenCheck, Copy, Download, KeyRound, LinkIcon, QrCode, Share2, WhatsappLogo, X } from '@/lib/icons';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { salinTeks } from '@/lib/clipboard';
import { getShareTemplate } from '@/lib/fb/app-settings';
import { renderShareTemplate, varsDariInfo } from '@/lib/share-template';
import { drawQrToCanvas, encodeQr } from '@/lib/qr';

export interface ShareLatihanInfo {
  id: string;
  title: string;
  /** kelas tingkat (7/8/9) */
  kelas: number;
  kind: 'latihan' | 'ulangan';
  /** jumlah soal */
  count: number;
  /** kode akses 4 karakter — '' bila tanpa kode */
  accessCode?: string;
  /** batas waktu (menit) — null bila tanpa timer */
  timeLimit?: number | null;
  openAt?: string | null;
  closeAt?: string | null;
}

export default function ShareLatihan({
  open,
  onClose,
  info,
}: {
  open: boolean;
  onClose: () => void;
  info: ShareLatihanInfo | null;
}) {
  /** bagian teks yang barusan tersalin ('teks' | 'kode' | 'link' | 'qr') */
  const [copied, setCopied] = useState<string | null>(null);
  /** template teks bagikan dari Pengaturan (null = masih memuat) */
  const [template, setTemplate] = useState<string | null>(null);
  const qrRef = useRef<HTMLCanvasElement | null>(null);

  // muat template saat dialog dibuka (sekali per buka; nilai sebelumnya
  // dipakai sebagai cache singkat agar tidak berkedip "memuat")
  useEffect(() => {
    if (!open) return;
    let batal = false;
    void getShareTemplate().then((tpl) => {
      if (!batal) setTemplate(tpl);
    });
    return () => {
      batal = true;
    };
  }, [open]);

  const tautan = useMemo(() => {
    if (!info) return '';
    const base = typeof window !== 'undefined' ? window.location.origin : '';
    return `${base}/#/kelas/${info.kelas}?l=${info.id}`;
  }, [info]);

  /** pesan siap salin — template dari Pengaturan + data latihan terisi otomatis */
  const pesan = useMemo(() => {
    if (!info) return '';
    return renderShareTemplate(template ?? '', varsDariInfo({ ...info, tautan }));
  }, [info, tautan, template]);

  // ---- QR CODE (v3.0): render tautan ke kanvas saat dialog terbuka ----
  // Kanvas dipasang Radix lewat portal — gambar ditunda 1 frame agar
  // kanvas PASTI sudah terpasang di DOM (ref tak lagi kosong).
  const gambarQr = useCallback(() => {
    const el = qrRef.current;
    if (!el || !tautan) return;
    const qr = encodeQr(tautan);
    if (!qr) return; // tautan selalu pendek — praktis tak mungkin
    drawQrToCanvas(el, qr, { scale: 8, darkColor: '#0d47a1' });
  }, [tautan]);

  useEffect(() => {
    if (!open) return;
    const raf = requestAnimationFrame(gambarQr);
    return () => cancelAnimationFrame(raf);
  }, [open, gambarQr]);

  /** unduh QR sebagai PNG — siap ditempel/dicetak */
  const unduhQr = () => {
    const el = qrRef.current;
    if (!el || !info) return;
    const nama = `QR-${info.title}`.replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim().slice(0, 100);
    const a = document.createElement('a');
    a.href = el.toDataURL('image/png');
    a.download = `${nama || 'QR-latihan'}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setCopied('qr');
    setTimeout(() => setCopied((c) => (c === 'qr' ? null : c)), 1800);
  };

  if (!info) return null;

  const salin = async (bagian: 'teks' | 'kode' | 'link', teks: string) => {
    const ok = await salinTeks(teks);
    if (ok) {
      setCopied(bagian);
      setTimeout(() => setCopied((c) => (c === bagian ? null : c)), 1800);
    }
  };

  const kirimWhatsApp = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(pesan)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-600 to-blue-600 text-white" aria-hidden>
              <Share2 className="h-5 w-5" />
            </span>
            Bagikan {info.kind === 'ulangan' ? 'Ulangan' : 'Latihan'}
          </DialogTitle>
          <DialogDescription>
            Pesan di bawah <b>sudah berformat</b> — salin lalu kirim ke siswa lewat WhatsApp/grup kelas.
            Tautannya membuka{' '}
            <b>{info.kind === 'ulangan' ? 'ulangan' : 'latihan'} ini secara otomatis</b>.
          </DialogDescription>
        </DialogHeader>

        {/* pratinjau pesan siap salin */}
        <div className="relative">
          <pre className="nice-scroll max-h-64 overflow-y-auto whitespace-pre-wrap rounded-2xl border border-slate-200 bg-inset p-3.5 pr-11 font-sans text-13 leading-relaxed text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
{template === null ? 'Memuat teks bagikan\u2026' : pesan}
          </pre>
          <button
            type="button"
            onClick={() => void salin('teks', pesan)}
            aria-label="Salin seluruh pesan"
            title="Salin seluruh pesan"
            className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-surface text-slate-500 transition-colors hover:text-emerald-600 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-emerald-400"
          >
            {copied === 'teks' ? <BookOpenCheck className="h-4 w-4 text-emerald-700" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
          </button>
        </div>

        {/* salin cepat: kode & tautan */}
        <div className="flex flex-wrap gap-2">
          {info.accessCode && info.accessCode.length === 4 && (
            <button
              type="button"
              onClick={() => void salin('kode', info.accessCode!)}
              className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 dark:border-slate-600 dark:bg-slate-800"
              title="Salin kode akses saja"
            >
              <KeyRound className="h-3.5 w-3.5 text-amber-400" aria-hidden />
              <span className="font-mono tracking-[0.2em]">{info.accessCode}</span>
              {copied === 'kode' ? <BookOpenCheck className="h-3.5 w-3.5 text-emerald-400" aria-hidden /> : <Copy className="h-3.5 w-3.5 text-slate-400" aria-hidden />}
            </button>
          )}
          <button
            type="button"
            onClick={() => void salin('link', tautan)}
            className="flex min-w-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-surface px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:text-sky-600 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-sky-400"
            title="Salin tautan saja"
          >
            <LinkIcon className="h-3.5 w-3.5 shrink-0 text-sky-700" aria-hidden />
            <span className="max-w-[210px] truncate">{tautan.replace(/^https?:\/\//, '')}</span>
            {copied === 'link' ? <BookOpenCheck className="h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden /> : <Copy className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden />}
          </button>
        </div>

        {/* QR CODE — tautan siap dipindai kamera HP */}
        <div className="rounded-2xl border border-slate-200 bg-inset p-3.5 dark:border-slate-700 dark:bg-slate-800/60">
          <div className="flex items-center gap-3.5 sm:gap-4">
            <canvas
              ref={qrRef}
              width={0}
              height={0}
              aria-label={`QR menuju ${info.kind === 'ulangan' ? 'ulangan' : 'latihan'} ${info.title}`}
              className="h-36 w-36 shrink-0 rounded-xl bg-white ring-1 ring-slate-200 dark:ring-slate-700 sm:h-40 sm:w-40"
            />
            <div className="flex min-w-0 flex-col gap-2">
              <p className="flex items-center gap-1.5 text-13 font-semibold text-slate-700 dark:text-slate-200">
                <QrCode className="h-4.5 w-4.5 shrink-0 text-sky-700 dark:text-sky-400" aria-hidden />
                Scan QR, latihan terbuka otomatis
              </p>
              <p className="text-xs font-semibold leading-relaxed text-slate-400 dark:text-slate-500">
                Tampilkan di layar proyektor atau cetak &amp; tempel di dinding kelas — siswa tinggal arahkan kamera.
              </p>
              <Button
                variant="outline"
                className="h-9 w-fit rounded-xl px-3.5 text-xs font-semibold"
                onClick={unduhQr}
              >
                {copied === 'qr' ? (
                  <BookOpenCheck className="h-4 w-4 text-emerald-700" aria-hidden />
                ) : (
                  <Download className="h-4 w-4" aria-hidden />
                )}
                {copied === 'qr' ? 'Tersimpan!' : 'Unduh QR (.png)'}
              </Button>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Button className="h-11 w-full rounded-xl font-bold" disabled={template === null} onClick={() => void salin('teks', pesan)}>
            {copied === 'teks' ? (
              <>
                <BookOpenCheck className="h-4.5 w-4.5" aria-hidden /> Tersalin! Tinggal Tempel (Ctrl+V)
              </>
            ) : (
              <>
                <Copy className="h-4.5 w-4.5" aria-hidden /> Salin Pesan
              </>
            )}
          </Button>
          <Button
            variant="outline"
            className="h-11 w-full rounded-xl border-2 border-emerald-300 bg-emerald-50 font-bold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-900/40"
            onClick={kirimWhatsApp}
            disabled={template === null}
          >
            <WhatsappLogo className="h-5 w-5" aria-hidden /> Kirim lewat WhatsApp
          </Button>
        </div>

        <p className="text-center text-xs font-semibold text-slate-400 dark:text-slate-500">
          <button
            type="button"
            className="inline-flex items-center gap-1 underline decoration-dotted underline-offset-2 hover:text-slate-600 dark:hover:text-slate-300"
            onClick={onClose}
          >
            <X className="h-3 w-3" aria-hidden /> Tutup
          </button>
          {' '}· kode, tautan, QR &amp; pesan bisa diambil terpisah lewat tombol di atas
        </p>
      </DialogContent>
    </Dialog>
  );
}
