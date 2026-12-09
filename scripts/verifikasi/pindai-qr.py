# ============================================================
# Pemindai uji QR: render matriks (dari TS) jadi PNG lalu
# DECODE dengan cv2.QRCodeDetector — hasil harus sama dengan
# teks asli (round-trip penuh).
# ============================================================
import json
import glob
import numpy as np
import cv2

gagal = 0
detektor = cv2.QRCodeDetector()

for berkas in sorted(glob.glob('/home/z/my-project/scripts/qr-matriks-*.txt')):
    data = json.load(open(berkas))
    label, teks, size, baris = data['label'], data['teks'], data['size'], data['baris']
    # matriks → gambar (skala 10px/modul + quiet zone 4 modul)
    skala, margin = 10, 4
    dim = (size + margin * 2) * skala
    img = np.ones((dim, dim), dtype=np.uint8) * 255
    for y in range(size):
        for x in range(size):
            if baris[y][x] == '1':
                img[(y + margin) * skala : (y + margin + 1) * skala,
                    (x + margin) * skala : (x + margin + 1) * skala] = 0
    teks_terbaca, _, _ = detektor.detectAndDecode(img)
    # cv2 mengembalikan str (latin); bandingkan byte-nya
    sama = teks_terbaca == teks
    status = 'ok' if sama else 'GAGAL'
    print(f"{status}: {label} (size {size}) — terbaca: {teks_terbaca[:60]!r}")
    if not sama:
        gagal += 1

print()
print('SEMUA QR TERSCAN BENAR' if gagal == 0 else f'{gagal} QR GAGAL')
exit(0 if gagal == 0 else 1)
