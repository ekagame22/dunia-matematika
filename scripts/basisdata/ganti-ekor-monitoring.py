#!/usr/bin/env python3
"""Ganti ekor MonitoringManager.tsx: hapus komponen tabel lama
(TabelMonitoring/KartuLatihan/TabelBarisLatihan/RincianLatihan/
AnalisisButir/TabelRombel) dan pasang komponen GRAFIK NILAI v3.5."""

PATH = '/home/z/my-project/src/screens/guru/MonitoringManager.tsx'

MARKER = '// ============================================================\n// TABEL UTAMA'

NEW_TAIL = '''// ============================================================
// GRAFIK NILAI (v3.5) — dua mode:
//   • Per Kelas: batang BERTUMPUK — tinggi = jumlah siswa,
//     sebaran warna tingkat (merah bawah → emas atas),
//     rata-rata kelas di bawah label rombel.
//   • Per Latihan: batang mendatar rata-rata nilai tertinggi
//     tiap siswa per kegiatan — kegiatan tersulit langsung
//     kelihatan (warna mengikuti tingkat nilai).
// ============================================================

function LegendaTingkat() {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-3.5 gap-y-1.5">
      {TINGKAT_LIST.map((t) => (
        <span key={t} className="flex items-center gap-1.5 text-[10.5px] font-bold text-slate-500 dark:text-slate-400">
          <span className={`h-2 w-2 rounded-full dist-dot-${t}`} aria-hidden />
          {TINGKAT_LABEL[t]}
        </span>
      ))}
    </div>
  );
}

/** Grafik per kelas — batang bertumpuk 4 tingkat (merah bawah → emas atas) */
function GrafikKelas({ data }: { data: KelasAgg[] }) {
  const maks = Math.max(1, ...data.map((k) => k.siswa));
  return (
    <div className="mt-3.5">
      <div
        className="flex h-44 items-end gap-2.5 sm:gap-4"
        role="img"
        aria-label={data
          .map((k) => `Kelas ${k.rombel}: ${k.siswa} siswa, rata-rata tertinggi ${k.avgBest === null ? '—' : k.avgBest}`)
          .join('; ')}
      >
        {data.map((k) => (
          <div key={k.rombel} className="flex min-w-0 flex-1 flex-col items-center gap-1">
            <span className="text-[11px] font-black tabular-nums text-slate-500 dark:text-slate-400" title={`${k.siswa} siswa`}>
              {k.siswa}
            </span>
            <div className="flex h-28 w-full max-w-14 flex-col justify-end overflow-hidden rounded-lg sm:h-32">
              {TINGKAT_LIST.map((t) =>
                k.dist[t] > 0 ? (
                  <span
                    key={t}
                    className={`block w-full dist-col-${t} transition-[height] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]`}
                    style={{ height: `${Math.max(4, (k.dist[t] / maks) * 100)}%` }}
                    title={`Kelas ${k.rombel} · ${TINGKAT_LABEL[t]}: ${k.dist[t]} siswa`}
                  />
                ) : null,
              )}
            </div>
            <span className="text-[12px] font-black text-slate-700 dark:text-slate-200">{k.rombel}</span>
            <span className="text-[10px] font-bold tabular-nums text-slate-400 dark:text-slate-500">
              rata {k.avgBest === null ? '—' : formatNilai(k.avgBest)}
            </span>
          </div>
        ))}
      </div>
      <LegendaTingkat />
      <p className="mt-2 text-[10.5px] font-semibold text-slate-400 dark:text-slate-500">
        Tinggi batang = jumlah siswa · warna = tingkat nilai tertinggi tiap siswa · rata = rata-rata nilai tertinggi kelas.
      </p>
    </div>
  );
}

/** data satu batang grafik per latihan (v3.5) */
interface GrafikLatihanBar {
  latihanId: string;
  title: string;
  kind: LatihanKind;
  avg: number | null;
  tuntas: number;
  sudah: number;
}

/** Grafik per latihan/ulangan — batang mendatar rata-rata nilai */
function GrafikLatihan({ data }: { data: GrafikLatihanBar[] }) {
  if (data.length === 0) {
    return (
      <p className="mt-3 text-[11.5px] font-semibold text-slate-400 dark:text-slate-500">
        Belum ada latihan/ulangan yang dikerjakan siswa.
      </p>
    );
  }
  return (
    <div className="mt-3.5">
      <div className="nice-scroll flex max-h-72 flex-col gap-2.5 overflow-y-auto pr-1">
        {data.map((d) => {
          const t = d.avg === null ? null : tingkatNilai(d.avg);
          return (
            <div key={d.latihanId} className="flex items-center gap-2.5">
              <span
                className="w-28 shrink-0 sm:w-44"
                title={`${d.title} · rata-rata ${d.avg ?? '—'} · tuntas ${d.tuntas} dari ${d.sudah} siswa`}
              >
                <span className="flex min-w-0 items-center gap-1.5">
                  <span className={`shrink-0 rounded-md px-1 py-0.5 text-[9px] font-bold uppercase ${KIND_CHIP(d.kind)}`}>
                    {d.kind === 'ulangan' ? 'U' : 'L'}
                  </span>
                  <span className="min-w-0 truncate text-[11.5px] font-bold text-slate-600 dark:text-slate-300">{d.title}</span>
                </span>
              </span>
              <span className="h-3 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" aria-hidden>
                <span
                  className={`block h-full rounded-full ${t ? `dist-${t}` : ''} transition-[width] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]`}
                  style={{ width: `${t ? Math.max(2, d.avg ?? 0) : 0}%` }}
                />
              </span>
              <span className={`w-10 shrink-0 text-right text-[12px] font-black tabular-nums ${t ? `tone-${t}` : 'text-slate-400'}`}>
                {d.avg === null ? '—' : formatNilai(d.avg)}
              </span>
            </div>
          );
        })}
      </div>
      <LegendaTingkat />
      <p className="mt-2 text-[10.5px] font-semibold text-slate-400 dark:text-slate-500">
        Panjang batang = rata-rata nilai tertinggi tiap siswa pada kegiatan itu · ketuk/tahan judul untuk rincian tuntas.
      </p>
    </div>
  );
}
'''

src = open(PATH, encoding='utf-8').read()
assert MARKER in src, 'marker TABEL UTAMA tidak ditemukan'
idx = src.index(MARKER)
out = src[:idx] + NEW_TAIL
open(PATH, 'w', encoding='utf-8').write(out)
print(f'OK — ekor diganti; total {out.count(chr(10)) + 1} baris')
