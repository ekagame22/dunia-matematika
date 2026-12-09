#!/usr/bin/env python3
"""Inspeksi area screenshot: cari glif gelap mencurigakan di sekitar daftar materi (mobile)."""
from PIL import Image

# mobile 390x844: daftar materi ± y 500-750, x 20-370
img = Image.open('/home/z/my-project/scripts/shots/v2-home-mobile.png').convert('RGB')
W, H = img.size
print(f'mobile: {W}x{H}')

# Scan piksel gelap (non-teks area seharusnya terang) di zona daftar materi
dark_px = []
for y in range(0, H, 4):
    for x in range(0, W, 4):
        r, g, b = img.getpixel((x, y))
        if r < 120 and g < 120 and b < 120:  # gelap
            dark_px.append((x, y, (r, g, b)))
# klaster kasar
print(f'piksel gelap terdeteksi: {len(dark_px)}')
ys = sorted(set(y for _, y, _ in dark_px))
# ringkas rentang y
ranges = []
for y in ys:
    if ranges and y - ranges[-1][1] <= 8:
        ranges[-1] = (ranges[-1][0], y)
    else:
        ranges.append((y, y))
print('rentang-y area gelap:', ranges[:15])

# deteksi warna glif: sample area glif melayang yang diketahui
spots = {
    'plus (6%,10%)': (0.06, 0.10),
    'akar (90%,7%)': (0.90, 0.07),
    'n-superskrip (48%,4%)': (0.48, 0.04),
    'minus (48%,4%)': (0.49, 0.045),
}
for name, (fx, fy) in spots.items():
    x, y = int(W * fx), int(H * fy)
    # cari piksel paling gelap/saturasi di sekitar 24px
    best = None
    for dy in range(-24, 25, 2):
        for dx in range(-24, 25, 2):
            px = img.getpixel((min(W-1, max(0, x+dx)), min(H-1, max(0, y+dy))))
            lum = sum(px)/3
            if best is None or lum < best[0]:
                best = (lum, (x+dx, y+dy), px)
    print(f'{name}: paling gelap {best[2]} di {best[1]} (lum {best[0]:.0f})')
