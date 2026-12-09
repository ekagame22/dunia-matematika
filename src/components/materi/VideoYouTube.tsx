'use client';

// ============================================================
// DUNIA MATEMATIKA — Pemutar video YouTube ringan (lite-embed)
// Prinsip performa: iframe YouTube BARU dimuat hanya setelah
// siswa menekan tombol putar. Sebelum itu halaman hanya memuat
// thumbnail JPEG kecil dari CDN YouTube (±20 KB) — sehingga
// halaman materi dengan video tetap cepat walau diakses puluhan
// siswa sekaligus. Tautan selalu dinormalisasi ke ID aman
// (regex 11 karakter) sehingga tidak ada injeksi atribut.
// ============================================================

import { useState } from 'react';
import { Play, YoutubeLogo } from '@/lib/icons';

export type VideoAccent = 'emerald' | 'amber' | 'teal' | 'rose';

const PLAY_BG: Record<VideoAccent, string> = {
  emerald: 'bg-emerald-600',
  amber: 'bg-amber-500',
  teal: 'bg-teal-600',
  rose: 'bg-rose-600',
};

interface VideoYouTubeProps {
  /** ID video YouTube (11 karakter — hasil parseYouTubeId) */
  videoId: string;
  /** judul singkat video untuk aksesibilitas */
  title?: string;
  accent?: VideoAccent;
}

export default function VideoYouTube({ videoId, title, accent = 'emerald' }: VideoYouTubeProps) {
  const [playing, setPlaying] = useState(false);

  if (playing) {
    return (
      <div className="relative w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-950 dark:border-slate-700" style={{ aspectRatio: '16 / 9' }}>
        <iframe
          className="absolute inset-0 h-full w-full"
          src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1`}
          title={title ?? 'Video pembelajaran YouTube'}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      aria-label={`Putar video: ${title ?? 'video pembelajaran YouTube'}`}
      className="group relative block w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-800 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-slate-700"
      style={{ aspectRatio: '16 / 9' }}
    >
      {/* thumbnail CDN YouTube — ringan & tercache */}
      <img
        src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`}
        alt=""
        loading="lazy"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:brightness-90"
      />
      {/* gradasi bawah supaya chip label terbaca */}
      <span className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-slate-950/80 to-transparent" aria-hidden />
      {/* tombol putar besar */}
      <span
        className={`absolute left-1/2 top-1/2 flex h-14 w-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-2xl ${PLAY_BG[accent]} ring-2 ring-white/70 transition duration-200 group-hover:brightness-110 md:h-16 md:w-24`}
        aria-hidden
      >
        <Play className="ml-1 h-8 w-8 text-white md:h-9 md:w-9" weight="fill" />
      </span>
      {/* label video */}
      <span className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5 rounded-full bg-slate-950/70 px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-white backdrop-blur-sm">
        <YoutubeLogo className="h-3.5 w-3.5 text-rose-400" weight="fill" aria-hidden />
        Video YouTube
      </span>
    </button>
  );
}
