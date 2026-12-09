// ============================================================
// DUNIA MATEMATIKA — Ekspor ANALISA BUTIR & SOAL ke Excel/PDF
// Memakai generator xlsx/pdf TANPA dependensi yang sudah ada
// (src/lib/export) — tampilan dokumen konsisten dengan Ekspor
// Nilai: tabel berwarna, cetak rapi.
// (v3.11: tanpa KOP SEKOLAH — dokumen langsung dari judul)
//   • eksporAnalisaXlsx / Pdf  → hasil analisa butir lengkap
//     (P, D, validitas, reliabilitas, pengecoh, rekomendasi)
//     + PENJELASAN naratif otomatis di bawah tabel
//   • eksporSoalXlsx / Pdf     → lembar soal; guru memilih
//     "Soal + Kunci" atau "Hanya Soal" (siap digandakan)
// v4.1: • buatAnalisaPdfDoc LANDSKAP A4 12 kolom — kategori
//     validitas, pengecoh & rekomendasi kini ikut tercetak di
//     PDF (dulu hanya di Excel); sel panjang berbalut multi-baris
//     • buat*PdfDoc diekspor agar dialog PRATINJAU PDF bisa
//     menampilkan byte yang sama sebelum diunduh
//     • keterangan parameter panjang di PDF analisa dipangkas —
//     penjelasan 7 seksi di bawah tabel sudah menjelaskannya
// v4.8: • dokumen analisa membawa identitas sekolah (nama sekolah ·
//     guru) di meta atas dokumen
//     (v4.13: blok TANDA TANGAN bawah-kanan DIHAPUS — dokumen
//      berakhir rapi di catatan; PDF tetap LANDSKAP A4 12 kolom)
// ============================================================

import { JENIS_LABEL, buatPenjelasanBagian, type AnalisaHasil } from './butir';
import { exportXlsx, type ExportIdentitas, type XlsxDoc } from '@/lib/export/xlsx';
import { exportPdf, type PdfDoc } from '@/lib/export/pdf';
import type { Latihan, QuizItem } from '@/lib/content/types';

// ---------------- util teks ----------------

/** buang tag HTML dari teks soal (prompt kaya) + decode entitas dasar */
export function teksPolos(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\n{2,}/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

/** format desimal gaya Indonesia (0,65) untuk tampilan PDF/teks */
function desimalId(v: number | null, dig = 2): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—';
  return v.toFixed(dig).replace('.', ',');
}

function tglSekarang(): string {
  return new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

// ============================================================
// 1) EKSPOR HASIL ANALISA (+ penjelasan di bawah tabel)
// ============================================================

export function eksporAnalisaXlsx(hasil: AnalisaHasil, identitas?: ExportIdentitas): void {
  const { input } = hasil;
  const meta: XlsxDoc['meta'] = [
    { label: 'Sumber', nilai: input.judul },
    ...(identitas?.namaSekolah ? [{ label: 'Sekolah', nilai: identitas.namaSekolah }] : []),
    ...(input.kelas ? [{ label: 'Kelas', nilai: input.kelas }] : []),
    { label: 'Jumlah Siswa', nilai: String(hasil.jumlahSiswa) },
    { label: 'Jumlah Soal', nilai: String(hasil.jumlahSoal) },
    {
      label: 'Reliabilitas',
      nilai:
        hasil.reliabilitas === null
          ? '—'
          : `${desimalId(hasil.reliabilitas, 3)} (${hasil.reliabilitasMetode} — ${hasil.reliabilitasKategori})`,
    },
    ...(hasil.rTabel !== null ? [{ label: 'r-tabel (α=0,05)', nilai: desimalId(hasil.rTabel, 3) }] : []),
    { label: 'Kelompok Atas/Bawah', nilai: `27% = ${hasil.ukuranKelompok} siswa tiap kelompok` },
    { label: 'Guru', nilai: identitas?.namaGuru || '—' },
    { label: 'Tanggal Analisa', nilai: tglSekarang() },
  ];

  const baris: XlsxDoc['baris'] = [];
  for (const b of hasil.butir) {
    // ringkas pengecoh: "A: 45,2% · B: 20,0% ..." (* = < 5% tidak efektif)
    const pengecohTxt = b.pengecoh
      .filter((o) => o.label !== 'Tidak dijawab')
      .map((o) => `${o.label}: ${String(o.persen).replace('.', ',')}%${o.kunci ? ' (kunci)' : o.efektif ? '' : ' *'}`)
      .join(' · ');
    baris.push({
      sel: [
        b.no,
        JENIS_LABEL[b.jenis],
        b.kunciTampil,
        desimalId(b.p),
        b.kesukaran,
        desimalId(b.dp),
        b.dayaPembeda,
        desimalId(b.validitasR, 3),
        b.kategoriValiditas,
        b.valid === null ? '—' : b.valid ? 'Valid' : 'Tidak Valid',
        pengecohTxt || '—',
        b.rekomendasi,
      ],
    });
  }

  const catatan =
    (hasil.catatan.length ? hasil.catatan.join(' ') + ' ' : '') +
    'Keterangan: P = tingkat kesukaran (≥0,71 mudah · 0,30–0,70 sedang · <0,30 sukar) · D = daya pembeda (≥0,61 sangat baik · 0,41–0,60 baik · 0,21–0,40 cukup · ≤0,20 rendah · <0 negatif) · r = korelasi butir-total; Valid bila r ≥ r-tabel · tanda * pada pengecoh berarti dipilih < 5% peserta (tidak efektif).';

  exportXlsx({
    judul: 'Analisa Butir Soal',
    subjudul: input.judul,
    meta,
    kolom: [
      { label: 'No', lebar: 5, align: 'center' },
      { label: 'Jenis', lebar: 14 },
      { label: 'Kunci', lebar: 6, align: 'center' },
      { label: 'P', lebar: 6, align: 'center' },
      { label: 'Kesukaran', lebar: 10, align: 'center' },
      { label: 'D', lebar: 6, align: 'center' },
      { label: 'Daya Pembeda', lebar: 12, align: 'center' },
      { label: 'r', lebar: 7, align: 'center' },
      { label: 'Kategori r', lebar: 13 },
      { label: 'Status', lebar: 11, align: 'center' },
      { label: 'Pengecoh (dipilih % siswa)', lebar: 38 },
      { label: 'Rekomendasi', lebar: 40 },
    ],
    baris,
    // v3.16: penjelasan TERTATA per seksi bernomor — susunan SERAGAM
    // dengan ekspor PDF & kartu penjelasan di web
    penjelasan: { judul: 'Penjelasan Hasil Analisa', seksi: buatPenjelasanBagian(hasil) },
    catatan,
    // v4.13: tanpa blok tanda tangan — dokumen berakhir di catatan
    ...(identitas ? { identitas } : {}),
    // v4: nama berkas singkat & padat — "Analisa-<judul>" (slug otomatis
    // di generator; koma/spasi → tanda hubung, maks 64 karakter)
    namaFile: `Analisa-${input.judul}`,
    sheetName: 'Analisa Butir',
  });
}

export function eksporAnalisaPdf(hasil: AnalisaHasil, identitas?: ExportIdentitas): void {
  exportPdf(buatAnalisaPdfDoc(hasil, identitas));
}

/** Susun dokumen PDF analisa butir — LANDSKAP A4, 12 kolom selaras
 *  Excel (v4.1). Dipakai dialog pratinjau (byte yang sama) & ekspor
 *  langsung — teks panjang (pengecoh, rekomendasi) berbalut baris.
 *  (v4.8) identitas sekolah di meta atas dokumen. */
export function buatAnalisaPdfDoc(hasil: AnalisaHasil, identitas?: ExportIdentitas): PdfDoc {
  const { input } = hasil;
  const baris: PdfDoc['baris'] = hasil.butir.map((b) => ({
    sel: [
      b.no,
      JENIS_LABEL[b.jenis],
      b.kunciTampil,
      desimalId(b.p),
      b.kesukaran,
      desimalId(b.dp),
      b.dayaPembeda,
      desimalId(b.validitasR, 3),
      b.kategoriValiditas,
      b.valid === null ? '—' : b.valid ? 'Valid' : 'Tidak',
      pengecohTeks(b),
      b.rekomendasi,
    ],
  }));

  const meta: PdfDoc['meta'] = [
    { label: 'Sumber', nilai: input.judul },
    ...(identitas?.namaSekolah ? [{ label: 'Sekolah', nilai: identitas.namaSekolah }] : []),
    ...(input.kelas ? [{ label: 'Kelas', nilai: input.kelas }] : []),
    { label: 'Siswa', nilai: `${hasil.jumlahSiswa} orang` },
    { label: 'Soal', nilai: `${hasil.jumlahSoal} butir` },
    {
      label: 'Reliabilitas',
      nilai:
        hasil.reliabilitas === null
          ? '—'
          : `${desimalId(hasil.reliabilitas, 3)} (${hasil.reliabilitasMetode}) — ${hasil.reliabilitasKategori}`,
    },
    ...(hasil.rTabel !== null ? [{ label: 'r-tabel', nilai: desimalId(hasil.rTabel, 3) }] : []),
    { label: 'Kelompok 27%', nilai: `${hasil.ukuranKelompok} siswa atas & bawah` },
    { label: 'Guru', nilai: identitas?.namaGuru || '—' },
  ];

  // v4.1: keterangan parameter panjang DIHAPUS — penjelasan 7 seksi
  // bernomor di bawah tabel menjelaskannya jauh lebih rinci; yang
  // tinggal hanya legenda tanda * + catatan analisa sesi ini.
  const adaPengecoh = hasil.butir.some((b) => b.pengecoh.length > 0);
  const catatan =
    (hasil.catatan.length ? hasil.catatan.join(' ') + ' ' : '') +
    (adaPengecoh ? 'Tanda * pada kolom pengecoh = opsi dipilih < 5% peserta (tidak efektif).' : '');

  return {
    judul: 'Analisa Butir Soal',
    subjudul: input.judul,
    // v4.1: LANDSKAP — 12 kolom (termasuk kategori r, pengecoh &
    // rekomendasi) muat utuh selebar A4, isi persis versi Excel
    orientasi: 'lanskap',
    meta,
    kolom: [
      // bobot dihitung agar label header & nilai data (Helvetica 9pt)
      // TIDAK terpotong — lebar ≈ (bobot/132)×758pt
      { label: 'No', lebar: 4, align: 'center' },
      { label: 'Jenis', lebar: 12 },
      { label: 'Kunci', lebar: 7, align: 'center' },
      { label: 'P', lebar: 6, align: 'center' },
      { label: 'Kesukaran', lebar: 10, align: 'center' },
      { label: 'D', lebar: 6, align: 'center' },
      { label: 'Daya Pembeda', lebar: 13, align: 'center' },
      { label: 'r', lebar: 7, align: 'center' },
      { label: 'Kategori r', lebar: 10 },
      // label tetap "Valid" (bukan "Status") agar TIDAK terkena
      // pewarnaan otomatis hijau/merah kolom Status di generator
      { label: 'Valid', lebar: 7, align: 'center' },
      { label: 'Pengecoh (dipilih %)', lebar: 25 },
      { label: 'Rekomendasi', lebar: 25 },
    ],
    baris,
    // v3.16: penjelasan TERTATA per seksi bernomor — susunan SERAGAM
    // dengan ekspor Excel & kartu penjelasan di web
    penjelasan: { judul: 'Penjelasan Hasil Analisa', seksi: buatPenjelasanBagian(hasil) },
    catatan: catatan || undefined,
    // v4.13: tanpa blok tanda tangan — dokumen berakhir di catatan
    ...(identitas ? { identitas } : {}),
    namaFile: `Analisa-${input.judul}`,
  };
}

/** ringkas pengecoh jadi satu teks — dipakai kolom PDF lanskap
 *  (format sama dengan versi Excel: "A: 45,2% (kunci) · …") */
function pengecohTeks(b: AnalisaHasil['butir'][number]): string {
  return (
    b.pengecoh
      .filter((o) => o.label !== 'Tidak dijawab')
      .map((o) => `${o.label}: ${String(o.persen).replace('.', ',')}%${o.kunci ? ' (kunci)' : o.efektif ? '' : ' *'}`)
      .join(' · ') || '—'
  );
}

// ============================================================
// 2) EKSPOR SOAL — pilihan: "Soal + Kunci" / "Hanya Soal"
// ============================================================

function judulJenisLatihan(l: Latihan): string {
  return l.kind === 'ulangan' ? 'Ulangan' : 'Latihan';
}

function soalTeks(q: QuizItem): string {
  let t = teksPolos(q.prompt ?? '');
  if (q.promptHtml) t = teksPolos(q.prompt);
  if (q.image) t += '\n[soal bergambar — lihat versi web]';
  return t;
}

function opsiHuruf(q: QuizItem, i: number): string {
  const o = q.options[i] ?? '';
  const bergambar = q.optionImages && q.optionImages[i] ? ' [opsi bergambar]' : '';
  return `${String.fromCharCode(65 + i)}. ${teksPolos(o)}${bergambar}`;
}

export function eksporSoalXlsx(l: Latihan, pakaiKunci: boolean): void {
  const jumlahOpsiMax = l.items.reduce((a, q) => Math.max(a, q.options.length), 0);
  const kolom: XlsxDoc['kolom'] = [
    { label: 'No', lebar: 5, align: 'center' },
    { label: 'Soal', lebar: 44 },
  ];
  for (let i = 0; i < jumlahOpsiMax; i++) {
    kolom.push({ label: `Opsi ${String.fromCharCode(65 + i)}`, lebar: 26 });
  }
  if (pakaiKunci) kolom.push({ label: 'Kunci', lebar: 7, align: 'center' });

  const baris: XlsxDoc['baris'] = l.items.map((q, idx) => {
    const sel: (string | number)[] = [idx + 1, soalTeks(q)];
    for (let i = 0; i < jumlahOpsiMax; i++) sel.push(i < q.options.length ? opsiHuruf(q, i) : '');
    if (pakaiKunci) sel.push(String.fromCharCode(65 + q.answerIndex));
    return { sel };
  });

  exportXlsx({
    judul: `${judulJenisLatihan(l)} — Lembar Soal${pakaiKunci ? ' & Kunci' : ''}`,
    subjudul: l.title,
    meta: [
      { label: 'Kelas', nilai: `Kelas ${l.kelas}` },
      { label: 'Jenis', nilai: judulJenisLatihan(l) },
      { label: 'Jumlah Soal', nilai: String(l.items.length) },
      ...(l.accessCode ? [{ label: 'Kode Akses', nilai: l.accessCode }] : []),
      { label: 'Dicetak', nilai: tglSekarang() },
    ],
    kolom,
    baris,
    // mode "Hanya Soal": lembar untuk SISWA — tanpa catatan guru
    // (v3.14.1: catatan meta-guru tidak boleh tercetak di lembar siswa)
    catatan: pakaiKunci
      ? 'Kolom "Kunci" memuat huruf jawaban yang benar untuk tiap soal — HANYA untuk guru.'
      : undefined,
    namaFile: pakaiKunci ? `Soal-kunci-${l.title}` : `Soal-${l.title}`,
    sheetName: pakaiKunci ? 'Soal & Kunci' : 'Lembar Soal',
  });
}

export function eksporSoalPdf(l: Latihan, pakaiKunci: boolean): void {
  exportPdf(buatSoalPdfDoc(l, pakaiKunci));
}

/** Susun dokumen PDF lembar soal (v4.1) — dipakai dialog pratinjau
 *  & ekspor langsung; sel soal/pilihan berbalut multi-baris sehingga
 *  lembar hasil cetak utuh tanpa terpotong "…". */
export function buatSoalPdfDoc(l: Latihan, pakaiKunci: boolean): PdfDoc {
  const baris: PdfDoc['baris'] = l.items.map((q, idx) => {
    const sel: (string | number)[] = [
      idx + 1,
      soalTeks(q),
      q.options.map((_, i) => opsiHuruf(q, i)).join('\n'),
    ];
    if (pakaiKunci) sel.push(String.fromCharCode(65 + q.answerIndex));
    return { sel };
  });

  const kolom: PdfDoc['kolom'] = [
    { label: 'No', lebar: 4, align: 'center' },
    { label: 'Soal', lebar: pakaiKunci ? 52 : 56 },
    { label: 'Pilihan Jawaban', lebar: pakaiKunci ? 36 : 40 },
  ];
  if (pakaiKunci) kolom.push({ label: 'Kunci', lebar: 8, align: 'center' });

  return {
    judul: `${judulJenisLatihan(l)} — Lembar Soal`,
    subjudul: l.title,
    meta: [
      { label: 'Kelas', nilai: `Kelas ${l.kelas}` },
      { label: 'Jenis', nilai: judulJenisLatihan(l) },
      { label: 'Jumlah Soal', nilai: String(l.items.length) },
      { label: 'Waktu', nilai: l.timeLimit ? `${l.timeLimit} menit` : 'Tanpa batas waktu' },
      ...(l.accessCode ? [{ label: 'Kode Akses', nilai: l.accessCode }] : []),
    ],
    kolom,
    baris,
    // mode "Hanya Soal": lembar untuk SISWA — tanpa catatan guru
    // (v3.14.1: catatan meta-guru tidak boleh tercetak di lembar siswa)
    catatan: pakaiKunci
      ? 'Kolom Kunci HANYA untuk guru — pisahkan lembar ini saat digandakan untuk siswa.'
      : undefined,
    namaFile: pakaiKunci ? `Soal-kunci-${l.title}` : `Soal-${l.title}`,
  };
}
