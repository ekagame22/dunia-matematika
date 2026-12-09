// ============================================================
// DUNIA MATEMATIKA — Prefetch layar presisi (v7.0.1)
// Layar berat (panduan, analisa butir, kuis, hasil, materi) dimuat
// malas lewat React.lazy. Berkas ini mengatur KAPAN kode layar
// tersebut diambil supaya klik terasa instan tanpa mengunduh
// ratusan KB yang tidak dipakai:
//   • latar (idle)  : hanya layar langkah-berikutnya siswa —
//                     materi & kuis, satu per satu
//   • niat          : panduan/analisa diambil saat pointer atau
//                     fokus menyentuh tautannya (±100–300 ms
//                     sebelum klik) — bukan saat halaman dibuka
//   • kejadian      : layar hasil diambil begitu latihan dimulai
// Tetap santun terhadap kuota: penghemat data (Data Saver) atau
// jaringan 2G melewati prefetch sama sekali. Gagal unduh diabaikan
// (layar tetap termuat normal saat dibuka).
// ============================================================

import type { DOMAttributes } from 'react';

export type LayarPrefetch = 'panduan' | 'analisa' | 'hasil' | 'kuis' | 'materi';

const PEMUAT: Record<LayarPrefetch, () => Promise<unknown>> = {
  panduan: () => import('@/screens/Panduan'),
  analisa: () => import('@/screens/AnalisaPublik'),
  hasil: () => import('@/screens/Result'),
  kuis: () => import('@/screens/QuizGameplay'),
  materi: () => import('@/screens/CustomMateri'),
};

const pernah = new Set<LayarPrefetch>();

/** Pengguna membatasi kuota / jaringan sangat lambat → jangan prefetch */
function santunKuota(): boolean {
  if (typeof navigator === 'undefined') return false;
  const conn = (
    navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }
  ).connection;
  if (conn?.saveData) return true; // hormati penghemat data pengguna
  return !!conn?.effectiveType?.includes('2g'); // jangan berebut bandwidth
}

/** Ambil kode satu layar lebih awal (sekali per halaman; gagal boleh dicoba lagi). */
export function prefetchLayar(layar: LayarPrefetch): void {
  if (pernah.has(layar)) return;
  pernah.add(layar);
  void PEMUAT[layar]().catch(() => {
    pernah.delete(layar);
  });
}

/** Prefetch latar: layar langkah-berikutnya siswa, satu per satu saat
 *  browser idle (dipanggil AppShell setelah event `load`). */
export function prefetchLayarLatar(): void {
  if (santunKuota()) return;
  const antre: LayarPrefetch[] = ['materi', 'kuis'];
  const jadwalkan = () => {
    if (typeof requestIdleCallback === 'function') requestIdleCallback(langkah, { timeout: 5000 });
    else setTimeout(langkah, 1800); // Safari lama dsb.
  };
  const langkah = () => {
    const berikut = antre.shift();
    if (!berikut) return;
    prefetchLayar(berikut); // chunk gagal = biasa, layar tetap lazy-normal
    if (antre.length) jadwalkan(); // satu per satu — tidak membanjiri jaringan
  };
  jadwalkan();
}

/** Prop pemicu niat untuk tautan/tombol menuju layar malas:
 *  `{...niat('panduan')}` — pointer masuk / fokus keyboard → ambil kodenya. */
export function niat(
  layar: LayarPrefetch,
): Pick<DOMAttributes<HTMLElement>, 'onPointerEnter' | 'onFocus'> {
  const picu = () => {
    if (!santunKuota()) prefetchLayar(layar);
  };
  return { onPointerEnter: picu, onFocus: picu };
}
