#!/usr/bin/env python3
"""Extract dominant colors from the uploaded palette image."""
from PIL import Image
from collections import Counter

img = Image.open('/home/z/my-project/upload/pasted_image_1789441904278.png').convert('RGBA')
print(f"Size: {img.size}")

# Downsample and count colors
small = img.resize((min(200, img.width), min(60, img.height)))
pixels = list(small.getdata())

# Filter out fully transparent
opaque = [(r, g, b) for (r, g, b, a) in pixels if a > 200]
print(f"Opaque pixels: {len(opaque)} / {len(pixels)}")

# Quantize to reduce noise
def quant(c, step=16):
    return tuple((v // step) * step for v in c)

counts = Counter(quant(p) for p in opaque)
print("\nTop quantized colors (RGB -> HEX, count):")
for color, cnt in counts.most_common(25):
    hexc = '#%02x%02x%02x' % color
    print(f"  {color} -> {hexc}  x{cnt}")

# Also sample a horizontal strip across the middle (palette images are often bands)
print("\nHorizontal strip samples (y=middle):")
w, h = img.size
y = h // 2
for x in range(0, w, max(1, w // 40)):
    r, g, b, a = img.getpixel((x, y))
    print(f"  x={x}: rgba({r},{g},{b},{a}) -> #%02x%02x%02x" % (r, g, b))

# Sample vertical strip in case columns are colors
print("\nVertical strip samples (x=middle):")
x = w // 2
for y in range(0, h, max(1, h // 20)):
    r, g, b, a = img.getpixel((x, y))
    print(f"  y={y}: rgba({r},{g},{b},{a}) -> #%02x%02x%02x" % (r, g, b))
