// ============================================================
// DUNIA MATEMATIKA — Pekerjaan generate AI (server-only)
// POST /api/guru/generate hanya MEMULAI pekerjaan dan langsung
// balas jobId; pipeline AI (generate → verifikasi → sanitasi)
// berjalan di latar belakang. Klien melakukan polling ke
// GET /api/guru/generate?jobId=… setiap beberapa detik.
// Alasan: pipeline memakan waktu 30–90 detik — sambungan panjang
// bisa diputus gateway, sedangkan polling selalu singkat.
//
// JENIS PEKERJAAN:
// - 'materi'   : draf materi lengkap (5-7 sub-materi)
// - 'latihan' / 'ulangan' : kumpulan soal pilihan ganda
// - 'submateri': SATU sub-materi baru (generate selektif — guru
//                mengedit materi dan hanya ingin menambah bagian)
// - 'contoh'   : contoh soal tambahan untuk SATU sub-materi
//                (generate selektif — tanpa menulis ulang materi)
// ============================================================

import { randomUUID } from 'node:crypto';
// v4: skema zod dipisah ke content/schema
import {
  customMateriSchema,
  latihanSchema,
  firstZodError,
} from '@/lib/content/schema';
import {
  callZai,
  extractJson,
  materiMessages,
  materiVerifyMessages,
  quizMessages,
  quizTopupMessages,
  quizVerifyMessages,
  submateriMessages,
  contohMessages,
  contohVerifyMessages,
  sanitizeMateri,
  sanitizeQuiz,
  sanitizeSection,
  sanitizeContoh,
  shuffleQuizOptions,
  dedupeQuizItems,
  type QuizDifficulty,
} from './ai';

export type GenerateKind = 'materi' | 'latihan' | 'ulangan' | 'submateri' | 'contoh';

export interface GenerateJobRequest {
  kind: GenerateKind;
  kelas: 7 | 8 | 9;
  topic: string;
  notes?: string;
  count?: number;
  target?: string;
  /** v4.18 — tingkat kesulitan paket soal (latihan/ulangan) */
  difficulty?: QuizDifficulty;
  /** v7.1.0 — ringkasan materi acuan (judul + sub-materi + rumus) */
  materiHint?: string;
  /** generate selektif: judul sub-materi tujuan (kind='contoh') */
  sectionJudul?: string;
  /** generate selektif: penjelasan sub-materi tujuan (kind='contoh') */
  sectionPenjelasan?: string;
  /** generate selektif: judul sub-materi yang sudah ada (kind='submateri') */
  existingTitles?: string[];
  /** generate selektif: soal contoh yang sudah ada (kind='contoh') */
  existingSoal?: string[];
}

export interface GenerateJob {
  id: string;
  status: 'running' | 'done' | 'error';
  createdAt: number;
  /** kemajuan 0–100 (diperbarui tiap tahap pipeline) — untuk progress bar guru */
  progress: number;
  /** deskripsi tahap saat ini — ditampilkan bersama progress bar */
  stage: string;
  /** hasil saat status 'done' */
  result?: Record<string, unknown>;
  error?: string;
}

const jobs = new Map<string, GenerateJob>();
const JOB_TTL_MS = 30 * 60 * 1000; // simpan riwayat pekerjaan 30 menit

function setStage(id: string, progress: number, stage: string) {
  const job = jobs.get(id);
  if (job && job.status === 'running') {
    job.progress = Math.max(job.progress, Math.min(100, progress));
    job.stage = stage;
  }
}

function setDone(id: string, result: Record<string, unknown>) {
  const job = jobs.get(id);
  if (job) {
    job.status = 'done';
    job.progress = 100;
    job.stage = 'Selesai';
    job.result = result;
  }
}

function setError(id: string, error: string) {
  const job = jobs.get(id);
  if (job) {
    job.status = 'error';
    job.error = error;
  }
}

/** Ambil status pekerjaan (sekaligus bersihkan pekerjaan basi sesekali) */
export function getJob(id: string): GenerateJob | null {
  if (jobs.size > 20) {
    const cutoff = Date.now() - JOB_TTL_MS;
    for (const [key, job] of jobs) {
      if (job.createdAt < cutoff && job.status !== 'running') jobs.delete(key);
    }
  }
  return jobs.get(id) ?? null;
}

/** Jalankan satu tahap call AI + ekstraksi. Percobaan ulang cerdas (maks 3):
 *  format JSON rusak → ulangi; kegagalan jaringan pertama → ulangi sekali (transien);
 *  dua kegagalan beruntun → berhenti. `thinking:false` untuk draf cepat, verifikasi teliti. */
async function callAndExtract(
  messages: Parameters<typeof callZai>[0],
  opts?: { thinking?: boolean },
): Promise<{ ok: true; json: unknown } | { ok: false; error: string }> {
  let networkError = 0;
  for (let attempt = 0; attempt < 3; attempt++) {
    let raw: string;
    try {
      raw = await callZai(messages, opts);
    } catch {
      // kegagalan jaringan PERTAMA → transien, coba sekali lagi;
      // dua kegagalan beruntun → berhenti (bukan gangguan sesaat)
      networkError++;
      if (networkError >= 2) {
        return { ok: false, error: 'Layanan AI terlalu lama merespons — coba lagi atau perpendek topiknya.' };
      }
      continue;
    }
    const json = extractJson(raw);
    if (json !== null) return { ok: true, json };
    // format rusak → coba sekali lagi dengan permintaan yang sama
  }
  return { ok: false, error: 'AI mengembalikan format yang tidak terbaca. Coba lagi atau perjelas topiknya.' };
}

/** Catatan sebaran soal untuk AI — dipakai latihan & ulangan */
const SEBARAN_NOTE =
  'SEBARAN SOAL: campuran seimbang — sebagian soal dasar satu langkah, sebagian penerapan 2 langkah dengan soal cerita sederhana, dan beberapa soal menantang multi-langkah.';

/** Pipeline lengkap satu pekerjaan (berjalan di latar belakang) */
async function runJob(id: string, req: GenerateJobRequest): Promise<void> {
  try {
    const { kind, kelas, topic, notes, count } = req;

    // ---------- generate SELEKTIF: satu sub-materi baru ----------
    if (kind === 'submateri') {
      setStage(id, 15, 'Menyusun satu sub-materi baru…');
      const gen = await callAndExtract(
        submateriMessages(kelas, topic, req.existingTitles ?? [], notes),
        { thinking: false }, // draf cepat — verifikasi tetap teliti
      );
      if (!gen.ok) {
        setError(id, gen.error);
        return;
      }
      let section = sanitizeSection(gen.json);
      setStage(id, 60, 'Memeriksa ulang perhitungan contoh soal…');
      // verifikasi: perbaiki hitungan contoh (jaga struktur & judul)
      if (section) {
        const verify = await callAndExtract(
          materiVerifyMessages({ title: topic, sections: [section] }),
        );
        if (verify.ok) {
          const vjson = verify.json as Record<string, unknown>;
          const secRaw = Array.isArray(vjson.sections) ? vjson.sections[0] : vjson;
          const verified = sanitizeSection(secRaw);
          if (verified) section = verified;
        }
      }
      setStage(id, 88, 'Memvalidasi skema…');
      if (!section) {
        setError(id, 'AI mengembalikan format yang tidak terbaca. Coba lagi atau perjelas arahnya.');
        return;
      }
      setDone(id, { section });
      return;
    }

    // ---------- generate SELEKTIF: contoh soal tambahan ----------
    if (kind === 'contoh') {
      const judul = req.sectionJudul ?? topic;
      setStage(id, 15, 'Menyusun contoh soal baru…');
      const gen = await callAndExtract(
        contohMessages(
          kelas,
          topic,
          judul,
          req.sectionPenjelasan,
          req.existingSoal ?? [],
          count ?? 2,
          notes,
        ),
        { thinking: false }, // draf cepat — verifikasi tetap teliti
      );
      if (!gen.ok) {
        setError(id, gen.error);
        return;
      }
      let contoh = sanitizeContoh(gen.json);
      setStage(id, 60, 'Memeriksa ulang jawaban tiap contoh…');
      // verifikasi: hitung ulang jawaban tiap contoh
      if (contoh.length > 0) {
        const verify = await callAndExtract(contohVerifyMessages(contoh));
        if (verify.ok) {
          const verified = sanitizeContoh(verify.json);
          if (verified.length > 0) contoh = verified;
        }
      }
      setStage(id, 88, 'Memvalidasi skema…');
      if (contoh.length === 0) {
        setError(id, 'AI tidak menghasilkan contoh soal yang layak. Coba lagi atau perjelas arahnya.');
        return;
      }
      setDone(id, { contoh });
      return;
    }

    // ---------- generate PENUH ----------
    const wantMateri = kind === 'materi';
    // ulangan = latihan dengan penekanan evaluasi (instruksi AI berbeda)
    const isUlangan = kind === 'ulangan';
    // tingkat kesulitan latihan/ulangan → instruksi tambahan untuk AI
    const diffNote =
      kind === 'latihan' || isUlangan
        ? [isUlangan ? 'INI SOAL ULANGAN (evaluasi akhir materi): variasikan tipe soal dan tingkatkan ketuntasan materi.' : '', SEBARAN_NOTE, notes ? `Permintaan khusus dari guru: ${notes}` : '']
            .filter(Boolean)
            .join(' ')
        : notes;

    setStage(id, 12, 'Membaca kurikulum & menyusun kerangka…');

    // ---------- tahap 1: susun draf (cepat — reasoning dimatikan;
    //     kebenaran hitungan dijaga tahap verifikasi berikutnya) ----------
    const gen = await callAndExtract(
      wantMateri
        ? materiMessages(kelas, topic, notes)
        : quizMessages(kelas, topic, count ?? 8, diffNote, req.difficulty, req.materiHint),
      { thinking: false },
    );
    if (!gen.ok) {
      setError(id, gen.error);
      return;
    }

    let materiDraft = wantMateri ? sanitizeMateri(gen.json) : null;
    let quizDraft = wantMateri ? null : sanitizeQuiz(gen.json);
    if (!materiDraft && !quizDraft) {
      setError(id, 'AI mengembalikan format yang tidak terbaca. Coba lagi atau perjelas topiknya.');
      return;
    }

    // v4.18 — buang soal kembar sebelum melanjutkan (paket selalu unik)
    if (quizDraft) dedupeQuizItems(quizDraft);

    // v4.18 — AUTO-TAMBAHAN: bila soal kurang dari jumlah yang diminta
    // (AI kadang memotong / dedupe membuang kembar), minta SEKALI panggilan
    // tambahan khusus untuk melengkapi — soal lama dikirim agar tak kembar.
    if (quizDraft && (count ?? 8) > quizDraft.items.length && quizDraft.items.length > 0) {
      const kurang = (count ?? 8) - quizDraft.items.length;
      setStage(id, 40, `Menambah ${kurang} soal agar paket lengkap…`);
      const topup = await callAndExtract(
        quizTopupMessages(kelas, topic, kurang, quizDraft.items.map((it) => it.prompt), req.difficulty, req.materiHint),
        { thinking: false },
      );
      if (topup.ok) {
        const extra = sanitizeQuiz(topup.json);
        if (extra) {
          quizDraft.items.push(...extra.items);
          dedupeQuizItems(quizDraft);
        }
      }
      // gagal tambahan → lanjut dengan soal yang ada (bukan galat fatal)
    }

    setStage(id, 55, 'Draf tersusun — memeriksa ulang semua perhitungan…');

    // ---------- tahap 2: verifikasi hitungan (AI pemeriksa, reasoning aktif) ----------
    const verifyMessages = materiDraft
      ? materiVerifyMessages(materiDraft)
      : quizDraft
        ? quizVerifyMessages(quizDraft)
        : null;
    if (verifyMessages) {
      const verify = await callAndExtract(verifyMessages);
      if (verify.ok) {
        if (materiDraft) {
          const verified = sanitizeMateri(verify.json);
          if (verified && verified.sections.length > 0) materiDraft = verified;
        } else if (quizDraft) {
          const verified = sanitizeQuiz(verify.json);
          if (verified && verified.items.length > 0) quizDraft = verified;
        }
      }
      // verifikasi gagal → lanjut dengan draf tahap 1
    }

    setStage(id, 85, 'Merapikan format & memvalidasi skema…');

    // ---------- tahap 3: sanitasi akhir + validasi skema ----------
    if (materiDraft) {
      const check = customMateriSchema.safeParse({ kelas, published: true, ...materiDraft });
      if (check.success) {
        setDone(id, { materi: check.data });
        return;
      }
      setError(id, `Draf tidak lolos validasi: ${firstZodError(check.error)}. Coba generate ulang.`);
      return;
    }

    if (quizDraft) {
      shuffleQuizOptions(quizDraft); // posisi jawaban benar tersebar merata
      // target OPSIONAL — tanpa materi tujuan, latihan jadi mandiri (umum)
      const target = req.target?.trim() || 'umum';
      const check = latihanSchema.safeParse({
        kelas,
        published: true,
        target,
        kind: isUlangan ? 'ulangan' : 'latihan',
        ...quizDraft,
      });
      if (check.success) {
        setDone(id, { latihan: check.data });
        return;
      }
      setError(id, `Draf tidak lolos validasi: ${firstZodError(check.error)}. Coba generate ulang.`);
      return;
    }

    setError(id, 'Gagal menyusun draf. Coba lagi.');
  } catch {
    setError(id, 'Layanan AI sedang tidak merespons — coba beberapa saat lagi.');
  }
}

/** Mulai pekerjaan baru — langsung kembali, pipeline berjalan di latar belakang */
export function startGenerateJob(req: GenerateJobRequest): string {
  const id = randomUUID();
  const job: GenerateJob = {
    id,
    status: 'running',
    createdAt: Date.now(),
    progress: 6,
    stage: 'Memulai — membaca kurikulum…',
  };
  jobs.set(id, job);
  void runJob(id, req);
  return id;
}
