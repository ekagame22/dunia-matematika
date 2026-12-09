'use client';

// ============================================================
// DUNIA MATEMATIKA — KeteranganParameter (v3.14)
// Kartu lipat berisi penjelasan ringkas 5 parameter analisa
// butir soal — dipakai BERSAMA di:
//   • SEBELUM analisa (permintaan v3.14): panel Input Langsung,
//     panel Unggah Template, dan kartu sumber Web tab Analisa
//     Butir — guru memahami arti angka SEBELUM menghitung;
//   • SESUDAH analisa: komponen HasilAnalisa (tetap ada sebagai
//     rujukan saat membaca tabel hasil).
// Teks dibuat RINGKAS (permintaan "teks dipersingkat") namun
// tetap akurat secara psikometri.
// ============================================================

import { ChevronRight } from '@/lib/icons';

interface KeteranganParameterProps {
  /** judul kartu — disesuaikan konteks pemakaian */
  judul?: string;
  /** true = kartu terbuka default */
  terbukaDefault?: boolean;
}

/** chip mini kategori (tampilan sama dengan chip hasil analisa) */
function Kechip({ warna, children }: { warna: 'emerald' | 'sky' | 'rose'; children: React.ReactNode }) {
  const gaya = {
    emerald: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
    sky: 'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300',
    rose: 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300',
  } as const;
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold leading-4 ${gaya[warna]}`}>
      {children}
    </span>
  );
}

export default function KeteranganParameter({
  judul = 'Keterangan Parameter — baca sebelum analisa',
  terbukaDefault = false,
}: KeteranganParameterProps) {
  return (
    <details className="group rounded-2xl border border-slate-200 bg-surface px-4 py-3 dark:border-slate-800 dark:bg-slate-900" open={terbukaDefault}>
      <summary className="flex cursor-pointer list-none items-center gap-2 text-13 font-semibold text-slate-700 dark:text-slate-200">
        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-90" aria-hidden />
        {judul}
      </summary>
      <div className="mt-3 space-y-2 text-13 leading-relaxed text-slate-600 dark:text-slate-400">
        <p>
          <b className="text-slate-800 dark:text-slate-200">Tingkat Kesukaran (P)</b> — proporsi siswa yang menjawab
          benar. <Kechip warna="emerald">Mudah ≥ 0,71</Kechip> <Kechip warna="sky">Sedang 0,30–0,70</Kechip>{' '}
          <Kechip warna="rose">Sukar &lt; 0,30</Kechip>
        </p>
        <p>
          <b className="text-slate-800 dark:text-slate-200">Daya Pembeda (D)</b> — selisih benar kelompok atas vs
          bawah (27% skor tertinggi/terendah). Tinggi = baik; <b>negatif</b> = soal perlu diperiksa.
        </p>
        <p>
          <b className="text-slate-800 dark:text-slate-200">Validitas (r)</b> — korelasi skor butir dengan skor total.
          Valid bila r ≥ r-tabel (tergantung jumlah siswa).
        </p>
        <p>
          <b className="text-slate-800 dark:text-slate-200">Reliabilitas</b> — keajekan tes (KR-20 / Alpha). 0,80+
          sangat tinggi · 0,61–0,79 tinggi · 0,41–0,60 cukup · ≤ 0,40 rendah.
        </p>
        <p>
          <b className="text-slate-800 dark:text-slate-200">Pengecoh</b> — opsi salah PG efektif bila dipilih ≥ 5%
          siswa; kurang dari itu sebaiknya diganti.
        </p>
      </div>
    </details>
  );
}
