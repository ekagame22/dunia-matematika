// ============================================================
// DUNIA MATEMATIKA — bagian bersama panel Input Langsung (v4.10)
// Helper kecil mode Ketik Cepat (v4.13: Tabel Rinci dihapus) —
// dikumpulkan di sini supaya gaya visualnya SATU sumber.
// ============================================================

/** stepper kecil − angka + */
export function Stepper({
  nilai,
  min,
  maks,
  ubah,
  label,
}: {
  nilai: number;
  min: number;
  maks: number;
  ubah: (n: number) => void;
  label: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-13 font-semibold text-slate-600 dark:text-slate-300">{label}</span>
      <span className="flex items-center overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
        <button
          type="button"
          onClick={() => ubah(Math.max(min, nilai - 1))}
          disabled={nilai <= min}
          aria-label={`Kurangi ${label}`}
          className="flex h-8 w-8 items-center justify-center text-15 font-bold text-slate-500 transition-colors hover:bg-slate-100 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-700"
        >
          −
        </button>
        <span className="w-9 text-center text-13 font-semibold tabular-nums text-slate-800 dark:text-slate-100">{nilai}</span>
        <button
          type="button"
          onClick={() => ubah(Math.min(maks, nilai + 1))}
          disabled={nilai >= maks}
          aria-label={`Tambah ${label}`}
          className="flex h-8 w-8 items-center justify-center text-15 font-bold text-slate-500 transition-colors hover:bg-slate-100 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-700"
        >
          +
        </button>
      </span>
    </div>
  );
}

/** kelas input teks seragam untuk kedua mode */
export const INPUT_KELAS =
  'h-9 min-w-0 rounded-xl border border-slate-200 bg-white px-3 text-13 font-semibold text-slate-700 outline-none transition-colors focus:border-emerald-500 placeholder:font-medium placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:placeholder:text-slate-500';

/** kartu langkah seragam */
export const KARTU_KELAS =
  'space-y-3 rounded-2xl border border-slate-200 bg-surface p-4 dark:border-slate-800 dark:bg-slate-900';
