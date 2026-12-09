'use client';

// ============================================================
// DUNIA MATEMATIKA — Ikon status koneksi Firestore di NAVBAR
// panel guru (menggantikan banner teks):
//   HIJAU  : sudah terhubung ke Firestore dan aman — data
//            tersimpan permanen
//   MERAH  : belum tersambung (rules belum diterapkan) — siswa
//            tetap bisa belajar dari data lokal; hasil latihan
//            masuk antrian (tidak hilang); simpan materi baru
//            menunggu rules aktif.
// Ketuk ikon → dialog detail + tombol "Sambungkan ulang"
// (mengulangi sonda setelah rules diterapkan di Firebase
// Console — lihat FIREBASE-SETUP.md). Saat berubah tersambung,
// struktur database dibangun otomatis (auto-seed) dan antrian
// tertunda dikirim.
// ============================================================

import { useEffect, useState } from 'react';
import { CloudCheck, CloudSlash, RefreshCw } from '@/lib/icons';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { autoSeedIfEmpty } from '@/lib/fb/guru-data';
import { flushPendingWrites } from '@/lib/fb/data';
import {
  cloudMode,
  onCloudModeChange,
  pendingHint,
  retryCloud,
  type CloudMode,
} from '@/lib/fb/cloud';

export default function CloudStatus() {
  // baca status SAAT INI saat komponen dipasang (probe biasanya sudah
  // selesai — panel guru dimuat setelah beranda)
  const [mode, setMode] = useState<CloudMode>(cloudMode());
  const [detailOpen, setDetailOpen] = useState(false);

  useEffect(() => {
    let prev = cloudMode();
    const stop = onCloudModeChange((m) => {
      setMode(m);
      // baru saja tersambung (mis. rules baru diterapkan + tombol
      // sambungkan ulang) → bangun struktur database bila kosong
      // lalu kirim antrian tulis yang tertunda
      if (m === 'cloud' && prev !== 'cloud') {
        void autoSeedIfEmpty()
          .then(() => flushPendingWrites())
          .catch(() => undefined);
      }
      prev = m;
    });
    return stop;
  }, []);

  if (mode === 'checking') return null;

  const tersambung = mode === 'cloud';

  // ---------- IKON di navbar: hijau = sudah terhubung & aman · merah = putus ----------
  return (
    <>
      <button
        type="button"
        onClick={() => setDetailOpen(true)}
        aria-label={tersambung ? 'Sudah terhubung ke Firestore dan aman — data tersimpan permanen' : 'Firestore belum terhubung — ketuk untuk detail'}
        title={tersambung ? 'Sudah terhubung ke Firestore dan aman' : 'Firestore belum terhubung — ketuk untuk info & sambungkan ulang'}
        className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
          tersambung
            ? 'text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/60'
            : 'animate-pulse text-rose-700 hover:bg-rose-50 dark:text-rose-500 dark:hover:bg-rose-950/60'
        }`}
      >
        {tersambung ? <CloudCheck className="h-5.5 w-5.5" aria-hidden /> : <CloudSlash className="h-5.5 w-5.5" aria-hidden />}
      </button>

      {/* dialog detail + sambungkan ulang */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2.5">
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white ${
                  tersambung ? 'bg-emerald-600' : 'bg-rose-600'
                }`}
                aria-hidden
              >
                {tersambung ? <CloudCheck className="h-5.5 w-5.5" /> : <CloudSlash className="h-5.5 w-5.5" />}
              </span>
              {tersambung ? 'Sudah Terhubung ke Firestore' : 'Firestore Belum Terhubung'}
            </DialogTitle>
            <DialogDescription className="pt-1">
              {tersambung ? (
                <>
                  <b>Sudah terhubung ke Firestore dan aman.</b> Semua data tersimpan permanen dan tetap
                  utuh saat web di-update: materi, latihan, nilai siswa, KKM, pengaturan kelas, dan
                  identitas sekolah.
                </>
              ) : (
                <>
                  Siswa tetap bisa belajar (data lokal) dan hasil latihan masuk <b>antrian</b> — tidak ada
                  yang hilang. Untuk penyimpanan permanen: tempel{' '}
                  <code className="rounded bg-rose-50 px-1 py-0.5 font-mono text-xs dark:bg-rose-950/60">firestore.rules</code>{' '}
                  di Firebase Console — panduan: <b>FIREBASE-SETUP.md</b>, lalu tekan <b>Sambungkan ulang</b>.
                  <span className="mt-1 block font-semibold text-rose-600 dark:text-rose-400">{pendingHint()}</span>
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            {tersambung ? (
              <Button className="w-full font-bold" onClick={() => setDetailOpen(false)}>
                Oke, Mengerti
              </Button>
            ) : (
              <>
                <Button variant="outline" onClick={() => setDetailOpen(false)}>
                  Tutup
                </Button>
                <Button
                  className="bg-rose-600 font-bold hover:bg-rose-700 dark:bg-rose-500"
                  onClick={() => retryCloud()}
                >
                  <RefreshCw className="h-4 w-4" aria-hidden /> Sambungkan ulang
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
