// ============================================================
// DUNIA MATEMATIKA — Backup & Restore data (client, guru)
// BACKUP : baca seluruh koleksi → unduh file JSON (aman, hanya
//          BACA — tidak pernah menulis ke Firestore).
// RESTORE: kembalikan KONTEN (materi/latihan/kkm) dari file
//          backup — MERGE, tidak menghapus nilai siswa
//          (attempts/attemptState TIDAK disentuh).
// v3.2: koleksi "visits" tidak lagi dibackup (pelacakan dihapus).
// v3.11: koleksi "kelasSettings" tidak lagi dibackup (fitur
//          kelas & jumlah siswa dihapus).
// v4: "dokumenGuru" dikeluarkan dari backup — fitur Dokumen sudah
//          dihapus sejak lama dan koleksinya tidak ada di produksi
//          (menghemat 1 getDocs percuma setiap kali guru backup).
// ============================================================

import { collection, doc, getDocs, setDoc, Timestamp, writeBatch, type DocumentData } from 'firebase/firestore';
import { db } from '../firebase';
import { invalidate } from './cache';
import { cloudMode, cloudReady, probeCloud } from './cloud';
import { CLOUD_OFFLINE_ERROR } from './guru-data';

interface PlainDoc {
  __id: string;
  [k: string]: unknown;
}

export interface BackupFile {
  createdAt: string;
  app?: string;
  collections: Record<string, PlainDoc[]>;
}

const KOLEKSI = ['materi', 'latihan', 'attempts', 'attemptState', 'kkm', 'resetLog', 'appMeta'];

function plain(v: unknown): unknown {
  if (v instanceof Timestamp) return { __ts: v.toMillis() };
  if (Array.isArray(v)) return v.map(plain);
  if (v && typeof v === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) out[k] = plain(val);
    return out;
  }
  return v;
}

/** Baca seluruh data → objek backup (untuk diunduh guru) */
export async function backupData(): Promise<BackupFile> {
  const out: Record<string, PlainDoc[]> = {};
  for (const name of KOLEKSI) {
    try {
      const snap = await getDocs(collection(db, name));
      const rows: PlainDoc[] = [];
      snap.forEach((d) => rows.push({ __id: d.id, ...(plain(d.data()) as Record<string, unknown>) }));
      out[name] = rows;
    } catch {
      out[name] = []; // koleksi terkunci/tak ada — lewati
    }
  }
  return { createdAt: new Date().toISOString(), app: 'dunia-matematika', collections: out };
}

/** Unduh backup sebagai file JSON — nama singkat & padat (v4):
 *  "backup-dm-20261024-0712.json" */
export function unduhBackup(b: BackupFile): void {
  const blob = new Blob([JSON.stringify(b, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
  a.download = `backup-dm-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

const revive = (v: unknown): unknown => {
  if (v && typeof v === 'object' && !Array.isArray(v)) {
    const o = v as Record<string, unknown>;
    if (typeof o.__ts === 'number') return Timestamp.fromMillis(o.__ts);
    const out: Record<string, unknown> = {};
    for (const [k, val] of Object.entries(o)) {
      if (k === '__id') continue;
      out[k] = revive(val);
    }
    return out;
  }
  if (Array.isArray(v)) return v.map(revive);
  return v;
};

export interface RestoreResult {
  ok: boolean;
  materi?: number;
  latihan?: number;
  kkm?: number;
  error?: string;
}

/**
 * Restore KONTEN dari file backup (merge — tidak menghapus apa pun).
 * Hanya koleksi konten yang dikembalikan: materi, latihan, kkm.
 * Nilai siswa & log TIDAK disentuh (data produksi aman).
 */
export async function restoreContent(b: BackupFile): Promise<RestoreResult> {
  if (!b || !b.collections || typeof b.collections !== 'object') {
    return { ok: false, error: 'File backup tidak valid.' };
  }
  await probeCloud();
  if (!cloudReady() || cloudMode() !== 'cloud') return { ok: false, error: CLOUD_OFFLINE_ERROR };

  const hitung = { materi: 0, latihan: 0, kkm: 0 };
  const target: [keyof typeof hitung, string][] = [
    ['materi', 'materi'],
    ['latihan', 'latihan'],
    ['kkm', 'kkm'],
  ];
  try {
    for (const [key, coll] of target) {
      const rows = b.collections[coll];
      if (!Array.isArray(rows)) continue;
      for (let i = 0; i < rows.length; i += 400) {
        const batch = writeBatch(db);
        // v3.15.0: hitung baris yang BENAR-BENAR ditulis (dulu `rows.length`
        // ditambah tiap batch → 900 materi dipulihkan dalam 3 batch
        // dilaporkan "2700"; baris tanpa __id pun ikut terhitung).
        let ditulis = 0;
        for (const row of rows.slice(i, i + 400)) {
          const { __id, ...rest } = row;
          if (typeof __id !== 'string' || __id.length === 0) continue;
          const data = revive(rest) as DocumentData;
          batch.set(doc(db, coll, __id), data, { merge: true });
          ditulis++;
        }
        await batch.commit();
        hitung[key] += ditulis;
      }
    }
    // v3.17: konten baru saja dipulihkan — buang semua cache supaya
    // layar berikutnya membaca hasil pemulihan, bukan data lama
    invalidate(['materi:', 'latihan:', 'kkm:']);
    return { ok: true, ...hitung };
  } catch {
    return { ok: false, error: 'Gagal memulihkan — periksa koneksi & rules.' };
  }
}

/** Ringkasan jumlah data tiap koleksi (untuk tampilan info backup) —
 *  v4: ketujuh koleksi dibaca PARALEL (dulu satu per satu bergantian) */
export async function ringkasanData(): Promise<Record<string, number> | null> {
  if (cloudMode() !== 'cloud') return null;
  try {
    const hasil = await Promise.all(
      KOLEKSI.map(async (name) => [name, (await getDocs(collection(db, name))).size] as const),
    );
    const out: Record<string, number> = {};
    for (const [name, n] of hasil) out[name] = n;
    return out;
  } catch {
    return null;
  }
}

/** simpan stempel backup terakhir (info pengelolaan) */
export async function catatBackupTerakhir(): Promise<void> {
  try {
    await setDoc(doc(db, 'appMeta', 'backupInfo'), { lastBackupAt: Timestamp.now() }, { merge: true });
  } catch {
    /* non-kritis */
  }
}
