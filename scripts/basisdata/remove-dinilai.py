#!/usr/bin/env python3
# Batch: hapus tulisan "dinilai guru" dsb + deskripsi daftar materi (Task 10-11)
import io, sys

def patch(path, pairs):
    s = io.open(path, encoding='utf-8').read()
    miss = []
    for old, new in pairs:
        if old in s:
            s = s.replace(old, new, 1)
        else:
            miss.append(old[:60])
    io.open(path, 'w', encoding='utf-8').write(s)
    if miss:
        print(f'!! MISS {path}: {miss}')
    else:
        print(f'OK {path}')

# ---------- 1. page.tsx (metadata) ----------
patch('src/app/page.tsx', [
    (
        "materi, latihan bertingkat yang dinilai guru, dan game edukatif.",
        "materi, latihan bertingkat, dan game edukatif.",
    ),
])

# ---------- 2. Home.tsx (hero) ----------
patch('src/screens/Home.tsx', [
    (
        'kerjakan <b className="text-slate-700 dark:text-slate-200">latihan bertingkat</b> yang dinilai guru,',
        'kerjakan <b className="text-slate-700 dark:text-slate-200">latihan bertingkat</b>,',
    ),
])

# ---------- 3. Kelas.tsx (komentar + subjudul seksi + kartu latihan) ----------
patch('src/screens/Kelas.tsx', [
    (
        "// 2) LATIHAN — soal latihan bertingkat (dinilai guru, maks 2x)",
        "// 2) LATIHAN — soal latihan bertingkat (maks 2x)",
    ),
    (
        "/** mulai mengerjakan soal latihan/ulangan (dinilai guru) dari hub */",
        "/** mulai mengerjakan soal latihan/ulangan dari hub */",
    ),
    (
        "Dikelompokkan menurut materinya · soal bertingkat (Mudah → Sulit) · dinilai guru · maks 2x\n            pengerjaan · nilai otomatis 0–100",
        "Dikelompokkan menurut materinya · soal bertingkat (Mudah → Sulit) · maks 2x pengerjaan ·\n            nilai otomatis 0–100",
    ),
    (
        "                          <span className=\"block text-[11px] font-semibold text-slate-400 dark:text-slate-500\">\n                            {locked\n                              ? 'Menunggu materi dibuka guru'\n                              : 'Dinilai guru' +\n                                (hasStudent\n                                  ? habis\n                                    ? ` · selesai ${used}/${attemptsMax(l.kind)}x` +\n                                      (typeof l.bestAccuracy === 'number' ? ` · nilai terbaik ${formatNilai(l.bestAccuracy)}` : '')\n                                    : ` · ${used}/${attemptsMax(l.kind)}x dikerjakan` +\n                                      (typeof l.bestAccuracy === 'number' && used > 0\n                                        ? ` · nilai terbaik ${formatNilai(l.bestAccuracy)}`\n                                        : '')\n                                  : '')}\n                          </span>",
        "                          <span className=\"block text-[11px] font-semibold text-slate-400 dark:text-slate-500\">\n                            {locked\n                              ? 'Menunggu materi dibuka guru'\n                              : hasStudent\n                                ? habis\n                                  ? `Selesai ${used}/${attemptsMax(l.kind)}x` +\n                                    (typeof l.bestAccuracy === 'number' ? ` · nilai terbaik ${formatNilai(l.bestAccuracy)}` : '')\n                                  : `${used}/${attemptsMax(l.kind)}x dikerjakan` +\n                                    (typeof l.bestAccuracy === 'number' && used > 0\n                                      ? ` · nilai terbaik ${formatNilai(l.bestAccuracy)}`\n                                      : '')\n                                : `Maks ${attemptsMax(l.kind)}x pengerjaan`}\n                          </span>",
    ),
])

# ---------- 4. Result.tsx ----------
patch('src/screens/Result.tsx', [
    (
        "{/* identitas & status pengiriman latihan (dinilai guru) */}",
        "{/* identitas & status pengiriman latihan */}",
    ),
    (
        "'LATIHAN SELESAI — hasil ini dinilai gurumu. Ulangi kapan pun untuk mempertajam pemahamanmu.'",
        "'LATIHAN SELESAI — hasilnya tersimpan untuk gurumu. Ulangi kapan pun untuk mempertajam pemahamanmu.'",
    ),
    (
        "benar agar dinilai menguasai materi`",
        "benar untuk lulus`",
    ),
])

# ---------- 5. Dashboard.tsx ----------
patch('src/screens/guru/Dashboard.tsx', [
    (
        '<QuickAction label="Buat Latihan" desc="soal dinilai guru" onClick={() => onNavigate(\'latihan\')} />',
        '<QuickAction label="Buat Latihan" desc="soal latihan & ulangan" onClick={() => onNavigate(\'latihan\')} />',
    ),
])

# ---------- 6. LatihanManager.tsx ----------
patch('src/screens/guru/LatihanManager.tsx', [
    (
        "{l.items.length} soal · dinilai guru · nilai 0–100",
        "{l.items.length} soal · nilai 0–100",
    ),
])

# ---------- 7. Guru.tsx ----------
patch('src/screens/Guru.tsx', [
    (
        "desc: 'Soal latihan dinilai guru'",
        "desc: 'Soal latihan & ulangan'",
    ),
])

# ---------- 8. GenerateManager.tsx ----------
patch('src/screens/guru/GenerateManager.tsx', [
    (
        "{isUlangan ? 'evaluasi 1x pengerjaan' : 'dinilai guru'}",
        "{isUlangan ? 'evaluasi 1x pengerjaan' : 'latihan 2x pengerjaan'}",
    ),
])

# ---------- 9. Panduan.tsx ----------
patch('src/screens/Panduan.tsx', [
    (
        "<b>Latihan</b> (soal bertingkat\n              Mudah/Sedang/Sulit yang dinilai guru), dan <b>Game</b>",
        "<b>Latihan</b> (soal bertingkat\n              Mudah/Sedang/Sulit), dan <b>Game</b>",
    ),
])

# ---------- 10. LatihanSection.tsx ----------
patch('src/components/game/LatihanSection.tsx', [
    (
        "{l.count} soal · dinilai guru",
        "{l.count} soal",
    ),
])

# ---------- 11. StudentGate.tsx ----------
patch('src/components/game/StudentGate.tsx', [
    (
        "// soal latihan (dinilai guru): nama lengkap + kelas (mis. 7A).",
        "// soal latihan: nama lengkap + kelas (mis. 7A).",
    ),
    (
        "Tulis nama sesuai absen — hasil akan dinilai gurumu.",
        "Tulis nama sesuai absen.",
    ),
])

# ---------- 12. CustomMateri.tsx (komentar) ----------
patch('src/screens/CustomMateri.tsx', [
    (
        "/** mulai mengerjakan soal latihan (dinilai guru) */",
        "/** mulai mengerjakan soal latihan */",
    ),
    (
        "{/* ============ Soal Latihan (dinilai guru) ============ */}",
        "{/* ============ Soal Latihan ============ */}",
    ),
])

# ---------- 13. QuizGameplay.tsx (komentar) ----------
patch('src/screens/QuizGameplay.tsx', [
    (
        "/** true untuk latihan/ulangan dinilai guru: bobot soal 100/jumlah soal",
        "/** true untuk latihan/ulangan: bobot soal 100/jumlah soal",
    ),
])

# ---------- 14. types.ts (komentar) ----------
patch('src/lib/game/types.ts', [
    (
        "/** Hanya untuk run latihan (dinilai guru): identitas & status pengiriman */",
        "/** Hanya untuk run latihan/ulangan: identitas & status pengiriman */",
    ),
])

print('ALL DONE')
