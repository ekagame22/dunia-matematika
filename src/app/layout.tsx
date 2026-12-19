import type { Metadata, Viewport } from "next";
import {
  Bricolage_Grotesque,
  Caveat,
  Inter,
  Geist_Mono,
} from "next/font/google";
import "./globals.css";

// Inter: dirancang khusus untuk LAYAR — tinggi x lebih besar, bentuk
// huruf terbuka & ter-hinting rapi di ukuran kecil → nyaman dibaca
// lama (materi, soal, tabel) tanpa cepat melelahkan mata.
const interSans = Inter({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

// v7.3.0 — BRICOLAGE GROTESQUE: font DISPLAY (judul, angka statistik,
// nama brand). Grotesque berkarakter tinggi — lekukan huruf unik
// (asal "bricolage": dirakit dari aneka bentuk), sedikit menyempit di
// bobot tebal → judul besar terasa DISEUSUN, bukan sekadar dibold.
// Karakter kuat yang tetap terbaca jernih — pas untuk identitas
// platform pendidikan yang ingin tampil muda & percaya diri.
const bricolageDisplay = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  display: "swap",
});

// v7.3.0 — CAVEAT: font aksen TULISAN TANGAN (subjudul beranda &
// sorotan kecil). Kontras personal di samping display yang tegas —
// memberi kesan "catatan guru di papan tulis" yang hangat & ramah.
const caveatTulis = Caveat({
  variable: "--font-caveat",
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// domain produksi — ubah bila situs berpindah host
const SITE_URL = "https://duniamatematika.id";

const SITE_TITLE = "Dunia Matematika — Belajar Matematika SMP Kelas 7, 8, 9";

// Meta description (±150–160 karakter sesuai rencana SEO)
const SITE_DESCRIPTION =
  "Dunia Matematika adalah platform belajar matematika SMP kelas 7, 8, dan 9. Pilih kelasmu lalu pelajari materi, rumus penting, dan contoh soal — kerjakan latihan & ulangan dengan penilaian otomatis.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  keywords: [
    "belajar matematika",
    "matematika SMP",
    "pembelajaran matematika",
    "latihan soal matematika",
    "contoh soal matematika",
    "rumus matematika",
    "penilaian otomatis",
    "kelas 7",
    "kelas 8",
    "kelas 9",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Dunia Matematika",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    locale: "id_ID",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Dunia Matematika — platform belajar matematika SMP Kelas 7, 8, 9",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ["/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [
      { url: "/logo-64.png", type: "image/png", sizes: "64x64" },
      { url: "/logo-192.png", type: "image/png", sizes: "192x192" },
    ],
    apple: [{ url: "/apple-touch-icon.png", type: "image/png", sizes: "180x180" }],
  },
  manifest: "/manifest.webmanifest",
  applicationName: "Dunia Matematika",
  category: "education",
  appleWebApp: {
    capable: true,
    title: "Dunia Matematika",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  // warna tema mengikuti palet biru monokrom (#2196F3 terang, navy #091A3A gelap)
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#2196F3" },
    { media: "(prefers-color-scheme: dark)", color: "#091A3A" },
  ],
  width: "device-width",
  initialScale: 1,
  // v7.0.1 — layar penuh di HP berponi/notch (PWA & Safari): halaman
  // merentang sampai tepi perangkat; bagian bawah diberi jarak aman
  // lewat env(safe-area-inset-bottom) di footer & bilah tempel.
  viewportFit: "cover",
};

// Skrip kecil sebelum hidrasi: pasang kelas .dark HANYA bila pengguna
// memilih mode gelap (tersimpan). Default: mode terang.
const themeInitScript = `(function(){try{if(localStorage.getItem('lift-theme')==='dark')document.documentElement.classList.add('dark');}catch(e){}})();`;

// v4.9 — PELINDUNG SEO LINGKUNGAN PRATINJAU: situs ini juga tersaji di
// host staging/preview (mis. *.space-z.ai). Agar mesin pencari tidak
// menduplikasi konten, host SELAIN duniamatematika.id otomatis diberi
// meta robots noindex·nofollow (crawler memakai aturan paling ketat
// saat ada dua meta robots). Canonical & og:url sudah menunjuk domain
// utama lewat metadataBase di atas — tautan sosial tetap mendarat ke
// duniamatematika.id. localhost dibiarkan bebas (tak pernah dirayapi).
const seoGuardScript = `(function(){try{var h=location.hostname;var produksi=h==='duniamatematika.id'||h==='www.duniamatematika.id';var lokal=h==='localhost'||h==='127.0.0.1'||h==='0.0.0.0';if(!produksi&&!lokal){var m=document.createElement('meta');m.setAttribute('name','robots');m.setAttribute('content','noindex, nofollow');document.head.appendChild(m);}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      // v7.4.0 — FIX FONT JUDUL: variabel font next/font dipasang di <html>
      // (bukan <body>). Sejak v4.16 rantai --font-display menggantikan
      // var(--font-bricolage/--font-jakarta) di scope :root — sedangkan
      // variabelnya hanya terdefinisi di kelas <body> (DI BAWAH :root) →
      // substitusi gagal → --font-display kosong → h1–h4 seluruh situs
      // diam-diam jatuh ke Inter. Pindah ke <html> = terdefinisi SEJAK
      // :root → seluruh judul kini benar-benar memakai font display.
      className={`${interSans.variable} ${bricolageDisplay.variable} ${caveatTulis.variable} ${geistMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        {/* v4.9 — penanda noindex untuk host staging/preview (lihat
            seoGuardScript di atas); produksi tetap index·follow */}
        <script dangerouslySetInnerHTML={{ __html: seoGuardScript }} />
        {/* v3.8.1 — preconnect ke server Firebase: sambungan DNS+TLS
            disiapkan SEJAK HTML diunduh, jadi SDK Firestore langsung
            bisa memakai koneksi yang sudah hangat saat JS selesai —
            menghemat ratusan ms di internet lambat (data materi adalah
            permintaan pertama yang paling menentukan). */}
        <link rel="preconnect" href="https://firestore.googleapis.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://firestore.googleapis.com" />
        <link rel="preconnect" href="https://identitytoolkit.googleapis.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://identitytoolkit.googleapis.com" />
      </head>
      <body className="font-sans antialiased bg-page text-foreground dark:bg-slate-950">
        {children}
      </body>
    </html>
  );
}
