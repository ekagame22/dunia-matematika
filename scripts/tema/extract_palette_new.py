#!/usr/bin/env python3
"""Ekstrak palet warna dari gambar baru pengguna (pasted_image_1789443763360.png)."""
from PIL import Image
from collections import Counter
import colorsys

IMG = "/home/z/my-project/upload/pasted_image_1789443763360.png"

img = Image.open(IMG).convert("RGB")
W, H = img.size
print(f"Ukuran: {W}x{H}")

# Tampilkan peta kasar: sampling grid untuk memahami tata letak
step = max(1, W // 24)
print("\n--- Grid sampling (hex tiap sel) ---")
for y in range(0, H, max(1, H // 12)):
    row = []
    for x in range(0, W, step):
        r, g, b = img.getpixel((min(x, W - 1), min(y, H - 1)))
        row.append(f"#{r:02X}{g:02X}{b:02X}")
    print(f"y={y:4d}: " + " ".join(row))

# Kuantisasi warna dominan
small = img.resize((120, max(1, int(120 * H / W))))
quant = small.quantize(colors=8, method=Image.MEDIANCUT).convert("RGB")
counts = Counter(quant.getdata())
print("\n--- 8 warna dominan ---")
for (r, g, b), c in counts.most_common(8):
    h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
    print(f"#{r:02X}{g:02X}{b:02X}  rgb({r},{g},{b})  hsv({h*360:.0f},{s*100:.0f}%,{v*100:.0f}%)  {c}px")

# Sampling pusat blok: asumsi gambar palet = kolom/baris swatch
# Cari wilayah berbeda via segmentasi baris sederhana
print("\n--- Analisis segmen horizontal (warna rata-rata per pita) ---")
bands = 14
for i in range(bands):
    y0, y1 = int(H * i / bands), int(H * (i + 1) / bands)
    px = [img.getpixel((x, y)) for y in range(y0, y1, max(1, (y1 - y0) // 8)) for x in range(0, W, max(1, W // 12))]
    r = sum(p[0] for p in px) // len(px)
    g = sum(p[1] for p in px) // len(px)
    b = sum(p[2] for p in px) // len(px)
    print(f"band {i:2d} (y {y0}-{y1}): #{r:02X}{g:02X}{b:02X}")
