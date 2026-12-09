'use client';

// ============================================================
// DUNIA MATEMATIKA — Dialog Ekspor Rekap Nilai (3 mode × 2 format)
//   A. Per Siswa   : seluruh riwayat nilai satu siswa
//   B. Per Materi  : seluruh siswa pada satu materi/bab
//   C. Per Latihan/Ulangan : satu atau BEBERAPA kegiatan sekaligus
// FILTER EKSPOR (v2.11):
//   • Filter KELAS — pilih kelas paralel mana yang ikut diekspor
//     (mis. hanya 7B) — berlaku pada baris siswa tiap mode
//   • Filter JENIS — hanya Latihan / hanya Ulangan (mode siswa & materi)
//   • Mode Latihan: daftar CENTANG MULTI-PILIH + centang semua
// FORMAT hasil:
//   • EXCEL (.xlsx) — angka asli (bisa difilter/diurutkan/dihitung
//     ulang di Excel / Google Sheets), header beku, zebra rows
//   • PDF (.pdf)    — dokumen siap cetak/kirim: tabel berborder
//     rapi, zebra, blok tanda tangan + stempel
// (v3.11) KOP SEKOLAH DIHAPUS — dokumen langsung dari judul;
// TANDA TANGAN bisa dipilih (untuk kedua format).
// NAMA BERKAS: Nilai-{nama kegiatan/siswa}-{kelas}-{bulan}{tanggal}
// Rekap ringkas: No · Nama · Kelas · Percobaan · Tertinggi · Status.
// ============================================================

import { useEffect, useMemo, useState } from 'react';
import { FilePdf, FileXls, Search, Download, X, CheckSquare, Grid3x3 } from '@/lib/icons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import PratinjauPdf from '@/components/ui/PratinjauPdf';
import SegmentedTabs from '@/components/ui/SegmentedTabs';
import {
  isTuntas,
  normalizeStudentKelas,
  normalizeStudentName,
  paketTitleInMateri,
  titleCaseStudent,
  type LatihanWithAttempts,
} from '@/lib/content/types';
// v4: generator Excel/PDF dimuat MELENYAP (dynamic import) saat
// tombol ekspor ditekan — ±1.400 baris kode ekspor tidak ikut
// membebani chunk awal panel nilai.
import type { ExportIdentitas, XlsxBaris, XlsxDoc } from '@/lib/export/xlsx';
import type { PdfBaris, PdfDoc } from '@/lib/export/pdf';
import { slugFile, stempelTanggal } from '@/lib/export/naming';

type Mode = 'siswa' | 'materi' | 'latihan';
type Format = 'excel' | 'pdf';
type JenisFilter = 'semua' | 'latihan' | 'ulangan';

interface SiswaPilihan {
  key: string;
  nama: string;
  kelas: string;
  jumlah: number;
}

function tanggalPendek(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}

/** label kelas untuk nama berkas — kelas terpilih, atau kelas kegiatan */
function labelKelasFile(kelasFilter: string[], fallback: string): string {
  if (kelasFilter.length === 1) return kelasFilter[0];
  if (kelasFilter.length > 1) return kelasFilter.slice().sort().join('-');
  return fallback;
}

export default function ExportNilai({
  open,
  onClose,
  data,
  identitas,
}: {
  open: boolean;
  onClose: () => void;
  data: LatihanWithAttempts[];
  identitas: ExportIdentitas;
}) {
  const [mode, setMode] = useState<Mode>('latihan');
  const [format, setFormat] = useState<Format>('excel');
  const [q, setQ] = useState('');
  const [pilihan, setPilihan] = useState('');
  /** mode latihan: multi-pilih (centang) */
  const [pilihanLatihan, setPilihanLatihan] = useState<string[]>([]);
  /** filter kelas paralel — kosong = semua kelas */
  const [kelasFilter, setKelasFilter] = useState<string[]>([]);
  /** filter jenis — mode siswa & materi */
  const [jenisFilter, setJenisFilter] = useState<JenisFilter>('semua');
  // ---- opsi isi berkas: blok tanda tangan ----
  // (v3.11: kop sekolah dihapus — semua ekspor tanpa kop)
  /** v4.1: byte PDF untuk dialog pratinjau (unduh/cetak dari dialog) */
  const [pratinjau, setPratinjau] = useState<{ bytes: Uint8Array; nama: string } | null>(null);

  // ---- agregat dasar ----
  const siswaList = useMemo<SiswaPilihan[]>(() => {
    const map = new Map<string, SiswaPilihan>();
    for (const l of data) {
      for (const a of l.attempts) {
        const key = `${normalizeStudentName(a.studentName)}__${normalizeStudentKelas(a.studentKelas)}`;
        const cur = map.get(key);
        if (cur) cur.jumlah += 1;
        else
          map.set(key, {
            key,
            nama: titleCaseStudent(a.studentName),
            kelas: normalizeStudentKelas(a.studentKelas),
            jumlah: 1,
          });
      }
    }
    return [...map.values()].sort((a, b) => (a.kelas === b.kelas ? a.nama.localeCompare(b.nama, 'id') : a.kelas.localeCompare(b.kelas)));
  }, [data]);

  /** materi (target) yang punya pengerjaan: id → judul + daftar latihan */
  const materiList = useMemo(() => {
    const map = new Map<string, { id: string; label: string; latihan: LatihanWithAttempts[] }>();
    for (const l of data) {
      if (l.attempts.length === 0) continue;
      const id = l.target === 'umum' ? 'umum' : l.target;
      const label =
        l.target === 'umum'
          ? 'Latihan mandiri (tanpa materi)'
          : l.title.split(' · ')[0] ?? l.title;
      const cur = map.get(id);
      if (cur) cur.latihan.push(l);
      else map.set(id, { id, label, latihan: [l] });
    }
    return [...map.values()].sort((a, b) => a.label.localeCompare(b.label, 'id'));
  }, [data]);

  const latihanList = useMemo(() => data.filter((l) => l.attempts.length > 0), [data]);

  /** opsi kelas paralel untuk chip filter (dari baris siswa) */
  const kelasOpsi = useMemo(() => {
    const m = new Map<string, number>();
    for (const l of data) {
      for (const a of l.attempts) {
        const k = normalizeStudentKelas(a.studentKelas);
        m.set(k, (m.get(k) ?? 0) + 1);
      }
    }
    return [...m.entries()].map(([value, count]) => ({ value, count })).sort((a, b) => a.value.localeCompare(b.value));
  }, [data]);

  /** (v3.4) chip kelas untuk mode Latihan: bila guru sudah memilih
   *  kegiatan tertentu, chip hanya menampilkan kelas paralel yang
   *  ADA pada kegiatan terpilih — alur "latihan ini, kelas 7A"
   *  jelas dan spesifik. */
  const kelasOpsiAktif = useMemo(() => {
    if (mode !== 'latihan' || pilihanLatihan.length === 0) return kelasOpsi;
    const m = new Map<string, number>();
    for (const l of data) {
      if (!pilihanLatihan.includes(l.id)) continue;
      for (const a of l.attempts) {
        const k = normalizeStudentKelas(a.studentKelas);
        m.set(k, (m.get(k) ?? 0) + 1);
      }
    }
    return [...m.entries()].map(([value, count]) => ({ value, count })).sort((a, b) => a.value.localeCompare(b.value));
  }, [mode, pilihanLatihan, data, kelasOpsi]);

  /** buang chip kelas terpilih yang tak lagi tersedia saat pilihan berubah */
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- penyearing state turunan saat opsi berubah (pembaruan fungsional, tanpa render tambahan bila tak berubah)
    setKelasFilter((cur) => {
      const valid = kelasOpsiAktif.map((k) => k.value);
      const saring = cur.filter((k) => valid.includes(k));
      return saring.length === cur.length ? cur : saring;
    });
  }, [kelasOpsiAktif]);

  // ---- daftar pilihan sesuai mode + pencarian ----
  const opsi = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (mode === 'siswa') {
      const rows = siswaList.map((s) => ({ id: s.key, utama: s.nama, sub: `${s.kelas} · ${s.jumlah} pengerjaan` }));
      return needle ? rows.filter((r) => r.utama.toLowerCase().includes(needle) || r.sub.toLowerCase().includes(needle)) : rows;
    }
    if (mode === 'materi') {
      const rows = materiList.map((m) => ({
        id: m.id,
        utama: m.label,
        sub: `${m.latihan.length} latihan/ulangan · ${m.latihan.reduce((n, l) => n + l.attempts.length, 0)} pengerjaan`,
      }));
      return needle ? rows.filter((r) => r.utama.toLowerCase().includes(needle)) : rows;
    }
    const rows = latihanList.map((l) => ({
      id: l.id,
      utama: paketTitleInMateri(l.title),
      sub: `${l.kind === 'ulangan' ? 'Ulangan' : 'Latihan'} · Kelas ${l.kelas} · ${l.attempts.length} pengerjaan`,
    }));
    return needle ? rows.filter((r) => r.utama.toLowerCase().includes(needle) || r.sub.toLowerCase().includes(needle)) : rows;
  }, [mode, q, siswaList, materiList, latihanList]);

  /** baris siswa satu latihan — terfilter kelas (bila chip kelas aktif) */
  const siswaPerLatihan = (l: LatihanWithAttempts) => {
    const perSiswa = new Map<string, { nama: string; kelas: string; attempts: typeof l.attempts }>();
    for (const a of l.attempts) {
      const kelas = normalizeStudentKelas(a.studentKelas);
      if (kelasFilter.length > 0 && !kelasFilter.includes(kelas)) continue;
      const key = `${normalizeStudentName(a.studentName)}__${kelas}`;
      const cur = perSiswa.get(key);
      if (cur) cur.attempts.push(a);
      else
        perSiswa.set(key, {
          nama: titleCaseStudent(a.studentName),
          kelas,
          attempts: [a],
        });
    }
    return [...perSiswa.values()].sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
  };

  const statusTeks = (score: number, kkm?: number) => (isTuntas(score, kkm) ? 'Tuntas' : 'Belum');

  // ---- susun & UNDUH berkas sesuai mode + filter + format ----
  const ekspor = async () => {
    const stempel = stempelTanggal();
    const ketKelas = kelasFilter.length > 0 ? ` — kelas terpilih: ${kelasFilter.slice().sort().join(', ')}` : '';
    /** muat dokumen bersama — dipakai generator Excel & PDF */
    let doc: XlsxDoc & PdfDoc;

    if (mode === 'siswa') {
      const target = siswaList.find((s) => s.key === pilihan);
      if (!target) return;
      const baris: XlsxBaris[] & PdfBaris[] = [];
      let no = 0;
      const perLatihan = data
        .filter((l) => jenisFilter !== 'semua' ? l.kind === jenisFilter : true)
        .filter((l) => l.attempts.some((a) => `${normalizeStudentName(a.studentName)}__${normalizeStudentKelas(a.studentKelas)}` === pilihan))
        .sort((a, b) => (a.kind === b.kind ? a.title.localeCompare(b.title) : a.kind === 'ulangan' ? 1 : -1));
      for (const l of perLatihan) {
        const mine = l.attempts
          .filter((a) => `${normalizeStudentName(a.studentName)}__${normalizeStudentKelas(a.studentKelas)}` === pilihan)
          .sort((a, b) => a.finishedAt.localeCompare(b.finishedAt));
        if (mine.length === 0) continue;
        const tertinggi = Math.max(...mine.map((a) => a.score));
        baris.push({
          sub: true,
          sel: [`${l.kind === 'ulangan' ? 'Ulangan' : 'Latihan'}: ${l.title}`],
        });
        mine.forEach((a, i) => {
          no += 1;
          baris.push({
            sel: [
              no,
              `Percobaan ${i + 1}`,
              Math.round(a.score * 100) / 100,
              `${a.correct}/${a.total}`,
              statusTeks(a.score, l.kkm),
            ],
          });
        });
        baris.push({
          bold: true,
          sel: ['', 'NILAI TERTINGGI', Math.round(tertinggi * 100) / 100, '', statusTeks(tertinggi, l.kkm)],
        });
      }
      doc = {
        judul: 'Rekap Nilai Siswa',
        subjudul: target.nama,
        identitas,
        meta: [
          { label: 'Nama', nilai: target.nama },
          { label: 'Kelas', nilai: target.kelas },
          { label: 'Bagian', nilai: jenisFilter === 'semua' ? 'Semua (latihan & ulangan)' : jenisFilter === 'ulangan' ? 'Ulangan saja' : 'Latihan saja' },
          { label: 'Total Percobaan', nilai: String(target.jumlah) },
          { label: 'Guru', nilai: identitas.namaGuru || '—' },
        ],
        kolom: [
          { label: 'No', lebar: 5, align: 'center' },
          { label: 'Uraian', lebar: 26 },
          { label: 'Nilai', lebar: 9, align: 'center' },
          { label: 'Benar', lebar: 9, align: 'center' },
          { label: 'Status', lebar: 15, align: 'center' },
        ],
        baris,
        catatan: `Nilai Tertinggi = nilai percobaan terbaik. Status Tuntas mengikuti KKM kelas. Diekspor ${tanggalPendek(new Date().toISOString())}.`,
        namaFile: `Nilai-${target.nama}-${target.kelas}-${stempel}`,
        sheetName: `Nilai ${target.kelas}`,
      };
    } else if (mode === 'materi') {
      const target = materiList.find((m) => m.id === pilihan);
      if (!target) return;
      const baris: XlsxBaris[] & PdfBaris[] = [];
      let no = 0;
      const latihanTerpilih = target.latihan.filter((l) => (jenisFilter !== 'semua' ? l.kind === jenisFilter : true));
      for (const l of latihanTerpilih) {
        baris.push({ sub: true, sel: [`${l.kind === 'ulangan' ? 'Ulangan' : 'Latihan'}: ${l.title} — KKM ${l.kkm ?? 70}`] });
        const perSiswa = siswaPerLatihan(l);
        for (const s of perSiswa) {
          no += 1;
          const tertinggi = Math.max(...s.attempts.map((a) => a.score));
          baris.push({
            sel: [
              no,
              s.nama,
              s.kelas,
              s.attempts.length,
              Math.round(tertinggi * 100) / 100,
              statusTeks(tertinggi, l.kkm),
            ],
          });
        }
      }
      const jumlahSiswa = new Set(baris.filter((b) => !b.sub).map((b) => b.sel[1])).size;
      doc = {
        judul: 'Rekap Nilai per Materi',
        subjudul: target.label,
        identitas,
        meta: [
          { label: 'Materi', nilai: target.label },
          { label: 'Bagian', nilai: jenisFilter === 'semua' ? 'Semua (latihan & ulangan)' : jenisFilter === 'ulangan' ? 'Ulangan saja' : 'Latihan saja' },
          { label: 'Jumlah Siswa', nilai: String(jumlahSiswa) },
          { label: 'Guru', nilai: identitas.namaGuru || '—' },
        ],
        kolom: [
          { label: 'No', lebar: 5, align: 'center' },
          { label: 'Nama Siswa', lebar: 26 },
          { label: 'Kelas', lebar: 7, align: 'center' },
          { label: 'Percobaan', lebar: 11, align: 'center' },
          { label: 'Tertinggi', lebar: 12, align: 'center' },
          { label: 'Status', lebar: 16, align: 'center' },
        ],
        baris,
        catatan: `Rekap materi "${target.label}"${ketKelas} — nilai dipakai: NILAI TERTINGGI tiap siswa. Diekspor ${tanggalPendek(new Date().toISOString())}.`,
        namaFile: `Nilai-${target.label}-${labelKelasFile(kelasFilter, 'semua')}-${stempel}`,
        sheetName: 'Rekap Materi',
      };
    } else {
      // mode === 'latihan' — satu atau beberapa kegiatan terpilih
      const terpilihan = latihanList.filter((l) => pilihanLatihan.includes(l.id));
      if (terpilihan.length === 0) return;
      const baris: XlsxBaris[] & PdfBaris[] = [];
      const satu = terpilihan.length === 1 ? terpilihan[0] : null;
      if (satu) {
        // SATU kegiatan → tabel polos (bisa difilter/urut di Excel)
        for (const s of siswaPerLatihan(satu)) {
          const tertinggi = Math.max(...s.attempts.map((a) => a.score));
          baris.push({
            sel: [
              baris.length + 1,
              s.nama,
              s.kelas,
              s.attempts.length,
              Math.round(tertinggi * 100) / 100,
              statusTeks(tertinggi, satu.kkm),
            ],
          });
        }
        doc = {
          judul: `Rekap Nilai ${satu.kind === 'ulangan' ? 'Ulangan' : 'Latihan'}`,
          subjudul: satu.title,
          identitas,
            meta: [
            { label: 'Nama Kegiatan', nilai: satu.title },
            { label: 'Jenis', nilai: satu.kind === 'ulangan' ? 'Ulangan' : 'Latihan' },
            { label: 'Kelas', nilai: `Kelas ${satu.kelas}` },
            { label: 'KKM', nilai: String(satu.kkm ?? 70) },
            { label: 'Jumlah Siswa', nilai: String(baris.length) },
          ],
          kolom: [
            { label: 'No', lebar: 5, align: 'center' },
            { label: 'Nama Siswa', lebar: 26 },
            { label: 'Kelas', lebar: 7, align: 'center' },
            { label: 'Percobaan', lebar: 11, align: 'center' },
            { label: 'Tertinggi', lebar: 12, align: 'center' },
            { label: 'Status', lebar: 16, align: 'center' },
          ],
          baris,
          catatan: `Rekap satu ${satu.kind === 'ulangan' ? 'ulangan' : 'latihan'}${ketKelas} — nilai dipakai: NILAI TERTINGGI. Diekspor ${tanggalPendek(new Date().toISOString())}.`,
          namaFile: `Nilai-${paketTitleInMateri(satu.title)}-${labelKelasFile(kelasFilter, String(satu.kelas))}-${stempel}`,
          sheetName: `Nilai ${labelKelasFile(kelasFilter, String(satu.kelas))}`,
        };
      } else {
        // BEBERAPA kegiatan → dikelompokkan per kegiatan (baris sub)
        let no = 0;
        for (const l of terpilihan) {
          baris.push({ sub: true, sel: [`${l.kind === 'ulangan' ? 'Ulangan' : 'Latihan'}: ${l.title} — KKM ${l.kkm ?? 70}`] });
          for (const s of siswaPerLatihan(l)) {
            no += 1;
            const tertinggi = Math.max(...s.attempts.map((a) => a.score));
            baris.push({
              sel: [
                no,
                s.nama,
                s.kelas,
                s.attempts.length,
                Math.round(tertinggi * 100) / 100,
                statusTeks(tertinggi, l.kkm),
              ],
            });
          }
        }
        const nUlangan = terpilihan.filter((l) => l.kind === 'ulangan').length;
        const nLatihan = terpilihan.length - nUlangan;
        const labelJamak =
          nLatihan > 0 && nUlangan > 0
            ? `${terpilihan.length} Kegiatan`
            : nUlangan > 0
              ? `${terpilihan.length} Ulangan`
              : `${terpilihan.length} Latihan`;
        doc = {
          judul: 'Rekap Nilai Latihan/Ulangan',
          subjudul: `${terpilihan.length} kegiatan terpilih`,
          identitas,
            meta: [
            { label: 'Kegiatan', nilai: labelJamak },
            { label: 'Rincian', nilai: terpilihan.map((l) => paketTitleInMateri(l.title)).slice(0, 3).join(', ') + (terpilihan.length > 3 ? ', …' : '') },
            { label: 'Guru', nilai: identitas.namaGuru || '—' },
          ],
          kolom: [
            { label: 'No', lebar: 5, align: 'center' },
            { label: 'Nama Siswa', lebar: 26 },
            { label: 'Kelas', lebar: 7, align: 'center' },
            { label: 'Percobaan', lebar: 11, align: 'center' },
            { label: 'Tertinggi', lebar: 12, align: 'center' },
            { label: 'Status', lebar: 16, align: 'center' },
          ],
          baris,
          catatan: `Rekap ${terpilihan.length} kegiatan${ketKelas} — nilai dipakai: NILAI TERTINGGI tiap siswa per kegiatan. Diekspor ${tanggalPendek(new Date().toISOString())}.`,
          // v4: nama berkas multi-kegiatan singkat — "Nilai-3-kegiatan-…"
          namaFile: `Nilai-${terpilihan.length}-kegiatan-${labelKelasFile(kelasFilter, 'semua')}-${stempel}`,
          sheetName: 'Rekap Nilai',
        };
      }
    }

    // ---- unduh sesuai format pilihan (generator dimuat lenyap) ----
    // v4.1: PDF dibuka sebagai PRATINJAU dulu (dialog besar) — unduh
    // & cetak tersedia di dialog; byte dibangun sekali dan dipakai ulang
    if (format === 'pdf') {
      const { buildPdf } = await import('@/lib/export/pdf');
      const nama = String(doc.namaFile ?? 'Nilai');
      setPratinjau({ bytes: buildPdf(doc as PdfDoc), nama });
    } else {
      const { exportXlsx } = await import('@/lib/export/xlsx');
      exportXlsx(doc as XlsxDoc);
    }
  };

  const bisaEkspor = mode === 'latihan' ? pilihanLatihan.length > 0 : pilihan !== '';
  // v4.1: format PDF membuka pratinjau dulu — label tombol jelas
  const namaTombol = format === 'pdf' ? 'Pratinjau PDF' : 'Ekspor Nilai';

  /** pratinjau singkat isi: baris siswa yang akan ikut (terfilter) */
  const jumlahBaris = useMemo(() => {
    if (mode === 'siswa') return siswaList.find((s) => s.key === pilihan)?.jumlah ?? 0;
    if (mode === 'materi') {
      const target = materiList.find((m) => m.id === pilihan);
      if (!target) return 0;
      return target.latihan
        .filter((l) => (jenisFilter !== 'semua' ? l.kind === jenisFilter : true))
        .reduce((n, l) => n + siswaPerLatihan(l).length, 0);
    }
    return latihanList
      .filter((l) => pilihanLatihan.includes(l.id))
      .reduce((n, l) => n + siswaPerLatihan(l).length, 0);
  }, [mode, pilihan, pilihanLatihan, jenisFilter, kelasFilter, siswaList, materiList, latihanList]);

  return (
    <>
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white" aria-hidden>
              <Download className="h-5 w-5" />
            </span>
            Ekspor Rekap Nilai
          </DialogTitle>
          <DialogDescription>
            Pilih data, filter, &amp; format — rekap diunduh sebagai berkas <b>Excel (.xlsx)</b> atau{' '}
            <b>PDF (.pdf)</b>: keduanya rapi &amp; bertanda tangan, siap dibuka maupun dicetak.
          </DialogDescription>
        </DialogHeader>

        {/* format berkas */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">Format</span>
          <div className="flex-1">
            <SegmentedTabs
              value={format}
              onChange={(v) => setFormat(v)}
              ariaLabel="Format berkas ekspor"
              size="sm"
              fill
              options={[
                { value: 'excel', label: 'Excel (.xlsx)', icon: <FileXls className="h-3.5 w-3.5" aria-hidden /> },
                { value: 'pdf', label: 'PDF (.pdf)', icon: <FilePdf className="h-3.5 w-3.5" aria-hidden /> },
              ]}
            />
          </div>
        </div>

        <SegmentedTabs
          value={mode}
          onChange={(v) => {
            setMode(v);
            setPilihan('');
            setPilihanLatihan([]);
            setQ('');
            setJenisFilter('semua');
          }}
          ariaLabel="Mode ekspor rekap nilai"
          options={[
            { value: 'siswa', label: 'Per Siswa' },
            { value: 'materi', label: 'Per Materi' },
            { value: 'latihan', label: 'Per Latihan' },
          ]}
        />

        {/* ---------- FILTER EKSPOR: jenis (siswa/materi) + kelas (semua kecuali siswa) ---------- */}
        <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-inset px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800/60">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">Filter</span>
            {mode !== 'latihan' && (
              <div className="flex flex-wrap gap-1.5">
                {(['semua', 'latihan', 'ulangan'] as JenisFilter[]).map((j) => (
                  <button
                    key={j}
                    type="button"
                    onClick={() => setJenisFilter(j)}
                    className={`rounded-lg border px-2 py-1 text-xs font-semibold transition-colors ${
                      jenisFilter === j
                        ? 'border-emerald-400 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                        : 'border-slate-200 bg-surface text-slate-500 hover:border-emerald-300 dark:border-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {j === 'semua' ? 'Semua Jenis' : j === 'latihan' ? 'Latihan' : 'Ulangan'}
                  </button>
                ))}
              </div>
            )}
          </div>
          {mode !== 'siswa' && kelasOpsiAktif.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-400">Kelas</span>
              <button
                type="button"
                onClick={() => setKelasFilter([])}
                className={`rounded-lg border px-2 py-0.5 text-xs font-semibold transition-colors ${
                  kelasFilter.length === 0
                    ? 'border-sky-400 bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300'
                    : 'border-slate-200 bg-surface text-slate-500 hover:border-sky-300 dark:border-slate-600 dark:text-slate-300'
                }`}
              >
                Semua
              </button>
              {kelasOpsiAktif.map((k) => (
                <button
                  key={k.value}
                  type="button"
                  onClick={() =>
                    setKelasFilter((cur) => (cur.includes(k.value) ? cur.filter((x) => x !== k.value) : [...cur, k.value]))
                  }
                  className={`rounded-lg border px-2 py-0.5 text-xs font-semibold transition-colors ${
                    kelasFilter.includes(k.value)
                      ? 'border-sky-400 bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300'
                      : 'border-slate-200 bg-surface text-slate-500 hover:border-sky-300 dark:border-slate-600 dark:text-slate-300'
                  }`}
                  title={`${k.count} pengerjaan`}
                >
                  {k.value}
                </button>
              ))}
            </div>
          )}
          {mode !== 'siswa' && (
            <p className="text-xs font-semibold text-slate-400">
              {kelasFilter.length === 0
                ? 'Tanpa filter kelas — seluruh siswa yang mengerjakan ikut diekspor.'
                : `Hanya siswa kelas ${kelasFilter.slice().sort().join(', ')} yang ikut diekspor.`}
            </p>
          )}
        </div>

        <div className="relative">
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={mode === 'siswa' ? 'Cari nama siswa…' : 'Cari judul…'}
            className="h-10 rounded-xl pl-9 text-13"
            aria-label="Cari data ekspor"
          />
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
        </div>

        {/* mode latihan: daftar centang multi-pilih + centang semua */}
        {mode === 'latihan' && opsi.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setPilihanLatihan((cur) => (cur.length === opsi.length ? [] : opsi.map((o) => o.id)))
              }
              className="flex items-center gap-1.5 rounded-lg text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
            >
              {pilihanLatihan.length === opsi.length ? (
                <>
                  <Grid3x3 className="h-3.5 w-3.5" aria-hidden /> Hapus semua centang
                </>
              ) : (
                <>
                  <CheckSquare className="h-3.5 w-3.5" aria-hidden /> Centang semua ({opsi.length})
                </>
              )}
            </button>
            {pilihanLatihan.length > 0 && (
              <span className="text-xs font-semibold text-slate-400">{pilihanLatihan.length} dipilih</span>
            )}
          </div>
        )}

        <div className="nice-scroll max-h-64 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700">
          {opsi.length === 0 && (
            <p className="p-4 text-center text-13 font-semibold text-slate-400">Tidak ada data yang cocok.</p>
          )}
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {opsi.map((o) => {
              const aktif = mode === 'latihan' ? pilihanLatihan.includes(o.id) : pilihan === o.id;
              return (
                <li key={o.id}>
                  <button
                    type="button"
                    onClick={() =>
                      mode === 'latihan'
                        ? setPilihanLatihan((cur) => (cur.includes(o.id) ? cur.filter((x) => x !== o.id) : [...cur, o.id]))
                        : setPilihan(pilihan === o.id ? '' : o.id)
                    }
                    aria-pressed={aktif}
                    className={`flex w-full items-center gap-2.5 px-3 py-2.5 text-left transition-colors ${
                      aktif ? 'bg-emerald-50 dark:bg-emerald-950/40' : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${
                        aktif ? 'border-emerald-600 bg-emerald-600' : 'border-slate-300 dark:border-slate-600'
                      }`}
                      aria-hidden
                    >
                      {aktif && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-13 font-semibold text-slate-800 dark:text-slate-100">{o.utama}</span>
                      <span className="block truncate text-xs font-semibold text-slate-400">{o.sub}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {bisaEkspor && (
          <p className="text-xs font-semibold text-slate-400">
            Nama berkas: <b className="text-slate-500 dark:text-slate-300">Nilai-{namaPratinjau()}</b>
            {jumlahBaris > 0 ? ` · ${jumlahBaris} baris siswa` : ''}
          </p>
        )}

        {/* (v3.4) ringkasan pilihan — "latihan apa + kelas apa" tepat
            sebelum tombol unduh, supaya ekspor spesifik jelas */}
        {bisaEkspor && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-3 py-2.5 dark:border-emerald-800 dark:bg-emerald-950/30" role="status">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">Akan diekspor</p>
            <p className="mt-0.5 text-13 font-semibold leading-snug text-emerald-800 dark:text-emerald-200">
              {mode === 'latihan' ? (
                <>
                  {pilihanLatihan.length === 1
                    ? latihanList.find((l) => l.id === pilihanLatihan[0])?.title ?? '—'
                    : `${pilihanLatihan.length} latihan/ulangan terpilih`}
                  {kelasFilter.length > 0 ? <> · kelas {kelasFilter.slice().sort().join(', ')}</> : ' · semua kelas'}
                  {' · '}{jumlahBaris} siswa
                </>
              ) : mode === 'materi' ? (
                <>
                  Materi {materiList.find((m) => m.id === pilihan)?.label ?? '—'}
                  {kelasFilter.length > 0 ? <> · kelas {kelasFilter.slice().sort().join(', ')}</> : ' · semua kelas'}
                </>
              ) : (
                <>
                  Riwayat siswa {siswaList.find((s) => s.key === pilihan)?.nama ?? '—'}
                  {jenisFilter !== 'semua' ? <> · hanya {jenisFilter}</> : ''}
                </>
              )}
            </p>
          </div>
        )}

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose}>
            <X className="h-4 w-4" aria-hidden /> Tutup
          </Button>
          <Button className="font-bold" disabled={!bisaEkspor} onClick={ekspor}>
            {format === 'pdf' ? (
              <FilePdf className="h-4 w-4" aria-hidden />
            ) : (
              <FileXls className="h-4 w-4" aria-hidden />
            )}
            {namaTombol}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    {/* v4.1: dialog pratinjau PDF besar — unduh/cetak dari sini */}
    <PratinjauPdf
      open={pratinjau !== null}
      onClose={() => setPratinjau(null)}
      bytes={pratinjau?.bytes ?? null}
      namaFile={pratinjau?.nama ?? 'Nilai'}
      judul="Pratinjau Rekap Nilai"
    />
    </>
  );

  /** pratinjau nama berkas sesuai pilihan saat ini — slug sama persis
      dengan berkas yang benar-benar diunduh (spasi → tanda hubung) */
  function namaPratinjau(): string {
    const stempel = stempelTanggal();
    let nama: string;
    if (mode === 'siswa') {
      const t = siswaList.find((s) => s.key === pilihan);
      nama = t ? `${t.nama}-${t.kelas}-${stempel}` : '…';
    } else if (mode === 'materi') {
      const t = materiList.find((m) => m.id === pilihan);
      nama = t ? `${t.label}-${labelKelasFile(kelasFilter, 'semua')}-${stempel}` : '…';
    } else {
      const terpilihan = latihanList.filter((l) => pilihanLatihan.includes(l.id));
      if (terpilihan.length === 0) return '…';
      if (terpilihan.length === 1) {
        const l = terpilihan[0];
        nama = `${paketTitleInMateri(l.title)}-${labelKelasFile(kelasFilter, String(l.kelas))}-${stempel}`;
      } else {
        nama = `${terpilihan.length}-kegiatan-${labelKelasFile(kelasFilter, 'semua')}-${stempel}`;
      }
    }
    return slugFile(`Nilai-${nama}`);
  }
}
