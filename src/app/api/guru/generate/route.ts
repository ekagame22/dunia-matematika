// /api/guru/generate — draf materi / latihan dibuat oleh AI.
// POST  : memulai pekerjaan di latar belakang → balas { jobId } SEGERA
//         (pipeline 2 tahap: generate → verifikasi hitungan oleh AI pemeriksa).
// GET   : polling status pekerjaan ?jobId=… → { status: running|done|error, … }
// Draf BELUM disimpan — guru meninjau, mengedit, lalu menyimpan lewat
// /api/guru/materi atau /api/guru/latihan.
// Body juga menerima permintaan SELEKTIF (kind 'submateri' / 'contoh')
// lewat generateExtraSchema: satu sub-materi baru atau contoh soal
// tambahan untuk satu sub-materi — dipakai saat guru mengedit materi.

import { requireGuru, unauthorized } from '@/lib/server/guru-firebase';
// v4: skema zod dipisah ke content/schema
import { firstZodError, generateExtraSchema, generateRequestSchema } from '@/lib/content/schema';
import { getJob, startGenerateJob } from '@/lib/server/generate-jobs';

// v7.1.0 — PEMBATASAN LAJU per IP (anti banjir pekerjaan AI):
// maksimal 12 permintaan generate / 10 menit. Pekerjaan AI berat
// (30–90 detik per job) — tanpa batas ini satu klien nakal bisa
// menghabiskan kuota layanan AI untuk seluruh sekolah.
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 12;
const rateHits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const arr = (rateHits.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  // jaga memori: bila peta membengkak, buang catatan IP lama
  if (rateHits.size > 500) {
    for (const [k, v] of rateHits) {
      if (v.every((t) => now - t >= RATE_WINDOW_MS)) rateHits.delete(k);
    }
  }
  if (arr.length >= RATE_MAX) {
    rateHits.set(ip, arr);
    return true;
  }
  arr.push(now);
  rateHits.set(ip, arr);
  return false;
}

export async function POST(req: Request) {
  try {
    // v7.1.0 — batasi ukuran body (skema generate kecil; >32 KB pasti janggal)
    const lenHeader = req.headers.get('content-length');
    if (lenHeader && Number(lenHeader) > 32_768) {
      return Response.json({ ok: false, error: 'Permintaan terlalu besar.' }, { status: 413 });
    }
    // v7.1.0 — batasi laju per IP (di belakang proksi, IP klien ada di x-forwarded-for)
    const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'local';
    if (rateLimited(ip)) {
      return Response.json(
        { ok: false, error: 'Terlalu banyak permintaan — tunggu beberapa menit lalu coba lagi.' },
        { status: 429 },
      );
    }
    const guru = await requireGuru(req);
    if (!guru) return unauthorized();

    const raw = (await req.json()) as Record<string, unknown>;
    const kind = typeof raw.kind === 'string' ? raw.kind : '';

    // permintaan generate selektif (submateri / contoh)
    if (kind === 'submateri' || kind === 'contoh') {
      const parsed = generateExtraSchema.safeParse(raw);
      if (!parsed.success) {
        return Response.json({ ok: false, error: firstZodError(parsed.error) }, { status: 400 });
      }
      const d = parsed.data;
      const jobId = startGenerateJob({
        kind: d.kind,
        kelas: d.kelas,
        topic: d.topic,
        notes: d.notes,
        count: d.count,
        sectionJudul: d.sectionJudul,
        sectionPenjelasan: d.sectionPenjelasan,
        existingTitles: d.existingTitles,
        existingSoal: d.existingSoal,
      });
      return Response.json({ ok: true, jobId });
    }

    // permintaan generate penuh (materi / latihan / ulangan)
    const parsed = generateRequestSchema.safeParse(raw);
    if (!parsed.success) {
      return Response.json({ ok: false, error: firstZodError(parsed.error) }, { status: 400 });
    }
    const { kelas, topic, notes, count, target, difficulty, materiHint } = parsed.data;
    const jobId = startGenerateJob({
      kind: parsed.data.kind,
      kelas,
      topic,
      notes,
      count,
      target,
      difficulty,
      materiHint,
    });
    return Response.json({ ok: true, jobId });
  } catch {
    return Response.json({ ok: false, error: 'Layanan AI sedang tidak merespons — coba beberapa saat lagi.' }, { status: 502 });
  }
}

export async function GET(req: Request) {
  try {
    const guru = await requireGuru(req);
    if (!guru) return unauthorized();

    const jobId = new URL(req.url).searchParams.get('jobId') ?? '';
    if (!jobId) return Response.json({ ok: false, error: 'jobId wajib' }, { status: 400 });
    const job = getJob(jobId);
    if (!job) {
      return Response.json({ ok: false, error: 'Pekerjaan tidak ditemukan atau sudah kadaluarsa — mulai generate ulang.' }, { status: 404 });
    }
    if (job.status === 'running') {
      // sertakan kemajuan (0–100) + tahap — untuk progress bar di panel guru
      return Response.json({ ok: true, status: 'running', progress: job.progress, stage: job.stage });
    }
    if (job.status === 'error') {
      return Response.json({ ok: true, status: 'error', error: job.error });
    }
    return Response.json({ ok: true, status: 'done', ...job.result });
  } catch {
    return Response.json({ ok: false, error: 'Gangguan server' }, { status: 500 });
  }
}
