#!/usr/bin/env python3
# ============================================================
# DUNIA MATEMATIKA — Isi template Excel uji dengan openpyxl
# Membuka template .xlsx buatan generator web, mengisi sheet
# "Kunci" (6 soal campuran) + "Jawaban Siswa" (20 siswa) persis
# data fixture analisa, lalu menyimpannya — openpyxl menyimpan
# dengan DEFLATE + sharedStrings seperti Excel asli, sehingga
# pembaca xlsx web diuji pada berkas hasil "Excel sungguhan".
# Jalankan SETELAH: bun scripts/verifikasi/test-xlsx-read.ts template
# ============================================================
import json
from pathlib import Path
from openpyxl import load_workbook

FIX = Path(__file__).parent.parent / "fixtures"
fix = json.loads((FIX / "analisa-fixture.json").read_text(encoding="utf-8"))

src = FIX / "template-analisa.xlsx"
out = FIX / "template-analisa-terisi.xlsx"

wb = load_workbook(src)

# ---------- sheet Kunci ----------
ws = wb["Kunci"]
header_kunci = None
for row in ws.iter_rows(min_col=1, max_col=6):
    for c in row:
        if str(c.value).strip().lower() == "jenis":
            header_kunci = c.row
            break
    if header_kunci:
        break
assert header_kunci, "baris header 'Jenis' tidak ditemukan di sheet Kunci"

for i, s in enumerate(fix["soal"]):
    r = header_kunci + 1 + i
    jenis = {"pg": "PG", "bs": "BS", "cocok": "COCOK", "esai": "ESAI"}[s["jenis"]]
    ws.cell(row=r, column=2, value=jenis)
    ws.cell(row=r, column=3, value=s["kunci"] if s["kunci"] else None)
    ws.cell(row=r, column=4, value=s["skorMaks"])
    if s.get("jumlahOpsi"):
        ws.cell(row=r, column=5, value=s["jumlahOpsi"])
    if s.get("teks"):
        ws.cell(row=r, column=6, value=s["teks"])

# ---------- sheet Jawaban Siswa ----------
ws2 = wb["Jawaban Siswa"]
header_siswa = None
for row in ws2.iter_rows(min_col=1, max_col=3):
    for c in row:
        if str(c.value).strip().lower() == "nama siswa":
            header_siswa = c.row
            break
    if header_siswa:
        break
assert header_siswa, "baris header 'Nama Siswa' tidak ditemukan"

for i, w in enumerate(fix["siswa"]):
    r = header_siswa + 1 + i
    ws2.cell(row=r, column=1, value=w["nama"])
    ws2.cell(row=r, column=2, value=w["kelas"])
    for j, jawab in enumerate(w["jawaban"]):
        if jawab is not None:
            ws2.cell(row=r, column=3 + j, value=jawab)

wb.save(out)
print("template terisi & disimpan:", out)
print("soal:", len(fix["soal"]), "· siswa:", len(fix["siswa"]))
