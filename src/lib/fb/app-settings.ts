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
  {
    versi: '7.0.3',
    tanggal: '2026-12-08',
    judul: "Latar seni khas di SETIAP halaman: motif geometri berbeda tiap layar — Panel Guru, kuis, hasil, materi, sampai halaman 404",
    fitur: [
      "MOTIF PER HALAMAN: Panel Guru = jaring heksagon \"sel saraf pendidik\"; Kuis/Latihan = dua gelombang sinus bersilang + sumbu koordinat; Hasil = sinar pencapaian + medali segi-enam emas; Materi = sudut siku + busur derajat ala buku geometri; 404 = kubus isometrik \"tersesat\" + tanda tanya gradien. Tiap layar kini punya identitas visual sendiri.",
      "Semua motif inline SVG HD (1,5–3 KB): tajam di layar berapa pun, NOL berkas gambar & NOL permintaan jaringan baru.",
    ],
    perbaikan: [
      "Performa terjaga: motif dipasang di layer GPU sendiri (.seni-latar — translateZ + contain strict), digambar sekali lalu di-cache; pengukuran FPS sebelum vs sesudah IDENTIK dan 0 long task (>50ms) di semua halaman.",
      "Mode gelap: seluruh motif otomatis dirapatkan 45% lewat satu aturan — tetap cantik tanpa mengganggu baca.",
      "Kontras tombol disabled mode gelap diperbaiki (4,32 → 4,77:1, AA) — temuan audit matriks penuh 56 layar.",
    ],
    dihapus: [],
  },
  {
    versi: '7.0.2',
    tanggal: '2026-12-01',
    judul: "Bahasa desain baru “PRISMA”: seni geometri tajam & HD, kartu bergaris gradien biru-emas, identitas tiga warna yang seragam",
    fitur: [
      "SENI VEKTOR BARU (SVG HD): prisma segi enam, kurva fungsi, segitiga siku, lingkaran berjari-jari, dan simbol matematika (π ∑ √ ½ ÷) kini menghiasi beranda dan kepala halaman Kelas/Panduan/Analisa — gambar vektor murni: tajam di semua ukuran layar, tanpa berkas gambar dan tanpa permintaan jaringan.",
      "KARTU PRISMA: kartu belajar dan kartu pintasan bergaris tepi gradien biru→emas dengan bayangan premium berlapis — tegas sekaligus halus.",
      "ORNAMEN PENANDA: dua prisma silang biru-emas menandai judul Panduan Belajar & Analisa Butir Soal.",
      "CHIP KACA: lencana statistik hero berbingkai gradien kaca (mode gelap ikut dirancang).",
    ],
    perbaikan: [
      "IDENTITAS TIGA WARNA: garis biru→langit→emas kini seragam di strip footer dan garis progres baca.",
      "Semua seni statis (nol animasi berulang), aria-hidden, dan diuji ulang: kontras, overflow, dan error konsol tetap nol.",
    ],
    dihapus: [],
  },
  {
    versi: '7.0.1',
    tanggal: '2026-12-01',
    judul: "Upgrade teknologi tampilan: perpindahan halaman lebih halus, aplikasi lebih ringan saat pertama dibuka, judul yang menyesuaikan ukuran layar",
    fitur: [
      "PERPINDAHAN HALAMAN HALUS: berpindah antarhalaman kini memakai animasi bawaan peramban (View Transitions — Chrome 111+, Firefox 144+, Safari 18+), tanpa pustaka animasi tambahan; otomatis nonaktif bila perangkat diatur “kurangi gerak”.",
      "GARIS PROGRES BACA: garis tipis 3px di tepi atas menunjukkan sejauh mana halaman panjang (Kelas, Materi, Analisa, Panduan) telah dibaca — digerakkan langsung oleh guliran, dengan cadangan JavaScript untuk peramban lama.",
      "JUDUL FLUIDA: judul beranda & judul halaman membesar/mengecil mulus mengikuti lebar layar (30 → 36 → 44px), bukan melompat di titik putus.",
      "PEMUATAN CERDAS: kode halaman Panduan/Analisa baru dimuat saat kursor atau tombol keyboard menunjuk tautannya; kode materi & kuis dimuat saat perangkat senggang; kode hasil dimuat saat kuis dimulai.",
    ],
    perbaikan: [
      "LEBIH RINGAN SAAT DIBUKA: Firebase (±185 KB terkompresi) & modul login tidak lagi dimuat di beranda — hanya saat benar-benar dibutuhkan; permintaan ke server login tidak terjadi lagi saat membuka beranda.",
      "DEPENDENSI TERBARU: Next.js 16.4.6, React 19.3.1, Tailwind CSS 4.3.5, TypeScript 6.0.3, ESLint 10.16, Firebase 13.4.0.",
      "LAYOUT: tinggi header seragam 61px di semua halaman pada layar ≥768px; bilah gulir tab disembunyikan rapi (juga di Firefox); footer aman di HP berponi; tombol ikon beranda 40px di desktop (sebelumnya 36px).",
    ],
    dihapus: [],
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
