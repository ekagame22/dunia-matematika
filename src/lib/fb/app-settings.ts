// ============================================================
// DUNIA MATEMATIKA — Identitas sekolah & informasi versi web
// Koleksi: appMeta/identitas { namaSekolah, namaGuru, kota }
// (read publik, tulis guru — sama seperti appMeta lain).
// v4.13: field ttdImage DIHAPUS — fitur unggah tanda tangan
// dihilangkan; saat guru menyimpan identitas, field lama
// ttdImage di-nul-kan supaya data legacy ikut terbersihkan.
// Versi aplikasi didefinisikan lokal (VERSION + CHANGELOG).
// ============================================================

import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { cloudMode, cloudReady, probeCloud } from './cloud';
import { cached, invalidate } from './cache';
import { CLOUD_OFFLINE_ERROR } from './cloud-errors';
import { DEFAULT_SHARE_TEMPLATE, SHARE_TEMPLATE_MAX } from '../share-template';

// ---------------- versi aplikasi (Informasi Website) ----------------
// Nilai versi kini tinggal di ../versi-app (modul ringan tanpa
// import Firestore) supaya komponen akar bisa membandingkan versi
// bundel vs versi server TANPA menarik modul fb ke chunk awal.
import { APP_VERSION } from '../versi-app';

export { APP_VERSION };

export interface ChangelogEntry {
  versi: string;
  tanggal: string;
  judul: string;
  /** FITUR BARU yang ditambahkan (label hijau) */
  fitur?: string[];
  /** masalah yang DIPERBAIKI (label biru) */
  perbaikan?: string[];
  /** fitur/tampilan yang DIHAPUS (label merah) */
  dihapus?: string[];
  /** daftar polos tanpa kategori — versi lama, ditampilkan apa adanya */
  perubahan?: string[];
}

// Riwayat versi: ATURAN PERMANEN (v4.8) — CHANGELOG hanya memuat
// **3 VERSI TERBARU**. Setiap menambah entri baru di depan, HAPUS
// entri tertua sehingga panjangnya SELALU 3. Versi lebih lama sudah
// diarsipkan di riwayat git/worklog — Pengaturan hanya menampilkan
// yang masih relevan bagi guru.

export const CHANGELOG: ChangelogEntry[] = [
  {
    versi: '7.3.0',
    tanggal: '2026-12-10',
    judul: 'Sentuhan halus menyeluruh: ganti tema, dialog, dropdown, toast, akordeon & pergantian soal kini bergerak mulus — satu bahasa gerak untuk seluruh situs',
    fitur: [
      "GANTI TEMA HALUS: mode gelap/terang kini berpindah dengan cross-fade View Transition 200ms (dulu seluruh warna halaman berubah dalam satu frame — terasa mentanglepak). Otomatis langsung tanpa animasi bila perangkat diatur 'kurangi gerak'.",
      "AKORDEON BERGERAK: Cara Mengerjakan, pembahasan layar hasil, dan daftar isi materi kini membuka/menutup dengan tinggi beranimasi 260ms (grid-rows) — dulu isinya 'mentunglepak'. Pembahasan kini juga muncul beruntun (stagger).",
      "PERGANTIAN SOAL HALUS: kartu soal + opsi kuis memudar 140ms tiap pindah nomor (opacity saja — klik opsi tidak terganggu); layar kuis, materi, dan 404 kini punya animasi masuk seragam dengan halaman lain.",
    ],
    perbaikan: [
      "SATU BAHASA GERAK: dialog kini 280/190ms dari token gerak (--dur-in/out-apple) — dulu tiga durasi berbeda dalam satu komponen; dropdown Pilih & toast kini memudar keluar 150ms alih-alih hilang mendadak.",
      "TAB GURU ANTI-SENTAK: kerangka muat (skeleton) yang mengiringi anatomi tab menggantikan spinner kecil — pergantian 7 tab tidak lagi 'kosong→penuh' menyentak.",
      "HOVER SERAGAM: kartu pintasan beranda memakai .hover-lift resmi (naik 2px, bayangan navy) — dulu dua kedalaman hover berbeda dalam satu halaman.",
      "HIGIENE CSS: .anim-shake akhirnya DIDEFINISIKAN (dulu dipakai tanpa definisi — diam saja), kelas fantasi .anim-bob & rujukan loader-circle-md dibuang, InfoStrip sejajar rounded-2xl.",
    ],
    dihapus: [],
  },
  {
    versi: '7.2.0',
    tanggal: '2026-12-09',
    judul: 'Layar hasil dirawat: rombakan layout + pembahasan, KKM sekolah satu angka, dan perataan latar seni seluruh layar',
    fitur: [
      "ROMBAKAN LAYAR HASIL: satu kolom lega (hero → panel nilai besar dengan ringkasan Benar/Durasi/Bobot/KKM → kartu status → pembahasan → aksi). Pembahasan kini KARTU PER SOAL dengan nomor berwarna, terbuka secara bawaan, plus ringkasan 'x/y benar'.",
      "KKM SEKOLAH SATU ANGKA: dialog Atur KKM kini satu masukan yang berlaku untuk semua kelas (7, 8, 9) sekaligus.",
      "ALUR ANALISA BUTIR DIPER PENDEK: tab guru & halaman publik mendarat LANGSUNG di layar kerja; panduan lengkap kini dialog ringkas '3 langkah' + contoh hasil.",
    ],
    perbaikan: [
      "Titik progres saat pengerjaan kini NETRAL (biru = sudah dijawab) — tidak lagi membocorkan benar/salah lewat warna; hasil baru muncul setelah dikirim.",
      "Pratinjau PDF diperbaiki: CSP kini mengizinkan blob: sehingga iframe pratinjau berjalan (dulu 'content blocked').",
      "Latar seni SVG diseragamkan MENUTUP SELURUH LAYAR di semua halaman (kuis, hasil, materi, 404, guru, kelas, analisa, panduan) — tetap satu layer GPU, nol repaint.",
      "Tombol diseragamkan: varian resmi (destructive/outline/ghost) dan tinggi seragam di dialog CloudStatus, pratinjau PDF, dan aksi layar hasil.",
    ],
    dihapus: [],
  },
  {
    versi: '7.1.0',
    tanggal: '2026-12-09',
    judul: 'Ujian sungguhan: jawab bebas dulu, nilai & pembahasan baru muncul setelah dikirim',
    fitur: [
      "ALUR UJIAN BARU: siswa menjawab semua soal secara bebas — boleh loncat antar nomor dan MENGUBAH jawaban — lalu menekan Kirim Jawaban satu kali (dengan konfirmasi). Nilai dan pembahasan langsung muncul di layar hasil.",
      "PEMBAHASAN TANPA BOCOR: jawaban yang salah hanya ditandai 'Salah' — jawaban yang benar TIDAK ditampilkan. Siswa terdorong mempelajari ulang, bukan menyalin kunci.",
      "PANEL GURU RAPI: tombol 'Latihan Baru' & 'Ulangan Baru' digabung jadi SATU tombol 'Latihan / Ulangan Baru' — jenisnya dipilih di dalam formulir (fungsi ganda disatukan).",
      "STATUS FIRESTORE REALTIME: ikon di navbar guru berkedip HIJAU saat terhubung dan MERAH saat putus — diperbarui tiap 30 detik serta saat jendela fokus / jaringan pulih.",
      "GENERATE AI LEBIH PINTAR: soal kini selaras dengan MATERI ACUAN (sub-materi + rumus kunci materi tujuan dikirim ke AI), sebaran merata ke seluruh sub-topik, pengecoh wajib dari miskonsepsi bernama, dan opsi 'semua jawaban benar' dilarang.",
      "LOGIN GURU LEBIH MENARIK: geometri prisma sapphire-emas + jaring heksagon pendidik, tata letak lebih segar, teks lebih ringkas.",
    ],
    perbaikan: [
      "KEAMANAN DIPERKUAT: Content-Security-Policy (skrip/gambar/koneksi dibatasi ke origin aplikasi + YouTube untuk video materi), HSTS, Cross-Origin-Resource-Policy, pembatasan laju 12 generate/10 menit per IP, dan batas ukuran body API.",
      "Progres membaca DOBEL di halaman materi disatukan — kini hanya satu bilah di puncak layar (bilah lokal di kartu daftar isi dihapus).",
      "Teks di layar kuis, hasil, dan login diperingkas agar lebih cepat dibaca.",
      "Data nilai yang dikirim ke guru tetap lengkap (jawaban per soal + kunci untuk arsip) — pembatasan hanya di tampilan siswa.",
    ],
    dihapus: [
      "Umpan balik benar/salah instan per soal saat pengerjaan (diganti alur kirim sekali di akhir).",
    ],
  },
];

// ---------------- identitas sekolah (untuk ekspor & dokumen) ----------------

export interface IdentitasSekolah {
  namaSekolah: string;
  namaGuru: string;
  kota: string;
}

const DEFAULT_IDENTITAS: IdentitasSekolah = {
  namaSekolah: '',
  namaGuru: '',
  kota: '',
};

export async function getIdentitas(): Promise<IdentitasSekolah> {
  if (cloudMode() !== 'cloud') return { ...DEFAULT_IDENTITAS };
  // v3.17: tercache — identitas dipakai di beberapa layar sekaligus
  // (Nilai, ekspor) tanpa membaca ulang dokumennya
  return cached(
    'appmeta:identitas',
    120_000,
    async () => {
      try {
        const snap = await getDoc(doc(db, 'appMeta', 'identitas'));
        if (!snap.exists()) return { ...DEFAULT_IDENTITAS };
        const v = snap.data();
        return {
          namaSekolah: (v.namaSekolah as string) ?? '',
          namaGuru: (v.namaGuru as string) ?? '',
          kota: (v.kota as string) ?? '',
        };
      } catch {
        return { ...DEFAULT_IDENTITAS };
      }
    },
    { swr: true },
  );
}

export async function saveIdentitas(
  identitas: IdentitasSekolah,
): Promise<{ ok: boolean; error?: string }> {
  await probeCloud();
  if (!cloudReady()) return { ok: false, error: CLOUD_OFFLINE_ERROR };
  try {
    await setDoc(
      doc(db, 'appMeta', 'identitas'),
      {
        namaSekolah: identitas.namaSekolah.trim().slice(0, 120),
        namaGuru: identitas.namaGuru.trim().slice(0, 120),
        kota: identitas.kota.trim().slice(0, 60),
        // v4.13: bersihkan field ttdImage lama (fitur dihapus) —
        // null menimpa nilai yang pernah tersimpan sebelumnya
        ttdImage: null,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
    invalidate(['appmeta:identitas']);
    return { ok: true };
  } catch {
    return { ok: false, error: 'Gagal menyimpan identitas — periksa koneksi.' };
  }
}

// ---------------- teks bagikan (pesan latihan/ulangan) ----------------
// Dokumen: appMeta/bagikan { teks } — dibaca publik (dipakai dialog
// Bagikan saat guru membagikan latihan), ditulis guru saja.
// Tersimpan PERMANEN di server: suntingan guru tetap dipakai walau
// aplikasi diperbarui (pembaruan hanya menambah versi baru).

export async function getShareTemplate(): Promise<string> {
  // tunggu sonda cloud selesai — baca sebelum sonda selesai akan
  // salah mengembalikan teks bawaan (tampak "balik ke awal")
  await probeCloud();
  if (cloudMode() !== 'cloud') return DEFAULT_SHARE_TEMPLATE;
  return cached(
    'appmeta:bagikan',
    120_000,
    async () => {
      try {
        const snap = await getDoc(doc(db, 'appMeta', 'bagikan'));
        if (!snap.exists()) return DEFAULT_SHARE_TEMPLATE;
        const v = snap.data();
        return typeof v.teks === 'string' && v.teks.trim() !== '' ? v.teks : DEFAULT_SHARE_TEMPLATE;
      } catch {
        return DEFAULT_SHARE_TEMPLATE;
      }
    },
    { swr: true },
  );
}

export async function saveShareTemplate(
  teks: string,
): Promise<{ ok: boolean; error?: string }> {
  await probeCloud();
  if (!cloudReady()) return { ok: false, error: CLOUD_OFFLINE_ERROR };
  try {
    await setDoc(
      doc(db, 'appMeta', 'bagikan'),
      { teks: teks.slice(0, SHARE_TEMPLATE_MAX), updatedAt: serverTimestamp() },
      { merge: true },
    );
    invalidate(['appmeta:bagikan']);
    return { ok: true };
  } catch {
    return { ok: false, error: 'Gagal menyimpan teks bagikan — periksa koneksi.' };
  }
}
