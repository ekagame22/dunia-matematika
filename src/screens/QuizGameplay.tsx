'use client';

// ============================================================
// DUNIA MATEMATIKA — Layar pengerjaan soal latihan/ulangan
// (penilaian; semua soal dibuat guru)
// Alur: (briefing sudah ditampilkan sebelum layar ini) →
// (jawab) → answered → [tombol Selanjutnya/Sebelumnya oleh
// SISWA] → … → kirim → hasil.
//
// MODE PENILAIAN (v7.1.0 — UJIAN SUNGGUHAN):
// - Siswa menjawab SEMUA soal dulu, bebas loncat antar nomor dan
//   MENGUBAH jawaban kapan pun sebelum mengirim. Tidak ada warna
//   benar/salah saat pengerjaan — pilihan ditandai biru netral.
// - Siswa menekan "Kirim Jawaban" (dengan konfirmasi) → nilai +
//   pembahasan muncul di layar hasil.
// - Jawaban SALAH: siswa hanya diberi tahu "jawabanmu salah" —
//   jawaban yang benar TIDAK ditunjukkan (tidak dibocorkan).
// - TIMER (bila guru memasangnya): hitung mundur berdasarkan
//   TENGGAT (jam dinding) — waktu TETAP BERJALAN meski siswa
//   keluar dari web / menutup tab. Timer TAMPIL TERUS di header
//   (HUD) dan menjadi MERAH BERKEDIP saat sisa ≤ 5 menit;
//   pengingat muncul saat sisa 30, 10, dan 5 menit. Saat habis
//   jawaban TERKIRIM OTOMATIS (soal kosong dihitung salah).
//   Durasi pengerjaan tercatat.
// - DRAF: jawaban, nomor terakhir, dan tenggat tersimpan
//   otomatis di perangkat — siswa yang keluar di tengah
//   jalan bisa masuk lagi dan LANGSUNG LANJUT. Draf terhapus
//   setelah hasil dikirim.
// - Nilai 0–100 + status Tuntas (vs KKM) di layar hasil.
// ============================================================

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import HUD from '@/components/quiz/HUD';
import QuestionNav from '@/components/quiz/QuestionNav';
import QuizQuestionCard from '@/components/quiz/QuizQuestionCard';
import QuizOptionGrid from '@/components/quiz/QuizOptionGrid';
import { SeniLatarKuis } from '@/components/ui/SeniPrisma';
import { ChevronLeft, ChevronRight, Eye, Repeat, Send, Timer, X } from '@/lib/icons';
import { loadQuizDraft, saveQuizDraft } from '@/lib/quiz/draft';
import type { AnswerRecord, LevelResult, Outcome, QuizQuestion } from '@/lib/quiz/types';

/** Latihan soal latihan/ulangan yang sedang dikerjakan */
export interface QuizPreset {
  /** judul latihan, mis. "Latihan Ulangan 1" */
  title: string;
  questions: QuizQuestion[];
}

interface QuizGameplayProps {
  /** soal & identitas latihan */
  preset: QuizPreset;
  /** jenis latihan: latihan biasa / ulangan (evaluasi) */
  kind?: 'latihan' | 'ulangan';
  /** KKM kelas — dipakai di hasil */
  kkm?: number;
  /** batas waktu pengerjaan dalam MENIT (undefined = tanpa timer) */
  timeLimit?: number;
  /** ID latihan — untuk simpan/pulihkan DRAF (opsional) */
  latihanId?: string;
  /** nama siswa — draf hanya dipulihkan bila sama */
  studentName?: string;
  /** pulihkan draf tersimpan (dari layar briefing "Lanjutkan") */
  resumeDraft?: boolean;
  /** MODE GURU: pratinjau soal + kunci jawaban; hasil TIDAK dikirim,
   *  draf tidak disimpan (aman untuk data produksi) */
  previewMode?: boolean;
  dark: boolean;
  onToggleTheme: () => void;
  onExit: () => void;
  onFinish: (res: LevelResult) => void;
}

/** Format detik → "mm:ss" */
function formatTime(totalSec: number): string {
  const s = Math.max(0, totalSec);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export default function QuizGameplay({
  preset,
  kind = 'latihan',
  kkm,
  timeLimit,
  latihanId,
  studentName,
  resumeDraft = false,
  previewMode = false,
  dark,
  onToggleTheme,
  onExit,
  onFinish,
}: QuizGameplayProps) {
  const { questions } = preset;

  // ---------- Pulihkan draf (sekali saat mount) ----------
  /** null = tidak ada draf yang dipulihkan */
  const restoredRef = useRef<{ qi: number; answered: number } | null>(null);
  // eslint-disable-next-line react-hooks/refs -- inisialisasi malas satu kali: ref diisi di dalam inisialisasi useState agar draf hanya dibaca SEKALI lalu dipakai inisialisasi state lain (bukan pembacaan ref per render)
  const [answers, setAnswers] = useState<(AnswerRecord | null)[]>(() => {
    if (!resumeDraft || !latihanId) return Array(questions.length).fill(null);
    const d = loadQuizDraft(latihanId);
    // validasi: nama siswa sama + jumlah soal sama
    if (!d || d.studentName.trim().toLowerCase() !== (studentName ?? '').trim().toLowerCase() || d.answers.length !== questions.length) {
      return Array(questions.length).fill(null);
    }
    const out: (AnswerRecord | null)[] = d.answers.map((a, i) => {
      if (!a) return null;
      const q = questions[i];
      const chosenIdx = q ? q.options.indexOf(a.chosen) : -1;
      // PENTING: chosen harus berupa TEKS Opsi (seperti jawaban baru di
      // applyAnswer) — BUKAN indeks angka. (Bug lama: indeks angka ikut
      // tersimpan autosave sebagai "0"…"3", sehingga draf KEHILANGAN
      // semua jawaban saat dipulihkan untuk kedua kalinya.)
      return q && chosenIdx >= 0
        ? { outcome: a.outcome, chosen: q.options[chosenIdx], correct: q.options[q.answerIndex], points: a.points }
        : null;
    });
    restoredRef.current = { qi: Math.min(d.qi, questions.length - 1), answered: out.filter(Boolean).length };
    return out;
  });
  // eslint-disable-next-line react-hooks/refs -- lihat catatan inisialisasi malas di atas: dibaca sekali saat state pertama dibuat
  const [qi, setQi] = useState(() => restoredRef.current?.qi ?? 0);
  const q = questions[qi];
  /** pilihan siswa pada soal aktif (indeks opsi) — bebas diubah
  *  sampai jawaban dikirim (v7.1.0) */
  const chosenIndex = answers[qi] && q ? q.options.indexOf(String(answers[qi]!.chosen)) : null;
  const [exitOpen, setExitOpen] = useState(false);
  /** dialog konfirmasi "Kirim Jawaban" (v7.1.0 — kirim SEKALI di akhir) */
  const [submitOpen, setSubmitOpen] = useState(false);
  /** elemen <main> yang bisa digulir — direset ke ATAS tiap pindah
   *  soal supaya soal baru (apalagi soal cerita panjang) langsung
   *  terlihat, bukan tertinggal di posisi gulir soal lama */
  const mainRef = useRef<HTMLElement | null>(null);
  /** strip info "draf dipulihkan" — hilang saat ditutup siswa */
  // eslint-disable-next-line react-hooks/refs -- lihat catatan inisialisasi malas di atas: dibaca sekali saat state pertama dibuat
  const [resumedNote, setResumedNote] = useState(restoredRef.current !== null);

  // ---------- TIMER berbasis TENGGAT (jam dinding) ----------
  /** tenggat (epoch ms) — null bila tanpa timer */
  const [deadline] = useState<number | null>(() => {
    if (!timeLimit) return null;
    if (resumeDraft && latihanId) {
      const d = loadQuizDraft(latihanId);
      if (d && d.studentName.trim().toLowerCase() === (studentName ?? '').trim().toLowerCase() && typeof d.deadline === 'number') {
        return d.deadline;
      }
    }
    return Date.now() + timeLimit * 60000;
  });
  /** momen mulai (epoch ms) — dipakai menghitung durasi pengerjaan */
  const startRef = useRef<number>(Date.now());
  /** pulihkan momen mulai dari draf (SEKALI) — supaya durasi
   *  pengerjaan dihitung dari mulai ASLI, bukan dari lanjut-draf */
  const startOnceRef = useRef(false);
  useEffect(() => {
    if (startOnceRef.current) return;
    startOnceRef.current = true;
    if (resumeDraft && latihanId) {
      const d = loadQuizDraft(latihanId);
      if (d && d.studentName.trim().toLowerCase() === (studentName ?? '').trim().toLowerCase()) {
        startRef.current = d.startedAt;
        return;
      }
    }
    startRef.current = Date.now();
  });
  const finishRef = useRef<() => void>(() => undefined);
  const advanceRef = useRef<() => void>(() => undefined);
  const answerRef = useRef<(idx: number) => void>(() => undefined);
  /** finish hanya boleh terpanggil sekali (klik ganda tombol akhir) */
  const finishedRef = useRef(false);

  // ---------- pengingat waktu + auto-kirim (v4: detak MILIK HUD) ----------
  /** dialog pengingat yang sedang terbuka: 30 | 10 | 5 menit */
  const [warnOpen, setWarnOpen] = useState<30 | 10 | 5 | null>(null);
  // Tiap detik HANYA bilah HUD yang dirender ulang — kartu soal,
  // opsi, dan navigator tidak lagi ikut dirender setiap detik
  // (dulu: seluruh layar re-render + sanitasi HTML ulang SETIAP DETIK).
  /** waktu habis → HUD memanggil ini (auto-kirim, sekali saja) */
  const handleTimeUp = useCallback(() => {
    // setTimeout 0 → pasti setelah efek pemasangan ref berjalan
    setTimeout(() => finishRef.current(), 0);
  }, []);
  /** sisa waktu melintasi 30/10/5 menit → HUD memanggil ini */
  const handleWarn = useCallback((m: 30 | 10 | 5) => setWarnOpen(m), []);
  // dialog pengingat menutup sendiri setelah 10 detik
  useEffect(() => {
    if (warnOpen === null) return;
    const t = setTimeout(() => setWarnOpen(null), 10000);
    return () => clearTimeout(t);
  }, [warnOpen]);

  const answeredCount = answers.filter(Boolean).length;
  const allAnswered = questions.length > 0 && answeredCount >= questions.length;

  const tip =
    'Jawab semua soal dengan bebas — boleh loncat antar nomor dan mengubah jawaban. Setelah semua siap, tekan Kirim Jawaban: nilai dan pembahasanmu langsung muncul.';

  // v4: identitas STABIL untuk komponen memo (kartu soal & kisi opsi)
  const cardCfg = useMemo(() => ({ name: preset.title, ops: '', tip }), [preset.title, tip]);
  const handleChoose = useCallback((i: number) => answerRef.current(i), []);

  // ---------- AUTOSAVE draf (tiap jawaban/nomor berubah) ----------
  useEffect(() => {
    if (!latihanId || previewMode) return;
    const t = setTimeout(() => {
      saveQuizDraft({
        latihanId,
        studentName: studentName ?? '',
        answers: answers.map((a) =>
          a
            ? { chosen: String(a.chosen ?? ''), outcome: a.outcome === 'correct' ? 'correct' : 'wrong', points: a.points }
            : null,
        ),
        qi,
        startedAt: startRef.current,
        deadline,
        savedAt: Date.now(),
      });
    }, 350);
    return () => clearTimeout(t);
  }, [answers, qi, latihanId, studentName, deadline]);

  // ---------- Menjawab (v7.1.0: bebas, bisa diubah sampai dikirim) ----------
  function applyAnswer(idx: number) {
    if (!q) return;
    const isCorrect = idx === q.answerIndex;
    const out: Outcome = isCorrect ? 'correct' : 'wrong';
    // benar/salah dihitung DIAM-DIAM (untuk nilai akhir & arsip guru) —
    // TIDAK ditampilkan selama pengerjaan. Siswa bebas mengganti
    // pilihan kapan pun sebelum menekan Kirim Jawaban.
    const weight = Math.round((100 / questions.length) * 100) / 100;
    const record: AnswerRecord = {
      outcome: out,
      chosen: q.options[idx],
      correct: q.options[q.answerIndex],
      points: isCorrect ? weight : 0,
    };
    setAnswers((prev) => {
      const next = [...prev];
      next[qi] = record;
      return next;
    });
  }

  // ---------- Lompat ke nomor soal tertentu (bebas) ----------
  function jumpTo(i: number) {
    if (i < 0 || i >= questions.length || i === qi) return;
    setQi(i);
  }

  // ---------- Lanjut / kirim (HANYA via tombol/Enter) ----------
  function advance() {
    if (!q) return;
    if (qi < questions.length - 1) {
      jumpTo(qi + 1);
    } else {
      // di soal terakhir: konfirmasi kirim (bisa memeriksa ulang dulu)
      setSubmitOpen(true);
    }
  }

  function finish() {
    if (finishedRef.current) return; // klik ganda pada tombol akhir → jangan kirim dua kali
    finishedRef.current = true;
    // (v3.14.1) draf TIDAK lagi dihapus di sini — dihapus oleh AppShell
    // SETELAH hasil dikonfirmasi terkirim/terantre. Bila pengiriman gagal,
    // draf tetap ada sebagai jalur pemulihan (siswa bisa lanjutkan lalu
    // kirim ulang), sehingga jawaban tidak pernah hilang begitu saja.
    const records = answers.filter((a): a is AnswerRecord => a !== null);
    const correct = records.filter((r) => r.outcome === 'correct').length;
    // nilai dihitung dari jawaban FINAL — bobot otomatis 100/jumlah soal;
    // soal yang tidak sempat dijawab (waktu habis) otomatis bernilai 0
    const finalScore =
      questions.length > 0 ? Math.round((correct * 100 / questions.length) * 100) / 100 : 0;
    // durasi pengerjaan (menit, dibulatkan 1 desimal) — dihitung dari
    // momen mulai asli (termasuk waktu saat draf ditinggalkan? tidak —
    // hanya waktu aktif mengerjakan, tapi timer tetap jam dinding).
    // v3.14.1: diklem ke 600 menit — draf lama yang dilanjutkan berjam-jam
    // kemudian menghasilkan durasi dinding >600 yang DITOLAK skema server
    // (jawaban jadi gagal terkirim); klem menjaga pengiriman selalu sah.
    const durasi = Math.min(600, Math.max(0, Math.round(((Date.now() - startRef.current) / 60000) * 10) / 10));
    // kirim data lengkap untuk layar pembahasan (v7.1.0)
    onFinish({
      topic: 'custom',
      customTitle: preset.title,
      mode: 'latihan',
      score: finalScore,
      correct,
      total: questions.length,
      durationMin: durasi,
      bestStreak: 0,
      gameOver: false,
      records,
      questions,
    });
  }

  // ---------- Ref fungsi terbaru (setelah deklarasi fungsi) ----------
  useEffect(() => {
    answerRef.current = applyAnswer;
    advanceRef.current = advance;
    finishRef.current = finish;
  });

  // ---------- Gulir halus ke atas soal saat berganti nomor ----------
  // soal cerita panjang menempati ruang banyak; tanpa reset, siswa
  // yang menekan Selanjutnya/Sebelumnya tertinggal di dasar gulir
  // dan tidak melihat soal barunya.
  const prevQiRef = useRef(qi);
  useEffect(() => {
    if (prevQiRef.current === qi) return;
    prevQiRef.current = qi;
    mainRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [qi]);

  // ---------- Dukungan keyboard (A–D & 1–4 memilih jawaban; Enter = lanjut) ----------
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // dialog terbuka (keluar/pengingat waktu/konfirmasi kirim) → keyboard nonaktif
      if (exitOpen || warnOpen !== null || submitOpen) return;
      if (q) {
        const key = e.key.toLowerCase();
        const idx = ['a', 'b', 'c', 'd', '1', '2', '3', '4'].indexOf(key) % 4;
        if (idx >= 0 && q.options[idx] !== undefined) {
          answerRef.current(idx);
          return;
        }
        if (e.key === 'Enter') {
          e.preventDefault();
          advanceRef.current();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [q, exitOpen, warnOpen, submitOpen]);

  // ---------- Render ----------
  if (!q) return null;

  const isLast = qi >= questions.length - 1;
  const sisa = questions.length - answeredCount;

  return (
    <div className="relative flex h-dvh flex-col bg-page-grad dark:bg-slate-950">
      {/* v7.0.3 PRISMA — motif khas KUIS: dua gelombang sinus bersilang
          + sumbu koordinat. Statis di layer GPU (.seni-latar): nol
          repaint saat kartu soal menggulir, timer berdetak tiap detik
          TIDAK ikut menggambar ulang latar ini */}
      <div className="pointer-events-none absolute inset-0 z-0 select-none overflow-hidden" aria-hidden>
        <SeniLatarKuis className="seni-latar opacity-60" />
      </div>
      <HUD
        cfg={{ name: preset.title, ops: `${kind === 'ulangan' ? 'Ulangan' : 'Latihan'} · ${questions.length} soal`, tip }}
        kind={kind}
        qi={qi}
        total={questions.length}
        answers={answers}
        deadline={deadline}
        onTimeUp={handleTimeUp}
        onWarn={handleWarn}
        dark={dark}
        onBack={() => setExitOpen(true)}
        onToggleTheme={onToggleTheme}
      />

      {/* v4.15 LAYAR LEBAR — SELALU 2 KOLOM, KONSISTEN & FLEKSIBEL:
          · lg+ (≥1024px) → 2 kolom: KONTEN SOAL (kartu soal + opsi
            + navigasi, satu alur ke bawah — persis seperti ponsel)
            di kiri · panel DAFTAR NOMOR menempel di kanan (sticky,
            lebarnya fleksibel mengikuti layar lewat clamp()).
          · Tidak ada lagi zona 3 kolom di xl+ — tata letak SAMA di
            semua ukuran layar lebar (konsisten, mudah dipahami).
          · Ponsel & tablet (<lg) satu kolom: chip nomor bergulir di
            atas + bilah aksi sticky di bawah (jangkauan jempol). */}
      <main
        ref={mainRef}
        className="anim-fade-up mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col gap-2 overflow-y-auto p-2 md:max-w-4xl md:gap-3 md:p-4 lg:max-w-6xl xl:max-w-7xl 2xl:max-w-[1440px]"
      >
        {/* MODE GURU: banner pratinjau — soal & kunci terlihat, hasil tidak dikirim */}
        {previewMode && (
          <div className="anim-fade-in flex flex-none items-center gap-2 rounded-2xl border border-violet-300 bg-violet-50 px-3.5 py-2.5 dark:border-violet-700 dark:bg-violet-950/50">
            <Eye className="h-4 w-4 shrink-0 text-violet-600 dark:text-violet-400" aria-hidden />
            <p className="min-w-0 flex-1 text-xs font-semibold leading-relaxed text-violet-800 dark:text-violet-200">
              <b>Pratinjau guru</b> — kunci jawaban ditandai biru. Hasil pengerjaan ini TIDAK dikirim &amp; tidak tersimpan.
            </p>
          </div>
        )}
        {/* draf dipulihkan — jawaban sebelumnya tetap tersimpan */}
        {resumedNote && (
          <div className="anim-fade-in flex flex-none items-start gap-2 rounded-2xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 dark:border-emerald-700 dark:bg-emerald-950/50">
            <Repeat className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden />
            <p className="min-w-0 flex-1 text-xs font-semibold leading-relaxed text-emerald-800 dark:text-emerald-200">
              Draf pengerjaanmu dipulihkan — {answeredCount} jawaban sebelumnya masih tersimpan
              {deadline !== null ? ` dan sisa waktumu ${formatTime(Math.ceil((deadline - Date.now()) / 1000))}` : ''}. Lanjutkan dari nomor {qi + 1}.
            </p>
            <button
              type="button"
              aria-label="Tutup pemberitahuan draf"
              onClick={() => setResumedNote(false)}
              className="shrink-0 rounded-lg p-1 text-emerald-600 transition-colors hover:bg-emerald-100 dark:text-emerald-400 dark:hover:bg-emerald-900"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
        )}

        {/* v5.0 — konten MENEMPEL DI ATAS (dulu my-auto menengahkannya):
            di ponsel soal harus tampil LANGSUNG di bawah navbar + strip
            nomor ringkas, bukan mengambang di tengah layar. Saat soal
            panjang perilaku gulir sama saja. */}
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_clamp(230px,16vw,300px)] lg:items-start lg:gap-5">
          {/* ---- KOLOM KIRI: soal → opsi → navigasi (satu alur ke bawah,
            SAMA seperti ponsel — konsisten di semua ukuran layar) ---- */}
          <div className="flex min-w-0 flex-col gap-2 md:gap-3">
            {/* navigator nomor soal (PONSEL & TABLET <lg) — urutan bebas,
                hijau/merah = hasil; satu baris chip mendatar hemat ruang,
                nomor aktif otomatis ke tengah. lg:hidden: di layar lebar
                versi SIDEBAR kanan yang tampil. */}
            <QuestionNav className="lg:hidden" variant="scroll" total={questions.length} current={qi} answers={answers} enabled onJump={(i) => jumpTo(i)} />

            {/* v7.3.0 — pergantian soal dianimasikan halus (key={qi} +
                fade 140ms opacity-only: tidak menghalangi klik opsi) —
                dulu teks soal & opsi "mentunglepak" tiap pindah nomor */}
            <div key={qi} className="anim-fade-in flex flex-col gap-2 md:gap-3">
              <QuizQuestionCard q={q} no={qi + 1} total={questions.length} cfg={cardCfg} answered={answers[qi] !== null} />

              {/* opsi: pilihan siswa ditandai biru (bisa diubah kapan
                  pun — v7.1.0); tidak ada warna benar/salah saat ujian */}
              <QuizOptionGrid
                options={q.options}
                optionImages={q.optionImages}
                chosenIndex={chosenIndex}
                answerIndex={q.answerIndex}
                locked={false}
                preview={previewMode}
                onChoose={handleChoose}
              />
            </div>

            {/* semua soal terjawab → ajakan kirim jawaban (ponsel & tablet;
                di layar lebar versi sidebar kanan yang tampil) */}
            {allAnswered && !isLast && (
              <div className="anim-fade-in flex-none rounded-2xl border-2 border-emerald-300 bg-surface p-3.5 md:p-4 lg:hidden dark:border-emerald-700 dark:bg-slate-900">
                <div className="flex flex-col items-center gap-2 text-center">
                  <p className="text-13 font-semibold text-slate-800 dark:text-slate-100">
                    Semua {questions.length} soal sudah dijawab
                  </p>
                  <p className="max-w-sm text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    Periksa lagi kalau perlu — setelah dikirim, nilaimu langsung terlihat{typeof kkm === 'number' ? ` dan dibandingkan dengan KKM ${kkm}` : ''}.
                  </p>
                  <Button size="lg" className="mt-1 h-12 w-full text-base font-bold" onClick={() => setSubmitOpen(true)}>
                    <Send className="h-5 w-5" aria-hidden /> Kirim Jawaban
                  </Button>
                </div>
              </div>
            )}

            {sisa > 0 && (
              <p className="flex-none text-center text-xs font-semibold text-slate-400">
                Tersisa {sisa} nomor belum dijawab — buka nomor mana pun lewat daftar nomor.
              </p>
            )}

            {/* navigasi manual — siswa sendiri yang menekan
                Selanjutnya/Sebelumnya (tidak ada pindah-otomatis).
                lg+: di akhir alur konten (bawah opsi); ponsel & tablet
                memakai BILAH STICKY bawah — selalu terjangkau jempol */}
            <div className="hidden flex-none items-center gap-2 lg:flex" role="navigation" aria-label="Navigasi soal">
              <Button
                variant="outline"
                className="h-12 flex-1 rounded-xl border-slate-300 text-sm font-semibold text-slate-700 dark:border-slate-600 dark:text-slate-200"
                disabled={qi === 0}
                onClick={() => jumpTo(qi - 1)}
              >
                <ChevronLeft className="mr-0.5 h-5 w-5" aria-hidden />
                Sebelumnya
              </Button>
              {isLast ? (
                <Button
                  className="h-12 flex-[1.6] rounded-xl text-sm font-semibold"
                  onClick={() => (previewMode ? finishRef.current() : setSubmitOpen(true))}
                >
                  <Send className="h-5 w-5" aria-hidden />
                  {previewMode ? 'Selesai Pratinjau' : 'Kirim Jawaban'}
                </Button>
              ) : (
                <Button
                  className="h-12 flex-[1.6] rounded-xl text-sm font-semibold"
                  onClick={() => advanceRef.current()}
                >
                  Selanjutnya
                  <ChevronRight className="ml-0.5 h-5 w-5" aria-hidden />
                </Button>
              )}
            </div>
          </div>{/* /kolom kiri: konten soal */}

          {/* ---- KOLOM KANAN: SIDEBAR DAFTAR NOMOR (lg+) — sticky,
              selalu terlihat selama menggulir soal ---- */}
          <aside className="hidden lg:sticky lg:top-0 lg:flex lg:flex-col lg:gap-3">
            <QuestionNav total={questions.length} current={qi} answers={answers} enabled onJump={(i) => jumpTo(i)} />
            {allAnswered && !isLast && (
              <div className="anim-fade-in flex-none rounded-2xl border-2 border-emerald-300 bg-surface p-3.5 dark:border-emerald-700 dark:bg-slate-900">
                <div className="flex flex-col items-center gap-2 text-center">
                  <p className="text-13 font-semibold text-slate-800 dark:text-slate-100">
                    Semua {questions.length} soal sudah dijawab
                  </p>
                  <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    Periksa lagi kalau perlu, lalu kirim — nilai langsung terlihat{typeof kkm === 'number' ? ` (KKM ${kkm})` : ''}.
                  </p>
                  <Button size="lg" className="mt-1 h-11 w-full text-sm font-semibold" onClick={() => setSubmitOpen(true)}>
                    <Send className="h-4.5 w-4.5" aria-hidden /> Kirim Jawaban
                  </Button>
                </div>
              </div>
            )}
          </aside>
        </div>
      </main>

      {/* v4.5 BILAH AKSI STICKY BAWAH (ponsel & tablet, <lg) — siswa
          mengerjakan lewat HP: tombol Sebelumnya/Selanjutnya/Kirim
          SELALU terjangkau jempol di bawah layar, apa pun posisi gulir
          soal (pola yang sama dengan bilah MULAI di layar briefing).
          Di layar lebar (lg+) disembunyikan — tombolnya sudah ada di
          akhir kolom soal + sidebar nomor. */}
      <footer className="flex-none border-t border-slate-200 bg-surface/95 px-3 pt-2.5 pb-[calc(env(safe-area-inset-bottom)+0.625rem)] backdrop-blur lg:hidden dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto flex w-full max-w-2xl items-center gap-2">
          <Button
            variant="outline"
            className="h-12 flex-1 rounded-xl border-slate-300 text-sm font-semibold text-slate-700 dark:border-slate-600 dark:text-slate-200"
            disabled={qi === 0}
            onClick={() => jumpTo(qi - 1)}
          >
            <ChevronLeft className="mr-0.5 h-5 w-5" aria-hidden />
            Sebelumnya
          </Button>
          {isLast ? (
            <Button
              className="h-12 flex-[1.6] rounded-xl text-sm font-semibold"
              onClick={() => (previewMode ? finishRef.current() : setSubmitOpen(true))}
            >
              <Send className="h-5 w-5" aria-hidden />
              {previewMode ? 'Selesai Pratinjau' : 'Kirim Jawaban'}
            </Button>
          ) : (
            <Button
              className="h-12 flex-[1.6] rounded-xl text-sm font-semibold"
              onClick={() => advanceRef.current()}
            >
              Selanjutnya
              <ChevronRight className="ml-0.5 h-5 w-5" aria-hidden />
            </Button>
          )}
        </div>
      </footer>

      {/* dialog konfirmasi kirim (v7.1.0) — jawaban terkunci setelah dikirim */}
      <Dialog open={submitOpen} onOpenChange={setSubmitOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Kirim jawaban sekarang?</DialogTitle>
            <DialogDescription>
              {sisa > 0
                ? `Masih ada ${sisa} nomor belum dijawab — soal kosong dihitung salah. `
                : `Kamu sudah menjawab semua ${questions.length} soal. `}
              Setelah dikirim, jawaban tidak bisa diubah dan nilaimu langsung terlihat.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setSubmitOpen(false)}>
              Periksa Lagi
            </Button>
            <Button
              className="font-bold"
              onClick={() => {
                setSubmitOpen(false);
                finishRef.current();
              }}
            >
              <Send className="h-4 w-4" aria-hidden /> Ya, Kirim
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* dialog keluar: draf TERSIMPAN otomatis — bisa lanjut kapan saja */}
      <Dialog open={exitOpen} onOpenChange={setExitOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Keluar dari {kind === 'ulangan' ? 'ulangan' : 'latihan'}?</DialogTitle>
            <DialogDescription>
              Tenang — jawabanmu ({answeredCount}/{questions.length}) TERSIMPAN OTOMATIS sebagai draf
              {sisa > 0 ? `, walau masih ada ${sisa} nomor belum dijawab` : ''}
              {deadline !== null
                ? `. Tapi hati-hati: waktu TETAP BERJALAN meski kamu keluar — sisa ${formatTime(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)))}.`
                : '. Masuk lagi lewat halaman ini kapan saja, lalu pilih LANJUTKAN.'}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setExitOpen(false)}>
              Lanjut Mengerjakan
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                setExitOpen(false);
                onExit();
              }}
            >
              Keluar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* pengingat sisa waktu — 30 menit (info), 10 menit (perhatian),
          5 menit (mendesak, ikon kelap-kelip merah) */}
      <Dialog open={warnOpen !== null} onOpenChange={(o) => !o && setWarnOpen(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle
              className={`flex items-center gap-2 ${
                warnOpen === 5
                  ? 'text-rose-700 dark:text-rose-300'
                  : warnOpen === 10
                    ? 'text-amber-700 dark:text-amber-300'
                    : 'text-sky-700 dark:text-sky-300'
              }`}
            >
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-xl text-white ${
                  warnOpen === 5
                    ? 'anim-blink bg-rose-600'
                    : warnOpen === 10
                      ? 'bg-amber-500'
                      : 'bg-sky-600'
                }`}
              >
                <Timer className="h-5 w-5" aria-hidden />
              </span>
              Sisa Waktu {warnOpen} Menit{warnOpen === 5 ? '!' : ''}
            </DialogTitle>
            <DialogDescription>
              {warnOpen === 30 ? (
                <>
                  Waktu pengerjaan{' '}
                  <span className="font-bold text-slate-700 dark:text-slate-200">{preset.title}</span> tersisa 30
                  menit. Manfaatkan waktumu dengan baik — pastikan tidak ada nomor yang terlewat.
                </>
              ) : warnOpen === 10 ? (
                <>
                  Waktu pengerjaan{' '}
                  <span className="font-bold text-slate-700 dark:text-slate-200">{preset.title}</span> tinggal 10
                  menit! Segera periksa nomor yang belum kamu jawab lewat daftar nomor di atas — saat waktu
                  habis, jawaban terkirim otomatis (soal kosong dihitung salah).
                </>
              ) : (
                <>
                  Waktu pengerjaan{' '}
                  <span className="font-bold text-slate-700 dark:text-slate-200">{preset.title}</span> hampir
                  habis. Saat waktu habis, jawaban terkirim otomatis — soal yang belum dijawab dihitung salah.
                  Segera pastikan semua nomor sudah kamu jawab!
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button className="w-full font-bold" onClick={() => setWarnOpen(null)}>
              Lanjut Mengerjakan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
