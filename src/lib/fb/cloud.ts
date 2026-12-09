// ============================================================
// DUNIA MATEMATIKA — Status ketersediaan Firestore (cloud)
// Rules Firestore yang belum diterapkan / jaringan terputus →
// aplikasi otomatis jatuh ke MODE LOKAL:
//   • baca: dari seed-data.json yang dibundel (materi tetap tampil)
//   • tulis siswa (hasil latihan + kunjungan): masuk ANTRIAN
//     lokal, terkirim otomatis begitu cloud tersambung
// Begitu rules diterapkan di console, mode cloud aktif tanpa
// perubahan kode apa pun.
// ============================================================

import { readQueue } from './queue';

export type CloudMode = 'checking' | 'cloud' | 'local';

let mode: CloudMode = 'checking';
let contentSeeded = false;
const listeners = new Set<(m: CloudMode) => void>();

/** Status cloud saat ini */
export function cloudMode(): CloudMode {
  return mode;
}

/** true bila marker auto-seed (appMeta/seed) sudah ada di cloud */
export function isContentSeeded(): boolean {
  return contentSeeded;
}

/** Berlangganan perubahan status cloud (untuk banner panel guru) */
export function onCloudModeChange(cb: (m: CloudMode) => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function setMode(next: CloudMode): void {
  if (mode === next) return;
  mode = next;
  for (const l of listeners) l(next);
}

let probing: Promise<void> | null = null;

/**
 * Sonda ketersediaan cloud — sekali per muat halaman:
 * baca doc appMeta/seed (publik menurut rules). Berhasil → cloud.
 * permission-denied (rules belum diterapkan) / gagal jaringan → lokal.
 */
export async function probeCloud(): Promise<void> {
  probing ??= (async () => {
    try {
      // v7.0.1 — Firestore diambil MALAS di dalam sonda: berkas ini kini
      // bebas pustaka Firebase sehingga bisa diimpor dari kerangka aplikasi
      // (flushPendingWrites saat online) tanpa membebani bundel awal siswa.
      const [{ doc, getDoc }, { db }] = await Promise.all([import('firebase/firestore'), import('../firebase')]);
      const snap = await getDoc(doc(db, 'appMeta', 'seed'));
      contentSeeded = snap.exists();
      setMode('cloud');
    } catch {
      contentSeeded = false;
      setMode('local');
    }
  })();
  return probing;
}

/** Ulangi sonda (tombol "Coba sambungkan ulang" di banner guru) */
export function retryCloud(): void {
  probing = null;
  mode = 'checking';
  void probeCloud();
}

/** Sonda ulang TANPA mengubah mode — dipakai setelah auto-seed
 *  supaya marker appMeta/seed terbaca dan mode cloud penuh aktif */
export function refreshCloud(): Promise<void> {
  probing = null;
  return probeCloud();
}

/** Apakah cloud aktif (data baca-tulis langsung ke Firestore) */
export function cloudReady(): boolean {
  return mode === 'cloud';
}

/** Teks ringkas jumlah data yang menunggu sinkron (untuk banner guru) */
export function pendingHint(): string {
  const n = readQueue().length;
  return n > 0 ? ` ${n} data menunggu sinkron.` : '';
}
