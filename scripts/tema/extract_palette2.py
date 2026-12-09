#!/usr/bin/env python3
"""Find saturated color swatches in the palette image (exclude gray background)."""
from PIL import Image
import colorsys
from collections import Counter

img = Image.open('/home/z/my-project/upload/pasted_image_1789441904278.png').convert('RGBA')
w, h = img.size

# Collect all pixels with meaningful saturation
saturated = []
for y in range(h):
    for x in range(w):
        r, g, b, a = img.getpixel((x, y))
        if a < 200:
            continue
        mx, mn = max(r, g, b), min(r, g, b)
        sat = 0 if mx == 0 else (mx - mn) / mx
        if sat > 0.15 and mx > 40:  # skip grays/near-white/near-black
            hh, ss, vv = colorsys.rgb_to_hsv(r/255, g/255, b/255)
            saturated.append((x, y, (r, g, b), hh, ss, vv))

print(f"Saturated pixels: {len(saturated)}")

# Cluster by quantized hue + value
def cluster_key(rgb):
    r, g, b = rgb
    hh, ss, vv = colorsys.rgb_to_hsv(r/255, g/255, b/255)
    return (int(hh * 24), int(vv * 4))

clusters = Counter()
cluster_samples = {}
for x, y, rgb, hh, ss, vv in saturated:
    k = cluster_key(rgb)
    clusters[k] += 1
    if k not in cluster_samples or clusters[k] % 30 == 1:
        cluster_samples.setdefault(k, []).append((x, y, rgb))

print("\nColor clusters (sorted by hue):")
for k, cnt in sorted(clusters.items(), key=lambda kv: kv[0][0]):
    hue_bucket, val_bucket = k
    samples = cluster_samples.get(k, [])
    if cnt < 5:
        continue
    # Average the samples
    if samples:
        rs = sum(s[2][0] for s in samples) // len(samples)
        gs = sum(s[2][1] for s in samples) // len(samples)
        bs = sum(s[2][2] for s in samples) // len(samples)
        xs = [s[0] for s in samples]
        ys = [s[1] for s in samples]
        print(f"  hue~{hue_bucket*15}deg val~{val_bucket*25}% cnt={cnt} avg=#{rs:02x}{gs:02x}{bs:02x} "
              f"region x:{min(xs)}-{max(xs)} y:{min(ys)}-{max(ys)}")

# Group spatially: find distinct swatch regions
print("\nSpatial scan - unique color regions (grid 8x4):")
from collections import defaultdict
grid = defaultdict(set)
for x, y, rgb, hh, ss, vv in saturated:
    gx, gy = x * 8 // w, y * 4 // h
    grid[(gx, gy)].add((rgb[0]//24, rgb[1]//24, rgb[2]//24))

for gy in range(4):
    row = []
    for gx in range(8):
        cells = grid.get((gx, gy), set())
        if cells:
            # most common cell color
            row.append('#%02x%02x%02x' % (list(cells)[0][0]*24, list(cells)[0][1]*24, list(cells)[0][2]*24))
        else:
            row.append('  .   ')
    print(f"  row{gy}: {row}")
