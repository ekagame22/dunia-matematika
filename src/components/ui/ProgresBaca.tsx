// ============================================================
// DUNIA MATEMATIKA — Progres baca (v7.0.1)
// Garis tipis 3px di tepi atas layar yang mengisi seiring gulir,
// hanya di layar baca panjang (materi, panduan, analisa).
// Teknologi: CSS SCROLL-DRIVEN ANIMATION (animation-timeline:
// scroll()) bila browser mendukung — tanpa JavaScript sama sekali
// saat menggulir. Browser yang belum mendukung memakai cadangan
// requestAnimationFrame yang hanya menulis satu transform.
// ============================================================

import { useEffect, useRef } from 'react';

export default function ProgresBaca() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Scroll-driven animation didukung → CSS yang bekerja, JS diam
    if (CSS.supports('animation-timeline: scroll()')) return;

    let raf = 0;
    const perbarui = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      el.style.transform = `scaleX(${p})`;
    };
    const jadwalkan = () => {
      if (!raf) raf = requestAnimationFrame(perbarui);
    };
    perbarui();
    window.addEventListener('scroll', jadwalkan, { passive: true });
    window.addEventListener('resize', jadwalkan);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', jadwalkan);
      window.removeEventListener('resize', jadwalkan);
    };
  }, []);

  return <div ref={ref} className="progres-baca" aria-hidden />;
}
