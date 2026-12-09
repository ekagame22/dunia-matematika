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
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
