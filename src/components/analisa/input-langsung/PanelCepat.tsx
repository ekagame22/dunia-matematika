'use client';

// ============================================================
// DUNIA MATEMATIKA — PanelCepat: "Ketik / Tempel Cepat" (v4.13)
// Cara TERCEPAT mengisi analisa butir langsung dari web — tanpa
// klik dropdown per sel. Dua langkah, semua kecerdasan di parser:
//   Langkah 1  kunci jawaban — pilih bentuk soal:
//              PG / Benar–Salah / Esai (seragam) atau CAMPURAN
//              (pola rapat "PPPEE", satu huruf per soal:
//              P=PG · B=B/S · E=esai · C=cocok; chip per soal
//              BISA DIKLIK untuk mengganti jenisnya), lalu ketik
//              kunci RAPAT ("BCAD" / campuran "BCA--", esai cukup
//              "-") dengan umpan balik per butir secara langsung.
//   Langkah 2  jawaban siswa — RAPAT TANPA SPASI (v4.15, format
//              utama): "BCAD" · esai "8;7,5;10" · campuran
//              "BCA8;9" (huruf rapat + skor dipisah ";"). Ditempel
//              dari Excel/notes tetap boleh (tab/spasi/koma
//              otomatis dikenali). CUKUP JAWABANNYA SAJA: nama
//              otomatis "Siswa 1, 2, 3…" (nama tetap boleh
//              disertakan di depan bila ada).
//
// v4.13 — LEBIH PINTAR + LAYOUT LEBIH JELAS:
//   • JUMLAH SOAL TERDETEKSI OTOMATIS saat jawaban ditempel atau
//     kunci diketik (stepper ikut berubah sendiri + chip kabar
//     "terdeteksi otomatis"); sekali guru mengubah stepper secara
//     manual, deteksi otomatis dimatikan;
//   • nomor baris Excel ("1. B C A D") otomatis dibuang parser;
//   • jawaban PG boleh angka 1–5 (dibaca A–E);
//   • OPSI PG dibatasi 4 / 5 (pilihan toggle, bukan stepper);
//   • kepala langkah memakai ikon + contoh format mono — guru
//     paham isian tanpa membaca manual.
// Baris bermasalah ditandai kuning (pesan menyebut nomor barisnya)
// dan harus diperbaiki sebelum tombol "Hitung Analisa Butir".
// ============================================================

import { useMemo, useState, type ClipboardEvent } from 'react';
import { CheckCircle2, ClipboardText, Info, KeyRound, Sparkles, UsersRound } from '@/lib/icons';
import { Button } from '@/components/ui/button';
import { INPUT_KELAS, KARTU_KELAS, Stepper } from './bagian-bersama';
import { deteksiJumlahSoal, parseKunciCepat, parseSiswaCepat, type JenisMasukan } from '@/lib/analisa/tempel';
import { buatContohTeksCampuran, buatContohTeksCepat } from '@/lib/analisa/contoh';
import type { AnalisaInput, SoalJenis } from '@/lib/analisa/butir';

const MAKS_SOAL_CEPAT = 50;
const MAKS_SISWA_CEPAT = 150;

/** jenis yang bisa dipilih sebagai kartu */
type JenisCepat = 'pg' | 'bs' | 'esai' | 'campuran';

const JENIS_PILIHAN: Array<{ id: JenisCepat; label: string; ket: string }> = [
  { id: 'pg', label: 'Pilihan Ganda', ket: 'huruf A–E' },
  { id: 'bs', label: 'Benar–Salah', ket: 'B / S' },
  { id: 'esai', label: 'Esai', ket: 'skor angka' },
  { id: 'campuran', label: 'Campuran', ket: 'PG + esai dll' },
];

/** huruf pola ↔ jenis soal (mode Campuran) */
const HURUF_KE_JENIS: Record<string, SoalJenis> = { P: 'pg', B: 'bs', E: 'esai', C: 'cocok' };
const JENIS_KE_HURUF: Record<SoalJenis, string> = { pg: 'P', bs: 'B', esai: 'E', cocok: 'C' };
const URUTAN_CAMPUR: SoalJenis[] = ['pg', 'bs', 'esai', 'cocok'];

/** label pendek per jenis — untuk chip pola & kepala pratinjau */
const LABEL_PENDEK: Record<SoalJenis, string> = { pg: 'PG', bs: 'B/S', esai: 'esai', cocok: 'cocok' };

/** placeholder textarea — JAWABAN SAJA (nama otomatis), RAPAT
 *  TANPA SPASI (v4.15 — format utama yang diajarkan) */
function placeholderSiswa(jenis: JenisCepat): string {
  if (jenis === 'bs') return 'BSBSB\nSSBBS\nBSBSB';
  if (jenis === 'esai') return '8;7,5;10\n6;9;8\n9;7,5;8';
  if (jenis === 'campuran') return 'BCA8;9\nBCA7,5;9\nBCA6;8';
  return 'BCAD\nACAD\nBCAD';
}

/** chip format yang diterima — CUMA format rapat utama + catatan
 *  singkat (v4.15: lebih simple, tanpa varian pemisah lama) */
function formatChips(jenis: JenisCepat): string[] {
  if (jenis === 'bs') return ['BSBSB', "'-' = kosong", 'tempel Excel boleh'];
  if (jenis === 'esai') return ['8;7,5;10', "'-' = kosong", 'tempel Excel boleh'];
  if (jenis === 'campuran') return ['BCA8;9', "'-' = kosong", 'tempel Excel boleh'];
  return ['BCAD', "'-' = kosong", 'tempel Excel boleh'];
}

/** gaya chip pola per jenis (mode Campuran) */
const GAYA_CHIP_POLA: Record<SoalJenis, string> = {
  pg: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
  bs: 'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300',
  esai: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300',
  cocok: 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300',
};

/** toggle kecil 4 | 5 — jumlah opsi PG (v4.13: hanya 4 atau 5) */
function OpsiPg({ nilai, ubah }: { nilai: number; ubah: (n: number) => void }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-13 font-semibold text-slate-600 dark:text-slate-300">Opsi PG</span>
      <div
        className="flex overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800"
        role="group"
        aria-label="Jumlah opsi pilihan ganda"
      >
        {[4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => ubah(n)}
            aria-pressed={nilai === n}
            className={`h-8 w-10 text-13 font-semibold tabular-nums transition-colors ${
              nilai === n
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700'
            }`}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}

interface PanelCepatProps {
  onSelesai: (input: AnalisaInput) => void;
}

export default function PanelCepat({ onSelesai }: PanelCepatProps) {
  // ---- identitas (baris ramping — bukan lagi langkah tersendiri) ----
  const [judul, setJudul] = useState('');
  const [kelas, setKelas] = useState('');

  // ---- langkah 1: bentuk soal & kunci ----
  const [jenis, setJenis] = useState<JenisCepat>('pg');
  const [jumlahSoal, setJumlahSoal] = useState(5);
  const [jumlahOpsi, setJumlahOpsi] = useState(4);
  const [skorMaks, setSkorMaks] = useState(10);
  const [teksKunci, setTeksKunci] = useState('');
  /** pola jenis mode Campuran, mis. "PPPEE" */
  const [pola, setPola] = useState('PPPPP');

  // ---- langkah 2: jawaban siswa ----
  const [teksSiswa, setTeksSiswa] = useState('');

  const [galat, setGalat] = useState<string | null>(null);
  /** v4.13: true setelah guru mengubah stepper manual → deteksi
   *  otomatis jumlah soal dimatikan (menghormati pilihan guru) */
  const [jumlahManual, setJumlahManual] = useState(false);
  /** kabar deteksi otomatis — "N soal terdeteksi dari data" */
  const [deteksiInfo, setDeteksiInfo] = useState<number | null>(null);

  /** jenis per soal — seragam atau dari pola campuran */
  const jenisPerSoal = useMemo<SoalJenis[]>(() => {
    if (jenis !== 'campuran') return [];
    return pola
      .toUpperCase()
      .split('')
      .map((h) => HURUF_KE_JENIS[h] ?? 'pg');
  }, [jenis, pola]);

  const jumlahAktif = jenis === 'campuran' ? jenisPerSoal.length : jumlahSoal;
  const adaPg = jenis !== 'campuran' ? jenis === 'pg' : jenisPerSoal.includes('pg');
  const adaEsai = jenis !== 'campuran' ? jenis === 'esai' : jenisPerSoal.includes('esai');

  /** masukan jenis untuk parser: seragam atau array per soal */
  const jenisParse: JenisMasukan = useMemo(
    () => (jenis === 'campuran' ? jenisPerSoal : jenis),
    [jenis, jenisPerSoal],
  );

  // ---- parse LANGSUNG (pratinjau hidup) ----
  // esai murni tak butuh kunci; campuran tanpa pola belum bisa dihitung
  const kunci = useMemo(
    () =>
      jenis === 'esai' || (jenis === 'campuran' && jenisPerSoal.length === 0)
        ? null
        : parseKunciCepat(teksKunci, jumlahAktif, jenisParse),
    [teksKunci, jumlahAktif, jenisParse, jenis, jenisPerSoal.length],
  );
  const siswa = useMemo(() => parseSiswaCepat(teksSiswa, jumlahAktif, jenisParse), [teksSiswa, jumlahAktif, jenisParse]);
  const jumlahBermasalah = siswa.baris.filter((b) => b.masalah).length;

  /** ganti jenis kartu — kunci direset; masuk/keluar Campuran menjaga
   *  jumlah soal tetap sinkron antara stepper & pola */
  function pilihJenis(next: JenisCepat) {
    if (next === jenis) return;
    if (next === 'campuran') {
      setPola('P'.repeat(Math.max(1, jumlahSoal)));
    } else if (jenis === 'campuran') {
      setJumlahSoal(Math.max(1, Math.min(MAKS_SOAL_CEPAT, pola.length)));
    }
    setJenis(next);
    setTeksKunci('');
    setGalat(null);
    setDeteksiInfo(null);
  }

  /** klik chip pola soal ke-i → ganti jenis soal itu (putar PG→BS→esai→cocok) */
  function gantiJenisSoal(i: number) {
    const huruf = pola[i];
    if (!huruf) return;
    const sekarang = HURUF_KE_JENIS[huruf] ?? 'pg';
    const berikut = URUTAN_CAMPUR[(URUTAN_CAMPUR.indexOf(sekarang) + 1) % URUTAN_CAMPUR.length];
    setPola(pola.slice(0, i) + JENIS_KE_HURUF[berikut] + pola.slice(i + 1));
    setTeksKunci('');
    setGalat(null);
  }

  /** ubah teks pola — hanya huruf P/B/E/C, otomatis kapital, maks 50 */
  function ubahPola(teks: string) {
    const bersih = teks.toUpperCase().replace(/[^PBEC]/g, '').slice(0, MAKS_SOAL_CEPAT);
    setPola(bersih);
    setTeksKunci('');
    setGalat(null);
  }

  /** ubah stepper jumlah soal — sekali manual, deteksi otomatis mati */
  function ubahJumlahSoal(n: number) {
    setJumlahSoal(n);
    setJumlahManual(true);
    setDeteksiInfo(null);
  }

  /** v4.13: panjang kunci yang VALID dari teks kunci — pg: rapat A–E/1–5 ·
   *  bs: rapat B/S atau kata benar/salah. null bila belum bisa dihitung. */
  function panjangKunci(teks: string): number | null {
    if (jenis === 'bs' && /benar|salah/i.test(teks)) {
      return teks.split(/[\s,;|]+/).filter(Boolean).length;
    }
    const bersih = teks.replace(/[\s,;|]/g, '').toUpperCase();
    if (!bersih) return null;
    const valid =
      jenis === 'pg' ? /^[A-E1-5]+$/.test(bersih) : jenis === 'bs' ? /^[BS]+$/.test(bersih) : false;
    return valid && bersih.length <= MAKS_SOAL_CEPAT ? bersih.length : null;
  }

  /** ketik kunci → jumlah soal IKUT panjang kunci (belum pernah manual) */
  function ubahKunci(teks: string) {
    setTeksKunci(teks);
    setGalat(null);
    if (!jumlahManual && (jenis === 'pg' || jenis === 'bs')) {
      const n = panjangKunci(teks);
      if (n !== null && n !== jumlahSoal) {
        setJumlahSoal(n);
        setDeteksiInfo(n);
      }
    }
  }

  /** tempel jawaban → jumlah soal TERDETEKSI dari data (belum pernah manual) */
  function tempelSiswa(e: ClipboardEvent<HTMLTextAreaElement>) {
    if (jumlahManual || jenis === 'campuran') return;
    const teksTempel = e.clipboardData.getData('text');
    if (!teksTempel || teksTempel.trim().length < 3) return;
    const n = deteksiJumlahSoal(teksTempel, jenis);
    if (n !== null && n !== jumlahSoal) {
      setJumlahSoal(n);
      setDeteksiInfo(n);
    }
  }

  function kosongkan() {
    setJudul('');
    setKelas('');
    setJenis('pg');
    setJumlahSoal(5);
    setJumlahOpsi(4);
    setSkorMaks(10);
    setTeksKunci('');
    setPola('PPPPP');
    setTeksSiswa('');
    setGalat(null);
    setJumlahManual(false);
    setDeteksiInfo(null);
  }

  /** isi contoh — menyesuaikan mode: campuran (PG+esai) atau PG seragam;
   *  jawaban tanpa nama (nama otomatis Siswa 1, 2, …) */
  function isiContoh() {
    if (jenis === 'campuran') {
      const c = buatContohTeksCampuran();
      setPola(c.pola);
      setJumlahOpsi(4);
      setSkorMaks(10);
      setTeksKunci(c.kunci);
      setTeksSiswa(c.siswa);
    } else {
      const c = buatContohTeksCepat();
      setJenis('pg');
      setJumlahSoal(4);
      setJumlahOpsi(4);
      setTeksKunci(c.kunci);
      setTeksSiswa(c.siswa);
    }
    setJumlahManual(true); // contoh mengisi stepper sendiri
    setDeteksiInfo(null);
    setGalat(null);
  }

  /** jenis soal ke-i (seragam = jenis kartu · campuran = dari pola) */
  function jenisDi(i: number): SoalJenis {
    return jenis === 'campuran' ? (jenisPerSoal[i] ?? 'pg') : (jenis as SoalJenis);
  }

  /** tampilkan input kunci hanya untuk bentuk yang butuh kunci */
  function butuhKunciTampil(): boolean {
    return jenis === 'pg' || jenis === 'bs' || (jenis === 'campuran' && jenisPerSoal.length > 0);
  }

  /** skor maks soal esai (seragam & campuran sama-sama memakai satu nilai) */
  function skorMaksDi(_i: number): number {
    return Math.max(1, Math.round(skorMaks) || 10);
  }

  function hitung() {
    // validasi kunci (seragam PG/BS & campuran — esai murni tak butuh kunci)
    const butuhKunci = jenis === 'pg' || jenis === 'bs' || jenis === 'campuran';
    if (jenis === 'campuran' && jenisPerSoal.length === 0) {
      setGalat('Pola jenis soal masih kosong — ketik misalnya PPPEE (P=PG · B=B/S · E=esai · C=cocok) di Langkah 1.');
      return;
    }
    if (butuhKunci && kunci) {
      const kosong = kunci.kunci.filter((k, i) => k === '' && jenisDi(i) !== 'esai').length;
      if (kosong > 0) {
        setGalat(
          kunci.galat ??
            `Kunci belum lengkap — ${kosong} dari ${jumlahAktif} butir masih kosong. Ketik rapat (mis. "BCAD" / campuran "BCA--", esai cukup "-") di Langkah 1.`,
        );
        return;
      }
    }
    if (siswa.baris.length === 0) {
      setGalat('Belum ada jawaban siswa — tempel dari Excel atau ketik satu baris per siswa (jawaban saja) di Langkah 2.');
      return;
    }
    if (siswa.baris.length > MAKS_SISWA_CEPAT) {
      setGalat(`Maksimal ${MAKS_SISWA_CEPAT} siswa per analisa — saat ini ${siswa.baris.length} baris.`);
      return;
    }
    if (jumlahBermasalah > 0) {
      setGalat(
        `Masih ada ${jumlahBermasalah} baris yang perlu diperiksa (ditandai kuning pada pratinjau, pesannya menyebut nomor baris) — perbaiki dulu supaya hasilnya akurat.`,
      );
      return;
    }
    setGalat(null);
    const kunciFinal = butuhKunci ? (kunci?.kunci ?? []) : [];
    const input: AnalisaInput = {
      judul: judul.trim() || 'Ulangan Tanpa Judul',
      ...(kelas.trim() ? { kelas: kelas.trim() } : {}),
      soal: Array.from({ length: jumlahAktif }, (_, i) => {
        const j = jenisDi(i);
        return j === 'esai'
          ? { no: i + 1, jenis: 'esai', kunci: null, skorMaks: skorMaksDi(i) }
          : {
              no: i + 1,
              jenis: j,
              kunci: kunciFinal[i],
              ...(j === 'pg' ? { jumlahOpsi } : {}),
              skorMaks: 1,
            };
      }),
      siswa: siswa.baris.slice(0, MAKS_SISWA_CEPAT).map((r, idx) => ({
        nama: r.nama.trim() || `Siswa ${idx + 1}`,
        jawaban: r.jawab.map((v, i) => {
          if (v === '') return null;
          const j = jenisDi(i);
          return j === 'esai' || j === 'cocok' ? Number(v) : v;
        }),
      })),
    };
    onSelesai(input);
  }

  return (
    <div className="space-y-4">
      {/* ---------- identitas — baris ramping (bukan langkah) ---------- */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          value={judul}
          onChange={(e) => setJudul(e.target.value)}
          placeholder="Nama ulangan (opsional) — mis. Ulangan Bilangan Bulat"
          aria-label="Nama ulangan"
          className={`${INPUT_KELAS} flex-1`}
        />
        <input
          value={kelas}
          onChange={(e) => setKelas(e.target.value)}
          placeholder="Kelas (opsional)"
          aria-label="Kelas"
          className={`${INPUT_KELAS} sm:w-40`}
        />
      </div>

      {/* ---------- LANGKAH 1 — bentuk soal & kunci ---------- */}
      <section className={KARTU_KELAS}>
        <div className="flex items-start gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white dark:bg-emerald-600">
            <KeyRound className="h-4.5 w-4.5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Langkah 1 — Kunci Jawaban
            </p>
            <p className="text-xs font-semibold leading-snug text-slate-500 dark:text-slate-400">
              {jenis === 'campuran'
                ? 'Ketik pola jenis tiap soal (boleh diklik untuk mengganti), lalu kunci rapat — satu karakter per soal.'
                : 'Semua soal satu bentuk yang sama — campuran jenis? Pakai kartu Campuran.'}
            </p>
          </div>
        </div>
        {/* pilihan bentuk — 4 kartu */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Bentuk soal">
          {JENIS_PILIHAN.map(({ id, label, ket }) => {
            const aktif = jenis === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={aktif}
                onClick={() => pilihJenis(id)}
                className={`rounded-xl border-2 px-2 py-2.5 text-center transition-colors ${
                  aktif
                    ? 'border-emerald-500 bg-emerald-50/70 dark:border-emerald-500 dark:bg-emerald-950/30'
                    : 'border-slate-200 bg-white hover:border-emerald-300 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-emerald-700'
                }`}
              >
                <span className="block text-xs font-semibold leading-tight text-slate-800 dark:text-slate-100">{label}</span>
                <span className="mt-0.5 block text-xs font-semibold text-slate-500 dark:text-slate-400">{ket}</span>
              </button>
            );
          })}
        </div>

        {/* ---- pengaturan bentuk: seragam = stepper · campuran = pola ---- */}
        {jenis !== 'campuran' && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <Stepper
                nilai={jumlahSoal}
                min={1}
                maks={MAKS_SOAL_CEPAT}
                ubah={ubahJumlahSoal}
                label="Jumlah soal"
              />
              {jenis === 'pg' && <OpsiPg nilai={jumlahOpsi} ubah={setJumlahOpsi} />}
            </div>
            {deteksiInfo !== null && !jumlahManual && (
              <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400" aria-live="polite">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                Jumlah soal terdeteksi otomatis: {deteksiInfo} — ubah stepper bila tidak sesuai.
              </p>
            )}
          </div>
        )}
        {jenis === 'campuran' && (
          <div className="space-y-2">
            <label htmlFor="pola-jenis" className="block text-13 font-semibold text-slate-600 dark:text-slate-300">
              Pola jenis soal — satu huruf per soal:{' '}
              <span className="font-bold text-slate-800 dark:text-slate-100">P</span>=PG ·{' '}
              <span className="font-bold text-sky-700 dark:text-sky-300">B</span>=Benar–Salah ·{' '}
              <span className="font-bold text-indigo-700 dark:text-indigo-300">E</span>=Esai ·{' '}
              <span className="font-bold text-amber-700 dark:text-amber-300">C</span>=Cocok
            </label>
            <input
              id="pola-jenis"
              value={pola}
              onChange={(e) => ubahPola(e.target.value)}
              placeholder="mis. PPPEE"
              aria-label="Pola jenis soal per butir"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={MAKS_SOAL_CEPAT}
              className={`${INPUT_KELAS} font-mono text-15 tracking-[0.3em] uppercase`}
            />
            {/* chip per soal — KLIK untuk mengganti jenisnya */}
            {jenisPerSoal.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5" aria-live="polite">
                {jenisPerSoal.map((j, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => gantiJenisSoal(i)}
                    title={`Soal ${i + 1} — ${LABEL_PENDEK[j]}. Klik untuk ganti jenis.`}
                    aria-label={`Soal ${i + 1} jenis ${LABEL_PENDEK[j]} — klik untuk ganti jenis`}
                    className={`inline-flex h-7 min-w-7 items-center justify-center rounded-lg px-1.5 text-xs font-semibold transition-transform active:scale-95 ${GAYA_CHIP_POLA[j]}`}
                  >
                    {i + 1}·{LABEL_PENDEK[j]}
                  </button>
                ))}
                <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                  {jenisPerSoal.length} soal — jumlah mengikuti pola
                </span>
              </div>
            )}
            {jenisPerSoal.length === 0 && (
              <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                Ketik polanya dulu — contoh PPPEE berarti 3 PG lalu 2 esai.
              </p>
            )}
          </div>
        )}

        {/* pengaturan tambahan menyesuaikan bentuk */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {jenis === 'campuran' && adaPg && <OpsiPg nilai={jumlahOpsi} ubah={setJumlahOpsi} />}
          {(jenis === 'esai' || (jenis === 'campuran' && adaEsai)) && (
            <label className="flex items-center gap-1.5 text-13 font-semibold text-slate-600 dark:text-slate-300">
              Skor maks esai
              <input
                type="number"
                min={1}
                max={100}
                value={skorMaks}
                onChange={(e) => setSkorMaks(Number(e.target.value))}
                aria-label="Skor maksimum tiap soal esai"
                className="h-8 w-16 rounded-lg border border-slate-200 bg-white px-1.5 text-center text-xs font-semibold text-slate-700 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              />
            </label>
          )}
        </div>

        {/* kunci cepat (PG / BS / campuran) */}
        {butuhKunciTampil() && (
          <div className="space-y-2">
            <label htmlFor="kunci-cepat" className="block text-13 font-semibold text-slate-600 dark:text-slate-300">
              Kunci jawaban — ketik rapat tanpa spasi
              {jenis === 'campuran' ? ' (esai cukup "-")' : ''}
            </label>
            <input
              id="kunci-cepat"
              value={teksKunci}
              onChange={(e) => ubahKunci(e.target.value)}
              placeholder={jenis === 'pg' ? 'mis. BCADC' : jenis === 'bs' ? 'mis. BSBSB' : 'mis. BCA--'}
              aria-label="Kunci jawaban rapat"
              autoCapitalize="characters"
              spellCheck={false}
              className={`${INPUT_KELAS} font-mono text-15 tracking-[0.3em] uppercase`}
            />
            {/* umpan balik per butir */}
            <div className="flex flex-wrap items-center gap-1.5" aria-live="polite">
              {kunci?.kunci.map((k, i) => {
                const j = jenisDi(i);
                if (j === 'esai') {
                  return (
                    <span
                      key={i}
                      title={`Soal ${i + 1} — esai, skor dinilai pada jawaban siswa`}
                      className={`inline-flex h-6 min-w-6 items-center justify-center rounded-lg px-1 text-xs font-semibold ${GAYA_CHIP_POLA.esai}`}
                    >
                      E
                    </span>
                  );
                }
                return (
                  <span
                    key={i}
                    className={`inline-flex h-6 min-w-6 items-center justify-center rounded-lg px-1 text-xs font-semibold ${
                      k
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                        : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                    title={`Soal ${i + 1} (${LABEL_PENDEK[j]})`}
                  >
                    {k || '·'}
                  </span>
                );
              })}
              {kunci && kunci.galat && (
                <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">{kunci.galat}</span>
              )}
              {kunci && !kunci.galat && kunci.kunci.every((k, i) => k !== '' || jenisDi(i) === 'esai') && jumlahAktif > 0 && (
                <span className="flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> kunci lengkap
                </span>
              )}
            </div>
          </div>
        )}
        {jenis === 'esai' && (
          <p className="flex items-start gap-1.5 text-xs font-medium text-slate-400 dark:text-slate-500">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
            Soal esai tidak perlu kunci — isi skor tiap siswa di Langkah 2 (0 sampai skor maks).
          </p>
        )}

      </section>

      {/* ---------- LANGKAH 2 — jawaban siswa ----------
          aksen toska: Langkah 1 biru (emerald) · Langkah 2 toska —
          dua langkah mudah dibedakan sekilas, tetap satu keluarga warna */}
      <section className={KARTU_KELAS}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white dark:bg-teal-500">
              <UsersRound className="h-4.5 w-4.5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                Langkah 2 — Jawaban Siswa
              </p>
              <p className="text-xs font-semibold leading-snug text-slate-500 dark:text-slate-400">
                Satu baris = satu siswa · ketik rapat tanpa spasi · nama otomatis Siswa 1, 2, 3…
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <Button size="sm" variant="outline" className="h-9 rounded-xl px-3 text-xs font-semibold" onClick={isiContoh}>
              <Sparkles className="h-3.5 w-3.5 text-emerald-700" aria-hidden /> Isi Contoh
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-9 rounded-xl px-2.5 text-xs font-semibold text-slate-400"
              onClick={kosongkan}
            >
              Kosongkan
            </Button>
          </div>
        </div>

        <textarea
          value={teksSiswa}
          onChange={(e) => {
            setTeksSiswa(e.target.value);
            setGalat(null);
          }}
          onPaste={tempelSiswa}
          placeholder={placeholderSiswa(jenis)}
          aria-label="Jawaban siswa — satu baris per siswa, rapat tanpa spasi"
          rows={8}
          spellCheck={false}
          className="nice-scroll w-full resize-y rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-mono text-13 leading-relaxed text-slate-700 outline-none transition-colors focus:border-emerald-500 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:placeholder:text-slate-500"
        />

        {/* format yang diterima — singkat: contoh rapat + catatan */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-400 dark:text-slate-500">
          FORMAT:
          {formatChips(jenis).map((f) => (
            <span key={f} className="rounded-full bg-slate-100 px-2 py-0.5 font-mono dark:bg-slate-800">
              {f}
            </span>
          ))}
        </div>

        {/* ---------- pratinjau hidup ---------- */}
        {siswa.baris.length > 0 && (
          <div className="space-y-2">
            {/* ringkasan */}
            <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold" aria-live="polite">
              <span className="rounded-full bg-slate-900 px-2.5 py-1 text-white dark:bg-slate-100 dark:text-slate-900">
                {siswa.baris.length} siswa terbaca
              </span>
              {jumlahBermasalah === 0 ? (
                <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> semua baris sehat
                </span>
              ) : (
                <span className="rounded-full bg-amber-100 px-2.5 py-1 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300">
                  {jumlahBermasalah} baris perlu dicek
                </span>
              )}
            </div>

            {/* tabel pratinjau — hijau benar · merah salah · biru skor esai · putus-putus kosong */}
            <div className="nice-scroll max-h-64 overflow-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full min-w-[420px] border-collapse text-xs">
                <thead>
                  <tr className="sticky top-0 z-10 bg-slate-100 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                    <th className="sticky left-0 z-20 min-w-[110px] bg-slate-100 px-2 py-1.5 text-left dark:bg-slate-800">Nama</th>
                    {Array.from({ length: jumlahAktif }, (_, i) => (
                      <th key={i} className="w-11 px-1 py-1.5 text-center">
                        S{i + 1}
                        {jenis === 'campuran' && (
                          <span
                            className={`block text-xs font-semibold ${
                              jenisDi(i) === 'pg'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : jenisDi(i) === 'bs'
                                  ? 'text-sky-700 dark:text-sky-400'
                                  : jenisDi(i) === 'esai'
                                    ? 'text-indigo-600 dark:text-indigo-400'
                                    : 'text-amber-800 dark:text-amber-400'
                            }`}
                          >
                            {LABEL_PENDEK[jenisDi(i)]}
                          </span>
                        )}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {siswa.baris.slice(0, MAKS_SISWA_CEPAT).map((r, sIdx) => (
                    <tr
                      key={sIdx}
                      className={`border-t border-slate-100 dark:border-slate-800 ${
                        r.masalah ? 'bg-amber-50/80 dark:bg-amber-950/20' : ''
                      }`}
                    >
                      <td
                        className="sticky left-0 z-10 max-w-[160px] truncate bg-white px-2 py-1.5 font-semibold text-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        title={r.masalah ?? r.nama}
                      >
                        {r.nama || `Siswa ${sIdx + 1}`}
                        {r.masalah && <span className="ml-1 text-amber-800 dark:text-amber-400" title={r.masalah}>⚠</span>}
                      </td>
                      {r.jawab.map((v, jx) => {
                        const j = jenisDi(jx);
                        const kunciIni = j === 'esai' ? '' : (kunci?.kunci[jx] ?? '');
                        const benar = v !== '' && kunciIni !== '' && v === kunciIni;
                        const penuh = j === 'esai' && v !== '' && Number(v) >= skorMaksDi(jx);
                        const esaiNetral = j === 'esai' && !penuh;
                        return (
                          <td key={jx} className="px-1 py-1.5 text-center">
                            <span
                              className={`inline-flex h-6 w-8 items-center justify-center rounded-md text-xs font-semibold ${
                                benar || penuh
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                                  : esaiNetral
                                    ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                                    : v !== ''
                                      ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                                      : 'border border-dashed border-slate-300 text-slate-300 dark:border-slate-700 dark:text-slate-400'
                              }`}
                            >
                              {v === '' ? '·' : v}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {siswa.baris.length > MAKS_SISWA_CEPAT && (
              <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                Hanya {MAKS_SISWA_CEPAT} baris pertama yang dipakai (maksimal per analisa).
              </p>
            )}
          </div>
        )}
      </section>

      {/* ---------- galat + CTA ---------- */}
      {galat && (
        <div
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-13 font-semibold text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
          role="alert"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span>{galat}</span>
        </div>
      )}
      {siswa.baris.length > 0 && siswa.baris.length < 4 && !galat && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs font-semibold text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span>Siswa baru {siswa.baris.length} orang — hasil analisa bersifat indikatif (idealnya ≥ 10 siswa).</span>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button size="lg" className="h-11 rounded-xl px-5 text-sm font-semibold" onClick={hitung}>
          <ClipboardText className="h-5 w-5" aria-hidden /> Hitung Analisa Butir
        </Button>
        <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
          {jumlahAktif} soal · {siswa.baris.length} siswa — data hanya diproses di perangkat ini.
        </span>
      </div>
    </div>
  );
}
