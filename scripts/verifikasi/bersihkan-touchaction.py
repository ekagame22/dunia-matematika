#!/usr/bin/env python3
"""Hapus style inline touchAction:'manipulation' yang redundan di seluruh src/.
Aturan global CSS `button, [role='button'], a[href] { touch-action: manipulation }`
(globals.css) sudah mencakup semua 35 pemakaian — inline style tinggal duplikat.
Kasus khusus QuizOptionGrid: style gabungan → hanya buang kunci touchAction.
"""
import pathlib
import re

TOTAL_REMOVED = 0
FILES_TOUCHED = []

for f in sorted(pathlib.Path('src').rglob('*.tsx')):
    text = f.read_text()
    orig = text

    # kasus gabungan: touchAction + properti lain dalam satu objek style
    text = re.sub(
        r"style=\{\{\s*touchAction:\s*'manipulation',\s*",
        "style={{ ",
        text,
    )
    text = re.sub(
        r",\s*touchAction:\s*'manipulation'\s*\}\}",
        " }}",
        text,
    )

    # kasus utuh satu baris: "              style={{ touchAction: 'manipulation' }}\n"
    lines = text.splitlines(keepends=True)
    kept = [
        ln for ln in lines
        if not re.fullmatch(r"\s*style=\{\{ touchAction: 'manipulation' \}\}\n", ln)
    ]
    removed = len(lines) - len(kept)
    text = ''.join(kept)

    if text != orig:
        f.write_text(text)
        n = removed + (1 if 'touchAction' not in text and orig != text else 0)
        FILES_TOUCHED.append((str(f), removed))
        TOTAL_REMOVED += removed

for f, n in FILES_TOUCHED:
    print(f"{f}: -{n} baris")

# sisa pemakaian (harus 0)
sisa = list(pathlib.Path('src').rglob('*.tsx'))
count = sum(p.read_text().count('touchAction') for p in sisa)
print(f"\nTotal baris dihapus: {TOTAL_REMOVED}")
print(f"Sisa 'touchAction' di src/*.tsx: {count} (harus 0)")
