#!/usr/bin/env python3
"""Hapus seluruh blok <CaraBaca>…</CaraBaca> dari halaman materi topik
(instruksi "Cara Membaca" dihapus permintaan guru) + bersihkan impornya."""

import re
import pathlib

BASE = pathlib.Path('/home/z/my-project')
FILES = [
    'src/screens/materi/BulatMateri.tsx',
    'src/screens/materi/PangkatMateri.tsx',
    'src/screens/materi/AkarMateri.tsx',
    'src/screens/materi/SpldvMateri.tsx',
]

BLOCK = re.compile(r'[ \t]*<CaraBaca\b[^>]*>[\s\S]*?</CaraBaca>[ \t]*\n', re.DOTALL)

for rel in FILES:
    p = BASE / rel
    src = p.read_text(encoding='utf-8')
    blocks = len(BLOCK.findall(src))
    src = BLOCK.sub('', src)
    # hapus "CaraBaca," dari daftar import materi-ui
    src = src.replace('\n  CaraBaca,', '', 1)
    # rapikan baris kosong berlebih (maksimal 1 baris kosong berturut)
    src = re.sub(r'\n{3,}', '\n\n', src)
    p.write_text(src, encoding='utf-8')
    print(f'{rel}: {blocks} blok CaraBaca dihapus')
