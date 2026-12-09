// ============================================================
// DUNIA MATEMATIKA — Toast (v4.18)
// Notifikasi singkat aksi guru: "materi dihapus", "tersimpan",
// "kode baru: A7B2", dll. Ringan: satu store modul (tanpa
// context/react-query), ToastHost berlangganan & menampilkan.
//   • toast('Materi “X” dihapus.')            → sukses (emerald)
//   • toast('Gagal.', 'error')                → galat (rose)
//   • toast('Info apa pun.', 'info')          → info (sky)
// Pesan otomatis hilang ±3,2 dtk; klik untuk menutup sendiri.
// ============================================================

export type ToastTone = 'success' | 'error' | 'info';

export interface ToastItem {
  id: number;
  msg: string;
  tone: ToastTone;
}

type Listener = (t: ToastItem) => void;

const listeners = new Set<Listener>();
let seq = 0;

/** Tampilkan toast — dipanggil dari aksi mana pun (hapus, simpan, dsb.) */
export function toast(msg: string, tone: ToastTone = 'success'): void {
  const item: ToastItem = { id: ++seq, msg, tone };
  for (const l of listeners) l(item);
}

/** Berlangganan toast baru — dipakai <ToastHost />; kembalikan pelepas */
export function subscribeToast(fn: Listener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
