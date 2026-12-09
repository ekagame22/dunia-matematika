'use client';

// ============================================================
// DUNIA MATEMATIKA — Tab "Analisa Butir" panel guru (v4.11)
// Analisa kualitas soal berdasarkan jawaban nyata siswa.
// ALUR v4.11 (dipendekkan): beranda panduan dulu (apa ini · cara
// pakai · contoh nyata + hasilnya · arti 5 parameter) → tombol
// "Mulai Analisa" membuka SATU layar isi data:
//   • kartu ringkas terlipat "Dari Latihan Web Ini" (kelas +
//     latihan → tombol Analisa — jawaban tersimpan otomatis),
//   • panel 3 tab: KETIK CEPAT (default — kunci rapat, tempel
//     jawaban tanpa nama, jenis boleh campur via pola PPPEE) ·
//     TABEL RINCI (kontrol per sel) · UNGGAH EXCEL.
// Dulu guru harus melewati 3 kartu sumber → tab mode → 3 langkah;
// kini cukup satu layar. Parameter: Tingkat Kesukaran (P), Daya
// Pembeda (D 27%), Validitas (r vs r-tabel), Reliabilitas
// (KR-20/Alpha), Efektivitas Pengecoh (≥5%). Saat hasil tampil,
// hasil memakai LEBAR PENUH agar tabel 12 kolom lega.
// ============================================================

import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardText,
  Info,
  Loader2,
} from '@/lib/icons';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import Pilih from '@/components/ui/Pilih';
import { getNilai } from '@/lib/fb/guru-nilai';
import { fetchLatihanGuru } from '@/lib/latihan';
import type { KelasId, LatihanWithAttempts } from '@/lib/content/types';
import { normalizeStudentKelas, normalizeStudentName } from '@/lib/content/types';
import { JENIS_LABEL, hitungAnalisa, type AnalisaHasil, type AnalisaInput } from '@/lib/analisa/butir';
import { buatInputDariAttempt } from '@/lib/analisa/dari-attempt';
import { buatContohHasil } from '@/lib/analisa/contoh';
import { catatRiwayat, type SumberRiwayat } from '@/lib/analisa/riwayat';
import HasilAnalisa from '@/components/analisa/HasilAnalisa';
import InputLangsungPanel from '@/components/analisa/InputLangsungPanel';
import RiwayatAnalisa from '@/components/analisa/RiwayatAnalisa';

type Tahap = 'beranda' | 'input';

const KELAS_PILIHAN: KelasId[] = [7, 8, 9];

export default function AnalisaButir() {
  // v7.2.0 — ALUR DIPER PENDEK: guru mendarat LANGSUNG di layar kerja;
  // panduan lengkap tersedia lewat dialog ringkas (bukan satu halaman penuh)
  const [tahap, setTahap] = useState<Tahap>('input');
  const [panduanOpen, setPanduanOpen] = useState(false);
  const [nilai, setNilai] = useState<LatihanWithAttempts[] | null>(null);
  const [kelas, setKelas] = useState<KelasId>(7);
  const [latihanId, setLatihanId] = useState('');
  const [hasil, setHasil] = useState<AnalisaHasil | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // muat daftar latihan sekali
  useEffect(() => {
    let hidup = true;
    (async () => {
      try {
        const res = await getNilai();
        if (hidup) setNilai(res.data ?? []);
      } catch {
        if (hidup) setNilai([]);
      }
    })();
    return () => {
      hidup = false;
    };
  }, []);

  const latihanKelas = useMemo(() => (nilai ?? []).filter((l) => l.kelas === kelas), [nilai, kelas]);
  const terpilih = latihanKelas.find((l) => l.id === latihanId) ?? null;

  /** jumlah siswa unik dari attempts (nama+kelas sama = satu orang).
   *  v3.15.0: memakai normalisasi yang SAMA dengan mesin analisa — dulu
   *  "7 A" vs "7A" / spasi ganda dihitung beda orang, sehingga angka di
   *  dropdown bertentangan dengan jumlah peserta hasil analisa. */
  const hitungUnik = (l: LatihanWithAttempts): number => {
    const set = new Set(l.attempts.map((a) => `${normalizeStudentName(a.studentName)}|${normalizeStudentKelas(a.studentKelas ?? '')}`));
    return set.size;
  };

  // saat ganti kelas → kosongkan pilihan latihan
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- pilihan latihan lama tidak valid lagi untuk kelas baru (reset saat props berubah)
    setLatihanId('');
  }, [kelas]);

  /** catat hasil ke riwayat lokal + tampilkan */
  function tampilkan(h: AnalisaHasil, sumberRiwayat: SumberRiwayat): void {
    catatRiwayat(sumberRiwayat, h.input.judul, h, h.input.kelas || undefined);
    setError(null);
    setHasil(h);
    window.scrollTo({ top: 0 });
  }

  // ---------------- analisa: sumber web ----------------
  async function jalankanWeb() {
    if (!terpilih) return;
    setBusy(true);
    setError(null);
    try {
      const full = await fetchLatihanGuru(terpilih.id);
      const items = full.latihan?.items ?? [];
      if (!items.length) throw new Error('Isi soal latihan tidak dapat dimuat. Coba muat ulang.');
      if (!terpilih.attempts.length) throw new Error('Latihan ini belum pernah dikerjakan siswa.');
      const { input, totalPengerjaan, siswaUnik, pengerjaanBedaSoal } = buatInputDariAttempt(terpilih, items);
      const h = hitungAnalisa(input);
      if (totalPengerjaan !== siswaUnik) {
        h.catatan.unshift(`Data digabung per siswa: ${totalPengerjaan} pengerjaan dari ${siswaUnik} siswa (skor terbaik dipakai — latihan boleh dikerjakan 2x).`);
      }
      if (pengerjaanBedaSoal > 0) {
        h.catatan.push(`${pengerjaanBedaSoal} pengerjaan lama memakai versi soal berbeda (jumlah soal sudah diedit) — jawaban di luar versi terbaru dihitung "tidak dijawab".`);
      }
      tampilkan(h, 'web');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menganalisa. Coba lagi.');
      setHasil(null);
    } finally {
      setBusy(false);
    }
  }

  // ---------------- analisa: sumber impor template ----------------
  function selesaiImpor(input: AnalisaInput, namaFile: string) {
    const jenisRingkas = input.soal.reduce<Record<string, number>>((a, s) => {
      a[JENIS_LABEL[s.jenis]] = (a[JENIS_LABEL[s.jenis]] ?? 0) + 1;
      return a;
    }, {});
    const h = hitungAnalisa(input);
    h.catatan.unshift(
      `Data diimpor dari berkas: ${namaFile} — ${Object.entries(jenisRingkas).map(([j, n]) => `${n} ${j}`).join(' · ')}.`,
    );
    tampilkan(h, 'impor');
  }

  // ---------------- analisa: sumber input langsung ----------------
  function selesaiLangsung(input: AnalisaInput) {
    const h = hitungAnalisa(input);
    h.catatan.unshift(
      `Data diinput langsung di web — ${input.soal.length} soal · ${input.siswa.length} siswa.`,
    );
    tampilkan(h, 'langsung');
  }

  /** kembali ke pemilihan sumber (tombol "Analisa Ulang") */
  function ulang() {
    setHasil(null);
    setError(null);
    setTahap('input');
  }

  /** lihat hasil contoh dari beranda — TANPA dicatat ke riwayat */
  function cobaContoh() {
    setError(null);
    setHasil(buatContohHasil());
    window.scrollTo({ top: 0 });
  }

  // ---------------- render ----------------

  return (
    <section className="space-y-4">
      {/* ---------- kepala (pola kanon seluruh tab panel guru) ---------- */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-teal-600 text-white sm:h-11 sm:w-11 sm:rounded-2xl">
          <ClipboardText className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-15 font-bold leading-tight text-slate-900 sm:text-lg dark:text-slate-100">Analisa Butir Soal</h2>
        </div>
        {!hasil && (
          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              variant="ghost"
              size="sm"
              className="h-9 rounded-xl px-3 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100"
              onClick={cobaContoh}
            >
              <Info className="h-4 w-4" aria-hidden /> Contoh hasil
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-9 rounded-xl px-3 text-xs font-semibold"
              onClick={() => setPanduanOpen(true)}
            >
              <ClipboardText className="h-4 w-4" aria-hidden /> Panduan
            </Button>
          </div>
        )}
      </div>

      {/* ---------- HASIL: lebar penuh (tabel 12 kolom lega) ---------- */}
      {hasil && <HasilAnalisa hasil={hasil} onUlang={ulang} />}

      {/* ---------- INPUT (v4.11 dipendekkan): satu layar —
          kartu web terlipat + panel 3 tab; dua kolom di laptop
          dengan aside riwayat ---------- */}
      {!hasil && tahap === 'input' && (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_330px] xl:grid-cols-[minmax(0,1fr)_370px]">
          {/* ===== kolom utama ===== */}
          <div className="min-w-0 space-y-4">
            {/* sumber otomatis: latihan web — ringkas & terlipat
                (paling sering guru memakai input manual, jadi
                jalur web tidak lagi menyita ruang 3 kartu) */}
            {/* v7.2.0 — kartu web kini TERBUKA PERMANEN (dulu <details> terlipat:
                konten tersembunyi membuat tombol Kelas tidak punya nama aksesibel
                saat diaudit, dan butuh klik ekstra sebelum bisa dipakai) */}
            <div className="rounded-2xl border border-slate-200 bg-surface px-4 py-3.5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2.5">
                <ClipboardText className="h-4.5 w-4.5 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block text-13 font-semibold text-slate-800 dark:text-slate-100">
                    Dari latihan web ini
                    <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                      otomatis
                    </span>
                  </span>
                  <span className="mt-0.5 block text-xs font-semibold text-slate-400 dark:text-slate-500">
                    Sudah dikerjakan siswa di sini? Pilih latihannya — jawaban terisi sendiri.
                  </span>
                </span>
              </div>
              <div className="mt-3 space-y-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-800">
                    {KELAS_PILIHAN.map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setKelas(k)}
                        className={`rounded-lg px-3 py-1.5 text-13 font-semibold transition-colors ${
                          kelas === k
                            ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                            : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700'
                        }`}
                      >
                        Kelas {k}
                      </button>
                    ))}
                  </div>
                  <Pilih
                    value={latihanId}
                    onChange={setLatihanId}
                    placeholder={nilai ? '— pilih latihan/ulangan —' : 'memuat daftar…'}
                    disabled={!nilai}
                    className="min-w-0 flex-1"
                    panelWidth={340}
                    ariaLabel="Pilih latihan atau ulangan"
                    options={latihanKelas.map((l) => {
                      const unik = hitungUnik(l);
                      return {
                        value: l.id,
                        label: l.title,
                        ket: `${l.attempts.length} pengerjaan · ${unik} siswa${l.kind === 'ulangan' ? ' · ULANGAN' : ''}`,
                      };
                    })}
                  />
                  <Button
                    size="sm"
                    className="h-9 rounded-xl px-4 font-bold disabled:opacity-100 disabled:bg-slate-100 disabled:text-slate-500 disabled:shadow-none dark:disabled:bg-slate-800 dark:disabled:text-slate-400"
                    disabled={!terpilih || busy}
                    onClick={() => void jalankanWeb()}
                  >
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <CheckCircle2 className="h-4 w-4" aria-hidden />}
                    Analisa
                  </Button>
                </div>
                {terpilih && terpilih.attempts.length > 0 && hitungUnik(terpilih) < 4 && (
                  <p className="flex items-start gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                    Siswa unik hanya {hitungUnik(terpilih)} orang — hasil analisa bersifat indikatif (idealnya ≥ 10 siswa).
                  </p>
                )}
                {terpilih && terpilih.attempts.length === 0 && (
                  <p className="flex items-start gap-1.5 text-xs font-semibold text-slate-400 dark:text-slate-500">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                    Latihan ini belum pernah dikerjakan — belum ada jawaban untuk dianalisa.
                  </p>
                )}
              </div>
            </div>

            {/* ---------- isi data manual: 3 tab (Ketik Cepat ·
                Unggah Excel) ---------- */}
            <InputLangsungPanel onSelesai={selesaiLangsung} onSelesaiImpor={selesaiImpor} />
          </div>

          {/* ===== aside kanan: riwayat (menempel saat menggulir) ===== */}
          <aside className="min-w-0 space-y-4 lg:sticky lg:top-[124px]">
            <RiwayatAnalisa
              onBuka={(entri) => {
                setError(null);
                setHasil(entri.hasil);
                window.scrollTo({ top: 0 });
              }}
            />
          </aside>
        </div>
      )}

      {/* ---------- PANDUAN RINGKAS (v7.2.0): mengganti halaman beranda —
          guru paham alurnya tanpa satu layar penuh ---------- */}
      <Dialog open={panduanOpen} onOpenChange={setPanduanOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Analisa Butir — panduan singkat</DialogTitle>
            <DialogDescription>
              Periksa kualitas soal dari jawaban nyata siswa. Tiga langkah saja:
            </DialogDescription>
          </DialogHeader>
          <ol className="flex flex-col gap-2.5 text-13 leading-relaxed">
            <li className="flex gap-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-xs font-bold text-white" aria-hidden>1</span>
              <span><b>Pilih datanya.</b> Dari latihan web ini (otomatis), ketik/tempel jawaban, atau unggah Excel.</span>
            </li>
            <li className="flex gap-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-xs font-bold text-white" aria-hidden>2</span>
              <span><b>Tekan Analisa.</b> P, D, validitas, KR-20, dan efektivitas pengecoh dihitung otomatis.</span>
            </li>
            <li className="flex gap-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-xs font-bold text-white" aria-hidden>3</span>
              <span><b>Baca hasil.</b> Soal ditandai Baik/Perlu revisi — ekspor laporan dari layar hasil.</span>
            </li>
          </ol>
          <p className="rounded-xl bg-inset px-3 py-2.5 text-xs leading-relaxed text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            Contoh format ketik cepat: kunci rapat <b>BACD…</b> lalu tempel jawaban siswa per baris
            (mis. <b>BACD</b>, <b>ABCD</b>) — nama siswa tidak perlu.
          </p>
          <DialogFooter>
            <Button className="w-full font-bold" onClick={() => setPanduanOpen(false)}>
              Mengerti — Mulai Analisa
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ---------- galat ---------- */}
      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-13 font-semibold text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
          <AlertTriangle className="mt-0.5 h-4.5 w-4.5 shrink-0" aria-hidden />
          <span>{error}</span>
        </div>
      )}
    </section>
  );
}
