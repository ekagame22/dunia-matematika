'use client';

// ============================================================
// DUNIA MATEMATIKA — Kisi 4 pilihan jawaban latihan/ulangan
// Opsi berupa string (mendukung "2√3", "1/8", "2⁷", "3500",
// sampai kalimat jawaban panjang seperti soal cerita).
// OPSI BERLABEL HURUF A–D (bukan angka) seperti ujian pada umumnya.
//
// OPSI BERGAMBAR (v3.4): bila guru memasang gambar pada opsi
// (mis. bangun datar / grafik), kisi otomatis menjadi 2 kolom
// kartu gambar — gambar di atas, teks pelengkap di bawah.

/** huruf opsi A–D */
const OPSI_HURUF = ['A', 'B', 'C', 'D'];
//
// LAYOUT FLEKSIBEL — tombol MENYESUAIKAN PANJANG ISI:
// · opsi pendek (angka/simbol)  → 2 kolom, font besar, tinggi 56px
// · opsi menengah (frasa)       → 2 kolom, font sedang
// · opsi panjang (kalimat)      → 1 kolom, font kecil, rata kiri
// · tinggi tombol = MINIMUM (min-h) → otomatis MEMANJANG bila teks
//   lebih panjang, jadi tidak pernah terpotong/keluar tombol.
//
// MODE PENILAIAN (v7.1.0): saat pengerjaan, pilihan siswa ditandai
// BIRU SAPPHIRE (bisa diubah kapan pun). Tidak ada warna benar/salah
// sampai jawaban dikirim — penilaian terjadi di akhir.
// v4: komponen di-memo — dialog/pita info di layar pengerjaan tidak
// lagi mendongkrak diff 4 tombol opsi.
// ============================================================

import { memo } from 'react';
import ZoomGambar from '@/components/ui/ZoomGambar';

interface QuizOptionGridProps {
  options: string[];
  /** gambar per opsi A–D (data URL) — opsi bergambar jadi kartu */
  optionImages?: string[];
  /** index pilihan siswa (null bila belum) */
  chosenIndex: number | null;
  /** index jawaban benar */
  answerIndex: number;
  locked: boolean;
  onChoose: (index: number) => void;
  /** MODE GURU: tandai kunci jawaban sebelum dijawab (pratinjau soal) */
  preview?: boolean;
}

/** Golongan ukuran isi opsi — dipilih dari opsi TERPANJANG */
type SizeTier = 'short' | 'medium' | 'long' | 'xlong';

function classifyOptions(options: string[]): SizeTier {
  // panjang teks efektif (tanpa spasi berlebih) + jumlah baris
  let maxLen = 0;
  let maxLines = 1;
  for (const o of options) {
    const s = String(o ?? '').trim();
    maxLen = Math.max(maxLen, s.replace(/\s+/g, ' ').length);
    maxLines = Math.max(maxLines, s.split('\n').length);
  }
  if (maxLen > 60 || maxLines > 2) return 'xlong'; // paragraf jawaban → rata kiri
  if (maxLen > 24) return 'long'; // kalimat panjang → 1 kolom
  if (maxLen > 8) return 'medium'; // frasa → 2 kolom font sedang
  return 'short'; // angka/simbol → 2 kolom font besar
}

const TIER: Record<SizeTier, { grid: string; box: string; text: string; badge: string; align: string }> = {
  // angka & simbol — tampilan besar seperti kalkulator
  short: {
    grid: 'grid-cols-2 gap-2 md:gap-3',
    box: 'min-h-14 md:min-h-16 px-6',
    text: 'text-2xl md:text-3xl',
    badge: 'hidden sm:flex',
    align: 'justify-center text-center leading-tight',
  },
  // frasa pendek, mis. "Rp3.500" / "1 jam 30 menit"
  medium: {
    grid: 'grid-cols-2 gap-2 md:gap-3',
    box: 'min-h-14 md:min-h-16 px-7 py-2',
    text: 'text-lg md:text-xl',
    badge: 'hidden sm:flex',
    align: 'justify-center text-center leading-snug',
  },
  // kalimat — satu kolom supaya lega dan mudah dibaca
  long: {
    grid: 'grid-cols-1 gap-2',
    box: 'min-h-12 px-10 py-2.5',
    text: 'text-base md:text-lg',
    badge: 'flex',
    align: 'justify-start text-center leading-relaxed',
  },
  // paragraf jawaban panjang / multi-baris — rata kiri, badge nomor nampak
  xlong: {
    grid: 'grid-cols-1 gap-2',
    box: 'min-h-12 px-10 py-3',
    text: 'text-sm md:text-base',
    badge: 'flex',
    align: 'justify-start text-left leading-relaxed',
  },
};

function QuizOptionGridBase({ options, optionImages, chosenIndex, answerIndex, locked, onChoose, preview = false }: QuizOptionGridProps) {
  /** ada minimal satu opsi bergambar → mode KARTU GAMBAR (2 kolom) */
  const adaGambarOpsi = (optionImages ?? []).some((g) => g && g.length > 0);
  const tier = TIER[classifyOptions(options)];
  /** kelas kisi: kartu gambar menimpa golongan teks */
  const gridCls = adaGambarOpsi ? 'grid-cols-2 gap-2 md:gap-3' : tier.grid;

  return (
    <div className={`grid flex-none ${gridCls}`} role="group" aria-label="Pilihan jawaban">
      {options.map((v, i) => {
        const isChosen = chosenIndex === i;
        const isCorrect = i === answerIndex;
        const gambarOpsi = optionImages?.[i];

        let cls =
          'border-slate-200 bg-surface text-slate-800 hover:border-emerald-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-emerald-600';
        if (preview && !locked && isCorrect) {
          // MODE GURU: kunci jawaban ditandai jelas sebelum dijawab
          cls =
            'border-2 border-emerald-500 bg-emerald-50 text-emerald-900 hover:border-emerald-600 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-100';
        } else if (preview && !locked) {
          cls =
            'border-slate-200 bg-surface text-slate-500 hover:border-emerald-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400';
        }
        if (!locked && isChosen && !preview) {
          // v7.1.0: pilihan siswa SAAT UJIAN — ditandai biru sapphire,
          // masih BISA DIGANTI kapan pun sebelum kirim
          cls =
            'border-emerald-600 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-500/40 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-100';
        }
        if (locked) {
          // (tidak dipakai lagi di ujian siswa — dipertahankan untuk
          // pemanggil lama: pilihan terkunci hijau bila benar / merah bila salah)
          if (isChosen) {
            cls = isCorrect
              ? 'anim-pop border-emerald-600 bg-emerald-600 text-white'
              : 'anim-shake border-rose-600 bg-rose-600 text-white';
          } else {
            cls = 'border-slate-200 bg-surface text-slate-400 shadow-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500';
          }
        }

        return (
          <button
            key={`${v}-${i}`}
            type="button"
            disabled={locked}
            onClick={() => onChoose(i)}
            aria-label={
              !locked && isChosen
                ? `Jawaban ${OPSI_HURUF[i]}: ${v} — pilihanmu`
                : `Jawaban ${OPSI_HURUF[i]}: ${v}`
            }
            className={`relative flex items-center rounded-xl border-2 font-bold tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 disabled:cursor-default ${
            adaGambarOpsi ? 'min-h-0 flex-col justify-start px-2.5 py-2.5' : `${tier.box} ${tier.text} ${tier.align}`
          } ${cls}`}
            style={{ overflowWrap: 'anywhere' }}
          >
            <span
              className={`absolute text-xs font-semibold ${
                adaGambarOpsi
                  ? 'left-2 top-2 z-[1] flex h-5 w-5 items-center justify-center rounded-md bg-slate-100/95 text-slate-600 shadow-sm backdrop-blur-sm dark:bg-slate-800/95 dark:text-slate-300'
                  : `left-2.5 top-1/2 -translate-y-1/2 ${
                      tier.badge === 'flex'
                        ? 'flex h-5 w-5 items-center justify-center rounded-md bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500'
                        : 'text-slate-300 dark:text-slate-400'
                    } ${tier.badge}`
              }`}
              aria-hidden
            >
              {OPSI_HURUF[i]}
            </span>
            {/* gambar opsi (v3.4) — kartu gambar di atas teks pelengkap;
                v4.13: klik gambar = PERBESAR (tidak ikut memilih jawaban) */}
            {gambarOpsi ? (
              <ZoomGambar
                src={gambarOpsi}
                alt={`Gambar opsi ${OPSI_HURUF[i]}`}
                judul={`Opsi ${OPSI_HURUF[i]}${v ? ` — ${v}` : ''}`}
                hentikanPropagasi
                className="mb-1 block min-h-24 w-full rounded-lg object-contain md:min-h-28"
              />
            ) : null}
            <span className={`min-w-0 flex-1 whitespace-pre-line break-words ${adaGambarOpsi ? 'w-full text-center text-13 leading-snug md:text-sm' : ''}`}>
              {v}
            </span>
            {preview && !locked && isCorrect && (
              <span className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md bg-emerald-600 px-1.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-white" aria-label="kunci jawaban">
                Kunci
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default memo(QuizOptionGridBase);
