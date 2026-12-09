#!/usr/bin/env python3
"""Analisis presisi: temukan swatch warna (region non-putih) di gambar palet baru."""
from PIL import Image
import colorsys

IMG = "/home/z/my-project/upload/pasted_image_1789443763360.png"
img = Image.open(IMG).convert("RGB")
W, H = img.size

def is_colored(p):
    r, g, b = p
    # non-white & non-near-white: saturated or dark
    mx, mn = max(r, g, b), min(r, g, b)
    sat = (mx - mn) / mx if mx else 0
    return sat > 0.08 or mx < 200

# Deteksi kolom & baris yang berisi piksel berwarna
cols = []
for x in range(W):
    colored = sum(1 for y in range(H) if is_colored(img.getpixel((x, y))))
    cols.append(colored)

# Kelompokkan kolom bersebelahan jadi blok
blocks = []
in_blk = False
for x, c in enumerate(cols):
    if c > 2 and not in_blk:
        x0, in_blk = x, True
    elif c <= 2 and in_blk:
        blocks.append((x0, x)); in_blk = False
if in_blk: blocks.append((x0, W))

print(f"Blok kolom berwarna: {len(blocks)}")
for i, (x0, x1) in enumerate(blocks):
    # rata-rata warna inti blok (buangi tepi 20% yang mungkin anti-alias)
    px = []
    for x in range(x0 + (x1-x0)//5, x1 - (x1-x0)//5):
        for y in range(H):
            p = img.getpixel((x, y))
            if is_colored(p): px.append(p)
    if not px: continue
    r = sum(p[0] for p in px)//len(px); g = sum(p[1] for p in px)//len(px); b = sum(p[2] for p in px)//len(px)
    # dominan (mode kasar via kuantisasi 8 level)
    from collections import Counter
    q = Counter(((p[0]//32*32, p[1]//32*32, p[2]//32*32) for p in px))
    (dr, dg, db), _ = q.most_common(1)[0]
    h, s, v = colorsys.rgb_to_hsv(dr/255, dg/255, db/255)
    print(f"Blok {i}: x={x0}-{x1} (lebar {x1-x0})  dominan=#{dr:02X}{dg:02X}{db:02X}  rata2=#{r:02X}{g:02X}{b:02X}  hsv=({h*360:.0f},{s*100:.0f}%,{v*100:.0f}%)")

# Detail per blok: profil vertikal (atas→bawah) untuk deteksi gradasi dalam satu swatch
print("\n--- Profil vertikal tiap blok ---")
for i, (x0, x1) in enumerate(blocks):
    mid = (x0 + x1) // 2
    prof = []
    for y in range(0, H, max(1, H // 10)):
        p = img.getpixel((mid, y))
        prof.append(f"y{y}:#{p[0]:02X}{p[1]:02X}{p[2]:02X}")
    print(f"Blok {i} (x={mid}): " + " ".join(prof))
