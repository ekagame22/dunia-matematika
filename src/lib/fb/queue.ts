// ============================================================
// DUNIA MATEMATIKA — Antrian tulis lokal (offline / rules belum aktif)
// Hasil latihan siswa yang gagal dikirim ke Firestore disimpan
// sementara di localStorage — TIDAK ADA data yang hilang.
// Antrian dikirim ulang otomatis begitu cloud tersambung
// (flushPendingWrites di fb/data.ts).
// v3.2: antrian kunjungan (visit) DIHAPUS — entri lama di browser
// dibersihkan otomatis lewat purgeLegacyVisits().
// ============================================================

const QUEUE_KEY = 'materi-mtk-pending-writes-v1';
const QUEUE_MAX = 200;

export interface AttemptQueuePayload {
  latihanId: string;
  studentName: string;
  studentKelas: string;
  deviceId: string | null;
  score: number;
  correct: number;
  total: number;
  durationMin: number | null;
  answers: unknown;
  finishedAt: string;
}

export type PendingWrite = { kind: 'attempt'; payload: AttemptQueuePayload; queuedAt: string };

function load(): PendingWrite[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PendingWrite[];
    if (!Array.isArray(parsed)) return [];
    const attempts = parsed.filter((p) => p && p.kind === 'attempt');
    // (v3.2) entri kunjungan lama dibuang — bila ada, tulis ulang
    // penyimpanan supaya antrian bersih dari jejak pelacakan
    if (attempts.length !== parsed.length) save(attempts);
    return attempts;
  } catch {
    return [];
  }
}

function save(items: PendingWrite[]): void {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(items.slice(-QUEUE_MAX)));
  } catch {
    // penyimpanan penuh — antrian hanya bertahan di sesi ini
  }
}

/** Tambah satu tulisan ke antrian (dipanggil saat cloud menolak) */
export function enqueue(entry: PendingWrite): void {
  const items = load();
  items.push(entry);
  save(items);
}

/** Ambil seluruh antrian */
export function readQueue(): PendingWrite[] {
  return load();
}

/** (v3.2) Buang entri kunjungan lama dari penyimpanan browser —
 *  dipanggil saat sinkron cloud; antrian hanya berisi hasil latihan. */
export function purgeLegacyVisits(): void {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as { kind?: string }[];
    if (!Array.isArray(parsed) || !parsed.some((p) => p && p.kind === 'visit')) return;
    save(parsed.filter((p) => p && p.kind === 'attempt') as PendingWrite[]);
  } catch {
    // penyimpanan rusak/tak terbaca — biarkan apa adanya
  }
}

/** Berapa attempt tertunda untuk satu latihan (batas pengerjaan saat offline) */
export function queuedAttemptCount(
  latihanId: string,
  studentName: string,
  studentKelas: string,
  deviceId: string | null,
  normalizeName: (n: string) => string,
  normalizeKelas: (k: string) => string,
): number {
  const normName = normalizeName(studentName);
  const normKelas = normalizeKelas(studentKelas);
  return load().filter((p) => {
    if (p.kind !== 'attempt' || p.payload.latihanId !== latihanId) return false;
    if (deviceId && p.payload.deviceId === deviceId) return true;
    return (
      normalizeName(p.payload.studentName) === normName &&
      normalizeKelas(p.payload.studentKelas) === normKelas
    );
  }).length;
}

/** Nilai terbaik dari attempt tertunda milik siswa (0–100) */
export function queuedAttemptBest(
  latihanId: string,
  studentName: string,
  studentKelas: string,
  deviceId: string | null,
  normalizeName: (n: string) => string,
  normalizeKelas: (k: string) => string,
): number {
  const normName = normalizeName(studentName);
  const normKelas = normalizeKelas(studentKelas);
  return load()
    .filter((p) => {
      if (p.kind !== 'attempt' || p.payload.latihanId !== latihanId) return false;
      if (deviceId && p.payload.deviceId === deviceId) return true;
      return (
        normalizeName(p.payload.studentName) === normName &&
        normalizeKelas(p.payload.studentKelas) === normKelas
      );
    })
    .reduce((m, p) => {
      if (p.kind !== 'attempt') return m;
      const t = p.payload.total > 0 ? p.payload.total : 1;
      return Math.max(m, (p.payload.correct / t) * 100);
    }, 0);
}

/** Hapus satu entri (indeks) setelah BERHASIL dikirim */
export function dequeueAt(index: number): void {
  const items = load();
  if (index < 0 || index >= items.length) return;
  items.splice(index, 1);
  save(items);
}

