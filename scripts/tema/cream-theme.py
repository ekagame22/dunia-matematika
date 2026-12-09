#!/usr/bin/env python3
"""Ganti kelas latar mode terang ke palet krem:
   bg-white -> bg-surface, bg-slate-100 -> bg-page, bg-slate-50 -> bg-inset.
   Varian dark: (mis. dark:bg-slate-100 sebagai ubin terang di mode gelap) TIDAK diganti.
"""
import re
import glob

REPL = [
    (re.compile(r'(?<!dark:)bg-white\b'), 'bg-surface'),
    (re.compile(r'(?<!dark:)bg-slate-100\b'), 'bg-page'),
    (re.compile(r'(?<!dark:)bg-slate-50\b'), 'bg-inset'),
]

total = 0
files_touched = 0
for f in sorted(glob.glob('src/**/*.tsx', recursive=True) + glob.glob('src/**/*.ts', recursive=True)):
    src = open(f, encoding='utf-8').read()
    out = src
    n = 0
    for rx, rep in REPL:
        out, k = rx.subn(rep, out)
        n += k
    if n:
        open(f, 'w', encoding='utf-8').write(out)
        files_touched += 1
        total += n
        print(f'{f}: {n} penggantian')

print(f'\nTOTAL: {total} penggantian di {files_touched} file')
