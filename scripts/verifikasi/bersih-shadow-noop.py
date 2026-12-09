#!/usr/bin/env python3
"""v4.3 — bersih-bersih kelas bayangan no-op.

Seluruh utilitas shadow-* (2xs..2xl) sudah di-REMAP ke `0 0 #0000`
di globals.css sejak v3.14 (desain 2D flat) — kelas yang tersisa di
className hanyalah kebisingan yang menipu pembaca kode ("kok ada
bayangan padahal flat?"). Skrip ini menghapus:

  1. token ukuran: shadow-2xs|xs|sm|md|lg|xl|2xl (termasuk varian
     hover:/dark:/group-hover: dst.)
  2. token warna pendamping (mis. shadow-emerald-600/25) — tanpa
     ukuran, utilitas warna bayangan tidak berefek apa pun.

TIDAK menyentuh: globals.css (sumber remap), shadow-[...] arbitrary
(tidak ada di src), dan .card-elevate/.surface-sheen (kilau tepi v4.2
memakai box-shadow inset kustom, bukan utilitas).
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

SRC = Path('/home/z/my-project/src')

# ukuran + varian pseudo (hover:, md:, dark:, group-hover:, ...)
UKURAN = re.compile(r'\s+(?:[a-zA-Z-]+:)*shadow-(?:2xs|xs|sm|md|lg|xl|2xl)\b')
# warna pendamping: shadow-emerald-600/25 · shadow-slate-900/5 · dst.
WARNA = re.compile(
    r'\s+(?:[a-zA-Z-]+:)*shadow-(?:emerald|slate|sky|rose|amber|indigo|teal|'
    r'orange|blue|zinc|neutral|stone|red|violet|purple|fuchsia|pink|lime|'
    r'green|cyan|yellow)-[0-9]{2,3}(?:/[0-9]+)?\b'
)

total_file = 0
total_tok = 0
for p in sorted(SRC.rglob('*.tsx')):
    text = p.read_text(encoding='utf-8')
    if 'shadow' not in text:
        continue
    baru, n1 = UKURAN.subn('', text)
    baru, n2 = WARNA.subn('', baru)
    # kelas yatim: className="...  " ganda spasi dibiarkan (tak berbahaya),
    # tapi kelas kosong "shadow-sm" sebagai SATU-satunya kelas tak mungkin ada.
    if n1 + n2 > 0:
        p.write_text(baru, encoding='utf-8')
        total_file += 1
        total_tok += n1 + n2
        print(f'{p.relative_to(SRC.parent)}: -{n1 + n2} token')

print(f'\nTOTAL: {total_tok} token bayangan no-op dihapus dari {total_file} berkas')
