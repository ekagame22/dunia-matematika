#!/usr/bin/env python3
"""Buat OG image 1200x630 untuk Dunia Matematika dari logo + tipografi."""
from PIL import Image, ImageDraw, ImageFont

CREAM = (246, 243, 236)     # latar krem lembut (sama dengan tema web)
NAVY = (11, 27, 61)         # #0B1B3D — teks utama
GOLD = (196, 154, 32)       # aksen emas lembut
EMERALD = (5, 150, 105)     # #059669
SLATE = (100, 116, 139)

img = Image.new("RGB", (1200, 630), CREAM)
d = ImageDraw.Draw(img)

# logo di kiri
logo = Image.open("/home/z/my-project/public/logo.png").convert("RGB")
logo = logo.resize((460, 460), Image.LANCZOS)
img.paste(logo, (55, 85))

bold = lambda size: ImageFont.truetype("/usr/share/fonts/truetype/chinese/SarasaMonoSC-Bold.ttf", size)
reg = lambda size: ImageFont.truetype("/usr/share/fonts/truetype/chinese/SarasaMonoSC-Regular.ttf", size)

X = 570
# judul
d.text((X, 165), "DUNIA", font=bold(96), fill=NAVY)
d.text((X, 265), "MATEMATIKA", font=bold(96), fill=GOLD)
# subjudul
d.text((X, 395), "Belajar Matematika SMP", font=bold(44), fill=EMERALD)
d.text((X, 448), "Kelas 7 · 8 · 9", font=bold(44), fill=EMERALD)
# tagline
d.text((X, 525), "Materi  ·  Latihan Bertingkat  ·  Game Edukatif", font=reg(26), fill=SLATE)

img.save("/home/z/my-project/public/og-image.png")
print("og-image.png tersimpan:", img.size)
