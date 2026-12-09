'use client';

// ============================================================
// DUNIA MATEMATIKA — BerandaAnalisa (v4.18)
// HALAMAN DEPAN sebelum guru mulai memakai alat Analisa Butir
// Soal. v4.18 (permintaan guru):
//   • seksi PANDUAN & CONTOH kini STATIS — selalu terlihat,
//     tidak lagi terlipat yang harus diklik (jangan clickable);
//   • tombol MULAI ANALISA & COBA CONTOH tetap di PALING ATAS;
//   • CONTOH FORMAT INPUT eksplisit (kunci rapat · jawaban per
//     baris · nama opsional) — mudah dibaca & dicontek.
// Susunan halaman:
//   1. CTA — Mulai Analisa / Coba Data Contoh (tampak, PALING ATAS)
//   2. APA INI — manfaat singkat + 3 kartu kecil
//   3. CARA PENGGUNAAN — 3 langkah + panel CONTOH FORMAT
//   4. CONTOH NYATA — STATIS (data 12 siswa → hasil nyata)
//   5. HASIL YANG KAMU DAPAT — STATIS (arti 5 parameter)
// Dipakai BERSAMA: tab Analisa Butir panel guru & alat publik
// #/analisa (prop tanpaSumberWeb menyembunyikan sumber web).
// ============================================================

import { useMemo, type ReactNode } from 'react';
import {
  ArrowRight,
  BookOpen,
  ChartNoAxesColumnIncreasing,
  CheckCircle2,
  ClipboardPen,
  ClipboardText,
  Download,
  FilePdf,
  FileXls,
  KeyRound,
  Lightbulb,
  ListNumbers,
  Pencil,
  Rocket,
  Sigma,
  Sparkles,
  Target,
  UsersRound,
} from '@/lib/icons';
import { Button } from '@/components/ui/button';
import { buatContohHasil, CONTOH_KELAS, CONTOH_JUDUL } from '@/lib/analisa/contoh';
import { JENIS_LABEL } from '@/lib/analisa/butir';

/** desimal gaya Indonesia (0,65) */
function dec(v: number | null, dig = 2): string {
  if (v === null || !Number.isFinite(v)) return '—';
  return v.toFixed(dig).replace('.', ',');
}

/** chip mini — tampilan seragam dengan chip di HasilAnalisa */
function Chip({ warna, children }: { warna: 'emerald' | 'sky' | 'rose' | 'amber' | 'orange' | 'slate' | 'teal'; children: ReactNode }) {
  const gaya: Record<string, string> = {
    emerald: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
    sky: 'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300',
    rose: 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300',
    amber: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
    orange: 'bg-orange-100 text-orange-800 dark:bg-orange-950/70 dark:text-orange-300',
    slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    teal: 'bg-teal-100 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300',
  };
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold leading-4 ${gaya[warna]}`}>{children}</span>;
}

/** satu langkah cara pakai (v5.0: selalu selebar kolom — panduan
 *  kini 2 kolom di level seksi, langkah tersusun tegak) */
function LangkahCara({
  no,
  ikon,
  judul,
  isi,
}: {
  no: number;
  ikon: ReactNode;
  judul: string;
  isi: ReactNode;
}) {
  return (
    <li className="flex gap-3 rounded-2xl border border-slate-200 bg-surface p-3.5 dark:border-slate-800 dark:bg-slate-900">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-sm font-semibold text-white dark:bg-emerald-600">
        {no}
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-13 font-semibold text-slate-900 dark:text-slate-100">
          <span className="text-emerald-700 dark:text-emerald-400" aria-hidden>
            {ikon}
          </span>
          {judul}
        </p>
        <p className="mt-1 text-xs font-medium leading-relaxed text-slate-500 dark:text-slate-400">{isi}</p>
      </div>
    </li>
  );
}

/** satu baris parameter hasil */
function BarisParameter({ nama, arti, contoh }: { nama: ReactNode; arti: ReactNode; contoh: ReactNode }) {
  return (
    <li className="rounded-2xl border border-slate-200 bg-surface p-3.5 dark:border-slate-800 dark:bg-slate-900">
      <p className="text-13 font-semibold text-slate-900 dark:text-slate-100">{nama}</p>
      <p className="mt-1 text-xs font-medium leading-relaxed text-slate-500 dark:text-slate-400">{arti}</p>
      <p className="mt-1.5 text-xs font-semibold text-slate-400 dark:text-slate-500">
        Contoh baca: <span className="text-slate-600 dark:text-slate-300">{contoh}</span>
      </p>
    </li>
  );
}

/** v4.18 — SEKSI STATIS: Panduan & Contoh kini SELALU TERLIHAT
 *  (dulu seksi terlipat yang harus diklik — permintaan guru:
 *  jangan clickable, langsung terbaca). */

interface BerandaAnalisaProps {
  /** buka tampilan input (pilih sumber data) */
  onMulai: () => void;
  /** langsung hitung data contoh → tampil hasil lengkap */
  onCobaContoh: () => void;
  /** sembunyikan sumber "latihan web" (untuk alat publik #/analisa) */
  tanpaSumberWeb?: boolean;
  /** slot tambahan di bawah CTA — mis. riwayat analisa (panel guru) */
  children?: ReactNode;
}

export default function BerandaAnalisa({ onMulai, onCobaContoh, tanpaSumberWeb = false, children }: BerandaAnalisaProps) {
  /** hasil contoh dihitung dari mesin NYATA — angka tidak pernah bohong */
  const contoh = useMemo(() => buatContohHasil(), []);
  const s2 = contoh.butir.find((b) => b.no === 2);

  return (
    <div className="space-y-6">
      {/* ================= 0 · CTA — PALING ATAS (v4.13) =================
          permintaan guru: tombol Mulai Analisa JANGAN di bawah —
          dipindah ke sini supaya langsung terlihat & bisa diklik
          tanpa menggulir sedikit pun */}
      <section className="anim-fade-up rounded-2xl border-2 border-emerald-500/60 bg-gradient-to-br from-emerald-50 via-teal-50/60 to-white p-4 sm:p-5 dark:border-emerald-700 dark:from-emerald-950/40 dark:via-teal-950/20 dark:to-slate-900">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-15 font-bold tracking-tight text-slate-900 dark:text-slate-50">
              <Rocket className="h-5 w-5 text-emerald-700 dark:text-emerald-400" aria-hidden /> Siap mencoba?
            </p>
            <p className="mt-1 text-13 font-medium leading-relaxed text-slate-500 dark:text-slate-400">
              Tempel jawaban ulanganmu — hasil lengkap keluar seketika, tanpa hitung manual. Atau lihat dulu
              hasilnya dari data contoh dalam satu klik.
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center">
            <Button size="lg" className="h-12 rounded-xl px-6 text-15 font-bold" onClick={onMulai}>
              <Pencil className="h-5 w-5" aria-hidden /> Mulai Analisa
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="h-12 rounded-xl border-emerald-300 bg-white px-5 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-300 dark:hover:bg-emerald-950/40"
              onClick={onCobaContoh}
            >
              <Sparkles className="h-4.5 w-4.5" aria-hidden /> Coba Data Contoh
              <ArrowRight className="h-4.5 w-4.5" aria-hidden />
            </Button>
          </div>
        </div>
        <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-semibold text-slate-400 dark:text-slate-300">
          <span className="flex items-center gap-1">
            <UsersRound className="h-3.5 w-3.5" aria-hidden /> idealnya ≥ 10 siswa
          </span>
          <span className="flex items-center gap-1">
            <FileXls className="h-3.5 w-3.5" aria-hidden /> ekspor Excel
          </span>
          <span className="flex items-center gap-1">
            <FilePdf className="h-3.5 w-3.5" aria-hidden /> PDF lanskap
          </span>
          <span>data diproses di perangkatmu</span>
        </p>
      </section>

      {/* ================= v5.0 — PANDUAN 2 KOLOM ala majalah =================
          permintaan guru: layout lebih canggih — panduan dibagi DUA
          kolom sejajar di laptop/monitor:
          · KIRI  "Pelajari"  → apa itu · cara pakai · contoh format
          · KANAN "Bukti"     → contoh nyata · arti 5 parameter
          Ponsel & tablet tetap tersusun ke bawah (satu alur baca). */}
      <div className="grid items-start gap-5 lg:grid-cols-2 lg:gap-6">
      {/* ===== KOLOM KIRI — pelajari caranya ===== */}
      <div className="min-w-0 space-y-5">
      {/* ================= 1 · APA INI (kolom kiri) ================= */}
      <section className="anim-fade-up space-y-3">
        <p className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
          <BookOpen className="h-3.5 w-3.5" aria-hidden /> Panduan &amp; Contoh
        </p>
        {/* v6.0 — tingkat judul diluruskan: keempat seksi di halaman ini
            adalah SAUDARA sejajar → semuanya h2 (dulu h1 → h3 → h4:
            pembaca layar melompati dua tingkat). Ukuran huruf tak berubah
            karena tiap judul memakai kelas ukuran sendiri. */}
        <h2 className="text-xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-2xl dark:text-slate-50">
          Apa itu Analisa Butir Soal?
        </h2>
        <p className="text-sm font-medium leading-relaxed text-slate-500 dark:text-slate-400">
          Alat untuk memeriksa <b className="text-slate-700 dark:text-slate-200">kualitas tiap soal</b> ulangan dari
          jawaban nyata siswa — bukan sekadar nilai rata-rata. Soal mana yang terlalu sukar, mana yang tidak bisa
          membedakan siswa pandai &amp; lemah, dan mana pengecoh yang tidak bekerja — semuanya terlihat angkanya,
          lengkap dengan rekomendasi perbaikannya.
        </p>
        {/* 3 keunggulan — baris ringkas sebaris (v5.0: dulu kartu 3 kolom
            yang sempit di dalam kolom panduan) */}
        <ul className="flex flex-col gap-1.5">
          {[
            {
              ikon: <Sigma className="h-4 w-4" aria-hidden />,
              judul: '5 parameter terukur',
              ket: 'Kesukaran · Daya Pembeda · Validitas · Reliabilitas · Pengecoh',
            },
            {
              ikon: <ListNumbers className="h-4 w-4" aria-hidden />,
              judul: tanpaSumberWeb ? '2 cara isi data' : '3 cara isi data',
              ket: tanpaSumberWeb ? 'Ketik cepat · unggah Excel' : 'Latihan web · ketik cepat · Excel',
            },
            {
              ikon: <Download className="h-4 w-4" aria-hidden />,
              judul: 'Ekspor Excel & PDF',
              ket: 'Laporan siap lampiran',
            },
          ].map(({ ikon, judul, ket }) => (
            <li
              key={judul}
              className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-surface px-3 py-2 dark:border-slate-800 dark:bg-slate-900"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
                {ikon}
              </span>
              <p className="min-w-0 text-xs leading-snug">
                <b className="text-slate-800 dark:text-slate-100">{judul}</b>
                <span className="text-slate-400 dark:text-slate-500"> — {ket}</span>
              </p>
            </li>
          ))}
        </ul>
      </section>

      {/* ================= 2 · CARA PAKAI (kolom kiri) ================= */}
      <section className="anim-fade-up space-y-3">
        <h2 className="text-15 font-bold tracking-tight text-slate-900 dark:text-slate-50">Cara pakai — 3 langkah saja</h2>
        <ol className="grid grid-cols-1 gap-2">
          <LangkahCara
            no={1}
            ikon={<ListNumbers className="h-4 w-4" aria-hidden />}
            judul="Pilih cara isi data"
            isi={
              tanpaSumberWeb ? (
                <>
                  <b>Ketik Cepat</b> (tempel dari Excel — paling cepat) atau <b>Unggah Excel</b> — keduanya
                  tanpa login, pilihan tabnya berdampingan dalam satu layar.
                </>
              ) : (
                <>
                  <b>Dari latihan web ini</b> (jawaban terisi otomatis), <b>Ketik Cepat</b>, atau <b>Unggah Excel</b>{' '}
                  — semuanya berdampingan dalam satu layar.
                </>
              )
            }
          />
          <LangkahCara
            no={2}
            ikon={<KeyRound className="h-4 w-4" aria-hidden />}
            judul="Isi kunci & jawaban siswa"
            isi={
              <>
                Ketik kunci rapat (mis. <code className="rounded bg-slate-100 px-1 font-mono dark:bg-slate-800">BCAD</code>;
                ulangan campuran? ketik pola seperti{' '}
                <code className="rounded bg-slate-100 px-1 font-mono dark:bg-slate-800">PPPEE</code> = 3 PG + 2 esai), lalu
                tempel jawaban siswa — <b>satu baris per siswa, cukup jawabannya</b> (nama otomatis Siswa 1, 2, 3…).
                Pratinjau berwarna memastikan data sudah benar sebelum dihitung.
              </>
            }
          />
          <LangkahCara
            no={3}
            ikon={<Target className="h-4 w-4" aria-hidden />}
            judul="Hitung & baca hasilnya"
            isi={
              <>
                Tekan <b>Hitung Analisa Butir</b> — hasil keluar seketika: tiap butir diberi rekomendasi (pertahankan ·
                perbaiki pengecoh · ganti soal), lalu unduh <b>Excel</b> atau <b>PDF lanskap</b> untuk arsip &amp;
                lampiran. Idealnya <b>≥ 10 siswa</b> agar statistiknya bermakna — di bawah 4 siswa, daya pembeda
                tidak dihitung.
              </>
            }
          />
        </ol>

        {/* ---- CONTOH FORMAT INPUT (v4.13) — permintaan guru: penjelasan
                cara pakai diperjelas sampai level FORMAT yang bisa
                langsung dicontek, bukan sekadar kalimat deskripsi ---- */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-surface dark:border-slate-800 dark:bg-slate-900">
          <p className="flex items-center gap-2 border-b border-slate-100 px-3.5 py-2.5 text-13 font-semibold text-slate-800 dark:border-slate-800 dark:text-slate-100">
            <ClipboardPen className="h-4 w-4 text-emerald-700 dark:text-emerald-400" aria-hidden />
            Contoh format input — boleh persis seperti ini
          </p>
          <div className="grid gap-0 sm:grid-cols-2">
            {/* kiri: kunci */}
            <div className="border-b border-slate-100 p-3.5 sm:border-b-0 sm:border-r dark:border-slate-800">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                Langkah 1 — kunci jawaban (rapat)
              </p>
              <ul className="mt-2 space-y-1.5 font-mono text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                <li>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-bold dark:bg-slate-800">BCAD</span>{' '}
                  <span className="font-sans text-xs font-semibold text-slate-400">← 4 soal PG (A–E, boleh 1–5)</span>
                </li>
                <li>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-bold dark:bg-slate-800">BSBSB</span>{' '}
                  <span className="font-sans text-xs font-semibold text-slate-400">← benar–salah (B/S)</span>
                </li>
                <li>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-bold dark:bg-slate-800">BCA--</span>{' '}
                  <span className="font-sans text-xs font-semibold text-slate-400">← campuran: esai cukup “-”</span>
                </li>
              </ul>
              <p className="mt-2 font-sans text-xs font-semibold text-slate-400 dark:text-slate-500">
                Panjang kunci = jumlah soal (diatur otomatis saat diketik).
              </p>
            </div>
            {/* kanan: jawaban siswa */}
            <div className="p-3.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                Langkah 2 — jawaban siswa (satu baris per siswa)
              </p>
              <ul className="mt-2 space-y-1.5 font-mono text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                <li>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-bold dark:bg-slate-800">BCAD</span>{' '}
                  <span className="font-sans text-xs font-semibold text-slate-400">← rapat tanpa spasi (format utama)</span>
                </li>
                <li>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-bold dark:bg-slate-800">8;7,5;10</span>{' '}
                  <span className="font-sans text-xs font-semibold text-slate-400">← skor esai, desimal koma oke</span>
                </li>
                <li>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-bold dark:bg-slate-800">BCA8;9</span>{' '}
                  <span className="font-sans text-xs font-semibold text-slate-400">← campuran: huruf rapat + skor “;”</span>
                </li>
                <li>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-bold dark:bg-slate-800">Budi;BCAD</span>{' '}
                  <span className="font-sans text-xs font-semibold text-slate-400">← nama di depan boleh</span>
                </li>
              </ul>
              <p className="mt-2 font-sans text-xs font-semibold text-slate-400 dark:text-slate-500">
                Tanpa nama? Otomatis jadi Siswa 1, 2, 3… Tanda “-” = kosong. Tempelan Excel (spasi/tab) tetap diterima.
              </p>
            </div>
          </div>
        </div>
      </section>
      {/* ===== akhir KOLOM KIRI (pelajari caranya) ===== */}
      </div>

      {/* ================= 3 · CONTOH NYATA (KOLOM KANAN — buktinya) ================= */}
      <div className="min-w-0 space-y-5">
      <section className="anim-fade-up space-y-3">
        <h2 className="text-15 font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Contoh nyata — 12 siswa, begini hasilnya
        </h2>
        {/* v5.0: di dalam kolom kanan, data & hasil disusun TEGAK
            (dulu berdampingan lg:grid-cols-[5fr_7fr] saat masih
            lebar penuh) */}
        <div className="grid gap-2">
          {/* --- kiri: data contoh --- */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-surface dark:border-slate-800 dark:bg-slate-900">
            <p className="flex items-center gap-2 border-b border-slate-100 px-3.5 py-2.5 text-13 font-semibold text-slate-800 dark:border-slate-800 dark:text-slate-100">
              <ClipboardText className="h-4 w-4 text-emerald-700 dark:text-emerald-400" aria-hidden />
              Data yang diinput
            </p>
            <div className="space-y-2.5 p-3.5">
              <p className="text-xs font-semibold leading-relaxed text-slate-500 dark:text-slate-400">
                {CONTOH_JUDUL} · kelas {CONTOH_KELAS} — <b>5 soal</b> (4 PG + 1 esai, skor maks 10) ·{' '}
                <b>12 siswa</b>. Kunci PG: <code className="rounded bg-slate-100 px-1 font-mono dark:bg-slate-800">BCAD</code>
              </p>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[240px] border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                      <th className="px-2 py-1.5">Nama</th>
                      <th className="px-1.5 py-1.5 text-center">S1</th>
                      <th className="px-1.5 py-1.5 text-center">S2</th>
                      <th className="px-1.5 py-1.5 text-center">S3</th>
                      <th className="px-1.5 py-1.5 text-center">S4</th>
                      <th className="px-2 py-1.5 text-center">Esai</th>
                    </tr>
                  </thead>
                  <tbody>
                    {contoh.input.siswa.slice(0, 4).map((s) => (
                      <tr key={s.nama} className="border-t border-slate-100 dark:border-slate-800">
                        <td className="px-2 py-1.5 font-bold text-slate-700 dark:text-slate-200">{s.nama}</td>
                        {s.jawaban.slice(0, 4).map((j, jx) => (
                          <td
                            key={jx}
                            className={`px-1.5 py-1.5 text-center font-bold ${
                              j === contoh.input.soal[jx]?.kunci
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {String(j)}
                          </td>
                        ))}
                        <td className="px-2 py-1.5 text-center font-bold tabular-nums text-slate-600 dark:text-slate-300">
                          {String(s.jawaban[4])}/10
                        </td>
                      </tr>
                    ))}
                    <tr className="border-t border-dashed border-slate-200 dark:border-slate-700">
                      <td className="px-2 py-1.5 text-xs font-semibold text-slate-400 dark:text-slate-500" colSpan={6}>
                        … dan 8 siswa lainnya
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* --- kanan: hasil nyata dari mesin --- */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-surface dark:border-slate-800 dark:bg-slate-900">
            <p className="flex items-center gap-2 border-b border-slate-100 px-3.5 py-2.5 text-13 font-semibold text-slate-800 dark:border-slate-800 dark:text-slate-100">
              <ChartNoAxesColumnIncreasing className="h-4 w-4 text-emerald-700 dark:text-emerald-400" aria-hidden />
              Hasil analisanya
            </p>
            <div className="space-y-3 p-3.5">
              {/* ringkasan */}
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-xl bg-slate-100 p-2.5 text-center dark:bg-slate-800">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">Rata-rata</p>
                  <p className="mt-0.5 text-base font-bold tabular-nums text-slate-900 dark:text-slate-50">
                    {Math.round(contoh.rataPersen)}%
                  </p>
                </div>
                <div className="rounded-xl bg-slate-100 p-2.5 text-center dark:bg-slate-800">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">Reliabilitas</p>
                  <p className="mt-0.5 text-base font-bold tabular-nums text-slate-900 dark:text-slate-50">
                    {dec(contoh.reliabilitas)}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-100 p-2.5 text-center dark:bg-slate-800">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">Valid</p>
                  <p className="mt-0.5 text-base font-bold tabular-nums text-slate-900 dark:text-slate-50">
                    {contoh.butir.filter((b) => b.valid).length}/{contoh.butir.length}
                  </p>
                </div>
              </div>

              {/* tabel butir */}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[380px] border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                      <th className="px-2 py-1.5">Soal</th>
                      <th className="px-2 py-1.5">Kesukaran (P)</th>
                      <th className="px-2 py-1.5">Daya Pembeda (D)</th>
                      <th className="px-2 py-1.5">Validitas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {contoh.butir.map((b) => (
                      <tr key={b.no} className="border-t border-slate-100 dark:border-slate-800">
                        <td className="px-2 py-2 font-bold text-slate-700 dark:text-slate-200">
                          S{b.no}
                          <span className="ml-1 text-xs font-semibold text-slate-400 dark:text-slate-500">
                            {b.jenis === 'esai' ? JENIS_LABEL.esai : b.jenis === 'pg' ? 'PG' : b.jenis}
                          </span>
                        </td>
                        <td className="px-2 py-2">
                          <span className="mr-1.5 font-bold tabular-nums text-slate-700 dark:text-slate-200">{dec(b.p)}</span>
                          <Chip
                            warna={b.kesukaran === 'Mudah' ? 'emerald' : b.kesukaran === 'Sedang' ? 'sky' : 'rose'}
                          >
                            {b.kesukaran}
                          </Chip>
                        </td>
                        <td className="px-2 py-2">
                          <span className="mr-1.5 font-bold tabular-nums text-slate-700 dark:text-slate-200">
                            {dec(b.dp)}
                          </span>
                          <Chip
                            warna={
                              b.dayaPembeda === 'Sangat Baik'
                                ? 'emerald'
                                : b.dayaPembeda === 'Baik'
                                  ? 'teal'
                                  : b.dayaPembeda === 'Cukup'
                                    ? 'amber'
                                    : b.dayaPembeda === 'Rendah'
                                      ? 'orange'
                                      : 'rose'
                            }
                          >
                            {b.dayaPembeda}
                          </Chip>
                        </td>
                        <td className="px-2 py-2">
                          {b.valid === null ? <Chip warna="slate">—</Chip> : b.valid ? <Chip warna="emerald">Valid</Chip> : <Chip warna="rose">Tidak</Chip>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* pelajaran dari contoh */}
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950/40">
                <Lightbulb className="mt-0.5 h-4.5 w-4.5 shrink-0 text-amber-800 dark:text-amber-400" aria-hidden />
                <p className="text-xs font-semibold leading-relaxed text-amber-900 dark:text-amber-200">
                  Perhatikan <b>Soal 2</b>: hanya {Math.round((s2?.p ?? 0) * 100)}% siswa yang benar (
                  {s2?.kesukaran.toLowerCase()}) dan daya pembedanya{' '}
                  <b>negatif</b> — siswa lemah justru lebih sering benar daripada siswa pandai. Soal seperti ini
                  sebaiknya <b>diganti</b>, dan itulah gunanya analisa butir: masalah soal terlihat sebelum dipakai lagi.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= 4 · HASIL YANG KAMU DAPAT (kolom kanan) ================= */}
      <section className="anim-fade-up space-y-3">
        <h2 className="text-15 font-bold tracking-tight text-slate-900 dark:text-slate-50">
          5 angka yang kamu dapat — begini bacanya
        </h2>
        <ul className="grid grid-cols-1 gap-2">
          <BarisParameter
            nama="Tingkat Kesukaran (P)"
            arti="Proporsi siswa yang menjawab benar — 0 berarti semua salah, 1 semua benar."
            contoh={
              <>
                P = <b>0,75</b> → 9 dari 12 siswa benar → <Chip warna="emerald">Mudah</Chip>
              </>
            }
          />
          <BarisParameter
            nama="Daya Pembeda (D)"
            arti="Seberapa baik soal membedakan siswa pandai vs lemah (bandingkan 27% tertinggi & terendah). Negatif = soal bermasalah."
            contoh={
              <>
                D = <b>0,41</b> → <Chip warna="teal">Baik</Chip> · D = <b>−0,33</b> → <Chip warna="rose">Negatif</Chip> (ganti soal)
              </>
            }
          />
          <BarisParameter
            nama="Validitas (r)"
            arti="Korelasi skor soal dengan skor total. Valid bila r ≥ r-tabel (tergantung jumlah siswa)."
            contoh={
              <>
                r = <b>0,89</b> ≥ r-tabel 0,576 → <Chip warna="emerald">Valid</Chip>
              </>
            }
          />
          <BarisParameter
            nama="Reliabilitas (KR-20 / Alpha)"
            arti="Keajekan keseluruhan tes — 0,80+ sangat tinggi · 0,61–0,79 tinggi · 0,41–0,60 cukup."
            contoh={
              <>
                0,74 → <Chip warna="teal">Tinggi</Chip> — soal-soalnya konsisten
              </>
            }
          />
          <BarisParameter
            nama="Efektivitas Pengecoh"
            arti="Opsi salah PG yang efektif dipilih ≥ 5% siswa — kurang dari itu sebaiknya diganti."
            contoh={
              <>
                Opsi D dipilih 25% siswa → <Chip warna="emerald">Efektif</Chip>
              </>
            }
          />
          <li className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3.5 dark:border-emerald-900 dark:bg-emerald-950/30">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden />
            <p className="text-xs font-semibold leading-relaxed text-emerald-900 dark:text-emerald-200">
              Semua angka dilengkapi <b>rekomendasi per butir</b> &amp; <b>penjelasan naratif otomatis</b> — kamu tidak
              perlu menghafal tabel statistik untuk memakainya.
            </p>
          </li>
        </ul>
      </section>
      {/* ===== akhir KOLOM KANAN (lihat buktinya) ===== */}
      </div>
      {/* ===== akhir PANDUAN 2 KOLOM ===== */}
      </div>

      {/* v4.13: CTA "Mulai Analisa" kini di PALING ATAS halaman —
          blok duplikat di bawah dihapus (permintaan guru: tombol
          mulai jangan di bawah) */}

      {/* slot tambahan — riwayat (panel guru) */}
      {children}
    </div>
  );
}
