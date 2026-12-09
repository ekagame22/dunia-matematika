'use client';

// ============================================================
// DUNIA MATEMATIKA — HasilAnalisa (v3.12)
// Tampilan hasil analisa butir soal: kartu ringkasan, catatan,
// tabel butir (baris bisa dibuka → distribusi pengecoh +
// rekomendasi), kartu PENJELASAN naratif otomatis, dan tombol
// ekspor Excel / PDF — SEMUANYA dipakai bersama oleh:
//   • tab "Analisa Butir" panel guru, dan
//   • alat mandiri "Analisa Butir Soal" di beranda (#/analisa)
// sehingga tampilan & perilaku kedua tempat SELALU seragam.
// ============================================================

import { useMemo, useState, Fragment } from 'react';
import {
  ArrowCounterClockwise,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  FilePdf,
  FileXls,
  Info,
} from '@/lib/icons';
import { Button } from '@/components/ui/button';
import PratinjauPdf from '@/components/ui/PratinjauPdf';
import { StatCard, StatGrid } from '@/components/ui/StatCard';
import KeteranganParameter from '@/components/analisa/KeteranganParameter';
import { JENIS_LABEL, buatPenjelasanBagian, type AnalisaHasil } from '@/lib/analisa/butir';
// v4: pipeline ekspor (generator Excel/PDF, ±2.100 baris) dimuat
// MELENYAP saat tombol ditekan — chunk alat analisa jadi jauh
// lebih ringan untuk siswa yang sekadar membuka halaman analisa.
// v4.1: tombol PDF membuka PRATINJAU (dialog besar, byte sama)
// alih-alih mengunduh langsung — guru memeriksa dulu, lalu unduh/cetak
// dari dialog. Dokumen analisa kini LANDSKAP 12 kolom penuh.

// ---------------- gaya chip kecil (konsisten seluruh tabel) ----------------

function Chip({ warna, children }: { warna: 'emerald' | 'sky' | 'rose' | 'amber' | 'orange' | 'slate' | 'teal'; children: React.ReactNode }) {
  const gaya: Record<string, string> = {
    emerald: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
    sky: 'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300',
    rose: 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300',
    amber: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
    orange: 'bg-orange-100 text-orange-800 dark:bg-orange-950/70 dark:text-orange-300',
    slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    teal: 'bg-teal-100 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300',
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold leading-4 ${gaya[warna]}`}>
      {children}
    </span>
  );
}

function chipKesukaran(k: string) {
  return <Chip warna={k === 'Mudah' ? 'emerald' : k === 'Sedang' ? 'sky' : 'rose'}>{k}</Chip>;
}
function chipDaya(d: string) {
  const warna =
    d === 'Sangat Baik' ? 'emerald' : d === 'Baik' ? 'teal' : d === 'Cukup' ? 'amber' : d === 'Rendah' ? 'orange' : 'rose';
  return <Chip warna={warna as 'emerald'}>{d}</Chip>;
}
function chipValid(v: boolean | null) {
  if (v === null) return <Chip warna="slate">—</Chip>;
  return v ? <Chip warna="emerald">Valid</Chip> : <Chip warna="rose">Tidak Valid</Chip>;
}

/** desimal gaya Indonesia (0,65) */
function dec(v: number | null, dig = 2): string {
  if (v === null || !Number.isFinite(v)) return '—';
  return v.toFixed(dig).replace('.', ',');
}

// ============================================================

interface HasilAnalisaProps {
  hasil: AnalisaHasil;
  /** tombol "Analisa Ulang" — kembali ke pemilihan sumber data */
  onUlang: () => void;
}

export default function HasilAnalisa({ hasil, onUlang }: HasilAnalisaProps) {
  const [terbuka, setTerbuka] = useState<Set<number>>(new Set());
  const [infoEkspor, setInfoEkspor] = useState<string | null>(null);
  /** v4.1: byte PDF analisa untuk dialog pratinjau (unduh dari dialog) */
  const [pratinjau, setPratinjau] = useState<{ bytes: Uint8Array; nama: string } | null>(null);

  const toggleBuka = (no: number) => {
    setTerbuka((prev) => {
      const baru = new Set(prev);
      if (baru.has(no)) baru.delete(no);
      else baru.add(no);
      return baru;
    });
  };

  const ringkasDaya = useMemo(() => {
    const hitung: Record<string, number> = {};
    for (const b of hasil.butir) hitung[b.dayaPembeda] = (hitung[b.dayaPembeda] ?? 0) + 1;
    return ['Sangat Baik', 'Baik', 'Cukup', 'Rendah', 'Negatif'].filter((k) => hitung[k]).map((k) => ({ k, n: hitung[k] }));
  }, [hasil]);

  /** penjelasan naratif otomatis — TERTATA per seksi (v3.16), tampil di bawah tabel & ikut diekspor */
  const penjelasan = useMemo(() => buatPenjelasanBagian(hasil), [hasil]);

  async function eksporExcel() {
    try {
      // v4.8: identitas sekolah (nama sekolah · guru) diambil
      // SENGAJA saat ekspor — modul fb tidak ikut ke chunk
      // analisa publik yang lebih ringan
      const [{ getIdentitas }, { eksporAnalisaXlsx }] = await Promise.all([
        import('@/lib/fb/app-settings'),
        import('@/lib/analisa/ekspor'),
      ]);
      const identitas = await getIdentitas();
      eksporAnalisaXlsx(hasil, {
        namaSekolah: identitas.namaSekolah,
        namaGuru: identitas.namaGuru,
        kota: identitas.kota,
      });
      setInfoEkspor('Berkas Excel berhasil diunduh.');
    } catch {
      setInfoEkspor('Gagal membuat berkas Excel.');
    }
  }
  /** v4.1: bangun PDF analisa (LANDSKAP, 12 kolom) lalu buka dialog
   *  pratinjau — unduh/cetak dari dalam dialog, byte tidak dibangun
   *  ulang. (v4.13) tanpa blok tanda tangan — dokumen berakhir di
   *  catatan & penjelasan. */
  async function bukaPratinjauPDF() {
    try {
      const [{ buatAnalisaPdfDoc }, { buildPdf }, { getIdentitas }] = await Promise.all([
        import('@/lib/analisa/ekspor'),
        import('@/lib/export/pdf'),
        import('@/lib/fb/app-settings'),
      ]);
      const identitas = await getIdentitas();
      const bytes = buildPdf(
        buatAnalisaPdfDoc(hasil, {
          namaSekolah: identitas.namaSekolah,
          namaGuru: identitas.namaGuru,
          kota: identitas.kota,
        }),
      );
      setInfoEkspor(null);
      setPratinjau({ bytes, nama: `Analisa-${hasil.input.judul}` });
    } catch {
      setInfoEkspor('Gagal membuat PDF — coba lagi.');
    }
  }

  return (
    <div className="space-y-4">
      {/* kartu ringkasan — StatCard kanonik (v4.16, anatomi seragam) */}
      <StatGrid>
        <StatCard label="Siswa" value={hasil.jumlahSiswa} sub={`kelompok 27% = ${hasil.ukuranKelompok} orang`} />
        <StatCard label="Soal" value={hasil.jumlahSoal} sub={`rata-rata ${dec(hasil.rataPersen, 1)}% (σ ${dec(hasil.sigma)})`} />
        <StatCard label="Reliabilitas" value={dec(hasil.reliabilitas, 3)} sub={`${hasil.reliabilitasMetode} — ${hasil.reliabilitasKategori}`} />
        <StatCard label="r-tabel" value={dec(hasil.rTabel, 3)} sub="butir valid bila r ≥ r-tabel" />
      </StatGrid>

      {/* catatan analisa */}
      {hasil.catatan.length > 0 && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-13 font-semibold text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <ul className="space-y-1">
            {hasil.catatan.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
        </div>
      )}

      {/* ringkas kualitas */}
      {ringkasDaya.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Daya pembeda soal:</span>
          {ringkasDaya.map(({ k, n }) => (
            <span key={k} className="flex items-center gap-1">
              {chipDaya(k)}
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">×{n}</span>
            </span>
          ))}
        </div>
      )}

      {/* keterangan parameter (bisa dilipat — komponen bersama,
          sama dengan yang tampil SEBELUM analisa di panel input) */}
      <KeteranganParameter judul="Keterangan Parameter Analisa" />

      {/* tabel butir */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-13">
            <thead>
              <tr className="bg-slate-100 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                <th className="px-3 py-2.5 text-center">No</th>
                <th className="px-3 py-2.5">Jenis</th>
                <th className="px-3 py-2.5 text-center">Kunci</th>
                <th className="px-3 py-2.5 text-center">P</th>
                <th className="px-3 py-2.5 text-center">Kesukaran</th>
                <th className="px-3 py-2.5 text-center">D</th>
                <th className="px-3 py-2.5">Daya Pembeda</th>
                <th className="px-3 py-2.5 text-center">r</th>
                <th className="px-3 py-2.5 text-center">Valid</th>
                <th className="w-9 px-2 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {hasil.butir.map((b) => {
                const buka = terbuka.has(b.no);
                return (
                  <Fragment key={b.no}>
                  <tr className="border-t border-slate-100 text-slate-700 odd:bg-white even:bg-slate-50/60 dark:border-slate-800 dark:text-slate-300 dark:odd:bg-slate-900 dark:even:bg-slate-900/60">
                    <td className="px-3 py-2.5 text-center font-bold text-slate-900 dark:text-slate-100">{b.no}</td>
                    <td className="px-3 py-2.5">
                      <Chip warna="slate">{JENIS_LABEL[b.jenis]}</Chip>
                    </td>
                    <td className="px-3 py-2.5 text-center font-bold">{b.kunciTampil}</td>
                    <td className="px-3 py-2.5 text-center font-bold tabular-nums">{dec(b.p)}</td>
                    <td className="px-3 py-2.5 text-center">{chipKesukaran(b.kesukaran)}</td>
                    <td className="px-3 py-2.5 text-center font-bold tabular-nums">{dec(b.dp, 2)}</td>
                    <td className="px-3 py-2.5">{chipDaya(b.dayaPembeda)}</td>
                    <td className="px-3 py-2.5 text-center font-bold tabular-nums">{dec(b.validitasR, 3)}</td>
                    <td className="px-3 py-2.5 text-center">{chipValid(b.valid)}</td>
                    <td className="px-2 py-2.5 text-center">
                      {(b.pengecoh.length > 0 || b.rekomendasi) && (
                        <button
                          type="button"
                          onClick={() => toggleBuka(b.no)}
                          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                          aria-label={`Detail soal nomor ${b.no}`}
                          aria-expanded={buka}
                        >
                          {buka ? <ChevronDown className="h-4 w-4" aria-hidden /> : <ChevronRight className="h-4 w-4" aria-hidden />}
                        </button>
                      )}
                    </td>
                  </tr>
                  {buka && (
                    <tr className="border-t border-slate-100 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/40">
                      <td colSpan={10} className="px-3 py-3">
                        <div className="grid gap-3 md:grid-cols-2">
                          {/* pengecoh */}
                          {b.pengecoh.length > 0 ? (
                            <div>
                              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                                Distribusi pilihan siswa
                              </p>
                              <div className="space-y-1">
                                {b.pengecoh.map((o) => (
                                  <div key={o.label} className="flex items-center gap-2">
                                    <span className={`w-20 shrink-0 text-xs font-semibold ${o.kunci ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-600 dark:text-slate-300'}`}>
                                      {o.label}
                                      {o.kunci ? ' ✓' : ''}
                                    </span>
                                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                                      <span
                                        className={`block h-full rounded-full ${o.kunci ? 'bg-emerald-500' : o.efektif ? 'bg-sky-500' : 'bg-rose-400'}`}
                                        style={{ width: `${Math.min(100, o.persen)}%` }}
                                      />
                                    </span>
                                    <span className="w-24 shrink-0 text-right text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                                      {o.jumlah} · {String(o.persen).replace('.', ',')}%
                                    </span>
                                  </div>
                                ))}
                              </div>
                              <p className="mt-1.5 text-xs font-medium text-slate-400 dark:text-slate-500">
                                ✓ = kunci · biru = pengecoh efektif (≥ 5%) · merah = tidak efektif
                              </p>
                            </div>
                          ) : (
                            <p className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                              Analisa pengecoh hanya berlaku untuk soal pilihan ganda.
                            </p>
                          )}
                          {/* rekomendasi — v4.3: chip AKSI ringkas (bukan
                              paragraf); tiap poin dipisah ' · ' dari mesin
                              analisa, ditampilkan sebagai pil kecil berwarna
                              sesuai tingkat urgensi — guru memindai sekilas */}
                          <div>
                            <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                              Rekomendasi
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {b.rekomendasi.split(' · ').filter(Boolean).map((bag, i) => (
                                <span
                                  key={i}
                                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                                    /^Pertahankan|^Layak|^Mudah/.test(bag)
                                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                                      : /^Periksa|^Ganti pengecoh|^Belum valid|^Sukar/.test(bag)
                                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300'
                                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                                  }`}
                                >
                                  {bag}
                                </span>
                              ))}
                            </div>
                            {b.persenTidakDijawab > 0 && (
                              <p className="mt-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
                                {String(b.persenTidakDijawab).replace('.', ',')}% peserta tidak menjawab soal ini.
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* penjelasan hasil analisa — narasi otomatis TERTATA per seksi (v3.16), ikut diekspor */}
      {penjelasan.length > 0 && (
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-900 dark:bg-emerald-950/30">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-emerald-900 dark:text-emerald-200">
            <BookOpen className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden />
            Penjelasan Hasil Analisa
            <span className="ml-auto hidden rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 sm:inline dark:bg-emerald-900/60 dark:text-emerald-300">
              {penjelasan.length} bagian · dibaca berurutan
            </span>
          </h3>
          <ol className="mt-3.5 space-y-3.5">
            {penjelasan.map((b, i) => (
              <li key={i} className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-xs font-semibold text-white dark:bg-emerald-600">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-13 font-semibold uppercase tracking-wide text-emerald-800 dark:text-emerald-200">
                    {b.judul}
                  </p>
                  <div className="mt-1 space-y-1.5 text-13 font-medium leading-relaxed text-slate-700 dark:text-slate-300">
                    {b.paragraf.map((p, j) => (
                      <p key={j}>{p}</p>
                    ))}
                  </div>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-3.5 border-t border-emerald-200/70 pt-2.5 text-xs font-semibold text-emerald-600/80 dark:border-emerald-900 dark:text-emerald-400/70">
            Susunan bagian ini ikut diekspor sama persis ke Excel &amp; PDF.
          </p>
        </section>
      )}

      {/* ekspor hasil */}
      <div className="flex flex-wrap items-center gap-2">
        <Button className="px-4" onClick={eksporExcel}>
          <FileXls className="h-4 w-4" aria-hidden /> Ekspor Excel
        </Button>
        <Button
          variant="outline"
          className="border-rose-300 px-4 text-rose-700 hover:border-rose-400 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-300 dark:hover:bg-rose-950/40"
          onClick={bukaPratinjauPDF}
        >
          <FilePdf className="h-4 w-4" aria-hidden /> Pratinjau PDF
        </Button>
        <Button
          variant="ghost"
          className="px-3 text-slate-400"
          onClick={onUlang}
        >
          <ArrowCounterClockwise className="h-4 w-4" aria-hidden /> Analisa Ulang
        </Button>
        {infoEkspor && (
          <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4" aria-hidden /> {infoEkspor}
          </span>
        )}
      </div>

      {/* v4.1: dialog pratinjau PDF besar — unduh/cetak dari sini */}
      <PratinjauPdf
        open={pratinjau !== null}
        onClose={() => setPratinjau(null)}
        bytes={pratinjau?.bytes ?? null}
        namaFile={pratinjau?.nama ?? 'Analisa'}
        judul="Pratinjau Analisa Butir Soal"
        deskripsi="Lanskap A4 · 12 kolom — periksa sebelum diunduh"
      />
    </div>
  );
}
