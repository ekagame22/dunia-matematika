'use client';

// ============================================================
// DUNIA MATEMATIKA — SENI PRISMA (v7.0.2)
// Pustaka seni vektor bahasa desain "PRISMA": geometri TEGAS
// (prisma segi enam, segitiga siku, lingkaran berjari-jari),
// garis TAJAM 1,5–2px, gradien SAPPHIRE & EMAS yang HALUS.
//
// Aturan pemakaian:
// · MURNI deko — selalu aria-hidden, tanpa teks makna, tanpa
//   interaksi, NOL animasi berulang (identik aurora statis).
// · Inline SVG: nol berkas gambar, nol permintaan jaringan,
//   tajam di DPI berapa pun (HD). Ukuran diatur lewat className.
// · ID gradien unik per pemakaian (useId) — aman dipakai dua
//   kali di satu halaman tanpa tabrakan <defs>.
// · Opasi rendah di sekitar teks — kontras tetap dijaga
//   (diverifikasi scripts/verifikasi/audit-v600.mjs).
// ============================================================
import { useId } from 'react';

type SeniProps = { className?: string; style?: React.CSSProperties };

/** Hook kecil: ID tanpa titik dua (url(#…) lebih aman antar-peramban) */
function useUid() {
  return useId().replace(/[^a-zA-Z0-9]/g, '');
}

/* ---------- prisma segi enam + kawan-kawan (hero beranda) ---------- */
export function SeniHeroPrisma({ className, style }: SeniProps) {
  const uid = useUid();
  const biru = `sp-biru-${uid}`;
  const emas = `sp-emas-${uid}`;
  const kaca = `sp-kaca-${uid}`;
  const cahaya = `sp-cahaya-${uid}`;
  return (
    <svg viewBox="0 0 560 440" fill="none" className={className} style={style} aria-hidden>
      <defs>
        <linearGradient id={biru} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#64B5F6" />
          <stop offset="1" stopColor="#1565C0" />
        </linearGradient>
        <linearGradient id={emas} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F3DC8C" />
          <stop offset="1" stopColor="#B78A21" />
        </linearGradient>
        <linearGradient id={kaca} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.92" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0.4" />
        </linearGradient>
        <radialGradient id={cahaya} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#90CAF9" stopOpacity="0.5" />
          <stop offset="1" stopColor="#90CAF9" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* latar cahaya lembut + dua garis diagonal tegas */}
      <ellipse cx="290" cy="200" rx="250" ry="180" fill={`url(#${cahaya})`} />
      <path d="M40 60L560 20" stroke={`url(#${biru})`} strokeWidth="2" strokeLinecap="round" opacity="0.4" />
      <path d="M80 420L520 388" stroke={`url(#${emas})`} strokeWidth="2" strokeLinecap="round" opacity="0.45" />

      {/* ===== PRISMA SEGI ENAM (tokoh utama) ===== */}
      <g>
        {/* sisi kiri & kanan */}
        <path d="M240 190L180 220L180 292L240 322L240 250Z" fill={`url(#${biru})`} opacity="0.2" stroke="#1565C0" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M240 190L300 220L300 292L240 322L240 250Z" fill={`url(#${biru})`} opacity="0.34" stroke="#1565C0" strokeWidth="1.5" strokeLinejoin="round" />
        {/* atap hexagon */}
        <path d="M240 190L180 220L210 250L240 226L270 250L300 220Z" fill={`url(#${biru})`} opacity="0.45" stroke="#1565C0" strokeWidth="1.5" strokeLinejoin="round" />
        {/* rusuk emas */}
        <path d="M240 190L240 322" stroke={`url(#${emas})`} strokeWidth="2.5" strokeLinecap="round" />
        <path d="M180 292L240 322L300 292" stroke={`url(#${emas})`} strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
        {/* sinar pembiasan keluar prisma */}
        <path d="M300 250L432 218" stroke={`url(#${emas})`} strokeWidth="2" strokeLinecap="round" opacity="0.65" />
        <path d="M300 262L420 268" stroke="#42A5F5" strokeWidth="1.5" strokeLinecap="round" opacity="0.5" />
        <path d="M300 274L404 316" stroke="#7FCFC4" strokeWidth="1.5" strokeLinecap="round" opacity="0.5" />
      </g>

      {/* ===== kartu grafik fungsi (kaca + kurva) ===== */}
      <g transform="rotate(-6 150 340)">
        <rect x="58" y="282" width="188" height="118" rx="14" fill={`url(#${kaca})`} stroke="#90CAF9" strokeWidth="1.5" />
        {[0, 1, 2, 3].map((i) => (
          <path key={i} d={`M70 ${306 + i * 22}H234`} stroke="#90CAF9" strokeWidth="1" opacity="0.4" />
        ))}
        <path d="M70 352C94 348 106 316 126 316C146 316 154 352 174 352C194 352 202 322 226 318" stroke="#1565C0" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="126" cy="316" r="5" fill={`url(#${emas})`} />
        <circle cx="174" cy="352" r="5" fill="#1565C0" />
        <circle cx="226" cy="318" r="5" fill={`url(#${emas})`} />
      </g>

      {/* ===== lingkaran berjari-jari (kanan atas) ===== */}
      <g>
        <circle cx="470" cy="96" r="38" stroke="#1565C0" strokeWidth="1.5" fill="#FFFFFF" fillOpacity="0.35" />
        <path d="M470 96L500 68" stroke={`url(#${emas})`} strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="470" cy="96" r="3.5" fill="#1565C0" />
        <path d="M470 58A38 38 0 0 1 500 68" stroke="#1565C0" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
        <text x="494" y="52" fontSize="15" fontWeight="800" fill="#8F6A14" fontFamily="var(--font-display)">r</text>
      </g>

      {/* ===== segitiga siku-siku (kanan bawah) ===== */}
      <g>
        <path d="M404 388L500 388L500 314Z" fill={`url(#${biru})`} opacity="0.16" stroke="#1565C0" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M486 388L486 374L500 374" stroke="#1565C0" strokeWidth="1.5" />
        <path d="M404 388L500 314" stroke={`url(#${emas})`} strokeWidth="2" strokeLinecap="round" />
      </g>

      {/* ===== simbol matematika tersebar (tajam, bobot 800) ===== */}
      <g fontFamily="var(--font-display)" fontWeight="800">
        <text x="96" y="88" fontSize="34" fill="#1565C0" opacity="0.8">π</text>
        <text x="356" y="64" fontSize="27" fill="#8F6A14" opacity="0.75">∑</text>
        <text x="522" y="188" fontSize="24" fill="#1565C0" opacity="0.7">√</text>
        <text x="52" y="222" fontSize="22" fill="#8F6A14" opacity="0.7">½</text>
        <text x="330" y="404" fontSize="21" fill="#1565C0" opacity="0.65">÷</text>
        <text x="446" y="296" fontSize="18" fill="#8F6A14" opacity="0.7">Δ</text>
        <text x="188" y="52" fontSize="19" fill="#1565C0" opacity="0.65">ƒ(x)</text>
      </g>

      {/* tick derajat kecil */}
      <g stroke="#1565C0" strokeWidth="1.5" strokeLinecap="round" opacity="0.55">
        <path d="M148 128L160 116" />
        <path d="M136 140L146 132" />
        <path d="M126 154L134 148" />
      </g>
    </svg>
  );
}

/* ---------- ornamen penanda judul (dua prisma silang) ---------- */
export function OrnamenPrisma({ className, style }: SeniProps) {
  const uid = useUid();
  const biru = `op-biru-${uid}`;
  const emas = `op-emas-${uid}`;
  return (
    <svg viewBox="0 0 64 40" fill="none" className={className} style={style} aria-hidden>
      <defs>
        <linearGradient id={biru} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#42A5F5" />
          <stop offset="1" stopColor="#0D47A1" />
        </linearGradient>
        <linearGradient id={emas} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E7BB3F" />
          <stop offset="1" stopColor="#8F6A14" />
        </linearGradient>
      </defs>
      <path d="M24 4L44 36H4Z" fill={`url(#${biru})`} opacity="0.9" />
      <path d="M40 4L60 36H20Z" fill={`url(#${emas})`} opacity="0.9" />
      <path d="M40 4L60 36H20Z" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="1" />
    </svg>
  );
}

/* ---------- serpihan prisma untuk latar atas halaman ---------- */
export function SeniLatarHalaman({ className, style }: SeniProps) {
  const uid = useUid();
  const biru = `sl-biru-${uid}`;
  const emas = `sl-emas-${uid}`;
  return (
    <svg viewBox="0 0 900 200" fill="none" preserveAspectRatio="xMaxYMid slice" className={className} style={style} aria-hidden>
      <defs>
        <linearGradient id={biru} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#64B5F6" stopOpacity="0" />
          <stop offset="1" stopColor="#1565C0" />
        </linearGradient>
        <linearGradient id={emas} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#E7BB3F" stopOpacity="0" />
          <stop offset="1" stopColor="#B78A21" />
        </linearGradient>
      </defs>
      {/* garis diagonal tegas memudar ke kiri */}
      <path d="M330 190L660 10" stroke={`url(#${biru})`} strokeWidth="2" strokeLinecap="round" />
      <path d="M420 196L760 6" stroke={`url(#${emas})`} strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
      <path d="M560 198L900 40" stroke={`url(#${biru})`} strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
      {/* prisma kecil & segitiga */}
      <g stroke="#1565C0" strokeWidth="1.5" strokeLinejoin="round" fill="#42A5F5" fillOpacity="0.14">
        <path d="M740 60L768 44L796 60L796 92L768 108L740 92Z" />
        <path d="M740 60L768 76L768 108M768 76L796 60" />
      </g>
      <path d="M852 108L900 108L900 62Z" fill={`url(#${emas})`} opacity="0.3" stroke="#B78A21" strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx="700" cy="130" r="16" stroke="#1565C0" strokeWidth="1.5" fill="#FFFFFF" fillOpacity="0.3" />
      <path d="M700 130L711 119" stroke="#B78A21" strokeWidth="2" strokeLinecap="round" />
      {/* simbol tipis */}
      <g fontFamily="var(--font-display)" fontWeight="800" fill="#1565C0" opacity="0.5">
        <text x="616" y="52" fontSize="22">π</text>
        <text x="812" y="150" fontSize="18" fill="#8F6A14">∑</text>
      </g>
    </svg>
  );
}

/* ---------- sudut kartu (duo CTA / kartu belajar) ---------- */
export function SeniKartuSudut({ className, style }: SeniProps) {
  const uid = useUid();
  const emas = `sk-emas-${uid}`;
  return (
    <svg viewBox="0 0 120 120" fill="none" className={className} style={style} aria-hidden>
      <defs>
        <linearGradient id={emas} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#E7BB3F" stopOpacity="0.75" />
          <stop offset="1" stopColor="#E7BB3F" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M124 116A104 104 0 0 0 20 12" stroke={`url(#${emas})`} strokeWidth="2" strokeLinecap="round" />
      <path d="M124 96A84 84 0 0 0 40 12" stroke="#42A5F5" strokeOpacity="0.45" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M86 118L118 86L118 118Z" fill="#1565C0" fillOpacity="0.12" stroke="#1565C0" strokeOpacity="0.5" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M96 30L106 14L116 30Z" fill="#E7BB3F" fillOpacity="0.4" />
    </svg>
  );
}

/* ---------- kelas angka prisma (chip kelas / kartu ringkas) ---------- */
export function SeniPrismaMini({ className, style }: SeniProps) {
  const uid = useUid();
  const biru = `sm-biru-${uid}`;
  return (
    <svg viewBox="0 0 32 28" fill="none" className={className} style={style} aria-hidden>
      <defs>
        <linearGradient id={biru} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#64B5F6" />
          <stop offset="1" stopColor="#0D47A1" />
        </linearGradient>
      </defs>
      <path d="M16 2L30 10L30 24L16 26L2 24L2 10Z" fill={`url(#${biru})`} opacity="0.9" />
      <path d="M16 2L30 10L16 14L2 10Z" fill="#FFFFFF" fillOpacity="0.28" />
      <path d="M16 14L16 26" stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="1.5" />
    </svg>
  );
}

/* ============================================================
   v7.0.3 — MOTIF LATAR PER HALAMAN (semua statis · HD · ringan)
   Tiap layar mendapat identitas geometri sendiri. Semua dipasang
   dengan pola yang sama: <SeniLatarX className="seni-latar …" /> —
   absolute · pointer-events-none · aria-hidden (lihat CSS .seni-latar).
   Ukuran SVG kecil (≈1,5–3 KB) & nol animasi: dirender sekali oleh
   GPU, tidak pernah ikut digambar ulang saat menggulir.
   ============================================================ */

/* ————— PANEL GURU: bidang heksagon jaring (sel saraf pendidik) ————— */
export function SeniLatarGuru({ className, style }: SeniProps) {
  const uid = useUid();
  const biru = `lg-biru-${uid}`;
  const emas = `lg-emas-${uid}`;
  return (
    <svg viewBox="0 0 1200 420" fill="none" preserveAspectRatio="xMidYMin slice" className={className} style={style} aria-hidden>
      <defs>
        <linearGradient id={biru} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#1565C0" stopOpacity="0.5" />
          <stop offset="1" stopColor="#1565C0" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={emas} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E7BB3F" />
          <stop offset="1" stopColor="#B78A21" />
        </linearGradient>
      </defs>
      {/* jaring heksagon: baris bata dengan beberapa node ditebalkan */}
      <g stroke="#1565C0" strokeWidth="1.5" opacity="0.35">
        <path d="M120 60L180 30L240 60L240 120L180 150L120 120Z" />
        <path d="M240 60L300 30L360 60L360 120L300 150L240 120Z" />
        <path d="M360 60L420 30L480 60L480 120L420 150L360 120Z" />
        <path d="M180 150L240 180L300 150L300 210L240 240L180 210Z" />
        <path d="M300 150L360 180L420 150L420 210L360 240L300 210Z" />
        <path d="M240 240L300 270L360 240" />
      </g>
      <g>
        <circle cx="180" cy="30" r="5" fill={`url(#${emas})`} />
        <circle cx="360" cy="120" r="5" fill="#1565C0" />
        <circle cx="240" cy="240" r="5" fill={`url(#${emas})`} />
        <circle cx="300" cy="150" r="4" fill="#1565C0" opacity="0.6" />
      </g>
      {/* garis penyambung kanan, memudar */}
      <path d="M420 150L700 210" stroke={`url(#${biru})`} strokeWidth="2" strokeLinecap="round" />
      <path d="M420 60L760 150" stroke={`url(#${biru})`} strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />
      {/* dua heksagon kecil kanan */}
      <g stroke="#1565C0" strokeWidth="1.5" fill="#42A5F5" fillOpacity="0.12">
        <path d="M900 80L950 53L1000 80L1000 134L950 161L900 134Z" />
        <path d="M1000 200L1040 178L1080 200L1080 244L1040 266L1000 244Z" />
      </g>
    </svg>
  );
}

/* ————— KUIS/LATIHAN: gelombang sinus + sumbu koordinat ————— */
export function SeniLatarKuis({ className, style }: SeniProps) {
  const uid = useUid();
  const biru = `lq-biru-${uid}`;
  const emas = `lq-emas-${uid}`;
  return (
    <svg viewBox="0 0 1200 380" fill="none" preserveAspectRatio="xMidYMin slice" className={className} style={style} aria-hidden>
      <defs>
        <linearGradient id={biru} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2196F3" stopOpacity="0" />
          <stop offset="0.55" stopColor="#2196F3" stopOpacity="0.55" />
          <stop offset="1" stopColor="#2196F3" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={emas} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#E3B63C" stopOpacity="0" />
          <stop offset="0.6" stopColor="#E3B63C" stopOpacity="0.8" />
          <stop offset="1" stopColor="#E3B63C" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* sumbu koordinat samar */}
      <path d="M60 190H1140" stroke="#1565C0" strokeWidth="1.5" opacity="0.25" strokeDasharray="1 7" strokeLinecap="round" />
      <path d="M210 60V330" stroke="#1565C0" strokeWidth="1.5" opacity="0.18" strokeDasharray="1 7" strokeLinecap="round" />
      {/* dua gelombang sinus bersilang */}
      <path d="M40 190C140 90 240 90 340 190C440 290 540 290 640 190C740 90 840 90 940 190C1020 265 1090 280 1160 210" stroke={`url(#${biru})`} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M40 200C150 300 260 300 370 200C480 100 590 100 700 200C790 278 880 285 980 205C1050 152 1110 140 1160 175" stroke={`url(#${emas})`} strokeWidth="2" strokeLinecap="round" opacity="0.75" />
      {/* titik potong menonjol */}
      <circle cx="340" cy="190" r="5" fill="#1565C0" />
      <circle cx="640" cy="190" r="5" fill="#B78A21" />
      <circle cx="940" cy="190" r="5" fill="#1565C0" />
      <text x="332" y="168" fontSize="16" fontWeight="800" fill="#8F6A14" fontFamily="var(--font-display)" opacity="0.8">x₁</text>
      <text x="632" y="168" fontSize="16" fontWeight="800" fill="#8F6A14" fontFamily="var(--font-display)" opacity="0.8">x₂</text>
    </svg>
  );
}

/* ————— HASIL: sinar pencapaian + medali geometris ————— */
export function SeniLatarHasil({ className, style }: SeniProps) {
  const uid = useUid();
  const biru = `lh-biru-${uid}`;
  const emas = `lh-emas-${uid}`;
  return (
    <svg viewBox="0 0 1200 420" fill="none" preserveAspectRatio="xMidYMin slice" className={className} style={style} aria-hidden>
      <defs>
        <radialGradient id={biru} cx="0.5" cy="0.35" r="0.65">
          <stop offset="0" stopColor="#90CAF9" stopOpacity="0.45" />
          <stop offset="1" stopColor="#90CAF9" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={emas} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F3DC8C" />
          <stop offset="1" stopColor="#B78A21" />
        </linearGradient>
      </defs>
      <ellipse cx="600" cy="150" rx="480" ry="200" fill={`url(#${biru})`} />
      {/* sinar memancar dari tengah-atas */}
      <g stroke="#E3B63C" strokeWidth="2" strokeLinecap="round" opacity="0.5">
        <path d="M600 130L470 20" />
        <path d="M600 130L610 14" />
        <path d="M600 130L740 30" />
        <path d="M600 130L360 70" opacity="0.6" />
        <path d="M600 130L845 78" opacity="0.6" />
      </g>
      {/* medali segi-enam emas + pita */}
      <g>
        <path d="M560 190L600 168L640 190L640 234L600 256L560 234Z" fill={`url(#${emas})`} opacity="0.9" stroke="#8F6A14" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M600 168L600 256" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="1.5" />
        <path d="M572 190L628 234M628 190L572 234" stroke="#8F6A14" strokeWidth="1" opacity="0.4" />
        <path d="M560 190L536 160L556 152L566 168" fill="#1565C0" opacity="0.8" />
        <path d="M640 190L664 160L644 152L634 168" fill="#1565C0" opacity="0.8" />
      </g>
      {/* bintang kecil pengiring */}
      <g fill="#E3B63C">
        <path d="M480 90l4 10 10 4-10 4-4 10-4-10-10-4 10-4Z" opacity="0.85" />
        <path d="M730 105l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" opacity="0.7" />
        <path d="M660 60l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5Z" opacity="0.6" />
      </g>
      {/* busur sorot kiri-kanan */}
      <path d="M150 330A520 520 0 0 1 320 96" stroke="#1565C0" strokeWidth="2" strokeLinecap="round" opacity="0.3" />
      <path d="M1050 330A520 520 0 0 0 880 96" stroke="#1565C0" strokeWidth="2" strokeLinecap="round" opacity="0.3" />
    </svg>
  );
}

/* ————— MATERI: busur sudut + garis bantu konstruksi ————— */
export function SeniLatarMateri({ className, style }: SeniProps) {
  const uid = useUid();
  const emas = `lm-emas-${uid}`;
  return (
    <svg viewBox="0 0 1200 380" fill="none" preserveAspectRatio="xMidYMin slice" className={className} style={style} aria-hidden>
      <defs>
        <linearGradient id={emas} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#E3B63C" stopOpacity="0" />
          <stop offset="0.5" stopColor="#E3B63C" stopOpacity="0.85" />
          <stop offset="1" stopColor="#E3B63C" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* sudut siku-siku + busur derajat ala buku geometri */}
      <g transform="translate(120 130)">
        <path d="M0 160H240" stroke="#1565C0" strokeWidth="2" opacity="0.4" strokeLinecap="round" />
        <path d="M0 160V0" stroke="#1565C0" strokeWidth="2" opacity="0.4" strokeLinecap="round" />
        <path d="M0 160L190 -52" stroke={`url(#${emas})`} strokeWidth="2" />
        <path d="M36 160A36 36 0 0 0 26 132" stroke="#B78A21" strokeWidth="2" fill="none" />
        <rect x="8" y="132" width="20" height="20" stroke="#1565C0" strokeWidth="1.5" fill="none" opacity="0.5" />
        <text x="52" y="136" fontSize="17" fontWeight="800" fill="#8F6A14" fontFamily="var(--font-display)" opacity="0.85">θ</text>
      </g>
      {/* garis bantu konstruksi putus-putus */}
      <g stroke="#1565C0" strokeWidth="1.5" strokeDasharray="3 8" strokeLinecap="round" opacity="0.35">
        <path d="M480 70H1100" />
        <path d="M560 170H1180" />
        <path d="M660 300H1240" />
      </g>
      {/* tanda ukur di kanan */}
      <g>
        <path d="M1000 60V160" stroke="#1565C0" strokeWidth="1.5" opacity="0.5" />
        <path d="M993 60H1007M993 160H1007M993 110H1001" stroke="#1565C0" strokeWidth="1.5" opacity="0.5" />
        <text x="1014" y="115" fontSize="15" fontWeight="800" fill="#1565C0" fontFamily="var(--font-display)" opacity="0.75">a</text>
      </g>
    </svg>
  );
}

/* ————— 404: ilusi kubus tak berujung (halaman tersesat) ————— */
export function SeniLatar404({ className, style }: SeniProps) {
  const uid = useUid();
  const biru = `l4-biru-${uid}`;
  const emas = `l4-emas-${uid}`;
  return (
    <svg viewBox="0 0 1200 400" fill="none" preserveAspectRatio="xMidYMin slice" className={className} style={style} aria-hidden>
      <defs>
        <linearGradient id={biru} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#64B5F6" stopOpacity="0.35" />
          <stop offset="1" stopColor="#0D47A1" stopOpacity="0.1" />
        </linearGradient>
        <linearGradient id={emas} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#E3B63C" stopOpacity="0" />
          <stop offset="1" stopColor="#E3B63C" stopOpacity="0.7" />
        </linearGradient>
      </defs>
      {/* tiga kubus isometrik tersesat */}
      <g>
        <path d="M200 180L280 140L360 180L360 260L280 300L200 260Z" fill={`url(#${biru})`} stroke="#1565C0" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M200 180L280 220L360 180M280 220V300" stroke="#1565C0" strokeWidth="1.5" opacity="0.55" />
      </g>
      <g opacity="0.75">
        <path d="M760 120L820 88L880 120L880 180L820 212L760 180Z" fill={`url(#${biru})`} stroke="#1565C0" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M760 120L820 152L880 120M820 152V212" stroke="#1565C0" strokeWidth="1.5" opacity="0.55" />
      </g>
      <g opacity="0.5">
        <path d="M480 250L530 222L580 250L580 300L530 328L480 300Z" fill={`url(#${biru})`} stroke="#1565C0" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M480 250L530 276L580 250M530 276V328" stroke="#1565C0" strokeWidth="1.5" opacity="0.55" />
      </g>
      {/* tanda tanya besar geometris */}
      <text x="560" y="180" fontSize="150" fontWeight="800" fill={`url(#${emas})`} fontFamily="var(--font-display)">?</text>
      {/* garis jalur tersesat */}
      <path d="M120 340C320 300 420 380 620 330C820 280 920 360 1080 320" stroke="#1565C0" strokeWidth="1.5" strokeDasharray="2 10" strokeLinecap="round" opacity="0.4" />
    </svg>
  );
}

/* ————— BERANDA terang penuh versi latar (varian lembut SeniHeroPrisma
   untuk area bawah hero; dipakai bila perlu latar menutup seluruh
   tinggi halaman) ————— */
export function SeniLatarBeranda({ className, style }: SeniProps) {
  const uid = useUid();
  const biru = `lb-biru-${uid}`;
  const emas = `lb-emas-${uid}`;
  return (
    <svg viewBox="0 0 1200 640" fill="none" preserveAspectRatio="xMidYMin slice" className={className} style={style} aria-hidden>
      <defs>
        <linearGradient id={biru} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#1565C0" stopOpacity="0" />
          <stop offset="0.7" stopColor="#1565C0" stopOpacity="0.4" />
          <stop offset="1" stopColor="#1565C0" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={emas} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#E7BB3F" stopOpacity="0.55" />
          <stop offset="1" stopColor="#E7BB3F" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* garis panjang dgn serpihan kecil di kiri-bawah */}
      <path d="M80 560L760 470" stroke={`url(#${biru})`} strokeWidth="2" strokeLinecap="round" />
      <g stroke="#1565C0" strokeWidth="1.5" fill="#42A5F5" fillOpacity="0.14" strokeLinejoin="round">
        <path d="M980 500L1022 476L1064 500L1064 548L1022 572L980 548Z" />
        <path d="M980 500L1022 522L1064 500M1022 522V572" opacity="0.6" />
      </g>
      <path d="M120 90L420 40" stroke={`url(#${emas})`} strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="180" cy="300" r="90" stroke="#1565C0" strokeWidth="1.5" opacity="0.25" />
      <path d="M180 300L235 245" stroke="#E3B63C" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
    </svg>
  );
}
