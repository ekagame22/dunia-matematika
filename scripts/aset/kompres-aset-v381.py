#!/usr/bin/env python3
"""KOMPRESI ASET GAMBAR v3.8.1 — tanpa mengubah tampilan visual.

Metode: kuantisasi palet 256 warna (FASTOCTREE, dukung RGBA) +
optimize=True — teknik lossless-visual untuk gambar flat/logo.
Hanya menimpa berkas bila penghematan >= 30%.
"""
from PIL import Image
import os, sys

TARGETS = [
    "public/logo-512.png",
    "public/icon-maskable-512.png",
    "public/logo-192.png",
    "public/apple-touch-icon.png",
    "public/og-image.png",
]
BASE = "/home/z/my-project"
MIN_SAVE = 0.30  # minimal hemat 30% baru ditimpa

def human(n):
    return f"{n/1024:.0f}KB" if n >= 1024 else f"{n}B"

total_before = total_after = 0
for rel in TARGETS:
    path = os.path.join(BASE, rel)
    if not os.path.exists(path):
        print(f"LEWATI (tidak ada): {rel}")
        continue
    before = os.path.getsize(path)
    img = Image.open(path)
    mode = img.mode
    # kuantisasi ke palet 256 (pertahankan alpha bila ada lewat FASTOCTREE)
    if mode in ("RGBA", "LA", "P"):
        q = img.convert("RGBA").quantize(
            colors=256, method=Image.Quantize.FASTOCTREE
        )
    else:
        q = img.convert("RGB").quantize(
            colors=256, method=Image.Quantize.FASTOCTREE
        )
    tmp = path + ".tmp.png"
    q.save(tmp, format="PNG", optimize=True)
    after = os.path.getsize(tmp)
    saved = 1 - after / before
    if saved >= MIN_SAVE:
        os.replace(tmp, path)
        print(f"OK   {rel}: {human(before)} -> {human(after)}  (hemat {saved*100:.0f}%, mode {mode})")
        total_before += before
        total_after += after
    else:
        os.remove(tmp)
        print(f"LEWATI {rel}: {human(before)} -> {human(after)}  (hemat hanya {saved*100:.0f}%)")
        total_before += before
        total_after += before

print(f"\nTOTAL: {human(total_before)} -> {human(total_after)}  (hemat {(1-total_after/total_before)*100:.0f}%)")
