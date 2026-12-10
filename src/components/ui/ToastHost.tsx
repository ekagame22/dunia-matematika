'use client';

// ============================================================
// DUNIA MATEMATIKA — ToastHost (v4.18)
// Wadah notifikasi toast: satu dipasang di akar panel guru;
// setiap panggilan toast() dari aksi guru (hapus materi, simpan
// latihan, ganti kode, dsb.) muncul sebagai pil gelap singkat
// di bawah-tengah layar — terlihat JELAS tanpa menghalangi.
//   • fade + scale 160ms (sederhana, ringan, modern — tanpa slide)
//   • auto-tutup 3,2 dtk · klik untuk menutup · maks 3 bertumpuk
//   • role status/alert sesuai nada — ramah pembaca layar
// ============================================================

import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Info, XCircle } from '@/lib/icons';
import { subscribeToast, type ToastItem, type ToastTone } from '@/lib/toast';

const TONE_CLS: Record<ToastTone, { icon: typeof CheckCircle2; cls: string; role: string }> = {
  success: {
    icon: CheckCircle2,
    cls: 'text-emerald-400',
    role: 'status',
  },
  error: { icon: XCircle, cls: 'text-rose-400', role: 'alert' },
  info: { icon: Info, cls: 'text-sky-400', role: 'status' },
};

const MAX_TAMPIL = 3;
const UMUR_MS = 3200;

export default function ToastHost() {
  const [items, setItems] = useState<ToastItem[]>([]);
  /** v7.3.0 — toast yang sedang memudar keluar (masih terpasang ±170ms);
      dulu toast hilang MENDADAK begitu waktunya habis */
  const [keluar, setKeluar] = useState<Set<number>>(new Set());
  const timerRef = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  const timerKeluarRef = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  /** tutup dgn animasi keluar: mark "keluar" → fade-out 150ms → lepas dari DOM */
  const tutup = (id: number) => {
    const timer = timerRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timerRef.current.delete(id);
    }
    setKeluar((cur) => {
      if (cur.has(id)) return cur;
      const n = new Set(cur);
      n.add(id);
      return n;
    });
    const tKeluar = setTimeout(() => {
      timerKeluarRef.current.delete(id);
      setItems((cur) => cur.filter((x) => x.id !== id));
      setKeluar((cur) => {
        const n = new Set(cur);
        n.delete(id);
        return n;
      });
    }, 170);
    timerKeluarRef.current.set(id, tKeluar);
  };

  useEffect(() => {
    const lepas = subscribeToast((t) => {
      setItems((cur) => [...cur, t].slice(-MAX_TAMPIL));
      const timer = setTimeout(() => tutup(t.id), UMUR_MS);
      timerRef.current.set(t.id, timer);
    });
    return () => {
      lepas();
      for (const timer of timerRef.current.values()) clearTimeout(timer);
      timerRef.current.clear();
      for (const timer of timerKeluarRef.current.values()) clearTimeout(timer);
      timerKeluarRef.current.clear();
    };
  }, []);

  if (items.length === 0 && keluar.size === 0) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center gap-2 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
      aria-label="Notifikasi"
    >
      {items.map((t) => {
        const T = TONE_CLS[t.tone];
        const Icon = T.icon;
        const memudar = keluar.has(t.id);
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => tutup(t.id)}
            role={T.role}
            className={`pointer-events-auto flex max-w-md items-center gap-2.5 rounded-full border border-white/10 bg-slate-900/95 py-2.5 pr-4 pl-3.5 text-left shadow-lg backdrop-blur-sm dark:bg-slate-800/95 ${
              memudar
                ? 'animate-out fade-out-0 zoom-out-95 pointer-events-none duration-150'
                : 'anim-scale-in'
            }`}
          >
            <Icon className={`h-4.5 w-4.5 shrink-0 ${T.cls}`} aria-hidden />
            <span className="text-13 font-semibold text-white">{t.msg}</span>
          </button>
        );
      })}
    </div>
  );
}
