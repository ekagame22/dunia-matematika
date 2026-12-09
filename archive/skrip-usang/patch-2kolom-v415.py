#!/usr/bin/env python3
# ============================================================
# DUNIA MATEMATIKA — patch QuizGameplay.tsx ke layout 2 KOLOM
# (v4.15): hapus zona 3 kolom xl+, konten soal satu alur ke
# bawah (soal → opsi → navigasi), sidebar nomor lebar fleksibel.
# Dijalankan SEKALI; idempotent (bail-out bila sudah dipatch).
# ============================================================
import re
import sys

PATH = 'src/screens/QuizGameplay.tsx'
s = open(PATH, encoding='utf-8').read()

if 'clamp(230px,16vw,300px)' in s:
    print('sudah dipatch — tidak ada perubahan')
    sys.exit(0)

# ---- 1. grid pembungkus: 2 kolom konsisten, sidebar fleksibel ----
lama = 'lg:grid lg:grid-cols-[minmax(0,1fr)_256px] lg:items-start lg:gap-4 xl:grid-cols-[minmax(0,1fr)_300px]'
baru = 'lg:grid lg:grid-cols-[minmax(0,1fr)_clamp(230px,16vw,300px)] lg:items-start lg:gap-5'
if lama not in s:
    print('GAGAL: grid pembungkus tidak ditemukan')
    sys.exit(1)
s = s.replace(lama, baru)

# ---- 2. kolom konten: hapus grid xl 2-zona (jadi satu alur) ----
lama = (
    '{/* ---- konten soal: <xl satu kolom; xl+ soal & opsi berdampingan ---- */}\n'
    '          <div className="flex min-w-0 flex-col gap-2 md:gap-3 xl:grid xl:grid-cols-[minmax(0,1.06fr)_minmax(0,1fr)] xl:items-start xl:gap-4">\n'
    '            {/* ---- zona kartu soal ---- */}\n'
    '            <div className="flex min-w-0 flex-col gap-2 md:gap-3">\n'
)
baru = (
    '{/* ---- KOLOM KIRI: soal → opsi → navigasi (satu alur ke bawah,\n'
    '            SAMA seperti ponsel — konsisten di semua ukuran layar) ---- */}\n'
    '          <div className="flex min-w-0 flex-col gap-2 md:gap-3">\n'
)
if lama not in s:
    print('GAGAL: pembuka kolom konten tidak ditemukan')
    sys.exit(1)
s = s.replace(lama, baru)

# ---- 3. pindahkan blok navigasi manual: dari bawah kartu soal ke
#         akhir kolom konten (setelah teks "Tersisa N nomor") ----
m = re.search(
    r'( {14}\{/\* navigasi manual.*?\n {14}</div>\n) {12}</div>\{/\* /zona kartu soal \*/\}\n',
    s,
    flags=re.S,
)
if not m:
    print('GAGAL: blok navigasi manual tidak ditemukan')
    sys.exit(1)
nav = m.group(1)
# blok nav terambil dengan indent 14sp — reindent ke 12sp saat menempel
nav_baru = '\n'.join((ln[2:] if ln.startswith('  ') else ln) for ln in nav.split('\n'))
# perbarui komentar blok nav (posisinya kini di akhir alur konten)
nav_baru = nav_baru.replace(
    '''{/* navigasi manual — siswa sendiri yang menekan
    Selanjutnya/Sebelumnya (tidak ada pindah-otomatis).
    lg+: di layar LEBAR tombol ini ada di sini (di bawah soal);
    di ponsel & tablet tombolnya di BILAH STICKY bawah yang
    selalu terjangkau jempol tanpa perlu mengulir */}''',
    '''{/* navigasi manual — siswa sendiri yang menekan
    Selanjutnya/Sebelumnya (tidak ada pindah-otomatis).
    lg+: di akhir alur konten (bawah opsi); ponsel & tablet
    memakai BILAH STICKY bawah — selalu terjangkau jempol */}''',
)
s = s.replace(m.group(0), '')

lama_sisa = '''              {sisa > 0 && (
                <p className="flex-none text-center text-[10.5px] font-semibold text-slate-400">
                  Tersisa {sisa} nomor belum dijawab — buka nomor mana pun lewat daftar nomor.
                </p>
              )}
            </div>{/* /zona pilihan jawaban */}
          </div>
'''
baru_sisa = '''            {sisa > 0 && (
              <p className="flex-none text-center text-[10.5px] font-semibold text-slate-400">
                Tersisa {sisa} nomor belum dijawab — buka nomor mana pun lewat daftar nomor.
              </p>
            )}

''' + nav_baru + '''          </div>{/* /kolom kiri: konten soal */}
'''
if lama_sisa not in s:
    print('GAGAL: blok sisa/penutup zona pilihan tidak ditemukan')
    sys.exit(1)
s = s.replace(lama_sisa, baru_sisa)

# ---- 4. komentar sidebar ----
s = s.replace(
    '{/* ---- SIDEBAR DAFTAR NOMOR (lg+) — panel menempel + kirim ----\n            sticky: selalu terlihat selama mengulir soal */}',
    '{/* ---- KOLOM KANAN: SIDEBAR DAFTAR NOMOR (lg+) — sticky,\n            selalu terlihat selama menggulir soal ---- */}',
)

# ---- 5. rapikan blok "semua terjawab" (indent turun 2 spasi →
#         konsisten dengan level kolom tunggal) ----
lama_panel = '''              {allAnswered && !isLast && (
                <div className="anim-fade-in flex-none rounded-2xl border-2 border-emerald-300 bg-surface p-3.5 md:p-4 lg:hidden dark:border-emerald-700 dark:bg-slate-900">
                  <div className="flex flex-col items-center gap-2 text-center">
                    <p className="text-[13px] font-bold text-slate-800 dark:text-slate-100">
                      Semua {questions.length} soal sudah dijawab
                    </p>
                    <p className="max-w-sm text-[11.5px] leading-relaxed text-slate-500 dark:text-slate-400">
                      Masih bisa membuka kembali nomor mana pun untuk melihat jawabanmu — setelah dikirim, nilaimu langsung tercatat{typeof kkm === 'number' ? ` dan dibandingkan dengan KKM ${kkm}` : ''}.
                    </p>
                    <Button size="lg" className="mt-1 h-12 w-full text-base font-bold" onClick={() => finishRef.current()}>
                      <Send className="h-5 w-5" aria-hidden /> Kirim &amp; Lihat Nilai
                    </Button>
                  </div>
                </div>
              )}
'''
baru_panel = '''            {allAnswered && !isLast && (
              <div className="anim-fade-in flex-none rounded-2xl border-2 border-emerald-300 bg-surface p-3.5 md:p-4 lg:hidden dark:border-emerald-700 dark:bg-slate-900">
                <div className="flex flex-col items-center gap-2 text-center">
                  <p className="text-[13px] font-bold text-slate-800 dark:text-slate-100">
                    Semua {questions.length} soal sudah dijawab
                  </p>
                  <p className="max-w-sm text-[11.5px] leading-relaxed text-slate-500 dark:text-slate-400">
                    Masih bisa membuka kembali nomor mana pun untuk melihat jawabanmu — setelah dikirim, nilaimu langsung tercatat{typeof kkm === 'number' ? ` dan dibandingkan dengan KKM ${kkm}` : ''}.
                  </p>
                  <Button size="lg" className="mt-1 h-12 w-full text-base font-bold" onClick={() => finishRef.current()}>
                    <Send className="h-5 w-5" aria-hidden /> Kirim &amp; Lihat Nilai
                  </Button>
                </div>
              </div>
            )}
'''
if lama_panel in s:
    s = s.replace(lama_panel, baru_panel)

# opsi grid & komentar zona pilihan: rapikan indentasi header komentar
s = s.replace(
    '''            {/* ---- zona pilihan jawaban (xl+ kolom sendiri di kanan soal) ---- */}
            <div className="flex min-w-0 flex-col gap-2 md:gap-3">
              {/* opsi: tampil saat bertanya, DAN saat sudah terjawab
                  (terkunci — pilihan siswa berwarna biru/merah, TANPA TEKS) */}
              <QuizOptionGrid
                options={q.options}
                optionImages={q.optionImages}
                chosenIndex={chosenIndex}
                answerIndex={q.answerIndex}
                locked={phase !== 'asking'}
                preview={previewMode}
                onChoose={handleChoose}
              />
''',
    '''            {/* opsi: tampil saat bertanya, DAN saat sudah terjawab
                (terkunci — pilihan siswa berwarna biru/merah, TANPA TEKS) */}
            <QuizOptionGrid
              options={q.options}
              optionImages={q.optionImages}
              chosenIndex={chosenIndex}
              answerIndex={q.answerIndex}
              locked={phase !== 'asking'}
              preview={previewMode}
              onChoose={handleChoose}
            />
''',
)

open(PATH, 'w', encoding='utf-8').write(s)
print('OK — QuizGameplay.tsx dipatch ke 2 kolom')
