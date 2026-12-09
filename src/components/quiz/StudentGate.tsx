'use client';

// ============================================================
// DUNIA MATEMATIKA — Dialog identitas siswa sebelum mengerjakan
// soal latihan/ulangan: JUDUL LATIHAN sebagai judul dialog (tanpa
// teks tambahan), lalu nama lengkap + kelas paralel + KODE AKSES
// 4 karakter (bila latihan memasangnya — kode dari guru).
// Nama & kelas diingat untuk pengisian berikutnya. Setelah hasil
// pengerjaan PERTAMA berhasil terkirim, identitas DIKUNCI di
// perangkat — nama TIDAK bisa diganti nama orang lain dan KELAS
// ikut terkunci (tidak bisa diklik/diubah saat membuka latihan
// lagi — v3.1) supaya kelas paralel tidak salah ketik ulang.
// Batas pengerjaan juga dihitung per perangkat di server.
// ============================================================

import { useState } from 'react';
import { ClipboardCheck, GraduationCap, KeyRound, Loader2, Lock, User } from '@/lib/icons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { getStoredStudent, storeStudent, type StudentInfo } from '@/lib/latihan';

interface StudentGateProps {
  open: boolean;
  /** judul latihan (untuk konteks dialog) */
  title: string;
  /** angka kelas yang sedang dipakai, mis. 7 → placeholder "7A" */
  defaultKelas: number;
  /** jenis latihan: latihan biasa (2x) atau ulangan (1x) */
  kind?: 'latihan' | 'ulangan';
  /** batas pengerjaan latihan ini */
  maxAttempts?: number;
  /** true bila latihan meminta kode akses 4 karakter (tampilkan input kode) */
  requiresCode?: boolean;
  onCancel: () => void;
  /** kirim identitas + kode akses — mengembalikan pesan error bila gagal
   *  (mis. batas pengerjaan / kode salah), null bila sukses */
  onSubmit: (info: StudentInfo, accessCode: string) => Promise<string | null>;
}

export default function StudentGate({
  open,
  title,
  defaultKelas,
  kind = 'latihan',
  maxAttempts = 2,
  requiresCode = false,
  onCancel,
  onSubmit,
}: StudentGateProps) {
  const [name, setName] = useState('');
  const [kelas, setKelas] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  /** identitas terkunci (nama + kelas): perangkat ini sudah pernah
   *  mengirim hasil atas identitas tersimpan — kelas tidak bisa
   *  diklik/diedit saat membuka (cek) latihan berikutnya */
  const [nameLocked, setNameLocked] = useState(false);

  // prefill dari pengisian terakhir + reset tiap dialog dibuka
  // (penyesuaian state saat render — pola React resmi, tanpa effect)
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      const stored = getStoredStudent();
      setName(stored?.name ?? '');
      setKelas(stored?.kelas ?? '');
      setNameLocked(stored?.locked === true);
      setCode('');
      setError('');
      setBusy(false);
    }
  }

  const submit = async () => {
    if (busy) return;
    const n = name.trim();
    // kelas TANPA SPASI + HURUF BESAR: "7a" / "7 a" → "7A"
    const k = kelas.replace(/\s+/g, '').toUpperCase();
    const c = code.trim().toUpperCase();
    if (n.length < 2) {
      setError('Tulis nama lengkapmu (minimal 2 huruf).');
      return;
    }
    if (k.length < 1) {
      setError(`Tulis kelasmu tanpa spasi (contoh: ${defaultKelas}A).`);
      return;
    }
    if (requiresCode && c.length !== 4) {
      setError('Masukkan kode akses 4 karakter dari gurumu.');
      return;
    }
    setBusy(true);
    const info: StudentInfo = { name: n, kelas: k };
    storeStudent(info);
    // validasi server (kode akses, batas pengerjaan) — dialog tetap terbuka bila ditolak
    const err = await onSubmit(info, c);
    if (err) {
      setError(err);
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !busy && onCancel()}>
      <DialogContent aria-describedby={undefined} className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden />
            <span className="min-w-0 break-words">{title}</span>
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="siswa-nama">
              <User className="mr-1 inline h-3.5 w-3.5" aria-hidden /> Nama Lengkap
            </Label>
            <Input
              id="siswa-nama"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              onKeyDown={(e) => e.key === 'Enter' && void submit()}
              placeholder="Nama lengkap"
              maxLength={60}
              className="h-12 rounded-2xl"
              readOnly={nameLocked}
              disabled={nameLocked}
              autoFocus
            />
            {nameLocked ? (
              <p className="flex items-start gap-1.5 text-xs font-semibold leading-relaxed text-slate-500 dark:text-slate-400">
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-800" aria-hidden />
                <span>
                  Nama &amp; kelas terkunci karena kamu sudah mengirim hasil {kind === 'ulangan' ? 'ulangan' : 'latihan'} dari
                  perangkat ini — kesempatan tetap {maxAttempts}x dan tidak bisa ditambah dengan nama lain.
                  <button
                    type="button"
                    className="ml-1 font-bold text-emerald-700 underline decoration-dotted underline-offset-2 dark:text-emerald-400"
                    onClick={() => setNameLocked(false)}
                  >
                    Nama/kelas salah?
                  </button>
                </span>
              </p>
            ) : (
              <p className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                Tulis nama sesuai absen.
              </p>
            )}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="siswa-kelas">
              <GraduationCap className="mr-1 inline h-3.5 w-3.5" aria-hidden /> Kelas
            </Label>
            <Input
              id="siswa-kelas"
              value={kelas}
              onChange={(e) => {
                // TANPA SPASI + huruf besar otomatis: 7a → 7A, spasi dihapus
                setKelas(e.target.value.replace(/\s+/g, '').toUpperCase().slice(0, 8));
                if (error) setError('');
              }}
              onKeyDown={(e) => e.key === 'Enter' && void submit()}
              placeholder={`${defaultKelas}A`}
              maxLength={8}
              autoCapitalize="characters"
              autoCorrect="off"
              className="h-12 rounded-2xl text-center text-base font-bold tracking-wide"
              readOnly={nameLocked}
              disabled={nameLocked}
            />
            {nameLocked ? (
              <p className="flex items-start gap-1.5 text-xs font-semibold leading-relaxed text-slate-500 dark:text-slate-400">
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-800" aria-hidden />
                <span>Kelas terkunci — tidak bisa diubah saat membuka latihan.</span>
              </p>
            ) : (
              <p className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                Kelas paralelmu tanpa spasi, contoh <b>{defaultKelas}A</b>.
              </p>
            )}
          </div>

          {requiresCode && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="siswa-kode">
                <KeyRound className="mr-1 inline h-3.5 w-3.5" aria-hidden /> Kode Akses
              </Label>
              <Input
                id="siswa-kode"
                value={code}
                onChange={(e) => {
                  // huruf besar otomatis, tanpa spasi, maks 4 karakter
                  setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4));
                  if (error) setError('');
                }}
                onKeyDown={(e) => e.key === 'Enter' && void submit()}
                placeholder="ABCD"
                inputMode="text"
                autoCapitalize="characters"
                autoComplete="off"
                maxLength={4}
                className="h-12 rounded-2xl text-center font-mono text-lg font-bold uppercase tracking-[0.35em]"
              />
              <p className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                Kode 4 karakter dari gurumu untuk membuka pengerjaan.
              </p>
            </div>
          )}

          {error && (
            <p role="alert" className="anim-shake text-center text-xs font-semibold text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}

          <div className="flex gap-2">
            <Button variant="outline" className="h-12 flex-1 rounded-xl font-bold" onClick={onCancel} disabled={busy}>
              Batal
            </Button>
            <Button className="h-12 flex-1 rounded-xl font-bold" onClick={() => void submit()} disabled={busy}>
              {busy ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Menyiapkan…
                </>
              ) : (
                'Mulai Mengerjakan'
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
