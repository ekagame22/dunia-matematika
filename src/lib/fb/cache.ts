// ============================================================
// DUNIA MATEMATIKA — Cache pintar Firestore (v3.17)
// ------------------------------------------------------------
// Mengapa ada file ini: semua layar dulu membaca ulang seluruh
// koleksi dari Firestore pada TIAP navigasi — beranda, hub kelas,
// tiap tab panel guru. Cache ini membuat data yang sudah diambil
// dipakai ulang sehingga pindah layar terasa SEKETIKA.
//
// Pola SWR (stale-while-revalidate):
//   • data SEGAR  (umur < TTL) → balas instan dari memori
//   • data BASI   (umur ≥ TTL) → balas basi SEKARANG, ambil ulang
//                    di latar belakang untuk konsumen berikutnya
//   • belum ada   → ambil (panggilan serentak di-dedup, hasilnya
//                    dipakai bersama oleh semua pemanggil)
//
// AKURASI TERJAMIN: semua jalur TULIS (guru menyimpan/menghapus,
// siswa mengirim hasil) memanggil invalidate() — bacaan berikutnya
// selalu ambil data baru dari server. "Epoch" per kunci memastikan
// hasil fetch yang berjalan SEBELUM tulisan tidak bisa menimpa
// cache dengan data lama.
// ============================================================

export interface CacheOpts {
  /** SWR: bila data basi, kembalikan data basi SEKARANG lalu
   *  segarkan di latar belakang. Default false = tunggu data baru. */
  swr?: boolean;
  /** abaikan cache sepenuhnya — wajib segar dari server.
   *  Dipakai jalur PENEGAKAN BATAS (kirim hasil pengerjaan). */
  fresh?: boolean;
}

interface Entry {
  value: unknown;
  at: number;
}

interface Berjalan {
  /** epoch saat fetch dimulai — berbeda = fetch pra-invalidate,
   *  tidak boleh dipakai/di-timbang lagi oleh pemanggil baru */
  ep: number;
  p: Promise<unknown>;
}

const store = new Map<string, Entry>();
const inflight = new Map<string, Berjalan>();
/** naik tiap invalidate(kunci) — fetch yang mulai sebelum tulisan
 *  tidak boleh menyimpan hasilnya setelah tulisan selesai */
const epoch = new Map<string, number>();

/** statistik sederhana (dipakai skrip E2E memverifikasi cache hidup) */
const cacheStats = { hit: 0, stale: 0, bgRefresh: 0, miss: 0, fetch: 0 };

function refresh<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  const ep = epoch.get(key) ?? 0;
  const running = inflight.get(key);
  // pakai ulang fetch yang sedang berjalan HANYA bila dimulai pada
  // epoch yang sama (belum di-invalidate di tengah jalan)
  if (running && running.ep === ep) return running.p as Promise<T>;
  cacheStats.fetch += 1;
  // holder (bukan referensi-diri p) supaya finally yang berjalan lebih
  // awal — mis. fetcher melempar sebelum await — tak menyentuh TDZ
  const holder: { p: Promise<unknown> | undefined } = { p: undefined };
  const p = (async () => {
    try {
      const value = await fetcher();
      // simpan hanya bila tidak ada tulisan yang menggugurkan kunci ini
      // sejak fetch dimulai (epoch sama seperti saat fetch diambil)
      if ((epoch.get(key) ?? 0) === ep) store.set(key, { value, at: Date.now() });
      return value;
    } finally {
      const cur = inflight.get(key);
      if (cur && cur.p === holder.p) inflight.delete(key);
    }
  })();
  holder.p = p;
  inflight.set(key, { ep, p });
  return p as Promise<T>;
}

/**
 * Baca data lewat cache.
 * - `key` unik per sumber data (mis. 'materi:lite', 'state:<id>|<dev>|<nama>')
 * - `ttlMs` masa segar; lewat masa itu dianggap basi
 * - `fetcher` SATU-SATUNYA tempat mengambil data asli dari Firestore
 */
export async function cached<T>(key: string, ttlMs: number, fetcher: () => Promise<T>, opts: CacheOpts = {}): Promise<T> {
  if (!opts.fresh) {
    const hit = store.get(key);
    if (hit) {
      const age = Date.now() - hit.at;
      if (age < ttlMs) {
        cacheStats.hit += 1;
        return hit.value as T;
      }
      if (opts.swr) {
        // basi tapi ada → pakai dulu, segarkan di latar (fire & forget)
        cacheStats.stale += 1;
        cacheStats.bgRefresh += 1;
        void refresh(key, fetcher).catch(() => undefined);
        return hit.value as T;
      }
    }
  }
  cacheStats.miss += 1;
  return refresh(key, fetcher);
}

/** Baca cache secara SINKRON (null bila tak ada / sedang diambil) —
 *  untuk skrip uji & UI yang ingin render instan sambil menunggu. */
export function peekCache<T>(key: string): T | null {
  const hit = store.get(key);
  return hit ? (hit.value as T) : null;
}

/** Hapus kunci ber-awalan tertentu + cegah hasil fetch lama tersimpan.
 *  Panggil SETELAH setiap tulisan data (simpan/hapus/kirim).
 *  Epoch harus dinaikkan juga untuk kunci yang fetch-nya SEDANG
 *  berjalan (belum ada di store) — tanpa itu, fetch yang dimulai
 *  sebelum tulisan akan menyimpan data lama saat selesai. */
export function invalidate(prefixes: string[]): void {
  const kunci = new Set<string>([...store.keys(), ...inflight.keys(), ...epoch.keys()]);
  for (const key of kunci) {
    if (prefixes.some((p) => key.startsWith(p))) {
      store.delete(key);
      epoch.set(key, (epoch.get(key) ?? 0) + 1);
    }
  }
}

// ekspos statistik untuk skrip verifikasi E2E (bukan API publik)
if (typeof window !== 'undefined') {
  (window as unknown as { __dmCache?: unknown }).__dmCache = cacheStats;
}
