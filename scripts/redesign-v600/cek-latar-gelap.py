#!/usr/bin/env python3
"""Deteksi kelas latar terang (bg-surface / bg-inset / bg-page) yang dipakai
TANPA pasangan dark:bg-* pada literal yang sama — kandidat elemen yang tetap
terang di mode gelap. Dipakai untuk memutuskan perbaikan warna v6.0.

Pemakaian: python3 scripts/redesign-v600/cek-latar-gelap.py [--semua]
"""
import os
import re
import sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src')
PAT_OK = re.compile(r'bg-(surface|inset|page)(?![\w-])(?:/\d+)?')
DARK_BG = re.compile(r'dark:bg-')
LITERAL = re.compile(r'"(?:[^"\\\n]|\\.)*"|\'(?:[^\'\\\n]|\\.)*\'|`(?:[^`\\]|\\.)*`', re.S)
tampil_semua = '--semua' in sys.argv

hitung = {'surface': [0, 0], 'inset': [0, 0], 'page': [0, 0]}
temuan = []
for dp, _, fs in os.walk(ROOT):
    for f in fs:
        if not f.endswith(('.tsx', '.ts')):
            continue
        p = os.path.join(dp, f)
        try:
            lines = open(p, encoding='utf-8').read().split('\n')
        except OSError:
            continue
        for no, line in enumerate(lines, 1):
            if 'bg-' not in line or ('bg-surface' not in line and 'bg-inset' not in line and 'bg-page' not in line):
                continue
            for m in LITERAL.finditer(line):
                s = m.group(0)
                for k in PAT_OK.findall(s):
                    hitung[k][0] += 1
                    punya_dark = bool(DARK_BG.search(s))
                    if punya_dark:
                        hitung[k][1] += 1
                    elif tampil_semua or k != 'page':
                        temuan.append((os.path.relpath(p, ROOT), no, k, s[1:-1][:150]))

for k, (n, d) in hitung.items():
    print(f'bg-{k}: {n} pemakaian, {d} punya dark:bg- di literal yang sama, {n - d} TANPA')
print()
for rel, no, k, s in temuan:
    print(f'{rel}:{no} [{k}] {s}')
