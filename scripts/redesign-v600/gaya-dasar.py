#!/usr/bin/env python3
# Redesign v6.0 — langkah 1: sapuan terakhir globals.css (warna sisa + tipografi
# halaman materi berbasis em). Setiap penggantian memeriksa jumlah kecocokan
# supaya tidak ada aturan yang luput atau tertimpa dua kali.
# Pemakaian: python3 scripts/redesign-v600/gaya-dasar.py
import sys

BERKAS = 'src/app/globals.css'
s = open(BERKAS, encoding='utf-8').read()

# (teks lama, teks baru, jumlah kecocokan yang wajib)
PASANG = [
    # ---- dekorasi & gulir: rasa navy yang sama dengan palet baru ----
    ('  border-left: 3px dashed #bfd7f2;', '  border-left: 3px dashed #b3c9e6;', 1),
    ('  border-color: #2f3550;', '  border-color: #2a3a58;', 1),
    ("""  border-color: rgba(110, 193, 255, 0.25);
  border-top-color: #6ec1ff;""", """  border-color: rgba(100, 181, 246, 0.25);
  border-top-color: #64b5f6;""", 1),
    ('  scrollbar-color: #c3d8f0 transparent;', '  scrollbar-color: #b9cbe3 transparent;', 1),
    ('  background: #c3d8f0;\n  border-radius: 3px;', '  background: #b9cbe3;\n  border-radius: 3px;', 1),
    ('  scrollbar-color: #3f3f46 transparent;', '  scrollbar-color: #3a4a66 transparent;', 1),
    ('  background: #45454d;', '  background: #3f5273;', 1),
    ('    linear-gradient(to right, rgba(110, 193, 255, 0.05) 1px, transparent 1px),\n    linear-gradient(to bottom, rgba(110, 193, 255, 0.05) 1px, transparent 1px);',
     '    linear-gradient(to right, rgba(100, 181, 246, 0.06) 1px, transparent 1px),\n    linear-gradient(to bottom, rgba(100, 181, 246, 0.06) 1px, transparent 1px);', 1),
    # ---- tingkat nilai 4 warna: putih/tinta di atas gradien harus lulus kontras ----
    (""".nilai-b-merah {
  color: #fff;
  background-image: linear-gradient(135deg, #dc2626, #ef4444);
}""", """.nilai-b-merah {
  color: #fff;
  background-image: linear-gradient(135deg, #b91c1c, #dc2626);
}""", 1),
    (""".nilai-b-oren {
  color: #fff;
  background-image: linear-gradient(135deg, #ea580c, #fb923c);
}""", """.nilai-b-oren {
  color: #fff;
  background-image: linear-gradient(135deg, #9a3412, #c2410c);
}""", 1),
    (""".nilai-b-hijau {
  color: #fff;
  background-image: linear-gradient(135deg, #16a34a, #22c55e);
}""", """.nilai-b-hijau {
  color: #fff;
  background-image: linear-gradient(135deg, #166534, #15803d);
}""", 1),
    (""".nilai-b-emas {
  color: #4a3405;""", """.nilai-b-emas {
  color: #33270a;""", 1),
    ('.tone-emas { color: #b78a21; }', '.tone-emas { color: #6f5310; } /* v6.0: 6,4:1 di putih (dulu 3,2:1) */', 1),
    ('.dark .tone-emas { color: #f7dd7d; }', '.dark .tone-emas { color: #edcb5c; }', 1),
    # ---- materi: ukuran dasar bisa diubah pembaca lewat --materi-skala ----
    ("""/* ---- dasar: ritme vertikal konsisten ----
   v3.13 — KETERBACAAN MATERI: font 16px, tinta lebih gelap
   (#2d4272), jarak antar paragraf lebih lapang (0.75em) —
   halaman materi kini enak dibaca lama seperti buku cetak
   berkualitas. */
.materi-html {
  font-size: 16px;
  line-height: 1.78;
  color: #2d4272;
  overflow-wrap: break-word;
}
.dark .materi-html {
  color: #d9d9de;
}""", """/* ---- dasar: ritme vertikal konsisten ----
   v3.13 — KETERBACAAN MATERI: font 16px, tinta lebih gelap,
   jarak antar paragraf lebih lapang — halaman materi enak dibaca
   lama seperti buku cetak berkualitas.
   v6.0 — UKURAN HURUF BISA DIUBAH PEMBACA (A− / A+ di kepala
   halaman). Faktor 0,875–1,375 disimpan di --materi-skala. SEMUA
   ukuran di blok ini memakai em — relatif terhadap ukuran dasar —
   sehingga judul, tabel, label dan isi ikut membesar/mengecil
   bersama tanpa kehilangan tingkatnya. */
.materi-html {
  font-size: calc(16px * var(--materi-skala, 1));
  line-height: 1.75;
  color: #283343;
  overflow-wrap: break-word;
}
.dark .materi-html {
  color: #c9d3e2;
}""", 1),
    ("""/* ---- judul sub-materi (h2): kartu header biru bersih ----
   v3.13: 1.18rem — h2 > h3 > isi kini bertingkat jelas */
.materi-html h2 {
  position: relative;
  font-size: 1.18rem;
  font-weight: 800;
  color: #0d47a1;
  line-height: 1.45;
  background: #eaf3fd;
  border: 1px solid #cfe3f8;
  border-left: 5px solid #2196f3;
  border-radius: 12px;
  padding: 11px 15px;""", """/* ---- judul sub-materi (h2): kartu header biru bersih ----
   v6.0: 1,25em (20px) berat 700, huruf display — h2 > h3 > isi
   bertingkat jelas dan tidak bersaing dengan judul halaman */
.materi-html h2 {
  position: relative;
  font-family: var(--font-display);
  font-size: 1.25em;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: #0d47a1;
  line-height: 1.4;
  background: #eaf3fd;
  border: 1px solid #cfe3f8;
  border-left: 4px solid #1976d2;
  border-radius: 12px;
  padding: 12px 16px;""", 1),
    (""".dark .materi-html h2 {
  color: #a5c8f0;
  background: #1e1e23;
  border-color: #2c2c33;
}""", """.dark .materi-html h2 {
  color: #a5c8f0;
  background: #1a2436;
  border-color: #263650;
  border-left-color: #64b5f6;
}""", 1),
    ("""/* ---- sub-bagian (h3): judul dengan penanda titik biru ----
   v3.13: 1.05rem + berat 800 — tegas terpisah dari teks isi */
.materi-html h3 {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 1.05rem;
  font-weight: 800;
  color: #1565c0;
  line-height: 1.4;""", """/* ---- sub-bagian (h3): judul dengan penanda titik biru ----
   v6.0: 1,125em (18px) berat 700 — tegas terpisah dari teks isi */
.materi-html h3 {
  display: flex;
  align-items: center;
  gap: 8px;
  font-family: var(--font-display);
  font-size: 1.125em;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: #1565c0;
  line-height: 1.4;""", 1),
    ('  background: #2196f3;\n}', '  background: #1976d2;\n}', 1),
    (""".materi-html h4 {
  font-size: 0.76rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #1976d2;""", """.materi-html h4 {
  font-size: 0.8125em;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #1565c0;""", 1),
    ("""  gap: 6px;
  font-size: 0.68rem;
  font-weight: 800;
  text-transform: uppercase;""", """  gap: 6px;
  font-size: 0.75em;
  font-weight: 700;
  text-transform: uppercase;""", 1),
    (""".dark .materi-html .dm-soal {
  background: #1e1e23;
  border-color: #2c2c33;
}""", """.dark .materi-html .dm-soal {
  background: #16202f;
  border-color: #263650;
}""", 1),
    ('  border-left: 4px solid #2196f3;', '  border-left: 4px solid #1976d2;', 2),
    ("""  padding: 7px 12px;
  font-weight: 800;
  color: #0d47a1;""", """  padding: 8px 14px;
  font-weight: 700;
  color: #0d47a1;""", 1),
    ('  color: #2196f3;\n}', '  color: #1976d2;\n}', 1),
    (""".materi-html a {
  color: #1976d2;""", """.materi-html a {
  color: #1565c0; /* v6.0: 5,9:1 di putih (dulu #1976D2 = 4,26:1) */""", 1),
    (""".dark .materi-html img {
  border-color: #2c2c33;
}""", """.dark .materi-html img {
  border-color: #263650;
}""", 1),
    ("""  margin: 0.95em 0;
  font-size: 0.95em;
  display: block;""", """  margin: 0.95em 0;
  font-size: 0.9375em;
  display: block;""", 1),
    ('  border-color: #32323a;', '  border-color: #2c3c58;', 1),
    ("""  background: #232329;
  color: #cfe0f4;""", """  background: #1a2740;
  color: #cfe0f4;""", 1),
    ('  font-size: 0.9em;\n}\n.dark .materi-html code,', '  font-size: 0.875em;\n}\n.dark .materi-html code,', 1),
    ('  background: #202026;', '  background: #16202f;', 1),
    ('  border-top-color: #34343c;', '  border-top-color: #2c3c58;', 1),
    ('  font-size: 0.72em;', '  font-size: 0.75em;', 1),
    ('  font-weight: 800;\n  color: #0d47a1;\n}', '  font-weight: 700;\n  color: #0d47a1;\n}', 1),
]

for lama, baru, wajib in PASANG:
    n = s.count(lama)
    if n != wajib:
        print(f'GAGAL: {n} kecocokan (wajib {wajib}) untuk: {lama[:70]!r}')
        sys.exit(1)
    s = s.replace(lama, baru)

open(BERKAS, 'w', encoding='utf-8').write(s)
print(f'OK — {len(PASANG)} penggantian diterapkan di {BERKAS}')
