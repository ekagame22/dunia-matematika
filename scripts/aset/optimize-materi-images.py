#!/usr/bin/env python3
"""Optimasi gambar materi untuk web (30 pengguna concurrency):
resize maks 960px lebar, konversi ke JPEG q80, strip metadata.
"""
from PIL import Image
import os

SRC = '/home/z/my-project/tool-results/imgcandidates'
DST = '/home/z/my-project/public/images/materi'
os.makedirs(DST, exist_ok=True)

JOBS = [
    ('bulat-termo.jpg', 'bulat-termometer.jpg', 'Termometer menunjukkan suhu di bawah 0°C saat bersalju — contoh bilangan bulat negatif di kehidupan nyata.'),
    ('bulat-lift.png', 'bulat-lift.jpg', 'Panel tombol lift gedung bertingkat — lantai di bawah lantai dasar (basement) ditulis dengan bilangan negatif.'),
    ('pangkat-origami.jpg', 'pangkat-lipat-kertas.jpg', 'Melipat kertas: tiap lipatan menggandakan ketebalan — contoh nyata perkalian berulang (bilangan berpangkat).'),
    ('akar-tiles.jpg', 'akar-ubin-persegi.jpg', 'Ubin persegi yang tersusun rapi — menghitung jumlah ubin pada baris & kolom sama dengan memahami kuadrat sempurna.'),
    ('spldv-stat1.jpeg', 'spldv-buku-pena.jpg', 'Buku dan pena di atas meja — belanja dua jenis barang dengan dua harga berbeda adalah soal SPLDV klasik.'),
]

for src_name, dst_name, caption in JOBS:
    p = os.path.join(SRC, src_name)
    img = Image.open(p).convert('RGB')
    w, h = img.size
    if w > 960:
        nh = int(h * 960 / w)
        img = img.resize((960, nh), Image.LANCZOS)
    out = os.path.join(DST, dst_name)
    img.save(out, 'JPEG', quality=80, optimize=True, progressive=True)
    kb = os.path.getsize(out) / 1024
    print(f'{dst_name}: {img.size[0]}x{img.size[1]} {kb:.0f}KB')
    # simpan caption ke file teks untuk referensi
    with open(out.replace('.jpg', '.txt'), 'w') as f:
        f.write(caption + '\n')
print('done')
