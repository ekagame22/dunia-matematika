# ============================================================
# Generator aset PWA v3.0.0 — dari logo 512 RGBA:
#   • logo-192.png          (ikon biasa 192)
#   • icon-maskable-512.png (safe zone 80%, latar gradien biru)
#   • apple-touch-icon.png  (180, latar solid — iOS tanpa alpha)
# ============================================================
from PIL import Image

SRC = Image.open('public/logo.png').convert('RGBA')

def dengan_latar(ukuran, rasio_logo, warna):
    im = Image.new('RGB', (ukuran, ukuran), warna)
    logo = SRC.resize((int(ukuran * rasio_logo), int(ukuran * rasio_logo)), Image.LANCZOS)
    im.paste(logo, ((ukuran - logo.width) // 2, (ukuran - logo.height) // 2), logo)
    return im

# 1) ikon biasa 192 (alpha boleh — Chrome menambah latar sendiri)
SRC.resize((192, 192), Image.LANCZOS).save('public/logo-192.png')

# 2) maskable 512: isi logo ±68% di tengah (dalam safe zone lingkaran 80%)
#    latar biru es lembut supaya area aman penuh warna
dengan_latar(512, 0.68, '#e8f1fd').save('public/icon-maskable-512.png')

# 3) apple touch 180: latar putih kebiruan, logo 78%
dengan_latar(180, 0.78, '#f2f7fe').save('public/apple-touch-icon.png')

print('ok: logo-192, icon-maskable-512, apple-touch-icon dibuat')
