'use client';

// ============================================================
// DUNIA MATEMATIKA — Tab "Pengaturan" panel guru
// Pusat pengelolaan (tiap bagian bisa DILIPAT & DIBUKA mandiri):
//   • Profil & Akun Guru (v4.18: identitas + ganti password digabung)
//   • Teks bagikan (atur isi pesan saat membagikan latihan)
//   • Data & Backup (v4.18: transparansi penyimpanan + backup/restore
//     digabung jadi satu bagian)
//   • Informasi website (versi + riwayat pembaruan)
// (v3.11: bagian "Kelas & Jumlah Siswa" dihapus — tidak diperlukan
//  lagi; statistik sepenuhnya menghitung dari pengerjaan nyata)
// ============================================================

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowsClockwise,
  ChevronDown,
  CloudCheck,
  Download,
  Eye,
  EyeSlash,
  IdCard,
  Info,
  Loader2,
  Lock,
  Save,
  School,
  Share2,
  Upload,
} from '@/lib/icons';
import { Button } from '@/components/ui/button';
import { BrandLoader } from '@/components/ui/BrandLoader';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  APP_VERSION,
  CHANGELOG,
  getIdentitas,
  getShareTemplate,
  saveIdentitas,
  saveShareTemplate,
  type IdentitasSekolah,
} from '@/lib/fb/app-settings';
import { backupData, catatBackupTerakhir, restoreContent, ringkasanData, unduhBackup, type BackupFile } from '@/lib/fb/backup';
import { changeGuruPassword } from '@/lib/fb/guru';
import {
  DEFAULT_SHARE_TEMPLATE,
  renderShareTemplate,
  SHARE_PLACEHOLDERS,
  SHARE_TEMPLATE_MAX,
} from '@/lib/share-template';

type BukaBagian = 'profil' | 'bagikan' | 'data' | 'info';

export default function PengaturanManager({ onForcedLogout }: { onForcedLogout: () => void }) {
  /** bagian yang terbuka — TIAP BAGIAN BISA DILIPAT/DIBUKA MANDIRI */
  const [buka, setBuka] = useState<ReadonlySet<BukaBagian>>(() => new Set<BukaBagian>(['profil']));
  const toggle = (id: BukaBagian) =>
    setBuka((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="flex flex-col gap-4">
      {/* kepala */}
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-600 to-slate-700 text-white">
          <Info className="h-6 w-6" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-bold leading-tight text-slate-900 dark:text-slate-100">Pengaturan</h2>
        </div>
      </div>

      <BagianProfil open={buka.has('profil')} onToggle={() => toggle('profil')} onForcedLogout={onForcedLogout} />
      <BagianBagikan open={buka.has('bagikan')} onToggle={() => toggle('bagikan')} />
      <BagianDataBackup open={buka.has('data')} onToggle={() => toggle('data')} />
      <BagianInfo open={buka.has('info')} onToggle={() => toggle('info')} />
    </div>
  );
}

/** kerangka bagian lipat — konten membuka dengan fade halus */
function Bagian({
  id,
  open,
  onToggle,
  ikon,
  judul,
  deskripsi,
  children,
}: {
  id: BukaBagian;
  open: boolean;
  onToggle: () => void;
  ikon: React.ReactNode;
  judul: string;
  deskripsi: string;
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-surface dark:border-slate-800 dark:bg-slate-900">
      <button type="button" onClick={onToggle} data-bagian={id} aria-expanded={open} className="flex w-full items-center gap-3 px-4 py-3 text-left">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-page text-emerald-600 dark:bg-slate-800 dark:text-emerald-400">{ikon}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100">{judul}</span>
          <span className="block text-xs font-semibold text-slate-400">{deskripsi}</span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${open ? 'rotate-180' : ''}`}
          aria-hidden
        />
      </button>
      {/* badan lipat: tinggi dianimasikan DUA ARAH lewat grid-rows (0fr↔1fr)
          + opasitas — membuka maupun menutup sama mulusnya; konten tetap
          terpasang (isian form tidak hilang saat dilipat) */}
      <div
        className={`collapse-grid grid ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
        inert={!open}
      >
        <div className="overflow-hidden">
          <div className="border-t border-slate-200 p-4 dark:border-slate-800">{children}</div>
        </div>
      </div>
    </section>
  );
}

// ============================================================
// BAGIAN 1 — Profil & Akun Guru (v4.18: identitas + akun DIGABUNG)
// Dua sub-blok dalam satu bagian: (a) identitas dokumen ekspor —
// nama guru & kota; (b) keamanan akun — ganti password.
// (v4.13: unggah TANDA TANGAN DIHAPUS — permintaan guru; blok
//  ttd di dokumen ekspor juga dihapus.)
// ============================================================

/** label kecil sub-blok di dalam bagian — ikon sejajar baris PERTAMA
 *  teks (teks bisa panjang & wrap di ponsel, ikon tetap rapi di atas) */
function SubLabel({ ikon, children }: { ikon: ReactNode; children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 text-xs leading-relaxed font-semibold uppercase tracking-[0.12em] text-slate-400 dark:text-slate-500">
      <span className="mt-[3px] shrink-0 leading-none">{ikon}</span>
      <span className="min-w-0">{children}</span>
    </p>
  );
}

function BagianProfil({ open, onToggle, onForcedLogout }: { open: boolean; onToggle: () => void; onForcedLogout: () => void }) {
  // ---- sub-blok identitas ----
  const [ident, setIdent] = useState<IdentitasSekolah | null>(null);
  const [busyIdent, setBusyIdent] = useState(false);
  const [msgIdent, setMsgIdent] = useState<{ text: string; ok: boolean } | null>(null);

  useEffect(() => {
    void getIdentitas().then(setIdent);
  }, [open]);

  const simpanIdentitas = async () => {
    if (!ident) return;
    setBusyIdent(true);
    const json = await saveIdentitas(ident);
    setBusyIdent(false);
    setMsgIdent(json.ok ? { text: 'Identitas tersimpan — dipakai pada info dokumen ekspor.', ok: true } : { text: json.error ?? 'Gagal menyimpan.', ok: false });
  };

  // ---- sub-blok ganti password ----
  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [newPw2, setNewPw2] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busyPw, setBusyPw] = useState(false);
  const [msgPw, setMsgPw] = useState<{ text: string; ok: boolean } | null>(null);

  const gantiPassword = async () => {
    if (newPw.length < 6) {
      setMsgPw({ text: 'Password baru minimal 6 karakter.', ok: false });
      return;
    }
    if (newPw !== newPw2) {
      setMsgPw({ text: 'Konfirmasi password tidak sama.', ok: false });
      return;
    }
    setBusyPw(true);
    const json = await changeGuruPassword(oldPw, newPw);
    setBusyPw(false);
    if (json.ok) {
      setMsgPw({ text: 'Password diganti — kamu akan keluar & harus login ulang.', ok: true });
      setTimeout(onForcedLogout, 1600);
    } else {
      setMsgPw({ text: json.error ?? 'Gagal mengganti password.', ok: false });
    }
  };

  return (
    <Bagian
      id="profil"
      open={open}
      onToggle={onToggle}
      ikon={<IdCard className="h-5 w-5" aria-hidden />}
      judul="Profil & Akun Guru"
      deskripsi="Identitas dokumen ekspor · ganti password login"
    >
      <div className="flex flex-col gap-5">
        {/* ---- (a) identitas dokumen ---- */}
        <div className="flex flex-col gap-2.5">
          <SubLabel ikon={<School className="h-3.5 w-3.5 text-emerald-700" aria-hidden />}>
            Identitas — dipakai pada info dokumen ekspor
          </SubLabel>
          {!ident ? (
            <BrandLoader size="sm" label="Memuat identitas…" />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">Nama guru</span>
                  <Input value={ident.namaGuru} onChange={(e) => setIdent({ ...ident, namaGuru: e.target.value })} placeholder="Nama lengkap guru" className="h-10 rounded-xl text-13" />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">Kota</span>
                  <Input value={ident.kota} onChange={(e) => setIdent({ ...ident, kota: e.target.value })} placeholder="mis. Bandung" className="h-10 rounded-xl text-13" />
                </label>
              </div>
              {msgIdent && (
                <p role="status" className={`rounded-xl px-3 py-2 text-xs font-semibold ${msgIdent.ok ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'}`}>
                  {msgIdent.text}
                </p>
              )}
              <Button className="h-10 w-fit rounded-xl font-bold" disabled={busyIdent} onClick={() => void simpanIdentitas()}>
                {busyIdent ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Save className="h-4 w-4" aria-hidden />} Simpan Identitas
              </Button>
            </>
          )}
        </div>

        {/* ---- (b) keamanan akun ---- */}
        <div className="flex flex-col gap-2.5 border-t border-slate-200 pt-4 dark:border-slate-800">
          <SubLabel ikon={<Lock className="h-3.5 w-3.5 text-emerald-700" aria-hidden />}>
            Keamanan Akun — ganti password (semua sesi dikeluarkan)
          </SubLabel>
          <div className="flex max-w-md flex-col gap-2.5">
            {(
              [
                { id: 'pw-lama', label: 'Password lama', val: oldPw, set: setOldPw },
                { id: 'pw-baru', label: 'Password baru', val: newPw, set: setNewPw },
                { id: 'pw-baru2', label: 'Ulangi password baru', val: newPw2, set: setNewPw2 },
              ] as const
            ).map((f) => (
              <div key={f.id} className="flex flex-col gap-1">
                <Label htmlFor={f.id}>{f.label}</Label>
                <div className="relative">
                  <Input id={f.id} type={showPw ? 'text' : 'password'} value={f.val} onChange={(e) => f.set(e.target.value)} className="h-10 rounded-xl pr-10" autoComplete="current-password" />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label={showPw ? 'Sembunyikan password' : 'Lihat password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    {showPw ? <EyeSlash className="h-5 w-5" aria-hidden /> : <Eye className="h-5 w-5" aria-hidden />}
                  </button>
                </div>
              </div>
            ))}
            {msgPw && (
              <p role="status" className={`rounded-xl px-3 py-2 text-xs font-semibold ${msgPw.ok ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'}`}>
                {msgPw.text}
              </p>
            )}
            <Button className="h-10 w-fit rounded-xl font-bold" disabled={busyPw} onClick={() => void gantiPassword()}>
              {busyPw ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Save className="h-4 w-4" aria-hidden />} Ganti Password
            </Button>
          </div>
        </div>
      </div>
    </Bagian>
  );
}

// ============================================================
// BAGIAN 3 — Data & Backup (v4.18: data penyimpanan + backup/
// restore DIGABUNG jadi satu bagian — permintaan guru)
//   (a) TRANSPARANSI: apa saja yang tersimpan di server Firebase
//       vs hanya di perangkat (struktur mengikuti koleksi nyata
//       di src/lib/fb — bukan dokumentasi asal tempel);
//   (b) BACKUP & RESTORE: unduh seluruh data ke satu file JSON ·
//       pulihkan konten dengan aman (nilai siswa tak pernah
//       ditimpa).
// ============================================================

/** satu baris keterangan data tersimpan */
function BarisData({ judul, isi, aksen }: { judul: string; isi: ReactNode; aksen: 'awan' | 'lokal' }) {
  return (
    <li className="rounded-2xl border border-slate-200 bg-surface p-3 dark:border-slate-800 dark:bg-slate-900">
      <p className="flex items-center gap-1.5 text-13 font-semibold text-slate-800 dark:text-slate-100">
        <span
          className={`inline-block h-2 w-2 shrink-0 rounded-full ${
            aksen === 'awan' ? 'bg-emerald-500' : 'bg-amber-500'
          }`}
          aria-hidden
        />
        {judul}
        <span
          className={`ml-auto shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold uppercase tracking-wide ${
            aksen === 'awan'
              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
              : 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
          }`}
        >
          {aksen === 'awan' ? 'Server' : 'Perangkat'}
        </span>
      </p>
      <p className="mt-1 text-xs font-medium leading-relaxed text-slate-500 dark:text-slate-400">{isi}</p>
    </li>
  );
}

function BagianDataBackup({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  // ---- sub-blok backup / restore ----
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [ringkas, setRingkas] = useState<Record<string, number> | null>(null);
  const [confirmRestore, setConfirmRestore] = useState<BackupFile | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const muatRingkas = useCallback(async () => {
    setRingkas(await ringkasanData());
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- ringkasan data dimuat saat bagian dibuka (aksi eksplisit guru)
    if (open) void muatRingkas();
  }, [open, muatRingkas]);

  const unduh = async () => {
    setBusy(true);
    try {
      const b = await backupData();
      unduhBackup(b);
      await catatBackupTerakhir();
      setMsg({ text: 'Backup berhasil diunduh — simpan file JSON di tempat aman.', ok: true });
      await muatRingkas();
    } catch {
      setMsg({ text: 'Gagal membuat backup — periksa koneksi.', ok: false });
    }
    setBusy(false);
  };

  const pilihFile = (f: File | undefined) => {
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const json = JSON.parse(String(reader.result)) as BackupFile;
        setConfirmRestore(json);
      } catch {
        setMsg({ text: 'File tidak dapat dibaca — pastikan file backup JSON.', ok: false });
      }
    };
    reader.readAsText(f);
  };

  const restore = async (b: BackupFile) => {
    setConfirmRestore(null);
    setBusy(true);
    const json = await restoreContent(b);
    setBusy(false);
    if (json.ok) {
      setMsg({
        text: `Konten dipulihkan: ${json.materi ?? 0} materi · ${json.latihan ?? 0} latihan · ${json.kkm ?? 0} KKM. Nilai siswa TIDAK diubah.`,
        ok: true,
      });
      await muatRingkas();
    } else {
      setMsg({ text: json.error ?? 'Gagal memulihkan.', ok: false });
    }
  };

  return (
    <Bagian
      id="data"
      open={open}
      onToggle={onToggle}
      ikon={<CloudCheck className="h-5 w-5" aria-hidden />}
      judul="Data & Backup"
      deskripsi="Apa saja yang tersimpan · unduh backup · pulihkan konten"
    >
      <div className="flex flex-col gap-5">
        {/* ---- (a) transparansi penyimpanan ---- */}
        <div className="space-y-2.5">
          <SubLabel ikon={<CloudCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden />}>
            Data tersimpan — server vs perangkat
          </SubLabel>
          <p className="text-xs font-semibold leading-relaxed text-slate-500 dark:text-slate-400">
            Titik hijau = tersimpan di Firebase (bisa dibuka dari perangkat mana pun setelah masuk). Titik emas = hanya di
            perangkat ini, tidak pernah diunggah.
          </p>
          <ul className="grid gap-2 md:grid-cols-2">
            <BarisData
              judul="Materi & Latihan/Ulangan"
              aksen="awan"
              isi="Isi materi, soal + gambar, opsi jawaban, kode akses, batas waktu & jadwal — ditulis guru lewat panel Materi/Latihan."
            />
            <BarisData
              judul="Jawaban & nilai siswa"
              aksen="awan"
              isi="Nama, kelas, jawaban per soal, skor, dan durasi — tercatat otomatis saat siswa mengerjakan (termasuk pengerjaan ke-2)."
            />
            <BarisData
              judul="KKM & log atur-ulang"
              aksen="awan"
              isi="Batas tuntas per kelas (KKM) dan jejak saat guru mengatur-ulang kesempatan siswa — untuk rekap nilai yang jujur."
            />
            <BarisData
              judul="Identitas guru & teks bagikan"
              aksen="awan"
              isi="Nama sekolah, nama guru, kota (untuk info dokumen ekspor) dan templat pesan bagikan. v4.13: tanda tangan tidak lagi disimpan/diunggah."
            />
            <BarisData
              judul="Riwayat analisa butir"
              aksen="lokal"
              isi="Hasil analisa tersimpan di penyimpanan peramban (localStorage) — cepat dibuka ulang dan tidak meninggalkan perangkat."
            />
            <BarisData
              judul="Data input analisa (Ketik Cepat / Excel)"
              aksen="lokal"
              isi="Kunci & jawaban siswa yang diketik/ditempel/diunggah diproses SEPENUHNYA di peramban — tidak dikirim ke server."
            />
          </ul>
        </div>

        {/* ---- (b) backup & restore ---- */}
        <div className="flex flex-col gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
          <SubLabel ikon={<Download className="h-3.5 w-3.5 text-emerald-700" aria-hidden />}>
            Backup &amp; Restore
          </SubLabel>
          {ringkas && (
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(ringkas)
                .filter(([, n]) => n > 0)
                .map(([k, n]) => (
                  <span key={k} className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                    {k}: {n}
                  </span>
                ))}
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Button className="h-10 rounded-xl font-bold" disabled={busy} onClick={() => void unduh()}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Download className="h-4 w-4" aria-hidden />}
              Backup Sekarang (Unduh JSON)
            </Button>
            <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => pilihFile(e.target.files?.[0])} aria-label="Pilih file backup" />
            <Button variant="outline" className="h-10 rounded-xl font-bold" disabled={busy} onClick={() => fileRef.current?.click()}>
              <Upload className="h-4 w-4" aria-hidden /> Restore dari File
            </Button>
          </div>
          <p className="text-xs font-semibold leading-relaxed text-slate-400">
            Backup menyimpan <b>seluruh data</b> (materi, soal, nilai, KKM) ke satu file JSON di perangkatmu.
            Restore hanya mengembalikan <b>konten</b> (materi/latihan/KKM) dengan mode gabung —{' '}
            <b>nilai &amp; riwayat siswa tidak pernah ditimpa</b>.
          </p>
          {msg && (
            <p role="status" className={`rounded-xl px-3 py-2 text-xs font-semibold ${msg.ok ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'}`}>
              {msg.text}
            </p>
          )}
        </div>
      </div>

      {/* konfirmasi restore */}
      <Dialog open={confirmRestore !== null} onOpenChange={(o) => !o && setConfirmRestore(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Pulihkan konten dari backup?</DialogTitle>
            <DialogDescription>
              {confirmRestore ? (
                <>
                  Backup dibuat {new Date(confirmRestore.createdAt).toLocaleString('id-ID')}. Materi/latihan/KKM akan
                  dikembalikan dengan mode gabung. <b>Nilai &amp; riwayat siswa tidak diubah.</b>
                </>
              ) : null}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setConfirmRestore(null)}>
              Batal
            </Button>
            <Button disabled={busy} onClick={() => confirmRestore && void restore(confirmRestore)}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <ArrowsClockwise className="h-4 w-4" aria-hidden />}
              Ya, Pulihkan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Bagian>
  );
}

// ============================================================
// BAGIAN 2 — Teks Bagikan (pesan latihan/ulangan ke siswa)
// ============================================================

/** data contoh LATIHAN — pakai kode + timer (semua placeholder terisi) */
const CONTOH_LATIHAN = {
  jenis: 'LATIHAN',
  judul: 'Latihan Operasi Bilangan Bulat',
  kelas: '7',
  soal: '10',
  maks: '2x',
  kode: 'A7B2',
  tautan: 'https://duniamatematika.id/#/kelas/7?l=contoh',
  waktu: 'Batas waktu 30 menit sejak mulai — kerjakan dengan tenang dan teliti.',
  jadwal: '',
};

/** data contoh ULANGAN — tanpa kode & timer (baris placeholder kosong hilang) */
const CONTOH_ULANGAN = {
  jenis: 'ULANGAN',
  judul: 'Ulangan Bilangan Bulat',
  kelas: '7',
  soal: '5',
  maks: '1x',
  kode: '',
  tautan: 'https://duniamatematika.id/#/kelas/7?l=contoh',
  waktu: '',
  jadwal: 'Dibuka 9 Okt 2026 · ditutup 11 Okt 2026.',
};

function BagianBagikan({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  const [draft, setDraft] = useState<string | null>(null); // null = masih memuat
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [contohMode, setContohMode] = useState<'latihan' | 'ulangan'>('latihan');
  const areaRef = useRef<HTMLTextAreaElement | null>(null);

  const load = useCallback(async () => {
    setDraft(await getShareTemplate());
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- pemuatan data eksternal saat bagian dibuka (aksi eksplisit guru)
    if (open) void load();
  }, [open, load]);

  /** sisipkan token placeholder pada posisi kursor di textarea */
  const sisip = (token: string) => {
    if (draft === null) return;
    const el = areaRef.current;
    if (!el) {
      setDraft(draft + token);
      return;
    }
    const mulai = el.selectionStart ?? draft.length;
    const akhir = el.selectionEnd ?? mulai;
    const next = draft.slice(0, mulai) + token + draft.slice(akhir);
    setDraft(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(mulai + token.length, mulai + token.length);
    });
  };

  const simpan = async () => {
    if (draft === null) return;
    setBusy(true);
    const json = await saveShareTemplate(draft);
    setBusy(false);
    setMsg(json.ok ? { text: 'Teks bagikan tersimpan — dipakai pada tombol Bagikan.', ok: true } : { text: json.error ?? 'Gagal menyimpan.', ok: false });
  };

  const panjang = draft?.length ?? 0;

  return (
    <Bagian
      id="bagikan"
      open={open}
      onToggle={onToggle}
      ikon={<Share2 className="h-5 w-5" aria-hidden />}
      judul="Teks Bagikan"
      deskripsi="Atur isi pesan saat membagikan latihan/ulangan ke siswa"
    >
      <div className="flex flex-col gap-2.5">
        <p className="text-xs font-semibold leading-relaxed text-slate-500 dark:text-slate-400">
          Pesan ini dipakai pada tombol <b>Bagikan</b> di tab Latihan. Ketik teks bebas lalu selipkan
          <b> placeholder</b> di bawah — datanya terisi otomatis saat pesan dibuat. Format{' '}
          <b>*tebal*</b> dan <b>`kode`</b> mengikuti WhatsApp. Baris placeholder yang kosong (mis.{' '}
          <b>{'{kode}'}</b> atau <i>Kode Akses: {'{kode}'}</i> pada latihan tanpa kode) hilang sendiri.
        </p>
        <p className="rounded-xl bg-sky-50 px-3 py-2 text-xs font-semibold leading-relaxed text-sky-800 dark:bg-sky-950/50 dark:text-sky-300">
          {'{maks}'} terisi <b>2x</b> (latihan) atau <b>1x</b> (ulangan) saja — teks pengantarnya tulis sendiri,
          mis. <i>maks {'{maks}'}</i>. {'{kode}'} terisi <b>kode 4 karakter saja</b>, mis. <i>Kode: {'{kode}'}</i> → <i>Kode: A7B2</i>.
        </p>

        {draft === null ? (
          <BrandLoader size="sm" label="Memuat teks bagikan…" />
        ) : (
          <>
            {/* token siap sisip — klik untuk menempel di posisi kursor */}
            <div className="flex flex-wrap gap-1.5">
              {SHARE_PLACEHOLDERS.map((p) => (
                <button
                  key={p.token}
                  type="button"
                  onClick={() => sisip(p.token)}
                  title={p.ket}
                  className="chip-press rounded-lg border border-slate-200 bg-inset px-2 py-1 font-mono text-xs font-semibold text-emerald-700 hover:border-emerald-300 hover:bg-emerald-50 dark:border-slate-700 dark:bg-slate-800/60 dark:text-emerald-300 dark:hover:bg-slate-800"
                >
                  {p.token}
                </button>
              ))}
            </div>

            <div className="relative">
              <textarea
                ref={areaRef}
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value.slice(0, SHARE_TEMPLATE_MAX));
                  setMsg(null);
                }}
                rows={12}
                aria-label="Teks bagikan"
                className="nice-scroll w-full rounded-xl border border-slate-300 bg-surface p-3 font-mono text-xs leading-relaxed text-slate-700 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:focus:ring-emerald-900/50"
                spellCheck={false}
              />
              <span className={`absolute bottom-2 right-2.5 rounded-md px-1.5 py-0.5 text-xs font-semibold tabular-nums ${panjang > SHARE_TEMPLATE_MAX - 200 ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500'}`}>
                {panjang}/{SHARE_TEMPLATE_MAX}
              </span>
            </div>

            {/* pratinjau pesan — bisa ganti contoh latihan/ulangan */}
            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Pratinjau (data contoh)</p>
                <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800" role="tablist" aria-label="Jenis contoh">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={contohMode === 'latihan'}
                    onClick={() => setContohMode('latihan')}
                    className={`rounded-md px-2 py-0.5 text-xs font-semibold transition-colors ${contohMode === 'latihan' ? 'bg-surface text-sky-700 dark:bg-slate-900 dark:text-sky-300' : 'text-slate-500 dark:text-slate-400'}`}
                  >
                    Latihan
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={contohMode === 'ulangan'}
                    onClick={() => setContohMode('ulangan')}
                    className={`rounded-md px-2 py-0.5 text-xs font-semibold transition-colors ${contohMode === 'ulangan' ? 'bg-surface text-violet-700 dark:bg-slate-900 dark:text-violet-300' : 'text-slate-500 dark:text-slate-400'}`}
                  >
                    Ulangan
                  </button>
                </div>
              </div>
              <pre className="nice-scroll max-h-56 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-inset p-3 font-sans text-xs leading-relaxed text-slate-600 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
{renderShareTemplate(draft, contohMode === 'latihan' ? CONTOH_LATIHAN : CONTOH_ULANGAN)}
              </pre>
              <p className="mt-1 text-xs font-semibold text-slate-400 dark:text-slate-500">
                {contohMode === 'latihan'
                  ? 'Contoh latihan: pakai kode akses + batas waktu — semua baris terisi.'
                  : 'Contoh ulangan: tanpa kode & timer — baris {kode} dan {waktu} otomatis hilang.'}
              </p>
            </div>

            {msg && (
              <p role="status" className={`rounded-xl px-3 py-2 text-xs font-semibold ${msg.ok ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'}`}>
                {msg.text}
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              <Button className="h-10 rounded-xl font-bold" disabled={busy || draft.trim() === ''} onClick={() => void simpan()}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Save className="h-4 w-4" aria-hidden />} Simpan Teks Bagikan
              </Button>
              <Button
                variant="outline"
                className="h-10 rounded-xl font-bold"
                disabled={draft === DEFAULT_SHARE_TEMPLATE}
                onClick={() => {
                  setDraft(DEFAULT_SHARE_TEMPLATE);
                  setMsg(null);
                }}
                title="Isi kembali teks bawaan (belum disimpan) — pesan WhatsApp siap kirim dengan emoji & format tebal"
              >
                <ArrowsClockwise className="h-4 w-4" aria-hidden /> Kembalikan ke Bawaan
              </Button>
            </div>
          </>
        )}
      </div>
    </Bagian>
  );
}


// ============================================================
// BAGIAN 4 — Informasi website (versi + changelog berkategori)
// Riwayat dibedakan: FITUR BARU (hijau) · PERBAIKAN (biru) ·
// DIHAPUS (merah).
// (v4.8) ATURAN PERMANEN: yang ditampilkan hanya 3 VERSI TERBARU
// — daftar di app-settings sudah terpangkas otomatis ke 3 entri,
// sehingga tidak ada lagi kontrol sembunyikan versi (fitur lama
// dihapus: kontrol jadi redundan dan hanya memenuhi layar).
// ============================================================

/** label kategori per daftar perubahan */
function KategoriList({
  label,
  warna,
  items,
}: {
  label: string;
  warna: 'emerald' | 'sky' | 'rose';
  items: string[];
}) {
  if (items.length === 0) return null;
  const chip = {
    emerald: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
    sky: 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
    rose: 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
  }[warna];
  const titik = {
    emerald: 'bg-emerald-500',
    sky: 'bg-sky-500',
    rose: 'bg-rose-500',
  }[warna];
  return (
    <div className="mt-1.5">
      <span className={`inline-block rounded-md px-1.5 py-0.5 text-xs font-semibold uppercase tracking-wide ${chip}`}>
        {label}
      </span>
      <ul className="mt-1 flex list-disc flex-col gap-0.5 pl-5">
        {items.map((p, i) => (
          <li key={i} className="text-xs font-medium leading-relaxed text-slate-500 dark:text-slate-400">
            <span className={`mr-1 inline-block h-1.5 w-1.5 rounded-full align-middle ${titik}`} aria-hidden />
            {p}
          </li>
        ))}
      </ul>
    </div>
  );
}

function BagianInfo({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  return (
    <Bagian
      id="info"
      open={open}
      onToggle={onToggle}
      ikon={<Info className="h-5 w-5" aria-hidden />}
      judul="Informasi Website"
      deskripsi="Versi & riwayat pembaruan terbaru"
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-600 px-3 py-1.5 text-sm font-semibold text-white">
            Versi {APP_VERSION}
          </span>
          <span className="text-xs font-semibold text-slate-400">Dunia Matematika — Media Belajar Matematika SMP</span>
        </div>

        {/* riwayat versi — hanya 3 TERBARU (aturan v4.8); entri terbaru
            dibuat selebar penuh (kartu unggulan), dua berikutnya
            berdampingan di laptop — di ponsel tetap satu kolom */}
        <ul className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
          {CHANGELOG.map((c, idx) => (
            <li
              key={c.versi}
              className={`rounded-xl border bg-inset p-3 dark:bg-slate-800/60 ${
                idx === 0
                  ? 'border-emerald-300 ring-1 ring-emerald-200 dark:border-emerald-800 dark:ring-emerald-900/60 lg:col-span-2'
                  : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-slate-800 px-2 py-0.5 text-xs font-semibold text-white dark:bg-slate-200 dark:text-slate-900">v{c.versi}</span>
                <span className="text-13 font-semibold text-slate-800 dark:text-slate-100">{c.judul}</span>
                <span className="min-w-0 flex-1" />
                <span className="text-xs font-semibold text-slate-400">
                  {new Date(c.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                </span>
              </div>
              {/* versi baru: dibedakan per kategori */}
              {c.fitur && (c.fitur.length > 0 || (c.perbaikan?.length ?? 0) > 0 || (c.dihapus?.length ?? 0) > 0) ? (
                <>
                  <KategoriList label="Fitur Baru" warna="emerald" items={c.fitur} />
                  <KategoriList label="Perbaikan" warna="sky" items={c.perbaikan ?? []} />
                  <KategoriList label="Dihapus" warna="rose" items={c.dihapus ?? []} />
                </>
              ) : (
                <ul className="mt-1.5 flex list-disc flex-col gap-0.5 pl-5">
                  {(c.perubahan ?? []).map((p, i) => (
                    <li key={i} className="text-xs font-medium leading-relaxed text-slate-500 dark:text-slate-400">
                      {p}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>

        <p className="text-xs font-semibold leading-relaxed text-slate-400">
          Hanya <b>3 versi terbaru</b> yang ditampilkan. Riwayat lengkap tersimpan di arsip pengembang.
        </p>
      </div>
    </Bagian>
  );
}
