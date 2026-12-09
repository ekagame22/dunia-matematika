#!/usr/bin/env python3
"""Tambal kode medan nomor halaman agar kompatibel WPS (wajib skill docx):
footer seksi daftar isi → PAGE \\* ROMAN, footer seksi badan → PAGE \\* arabic.
Pemakaian: python3 scripts/redesign-v701/tambal-footer-701.py <docx>
"""
import re
import shutil
import sys
import tempfile
import zipfile

docx = sys.argv[1]
tmp = tempfile.NamedTemporaryFile(delete=False, suffix=".docx").name
with zipfile.ZipFile(docx) as zin:
    nama = zin.namelist()
    footer = sorted(n for n in nama if re.fullmatch(r"word/footer\d+\.xml", n))
    # docx-js menulis footer sesuai urutan seksi: footer1 = daftar isi (romawi)
    with zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as zout:
        for n in nama:
            data = zin.read(n)
            if n in footer:
                fmt = "ROMAN" if n == footer[0] else "arabic"
                teks = data.decode("utf-8")
                teks = re.sub(
                    r"(<w:instrText[^>]*>)\s*PAGE\s*(</w:instrText>)",
                    lambda m: f"{m.group(1)} PAGE \\* {fmt} \\* MERGEFORMAT {m.group(2)}",
                    teks,
                )
                data = teks.encode("utf-8")
            elif n == "word/document.xml":
                data = data.decode("utf-8").replace("<w:pgNumType/>", "").encode("utf-8")
            zout.writestr(n, data)
shutil.move(tmp, docx)
print(f"footer ditambal: {', '.join(footer)} → ROMAN (daftar isi) & arabic (badan)")
