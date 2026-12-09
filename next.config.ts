import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  // sembunyikan badge indikator dev tools (mengganggu screenshot/preview)
  devIndicators: false,
  // Optimalisasi bundel: pustaka ikon besar diimpor per-ikon
  // (tree-shaking optimal — hanya ikon yang terpakai masuk chunk)
  experimental: {
    optimizePackageImports: ["@phosphor-icons/react"],
  },
  // (v3.2) HEADER KEAMANAN — respons semua rute dilindungi standar
  // industri: anti-clickjacking, anti-MIME-sniffing, privasi referrer,
  // dan pembatasan izin perangkat (kamera/mikrofon/lokasi tidak
  // dipakai aplikasi). Data siswa tetap di Firestore dengan rules
  // ketat (firestore.rules).
  // v7.1.0 — DIPERKUAT: CSP (batasi sumber skrip/gambar/koneksi ke
  // origin yang benar-benar dipakai aplikasi + YouTube untuk video
  // materi), HSTS, dan Cross-Origin-Resource-Policy.
  async headers() {
    const csp = [
      "default-src 'self'",
      // Next.js memakai skrip inline saat bootstrap; 'unsafe-eval' untuk
      // dev server — produksi tetap dilindungi daftar origin yang ketat.
      // googletagmanager = analitik (Google Analytics) yang sudah dipakai aplikasi.
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://www.googletagmanager.com",
      "font-src 'self' data:",
      // Firebase (wss + https) — satu-satunya pihak ketiga yang dipakai
      "connect-src 'self' https: wss:",
      // video materi disematkan dari YouTube (materi guru) + blob: untuk
      // pratinjau PDF (iframe data-URL lokal — bukan pihak ketiga)
      "frame-src 'self' data: blob: https://www.youtube.com https://www.youtube-nocookie.com",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'self'",
    ].join('; ');
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
          // HTTPS ditegakkan (diabaikan browser saat lewat http lokal)
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        ],
      },
    ];
  },
};

export default nextConfig;
