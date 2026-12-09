// ============================================================
// DUNIA MATEMATIKA — Template Excel "Analisa Butir Soal"
// Guru mengunduh template, mengisi data ulangan mana pun
// (pilihan ganda / benar-salah / mencocokkan / esai — boleh
// KOMBINASI), lalu mengunggahnya untuk dianalisa.
//
// Struktur berkas (3 sheet):
//   1) "Petunjuk"      — cara isi langkah demi langkah.
//   2) "Kunci"         — kolom: No Soal | Jenis | Kunci |
//                        Skor Maks | Jumlah Opsi | Materi (opsional).
//                        Baris tanpa Jenis dilewati (tidak dipakai).
//   3) "Jawaban Siswa" — kolom: Nama Siswa | Kelas | S1 | S2 | ...
//                        (S# sejajar nomor soal; sel kosong = tidak
//                        dijawab).
// Format jawaban per jenis:
//   PG: huruf A–E (atau angka 1–5) · BS: B/S (benar/salah) ·
//   COCOK: nomor pasangan (1, 2, 3, ...) · ESAI: skor angka.
// Pesan kesalahan ditulis untuk guru: menyebut sheet + baris.
// ============================================================

import { buildXlsxBytesMulti, type XlsxDoc } from '@/lib/export/xlsx';
import type { SoalDef, SoalJenis, SiswaJawaban } from './butir';
import type { Baris, Sheets } from './xlsx-read';

/** jumlah slot soal & baris siswa yang disiapkan template */
export const TEMPLATE_SLOT_SOAL = 30;
export const TEMPLATE_BARIS_SISWA = 40;

// ---------------- generator ----------------

function petunjukDoc(): XlsxDoc {
  const langkah = [
    'Cara memakai template ini — ANALISA BUTIR SOAL (Dunia Matematika):',
    '1. Buka sheet "Kunci". Isi satu baris untuk tiap nomor soal: Jenis, Kunci, Skor Maks, dan Jumlah Opsi (khusus pilihan ganda).',
    '2. Kode Jenis: PG = pilihan ganda (kunci A-E) · BS = benar-salah (kunci B atau S) · COCOK = mencocokkan (kunci = nomor pasangan yang benar, mis. 2) · ESAI = uraian (kunci kosong, isi Skor Maks misal 10).',
    '3. Baris yang Jenis-nya kosong otomatis dilewati — tak perlu menghapus baris tak terpakai.',
    '4. Buka sheet "Jawaban Siswa". Satu baris = satu siswa: tulis Nama (wajib), Kelas (boleh kosong), lalu jawabannya pada kolom S1, S2, dst sejajar nomor soal.',
    '5. Format jawaban siswa: PG = huruf opsi (A/B/C/D/E) · BS = B atau S · COCOK = nomor pasangan pilihannya · ESAI = skor yang diraih siswa. Sel kosong dianggap tidak dijawab.',
    '6. Soal boleh CAMPUR jenis (misalnya 1-5 PG, 6-8 benar-salah, 9-10 esai) — sistem otomatis menyesuaikan rumus tiap butir.',
    '7. Untuk hasil yang bermakna, gunakan minimal 4 siswa; idealnya 10 siswa atau lebih.',
    '8. Simpan berkas (Ctrl+S), lalu unggah di menu Analisa Butir pada panel guru. Analisa mencakup: tingkat kesukaran (P), daya pembeda (D), validitas butir, reliabilitas tes, dan efektivitas pengecoh.',
    '9. Kolom "Materi/Indikator" pada sheet Kunci bersifat opsional — hanya untuk catatan Anda.',
  ];
  return {
    judul: 'Template Analisa Butir Soal',
    kolom: [{ label: 'No', lebar: 4, align: 'center' as const }, { label: 'Petunjuk Pengisian', lebar: 46 }],
    baris: langkah.map((t, i) => ({ sel: [i === 0 ? '' : i, t], bold: i === 0, sub: i === 0 })),
    sheetName: 'Petunjuk',
    namaFile: 'template-analisa',
  };
}

function kunciDoc(): XlsxDoc {
  const kolom = [
    { label: 'No Soal', lebar: 8, align: 'center' as const },
    { label: 'Jenis', lebar: 8, align: 'center' as const },
    { label: 'Kunci', lebar: 8, align: 'center' as const },
    { label: 'Skor Maks', lebar: 9, align: 'center' as const },
    { label: 'Jumlah Opsi', lebar: 10, align: 'center' as const },
    { label: 'Materi / Indikator (opsional)', lebar: 40 },
  ] as XlsxDoc['kolom'];
  const baris: XlsxDoc['baris'] = [];
  for (let i = 1; i <= TEMPLATE_SLOT_SOAL; i++) baris.push({ sel: [i, '', '', '', '', ''] });
  return {
    judul: 'Kunci Jawaban & Info Soal',
    kolom,
    baris,
    sheetName: 'Kunci',
    namaFile: 'template-analisa',
  };
}

function siswaDoc(jumlahSoal: number): XlsxDoc {
  const kolom = [
    { label: 'Nama Siswa', lebar: 24 },
    { label: 'Kelas', lebar: 10, align: 'center' as const },
    ...Array.from({ length: jumlahSoal }, (_, i) => ({
      label: `S${i + 1}`,
      lebar: 7,
      align: 'center' as const,
    })),
  ];
  const baris: XlsxDoc['baris'] = [];
  for (let i = 0; i < TEMPLATE_BARIS_SISWA; i++) {
    baris.push({ sel: ['', '', ...Array.from({ length: jumlahSoal }, () => '')] });
  }
  return {
    judul: 'Jawaban Siswa',
    kolom,
    baris,
    sheetName: 'Jawaban Siswa',
    namaFile: 'template-analisa',
  };
}

/** Bangun byte .xlsx template (3 sheet) — murni, bisa diuji skrip. */
export function buatTemplateBytes(): Uint8Array {
  return buildXlsxBytesMulti([petunjukDoc(), kunciDoc(), siswaDoc(TEMPLATE_SLOT_SOAL)]);
}

// ---------------- parser ----------------

export interface TemplateTerurai {
  soal: SoalDef[];
  siswa: SiswaJawaban[];
}

const ALIAS_JENIS: Record<string, SoalJenis> = {
  PG: 'pg',
  'PILIHAN GANDA': 'pg',
  'PILIHANGANDA': 'pg',
  BS: 'bs',
  'BENAR SALAH': 'bs',
  'BENAR-SALAH': 'bs',
  BENARSALAH: 'bs',
  COCOK: 'cocok',
  MENCOCOKKAN: 'cocok',
  'MENCOCOK': 'cocok',
  ESAI: 'esai',
  URAIAN: 'esai',
  ESSAY: 'esai',
};

function teksSel(v: string | number | null): string {
  return v === null || v === undefined ? '' : String(v).trim();
}

/** cari sheet berdasarkan nama samar (mengandung kata kunci) */
function cariSheet(sheets: Sheets, kata: string): [string, Baris[]] | null {
  for (const [nama, baris] of sheets) {
    if (nama.toLowerCase().includes(kata)) return [nama, baris];
  }
  return null;
}

/** terima huruf opsi 'A'-'E' atau angka 1-9 → 'A'..; selain itu null */
function validasiOpsi(v: string): string | null {
  const s = v.trim().toUpperCase();
  if (/^[A-E]$/.test(s)) return s;
  const n = Number(s);
  if (Number.isInteger(n) && n >= 1 && n <= 8) return String.fromCharCode(64 + n);
  return null;
}

/**
 * Parse sheet template → soal + siswa.
 * Melempar Error dengan pesan ramah (menyebut sheet & baris Excel).
 */
export function parseTemplate(sheets: Sheets): TemplateTerurai {
  // ---------- sheet Kunci ----------
  const kunci = cariSheet(sheets, 'kunci');
  if (!kunci) throw new Error('Sheet "Kunci" tidak ditemukan. Pastikan Anda memakai template yang diunduh dari menu Analisa Butir.');
  const [namaKunci, barisKunci] = kunci;

  // temukan baris header ("Jenis")
  let hKunci = barisKunci.findIndex((r) => r.some((c) => teksSel(c).toUpperCase() === 'JENIS'));
  if (hKunci < 0) hKunci = 0; // header tidak wajib — mulai dari baris pertama
  const soal: SoalDef[] = [];
  for (let i = hKunci + 1; i < barisKunci.length; i++) {
    const r = barisKunci[i];
    const excelBaris = i + 1;
    const jenisRaw = teksSel(r[1]).toUpperCase().replace(/\s+/g, ' ');
    const kunciRaw = teksSel(r[2]).toUpperCase();
    const skorRaw = teksSel(r[3]);
    const opsiRaw = teksSel(r[4]);
    if (!jenisRaw && !kunciRaw && !skorRaw) continue; // baris tak terpakai
    const jenis = ALIAS_JENIS[jenisRaw] ?? ALIAS_JENIS[jenisRaw.replace(/\s|-/g, '')] ?? null;
    if (!jenis) {
      throw new Error(`Sheet "Kunci" baris ${excelBaris}: Jenis "${teksSel(r[1])}" tidak dikenali. Gunakan PG, BS, COCOK, atau ESAI.`);
    }
    const skorMaks = skorRaw === '' ? 1 : Number(skorRaw.replace(',', '.'));
    if (!Number.isFinite(skorMaks) || skorMaks <= 0) {
      throw new Error(`Sheet "Kunci" baris ${excelBaris}: Skor Maks harus berupa angka lebih dari 0.`);
    }
    let kunci: string | null = null;
    let jumlahOpsi: number | undefined;
    if (jenis === 'pg') {
      kunci = validasiOpsi(kunciRaw);
      if (!kunci) throw new Error(`Sheet "Kunci" baris ${excelBaris}: Kunci pilihan ganda harus huruf A-E (misalnya C).`);
      jumlahOpsi = opsiRaw === '' ? 4 : Number(opsiRaw);
      if (!Number.isInteger(jumlahOpsi) || jumlahOpsi < 2 || jumlahOpsi > 8) {
        throw new Error(`Sheet "Kunci" baris ${excelBaris}: Jumlah Opsi harus angka 2-8.`);
      }
    } else if (jenis === 'bs') {
      const k = kunciRaw.toUpperCase();
      if (['B', 'BENAR', 'T', 'TRUE'].includes(k)) kunci = 'B';
      else if (['S', 'SALAH', 'F', 'FALSE'].includes(k)) kunci = 'S';
      else throw new Error(`Sheet "Kunci" baris ${excelBaris}: Kunci benar-salah harus B (benar) atau S (salah).`);
    } else if (jenis === 'cocok') {
      const k = Number(kunciRaw);
      if (!Number.isInteger(k) || k < 1) {
        throw new Error(`Sheet "Kunci" baris ${excelBaris}: Kunci mencocokkan harus nomor pasangan yang benar (angka 1, 2, 3, ...).`);
      }
      kunci = String(k);
    } else if (jenis === 'esai') {
      kunci = kunciRaw === '' ? null : kunciRaw; // kunci esai opsional (catatan)
    }
    soal.push({ no: soal.length + 1, jenis, kunci, jumlahOpsi, skorMaks: Math.min(1000, skorMaks), teks: teksSel(r[5]) || undefined });
  }
  if (!soal.length) {
    throw new Error(`Sheet "${namaKunci}" masih kosong — isi minimal satu baris soal (kolom Jenis wajib diisi).`);
  }

  // ---------- sheet Jawaban Siswa ----------
  const jawab = cariSheet(sheets, 'jawaban');
  if (!jawab) throw new Error('Sheet "Jawaban Siswa" tidak ditemukan di berkas template.');
  const [, barisSiswa] = jawab;

  // indeks kolom S1, S2, ... dari header
  let hSiswa = barisSiswa.findIndex((r) => r.some((c) => /^s1$/i.test(teksSel(c))));
  if (hSiswa < 0) {
    throw new Error('Header kolom S1, S2, ... tidak ditemukan di sheet "Jawaban Siswa". Jangan mengubah baris header template.');
  }
  const headerSiswa = barisSiswa[hSiswa];
  const kolomSoal: number[] = []; // indeks kolom untuk tiap soal
  {
    const headerMap = new Map<number, number>(); // nomor soal → indeks kolom
    headerSiswa.forEach((c, idx) => {
      const m = teksSel(c).toUpperCase().match(/^S(\d+)$/);
      if (m) headerMap.set(Number(m[1]), idx);
    });
    for (let s = 1; s <= soal.length; s++) {
      const kol = headerMap.get(s);
      if (kol === undefined) {
        throw new Error(`Kolom S${s} tidak ditemukan di sheet "Jawaban Siswa" — jumlah kolom jawaban harus mengikuti jumlah soal di sheet Kunci (${soal.length}).`);
      }
      kolomSoal.push(kol);
    }
  }

  const siswa: SiswaJawaban[] = [];
  for (let i = hSiswa + 1; i < barisSiswa.length; i++) {
    const r = barisSiswa[i];
    const nama = teksSel(r[0]);
    const kelas = teksSel(r[1]);
    const kosongSemua = r.every((c) => teksSel(c) === '') || (nama === '' && kelas === '' && kolomSoal.every((k) => teksSel(r[k]) === ''));
    if (kosongSemua) continue; // baris tak terpakai
    if (nama === '') {
      throw new Error(`Sheet "Jawaban Siswa" baris ${i + 1}: Nama Siswa wajib diisi (atau kosongkan seluruh baris bila tidak dipakai).`);
    }
    const jawaban: (string | number | null)[] = kolomSoal.map((kol, sIdx) => {
      const def = soal[sIdx];
      const raw = r[kol];
      const txt = teksSel(raw);
      if (txt === '') return null;
      if (def.jenis === 'esai') {
        const v = typeof raw === 'number' ? raw : Number(txt.replace(',', '.'));
        if (!Number.isFinite(v) || v < 0) {
          throw new Error(`Sheet "Jawaban Siswa" baris ${i + 1} kolom S${sIdx + 1}: jawaban esai harus berupa angka skor (0 sampai ${def.skorMaks}).`);
        }
        return Math.min(def.skorMaks, v);
      }
      if (def.jenis === 'pg') {
        const o = validasiOpsi(txt);
        if (!o) {
          throw new Error(`Sheet "Jawaban Siswa" baris ${i + 1} kolom S${sIdx + 1}: jawaban pilihan ganda harus huruf A-${String.fromCharCode(64 + (def.jumlahOpsi ?? 4))} (dapat juga angka).`);
        }
        return o;
      }
      if (def.jenis === 'bs') {
        const s2 = txt.toUpperCase();
        if (['B', 'BENAR', 'T', 'TRUE'].includes(s2)) return 'B';
        if (['S', 'SALAH', 'F', 'FALSE'].includes(s2)) return 'S';
        throw new Error(`Sheet "Jawaban Siswa" baris ${i + 1} kolom S${sIdx + 1}: jawaban benar-salah harus B atau S.`);
      }
      // cocok: nomor pasangan
      const num = Number(txt);
      if (!Number.isFinite(num)) {
        throw new Error(`Sheet "Jawaban Siswa" baris ${i + 1} kolom S${sIdx + 1}: jawaban mencocokkan harus nomor pasangan (angka).`);
      }
      return num;
    });
    siswa.push({ nama, kelas: kelas || undefined, jawaban });
  }
  if (!siswa.length) {
    throw new Error('Belum ada baris siswa yang terisi di sheet "Jawaban Siswa".');
  }
  return { soal, siswa };
}

/**
 * Parse format CSV (cadangan bila peramban tidak bisa baca .xlsx):
 * baris 1: Nama Siswa, Kelas, S1, S2, ...
 * baris 2: JENIS untuk tiap soal
 * baris 3: KUNCI untuk tiap soal
 * baris 4: SKOR MAKS tiap soal
 * baris 5+: jawaban siswa
 */
export function parseCsvTemplate(baris: Baris[]): TemplateTerurai {
  if (baris.length < 4) throw new Error('Berkas CSV belum lengkap — butuh baris header, JENIS, KUNCI, SKOR MAKS, lalu data siswa.');
  const header = baris[0].map(teksSel);
  const kolomSoal: number[] = [];
  header.forEach((h, idx) => {
    if (/^S\d+$/i.test(h)) kolomSoal.push(idx);
  });
  if (!kolomSoal.length) throw new Error('Header kolom S1, S2, ... tidak ditemukan di baris pertama CSV.');
  const barisJenis = baris[1];
  const barisKunci = baris[2];
  const barisSkor = baris[3];

  const soal: SoalDef[] = kolomSoal.map((kol, i) => {
    const jenisRaw = teksSel(barisJenis[kol]).toUpperCase();
    const jenis = ALIAS_JENIS[jenisRaw] ?? ALIAS_JENIS[jenisRaw.replace(/\s|-/g, '')] ?? null;
    if (!jenis) throw new Error(`Baris JENIS kolom S${i + 1}: gunakan PG, BS, COCOK, atau ESAI.`);
    const skor = Number(teksSel(barisSkor[kol]).replace(',', '.')) || 1;
    let kunci: string | null = null;
    let jumlahOpsi: number | undefined;
    if (jenis === 'pg') {
      kunci = validasiOpsi(teksSel(barisKunci[kol]));
      if (!kunci) throw new Error(`Baris KUNCI kolom S${i + 1}: kunci pilihan ganda harus huruf A-E.`);
      jumlahOpsi = 4;
    } else if (jenis === 'bs') {
      const k = teksSel(barisKunci[kol]).toUpperCase();
      if (['B', 'BENAR', 'T', 'TRUE'].includes(k)) kunci = 'B';
      else if (['S', 'SALAH', 'F', 'FALSE'].includes(k)) kunci = 'S';
      else throw new Error(`Baris KUNCI kolom S${i + 1}: kunci benar-salah harus B atau S.`);
    } else if (jenis === 'cocok') {
      const k = Number(teksSel(barisKunci[kol]));
      if (!Number.isInteger(k) || k < 1) throw new Error(`Baris KUNCI kolom S${i + 1}: kunci mencocokkan harus angka nomor pasangan.`);
      kunci = String(k);
    }
    return { no: i + 1, jenis, kunci, jumlahOpsi, skorMaks: skor > 0 ? skor : 1 };
  });

  const siswa: SiswaJawaban[] = [];
  for (let i = 4; i < baris.length; i++) {
    const r = baris[i];
    const nama = teksSel(r[0]);
    const kelas = teksSel(r[1]);
    const semuaKosong = r.every((c) => teksSel(c) === '');
    if (semuaKosong) continue;
    if (!nama) throw new Error(`Baris ${i + 1} CSV: nama siswa wajib diisi.`);
    siswa.push({
      nama,
      kelas: kelas || undefined,
      jawaban: kolomSoal.map((kol, s) => {
        const def = soal[s];
        const raw = r[kol];
        const txt = teksSel(raw);
        if (txt === '') return null;
        if (def.jenis === 'esai') {
          const v = typeof raw === 'number' ? raw : Number(txt.replace(',', '.'));
          // v3.15.0: sama tegas dengan pembaca XLSX — salah ketik ("delapan")
          // dulu diam-diam jadi skor 0 tanpa pesan; kini guru diberi tahu.
          if (!Number.isFinite(v)) {
            throw new Error(`Baris ${i + 1} CSV: skor esai soal ${s + 1} harus berupa angka (0–${def.skorMaks}), bukan "${txt}".`);
          }
          return Math.min(def.skorMaks, Math.max(0, v));
        }
        if (def.jenis === 'pg') return validasiOpsi(txt);
        if (def.jenis === 'bs') {
          const s2 = txt.toUpperCase();
          return ['B', 'BENAR', 'T', 'TRUE'].includes(s2) ? 'B' : ['S', 'SALAH', 'F', 'FALSE'].includes(s2) ? 'S' : null;
        }
        const num = Number(txt);
        return Number.isFinite(num) ? num : null;
      }),
    });
  }
  if (!siswa.length) throw new Error('Belum ada baris siswa yang terisi di CSV.');
  return { soal, siswa };
}
