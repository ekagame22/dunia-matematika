'use client';

// ============================================================
// DUNIA MATEMATIKA — SiteFooter (v3.14)
// FOOTER SERAGAM di SELURUH halaman web (beranda, kelas, materi,
// hasil, panduan, alat analisa, panel guru) — minimalis satu
// baris: strip gradien aksen + brand + hak cipta.
// v3.14: desain 2D flat tanpa bayangan; strip gradien tipis di
// atas footer menjadi identitas visual yang sama di tiap halaman
// (permintaan: "footer di setiap halaman sama, minimalis saja").
// Selalu menempel di dasar layar (mt-auto pada layout flex-col),
// nyaman di mode terang & gelap.
// ============================================================

export default function SiteFooter() {
  return (
    <footer className="z-10 mt-auto bg-surface/80 dark:bg-slate-950/70">
      {/* strip gradien aksen — v7.0.2 PRISMA: biru → langit → emas,
          satu keluarga dengan garis progres baca (identitas seragam) */}
      <div className="garis-prisma" aria-hidden />
      <div className="border-t border-slate-200/80 dark:border-slate-800">
        <div className="wrap-app flex flex-wrap items-center justify-between gap-x-4 gap-y-1 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
          {/* v7.3.0 — nama brand memakai font display (Bricolage) —
              satu identitas dengan navbar & judul beranda */}
          <p className="font-display text-xs font-bold tracking-wide text-slate-500 dark:text-slate-400">
            DUNIA <span className="text-emerald-700 dark:text-emerald-400">MATEMATIKA</span>
          </p>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            © 2026 · Untuk siswa &amp; guru SMP Indonesia
          </p>
        </div>
      </div>
    </footer>
  );
}
