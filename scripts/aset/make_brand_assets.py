#!/usr/bin/env python3
"""Regenerate brand assets for the new BLUE & GOLD palette.
Palette: #427AB5 (blue) · #406AAF (cobalt) · #F7DD7D (gold) · #FFE8BE (cream)

Outputs:
  public/logo-512.png  — 512x512 app icon (rounded square, blue gradient, gold Sigma)
  public/logo-64.png   — 64x64 favicon
  public/logo.png      — 1254x1254 hi-res
  public/og-image.png  — 1200x630 social share card (navy + gold)
"""
from PIL import Image, ImageDraw, ImageFont, ImageFilter

BLUE = (66, 122, 181)      # 427AB5
BLUE_LIGHT = (78, 136, 194)  # 4E88C2
COBALT = (64, 106, 175)    # 406AAF
GOLD = (247, 221, 125)     # F7DD7D
GOLD_DEEP = (227, 182, 60)  # E3B63C
CREAM = (255, 232, 190)    # FFE8BE
NAVY = (16, 29, 61)        # 101D3D
NAVY_DEEP = (10, 19, 41)   # 0A1329

SIGMA_FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
TITLE_FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
SUB_FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def gradient_img(w, h, c1, c2, diagonal=True):
    """Diagonal (135deg) linear gradient image."""
    img = Image.new('RGB', (w, h))
    px = img.load()
    for y in range(h):
        for x in range(w):
            t = (x / max(w - 1, 1) + y / max(h - 1, 1)) / 2 if diagonal else y / max(h - 1, 1)
            px[x, y] = lerp(c1, c2, t)
    return img


def make_logo(size):
    """Rounded-square icon: blue gradient + gold Sigma + subtle inner glow."""
    ss = size * 4  # supersample
    # background gradient (light top-left -> cobalt bottom-right)
    img = gradient_img(ss, ss, BLUE_LIGHT, COBALT).convert('RGBA')

    # soft light circle top-left (sheen)
    sheen = Image.new('L', (ss, ss), 0)
    d = ImageDraw.Draw(sheen)
    d.ellipse([-ss * 0.25, -ss * 0.3, ss * 0.75, ss * 0.55], fill=46)
    sheen = sheen.filter(ImageFilter.GaussianBlur(ss * 0.09))
    overlay = Image.new('RGBA', (ss, ss), (255, 255, 255, 0))
    overlay.putalpha(sheen)
    img = Image.alpha_composite(img, overlay)

    # Sigma glyph — gold with soft drop shadow
    d = ImageDraw.Draw(img)
    font = ImageFont.truetype(SIGMA_FONT, int(ss * 0.62))
    bbox = d.textbbox((0, 0), 'Σ', font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    tx = (ss - tw) / 2 - bbox[0]
    ty = (ss - th) / 2 - bbox[1]
    # shadow
    shadow = Image.new('RGBA', (ss, ss), (0, 0, 0, 0))
    ds = ImageDraw.Draw(shadow)
    ds.text((tx + ss * 0.012, ty + ss * 0.018), 'Σ', font=font, fill=(10, 25, 61, 110))
    shadow = shadow.filter(ImageFilter.GaussianBlur(ss * 0.012))
    img = Image.alpha_composite(img, shadow)
    d = ImageDraw.Draw(img)
    d.text((tx, ty), 'Σ', font=font, fill=GOLD)

    # rounded-square mask
    mask = Image.new('L', (ss, ss), 0)
    dm = ImageDraw.Draw(mask)
    dm.rounded_rectangle([0, 0, ss, ss], radius=int(ss * 0.24), fill=255)
    out = Image.new('RGBA', (ss, ss), (0, 0, 0, 0))
    out.paste(img, (0, 0), mask)
    return out.resize((size, size), Image.LANCZOS)


def make_og():
    """1200x630 social card: navy gradient, big logo, title, subtitle."""
    W, H = 1200, 630
    img = gradient_img(W, H, (36, 66, 106), NAVY_DEEP).convert('RGBA')

    # decorative floating math symbols (very subtle)
    d = ImageDraw.Draw(img)
    deco = ImageFont.truetype(SIGMA_FONT, 56)
    for (sym, x, y, alpha) in [('+', 90, 480, 26), ('x', 1060, 110, 22), ('=', 1120, 470, 20), ('√', 150, 90, 22)]:
        d.text((x, y), sym, font=deco, fill=(159, 194, 227, alpha))

    # gold soft orb top-right
    orb = Image.new('L', (W, H), 0)
    do = ImageDraw.Draw(orb)
    do.ellipse([W - 340, -160, W + 140, 300], fill=34)
    orb = orb.filter(ImageFilter.GaussianBlur(70))
    gold_layer = Image.new('RGBA', (W, H), GOLD + (255,))
    gold_layer.putalpha(orb)
    img = Image.alpha_composite(img, gold_layer)

    # logo (rounded icon) left
    logo = make_logo(220)
    # soft glow behind logo
    glow = Image.new('L', (W, H), 0)
    dg = ImageDraw.Draw(glow)
    lgx, lgy = 96, (H - 220) // 2
    dg.rounded_rectangle([lgx - 26, lgy - 26, lgx + 246, lgy + 246], radius=80, fill=90)
    glow = glow.filter(ImageFilter.GaussianBlur(34))
    glow_layer = Image.new('RGBA', (W, H), BLUE_LIGHT + (255,))
    glow_layer.putalpha(glow)
    img = Image.alpha_composite(img, glow_layer)
    img.alpha_composite(logo, (lgx, lgy))

    # texts
    d = ImageDraw.Draw(img)
    f_title = ImageFont.truetype(TITLE_FONT, 66)
    f_sub = ImageFont.truetype(SUB_FONT, 29)
    f_chip = ImageFont.truetype(TITLE_FONT, 22)

    tx = lgx + 220 + 56
    # badge chip
    chip_text = 'PLATFORM BELAJAR SMP'
    bb = d.textbbox((0, 0), chip_text, font=f_chip)
    cw, ch_ = bb[2] - bb[0], bb[3] - bb[1]
    pad_x, pad_y = 22, 12
    chip_y = 150
    d.rounded_rectangle([tx, chip_y, tx + cw + pad_x * 2, chip_y + ch_ + pad_y * 2 + 6],
                        radius=24, fill=(247, 221, 125, 255))
    d.text((tx + pad_x, chip_y + pad_y), chip_text, font=f_chip, fill=NAVY_DEEP)

    # main title — stacked: DUNIA (light) / MATEMATIKA (gold)
    y1 = 236
    d.text((tx, y1), 'DUNIA', font=f_title, fill=(233, 237, 246, 255))
    w_dunia = d.textbbox((0, 0), 'DUNIA', font=f_title)[2]
    w_mat = d.textbbox((0, 0), 'MATEMATIKA', font=f_title)[2]
    # scale MATEMATIKA down a notch if it would overflow the card
    right_limit = W - 48
    f_title2 = f_title
    if tx + w_mat > right_limit:
        ratio = (right_limit - tx) / w_mat
        f_title2 = ImageFont.truetype(TITLE_FONT, max(40, int(66 * ratio)))
        w_mat = d.textbbox((0, 0), 'MATEMATIKA', font=f_title2)[2]
    d.text((tx, y1 + 76), 'MATEMATIKA', font=f_title2, fill=GOLD)

    # subtitle — pastikan muat di dalam kanvas
    def fit_text(text, font, limit):
        while d.textbbox((0, 0), text, font=font)[2] > limit and font.size > 18:
            font = ImageFont.truetype(font.path, font.size - 1)
        return font

    sub1 = 'Materi · Latihan Bertingkat · Game Edukatif'
    sub2 = 'Kelas 7–9 · masukkan kode kelas untuk mulai belajar'
    limit = W - 150 - tx  # margin kanan lega agar tidak terlihat menempel tepi
    f_sub = fit_text(sub1, f_sub, limit)
    f_sub2 = fit_text(sub2, ImageFont.truetype(SUB_FONT, 29), limit)
    d.text((tx, 428), sub1, font=f_sub, fill=(185, 199, 222, 255))
    d.text((tx, 472), sub2, font=f_sub2, fill=(150, 166, 196, 255))

    return img.convert('RGB')


if __name__ == '__main__':
    make_logo(512).save('public/logo-512.png')
    make_logo(64).save('public/logo-64.png')
    make_logo(1254).save('public/logo.png')
    make_og().save('public/og-image.png', quality=95)
    print('OK: logo-512, logo-64, logo, og-image regenerated')
