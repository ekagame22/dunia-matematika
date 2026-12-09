#!/usr/bin/env python3
"""Buat fixture xlsx dengan baris Excel yang DILEWATI (r=3 tidak ada di XML)
untuk menguji bacaWorksheet v3.15.0: nomor baris asli harus dipertahankan
lewat baris kosong pengganti, sehingga pesan galat template menunjuk baris
Excel yang benar (baris 4, bukan "baris 3" seperti kode lama)."""
import zipfile, pathlib

out = pathlib.Path(__file__).parent.parent / "fixtures" / "skip-row.xlsx"
out.parent.mkdir(parents=True, exist_ok=True)

CT = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
<Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
</Types>"""

RELS = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>"""

WB = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheets><sheet name="Kunci" sheetId="1" r:id="rId1"/><sheet name="Jawaban Siswa" sheetId="2" r:id="rId2"/></sheets>
</workbook>"""

WBRELS = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>
</Relationships>"""

def cell(ref, val):
    return f'<c r="{ref}" t="inlineStr"><is><t>{val}</t></is></c>'

# Kunci: baris 1 header, baris 2 PG sah, baris 3 DILEWATI (tidak ditulis),
# baris 4 jenis tidak dikenali → pesan galat harus menyebut "baris 4".
KUNCI = f"""<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>
<row r="1">{cell("A1","No")}{cell("B1","Jenis")}{cell("C1","Kunci")}{cell("D1","Skor Maks")}</row>
<row r="2">{cell("A2","1")}{cell("B2","PG")}{cell("C2","A")}{cell("D2","1")}</row>
<row r="4">{cell("A4","2")}{cell("B4","XX")}{cell("C4","B")}{cell("D4","1")}</row>
</sheetData></worksheet>"""

SISWA = f"""<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>
<row r="1">{cell("A1","Nama Siswa")}{cell("B1","Kelas")}{cell("C1","S1")}</row>
<row r="2">{cell("A2","Budi")}{cell("B2","7A")}{cell("C2","A")}</row>
</sheetData></worksheet>"""

with zipfile.ZipFile(out, "w", zipfile.ZIP_STORED) as z:
    z.writestr("[Content_Types].xml", CT)
    z.writestr("_rels/.rels", RELS)
    z.writestr("xl/workbook.xml", WB)
    z.writestr("xl/_rels/workbook.xml.rels", WBRELS)
    z.writestr("xl/worksheets/sheet1.xml", KUNCI)
    z.writestr("xl/worksheets/sheet2.xml", SISWA)

print(f"fixture tertulis: {out}")
