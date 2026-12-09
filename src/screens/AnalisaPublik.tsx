'use client';

// ============================================================
// DUNIA MATEMATIKA — Alat mandiri "Analisa Butir Soal" (v4.11)
// Halaman publik #/analisa — TANPA LOGIN dan TIDAK terhubung
// dengan latihan/ulangan web ini.
// v4.11 — ALUR DIPENDEKKAN: beranda panduan (apa ini · cara pakai
// · contoh nyata + hasilnya · arti 5 parameter) → tombol "Mulai
// Analisa" langsung membuka SATU layar berisi 3 tab (Ketik Cepat
// · Unggah Excel) — tidak ada lagi layar pemilihan
// "cara" terpisah. Hero besar hanya di beranda; fase input
// memakai kepala ringkas + tombol kembali. Dipikirkan untuk guru
// yang ingin menguji kualitas soal ulangan mana pun (kertas /
// platform lain) dengan cepat:
//   • Tingkat Kesukaran (P), Daya Pembeda (D 27%), Validitas
//     (r vs r-tabel), Reliabilitas (KR-20/Alpha), Pengecoh (≥5%)
//   • Penjelasan naratif otomatis + ekspor Excel/PDF (tanpa kop)
// Seluruh proses berjalan DI PERAMBAN — tidak ada data yang
// dikirim atau disimpan di server.
// ============================================================

import { useState } from 'react';
import Image from 'next/image';
import { OrnamenPrisma, SeniLatarHalaman } from '@/components/ui/SeniPrisma';
import {
  ArrowLeft,
  ChevronLeft,
  ClipboardText,
  Moon,
  Sun,
} from '@/lib/icons';
import { Button } from '@/components/ui/button';
import SiteFooter from '@/components/ui/SiteFooter';
import BerandaAnalisa from '@/components/analisa/BerandaAnalisa';
import HasilAnalisa from '@/components/analisa/HasilAnalisa';
import InputLangsungPanel from '@/components/analisa/InputLangsungPanel';
import { buatContohHasil } from '@/lib/analisa/contoh';
import { JENIS_LABEL, hitungAnalisa, type AnalisaHasil, type AnalisaInput } from '@/lib/analisa/butir';

interface AnalisaPublikProps {
  dark: boolean;
  onToggleTheme: () => void;
  onBack: () => void;
}

type Tahap = 'beranda' | 'input';

export default function AnalisaPublik({ dark, onToggleTheme, onBack }: AnalisaPublikProps) {
  // v7.2.0 — ALUR DIPER PENDEK: pengunjung mendarat LANGSUNG di layar
  // kerja (ketik/tempel atau unggah Excel); halaman panduan tetap
  // terjangkau lewat tombol "Panduan".
  const [tahap, setTahap] = useState<Tahap>('input');
  const [hasil, setHasil] = useState<AnalisaHasil | null>(null);

  function selesaiImpor(input: AnalisaInput, namaFile: string) {
    const jenisRingkas = input.soal.reduce<Record<string, number>>((a, s) => {
      a[JENIS_LABEL[s.jenis]] = (a[JENIS_LABEL[s.jenis]] ?? 0) + 1;
      return a;
    }, {});
    const h = hitungAnalisa(input);
    h.catatan.unshift(
      `Data diimpor dari berkas: ${namaFile} — ${Object.entries(jenisRingkas).map(([j, n]) => `${n} ${j}`).join(' · ')}.`,
    );
    setHasil(h);
  }

  function selesaiLangsung(input: AnalisaInput) {
    const h = hitungAnalisa(input);
    h.catatan.unshift(
      `Data diinput langsung di web — ${input.soal.length} soal · ${input.siswa.length} siswa.`,
    );
    setHasil(h);
  }

  /** lihat hasil contoh dari beranda */
  function cobaContoh() {
    setHasil(buatContohHasil());
    window.scrollTo({ top: 0 });
  }

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip bg-page-grad dark:bg-slate-950">
      {/* v7.2.0 — latar seni prisma MENUTUP SELURUH LAYAR (seragam semua
          halaman); statis di layer GPU sendiri, nol repaint saat menggulir */}
      <div className="pointer-events-none absolute inset-0 z-0 select-none overflow-hidden" aria-hidden>
        <SeniLatarHalaman className="seni-latar opacity-60 dark:opacity-35" />
      </div>
      {/* ===== header (konsisten dengan halaman lain) ===== */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-surface/85 backdrop-blur-md backdrop-saturate-150 dark:border-slate-800 dark:bg-slate-900/85">
        <div className="wrap-app flex items-center gap-2 py-2.5">
          <button
            type="button"
            onClick={onBack}
            aria-label="Kembali ke beranda"
            className="flex h-12 w-12 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-surface hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100 md:h-10 md:w-10"
          >
            <ArrowLeft className="h-5 w-5" weight="bold" aria-hidden />
          </button>
          <div className="flex min-w-0 items-center gap-2.5">
            <Image
              src="/logo-512.png"
              alt="Logo Dunia Matematika"
              width={32}
              height={32}
              className="h-8 w-8 shrink-0 rounded-full"
            />
            <div className="min-w-0">
              <p className="truncate text-15 font-bold text-slate-900 dark:text-slate-50">Analisa Butir Soal</p>
              {/* v4.13: "Tanpa Login" disembunyikan di layar sempit supaya
                  subjudul tidak terpotong jadi "Ta…" (temuan audit mobile) */}
              <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
                Dunia Matematika · Untuk Guru
                <span className="hidden sm:inline"> · Tanpa Login</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={dark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
            className="ml-auto flex h-12 w-12 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-surface hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 md:h-9 md:w-9"
          >
            {dark ? <Sun className="h-5 w-5" weight="bold" aria-hidden /> : <Moon className="h-5 w-5" weight="bold" aria-hidden />}
          </button>
        </div>
      </header>

      {/* v4.4 SKALA LEBAR PENUH: hasil analisa (tabel 12 kolom + kartu
          ringkasan) memanfaatkan seluruh lebar monitor; SEBELUM hasil,
          panel input dibatasi max-w-5xl agar formulir tak terbentang kosong */}
      <main className="wrap-app z-10 flex flex-1 flex-col py-4 md:py-6">
        {/* ================= BERANDA (v4.10): hero + panduan + contoh ================= */}
        {tahap === 'beranda' && !hasil && (
          <>
            {/* ---------- pengantar alat ---------- */}
            {/* v7.2.0 — serpihan prisma kini menutup SELURUH layar (seragam
                dengan halaman lain) dipasang di ROOT, bukan seksi pengantar */}
            <section className="anim-fade-up relative text-center">
              <OrnamenPrisma className="relative mx-auto mb-3 block h-7 w-auto" />
              <p className="relative mx-auto inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                <ClipboardText className="h-3.5 w-3.5" aria-hidden /> Alat Guru
              </p>
              {/* v7.0.1 — tipe fluida judul halaman (lihat Panduan) */}
              <h1 className="mt-3 text-[clamp(1.875rem,1.52rem+1.53vw,2.75rem)] font-extrabold leading-tight tracking-tight text-slate-900 dark:text-slate-50">
                Periksa Kualitas <span className="text-gradient-brand">Soal Ulanganmu</span>
              </h1>
              <p className="mx-auto mt-2.5 max-w-xl text-sm font-medium leading-relaxed text-slate-500 md:text-sm dark:text-slate-400">
                Ukur <b className="text-slate-700 dark:text-slate-200">kesukaran</b>,{' '}
                <b className="text-slate-700 dark:text-slate-200">daya pembeda</b>,{' '}
                <b className="text-slate-700 dark:text-slate-200">validitas</b>,{' '}
                <b className="text-slate-700 dark:text-slate-200">reliabilitas</b>, dan{' '}
                <b className="text-slate-700 dark:text-slate-200">pengecoh</b> tiap soal — lengkap dengan penjelasan &
                ekspor Excel/PDF.
              </p>
            </section>

            {/* ---------- beranda panduan: cara pakai + contoh + hasil ---------- */}
            <section className="anim-fade-up mx-auto mt-6 w-full max-w-5xl">
              <BerandaAnalisa tanpaSumberWeb onMulai={() => setTahap('input')} onCobaContoh={cobaContoh} />
            </section>
          </>
        )}

        {/* ================= INPUT: SATU layar — 3 tab langsung
            (v4.11: pilihan "cara" lama digabung ke baris tab yang
            sama — satu klik dari beranda langsung mengisi) ================= */}
        {tahap === 'input' && !hasil && (
          <>
            {/* kembali ke beranda panduan — TANPA ikon panah (v4.13):
                panah kembali sudah ada di header lengket, dua panah
                bertumpuk di mobile membingungkan (temuan audit) */}
            <section className="anim-fade-up flex items-center justify-between gap-2">
              <Button
                variant="ghost"
                size="sm"
                className="h-9 rounded-xl px-3 text-13 font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100"
                onClick={() => setTahap('beranda')}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden /> Panduan &amp; Contoh
              </Button>
              <p className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                Isi data ulanganmu di bawah — idealnya ≥ 10 siswa.
              </p>
            </section>
          </>
        )}

        {/* ---------- panel input / hasil (v3.14: 2D flat, border tegas) ---------- */}
        {tahap === 'input' || hasil ? (
          <section
            className={`anim-fade-up mt-4 rounded-2xl border-2 border-slate-200/90 bg-surface p-4 md:p-5 dark:border-slate-800 dark:bg-slate-900 ${
              hasil ? '' : 'mx-auto w-full max-w-5xl'
            }`}
          >
            {hasil ? (
              <HasilAnalisa hasil={hasil} onUlang={() => setHasil(null)} />
            ) : (
              <InputLangsungPanel onSelesai={selesaiLangsung} onSelesaiImpor={selesaiImpor} />
            )}
          </section>
        ) : null}

        {/* ---------- catatan kaki alat ---------- */}
        {tahap === 'beranda' && !hasil && (
          <p className="mt-4 text-center text-xs font-medium leading-relaxed text-slate-500 dark:text-slate-400">
            Untuk menganalisa latihan yang dikerjakan siswa di web ini, pakai menu{' '}
            <b>Analisa Butir</b> di{' '}
            <Button
              variant="link"
              className="h-auto p-0 text-xs font-semibold text-emerald-700 underline-offset-2 hover:underline dark:text-emerald-400"
              onClick={onBack}
            >
              Panel Guru
            </Button>
            .
          </p>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
