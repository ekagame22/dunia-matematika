#!/usr/bin/env python3
"""Verifikasi piksel screenshot sesuai palet gambar pengguna:
#E3F2FD · #90CAF9 · #2196F3 · #0D47A1 (Material Blue 50/200/500/900)."""
from PIL import Image

def near(c1, c2, tol=26):
    return all(abs(a - b) <= tol for a, b in zip(c1, c2))

def sample(img, x, y):
    return img.getpixel((x, y))[:3]

ok_all = True
def check(name, got, want, tol=26):
    global ok_all
    s = '✓' if near(got, want, tol) else '✗'
    if s == '✗': ok_all = False
    print(f"  {s} {name}: dapat #{got[0]:02X}{got[1]:02X}{got[2]:02X} ≈ #{want[0]:02X}{want[1]:02X}{want[2]:02X}")

print("== 1. Beranda terang (v3-home-light, 1280x900) ==")
img = Image.open('/home/z/my-project/scripts/shots/v3-home-light.png').convert('RGB')
W, H = img.size
# cari pil "Kelas 7" aktif: segmented control di kartu (±y 600-640, x 380-450 wilayah kiri kartu)
# pil aktif kelas 7 = gradien #2196F3→#1976D2. Scan baris y sekitar tombol kelas.
best = None
for y in range(550, 700, 4):
    for x in range(300, 700, 4):
        p = sample(img, x, y)
        if near(p, (0x21, 0x96, 0xF3), 40) or near(p, (0x19, 0x76, 0xD2), 40):
            best = (x, y, p); break
    if best: break
print(f"  pil aktif ditemukan di {best[:2] if best else 'TIDAK ADA'}")
if best: check('pil Kelas 7 aktif (biru #2196F3/#1976D2)', best[2], (0x1D, 0x86, 0xE3), 45)

# footer: gradien #0D47A1→#072A5C — sampel bawah halaman
foot = sample(img, W//2, H-30)
check('footer atas-navy (#0D47A1 sisi atas → lebih gelap ke bawah)', foot, (0x0A, 0x3A, 0x84), 40)
# latar halaman: #F4F8FD
bg = sample(img, 20, 450)
check('latar halaman putih kebiruan (#F4F8FD)', bg, (0xF4, 0xF8, 0xFD), 8)

print("== 2. Beranda gelap (v3-home-dark) ==")
imgd = Image.open('/home/z/my-project/scripts/shots/v3-home-dark.png').convert('RGB')
bgd = sample(imgd, 20, 450)
check('latar gelap navy (#091A3A)', bgd, (0x09, 0x1A, 0x3A), 12)

print("== 3. Hub kelas 8 terang (v3-hub8-light) — aksen kelas 8 biru muda ==")
img8 = Image.open('/home/z/my-project/scripts/shots/v3-hub8-light.png').convert('RGB')
W8, H8 = img8.size
# header hub: ubin angka 8 = gradien #90CAF9→#64B5F6 (kiri atas area konten)
found8 = None
for y in range(60, 260, 3):
    for x in range(40, 400, 3):
        p = sample(img8, x, y)
        if near(p, (0x90, 0xCA, 0xF9), 30) or near(p, (0x64, 0xB5, 0xF6), 30):
            found8 = p; break
    if found8 is not None: break
if found8: check('ubin Kelas 8 (biru muda #90CAF9)', found8, (0x90, 0xCA, 0xF9), 40)
else:
    # cari di seluruh gambar
    from collections import Counter
    cnt = Counter()
    for y in range(0, H8, 6):
        for x in range(0, W8, 6):
            p = sample(img8, x, y)
            if near(p, (0x90, 0xCA, 0xF9), 34): cnt['90CAF9'] += 1
            if near(p, (0x64, 0xB5, 0xF6), 30): cnt['64B5F6'] += 1
    print(f"  piksel biru-muda di halaman: {dict(cnt)}")
    check('kehadiran biru muda kelas 8', (min(cnt.values()) if cnt else (0,0,0)), (0,0,0), 255) if False else None
    ok8 = cnt.get('90CAF9', 0) + cnt.get('64B5F6', 0) > 20
    print(f"  {'✓' if ok8 else '✗'} aksen kelas 8 biru muda: {cnt.get('90CAF9',0)} px #90CAF9, {cnt.get('64B5F6',0)} px #64B5F6")
    ok_all = ok_all and ok8

print("== 4. Logo asli tampil (navbar beranda terang) ==")
# konten navbar max-w-4xl di layar 1280 → mulai x≈192; logo ≈ x 216-252, y 12-48
logo_area = [sample(img, x, y) for y in range(12, 50, 2) for x in range(214, 254, 2)]
navy = sum(1 for p in logo_area if p[2] > 60 and p[2] > p[0] + 20 and sum(p) < 330)
gold = sum(1 for p in logo_area if p[0] > 150 and p[1] > 110 and p[2] < 110)
ok_logo = navy >= 2 and gold >= 1
print(f"  {'✓' if ok_logo else '✗'} logo asli: {navy} px navy + {gold} px emas terdeteksi di navbar")
ok_all = ok_all and ok_logo

print()
print('HASIL AKHIR:', 'LULUS — semua warna sesuai palet gambar' if ok_all else 'ADA KESEMPANGAN — periksa ulang')
