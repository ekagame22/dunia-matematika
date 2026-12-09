# ============================================================
# VALIDASI STIKT XLSX (mode Excel desktop) — v3.0
# Berfokus pada titik yang membuat Excel desktop MENOLAK berkas:
# urutan anakan elemen sesuai skema OOXML (CT_Border, CT_Font,
# CT_Fill, CT_PatternFill, CT_XF, CT_Worksheet, CT_Stylesheet).
# LibreOffice/openpyxl TOLERAN terhadap urutan salah — Excel TIDAK.
# ============================================================
import sys
import zipfile
import re
import xml.etree.ElementTree as ET

GAGAL = []

def gagal(pesan):
    GAGAL.append(pesan)
    print(f"  GAGAL: {pesan}")

def oke(pesan):
    print(f"  ok: {pesan}")

# urutan anakan yang diizinkan skema (indeks makin besar = makin belakang)
BORDER_ORDER = ["start", "end", "left", "right", "top", "bottom", "diagonal", "vertical", "horizontal"]
FILL_ORDER = ["patternFill", "gradientFill"]
PATTERNFILL_ORDER = ["fgColor", "bgColor"]
WORKSHEET_ORDER = [
    "sheetPr", "dimension", "sheetViews", "sheetFormatPr", "cols", "sheetData",
    "sheetCalcPr", "sheetProtection", "protectedRanges", "scenarios", "autoFilter",
    "sortState", "dataConsolidate", "customSheetViews", "mergeCells", "phoneticPr",
    "conditionalFormatting", "dataValidations", "hyperlinks", "printOptions",
    "pageMargins", "pageSetup", "headerFooter", "rowBreaks", "colBreaks",
    "customProperties", "cellWatches", "ignoredErrors", "smartTags", "drawing",
    "legacyDrawing", "legacyDrawingHF", "picture", "oleObjects", "controls",
    "webPublishItems", "tableParts", "extLst",
]
STYLESHEET_ORDER = ["numFmts", "fonts", "fills", "borders", "cellStyleXfs", "cellXfs", "cellStyles", "dxfs", "tableStyles", "colors", "extLst"]
# CT_RPr / CT_RPrElt bebas urutan (choice) — tidak divalidasi.

def cek_urutan(xml_bytes, nama, parent_map, label):
    """cek urutan anakan tiap parent target"""
    root = ET.fromstring(xml_bytes)
    ns = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
    # buat peta parent
    parent_of = {c: p for p in root.iter() for c in p}
    target = [el for el in root.iter() if el.tag.split("}")[-1] in parent_map]
    for el in target:
        nama_parent = el.tag.split("}")[-1]
        urutan = parent_map[nama_parent]
        posisi_terakhir = -1
        for anak in el:
            nama_anak = anak.tag.split("}")[-1]
            if nama_anak not in urutan:
                gagal(f"{nama}: <{nama_parent}> memuat anakan <{nama_anak}> yang TIDAK dikenal skema")
                continue
            pos = urutan.index(nama_anak)
            if pos < posisi_terakhir:
                gagal(f"{nama}: <{nama_parent}> urutan anakan salah — <{nama_anak}> muncul setelah elemen indeks {posisi_terakhir} (harus setelahnya); baris ~{label}")
            posisi_terakhir = max(posisi_terakhir, pos)

def main(path):
    print(f"== VALIDASI STIKT: {path}")
    z = zipfile.ZipFile(path)
    nama2 = {n: z.read(n) for n in z.namelist()}

    # 1) semua part XML well-formed
    for n, data in nama2.items():
        if n.endswith((".xml", ".rels")):
            try:
                ET.fromstring(data)
                oke(f"well-formed: {n}")
            except ET.ParseError as e:
                gagal(f"{n} TIDAK well-formed: {e}")

    # 2) urutan skema styles.xml (TITIK BUG LAMA)
    if "xl/styles.xml" in nama2:
        data = nama2["xl/styles.xml"]
        # baris tempat tiap border berada (untuk pesan error mirip Excel)
        teks = data.decode("utf-8")
        baris_border = {}
        for i, baris in enumerate(teks.split("\n"), start=1):
            for m in re.finditer(r"<border[ >].*?</border>", baris):
                baris_border[m.group(0)] = i
        cek_urutan(data, "styles.xml", {
            "border": BORDER_ORDER,
            "fill": FILL_ORDER,
            "patternFill": PATTERNFILL_ORDER,
        }, "styles.xml")
        # urutan seksi styleSheet
        root = ET.fromstring(data)
        anak_seksi = [c.tag.split("}")[-1] for c in root]
        posisi = -1
        for a in anak_seksi:
            if a not in STYLESHEET_ORDER:
                gagal(f"styles.xml: seksi <{a}> tak dikenal")
                continue
            p = STYLESHEET_ORDER.index(a)
            if p < posisi:
                gagal(f"styles.xml: seksi <{a}> salah urutan (setelah indeks {posisi})")
            posisi = max(posisi, p)
        oke("urutan seksi styleSheet: " + ", ".join(anak_seksi))
        # hitungan
        fonts = re.search(r'<fonts count="(\d+)">', teks)
        nfont = len(re.findall(r"<font[ >]", teks))
        fills = re.search(r'<fills count="(\d+)">', teks)
        nfill = len(re.findall(r"<fill[ >]", teks))
        borders = re.search(r'<borders count="(\d+)">', teks)
        nborder = len(re.findall(r"<border[ >]", teks))
        cellxfs = re.search(r'<cellXfs count="(\d+)">', teks)
        blok_xfs = re.search(r'<cellXfs count="\d+">(.*?)</cellXfs>', teks, re.S)
        nxf = len(re.findall(r"<xf ", blok_xfs.group(1))) if blok_xfs else 0
        for label, m, n in [("fonts", fonts, nfont), ("fills", fills, nfill), ("borders", borders, nborder), ("cellXfs", cellxfs, nxf)]:
            if m and int(m.group(1)) != n:
                gagal(f"styles.xml: {label} count={m.group(1)} tapi isinya {n}")
        oke(f"hitungan: fonts={nfont} fills={nfill} borders={nborder} xf={nxf}")

    # 3) urutan skema worksheet
    if "xl/worksheets/sheet1.xml" in nama2:
        cek_urutan(nama2["xl/worksheets/sheet1.xml"], "sheet1.xml", {
            "border": BORDER_ORDER,  # tidak ada di worksheet, aman
        }, "sheet1.xml")
        root = ET.fromstring(nama2["xl/worksheets/sheet1.xml"])
        anak = [c.tag.split("}")[-1] for c in root]
        posisi = -1
        for a in anak:
            if a in WORKSHEET_ORDER:
                p = WORKSHEET_ORDER.index(a)
                if p < posisi:
                    gagal(f"sheet1.xml: seksi <{a}> salah urutan")
                posisi = max(posisi, p)
        oke(f"urutan seksi worksheet: {anak}")

    # 4) Content_Types memuat semua part
    ct = nama2["[Content_Types].xml"].decode()
    for part in ["xl/workbook.xml", "xl/worksheets/sheet1.xml", "xl/styles.xml"]:
        if f'PartName="/{part}"' not in ct:
            gagal(f"Content_Types: override untuk /{part} hilang")
    oke("Content_Types lengkap")

    # 5) openpyxl (referensi kompatibilitas)
    import openpyxl
    wb = openpyxl.load_workbook(path)
    ws = wb.active
    oke(f"openpyxl load: {ws.max_row} baris × {ws.max_column} kolom, autofilter={ws.auto_filter.ref}")

if __name__ == "__main__":
    for p in sys.argv[1:]:
        main(p)
    print()
    if GAGAL:
        print(f"TIDAK LULUS: {len(GAGAL)} masalah")
        sys.exit(1)
    print("LULUS: semua pemeriksaan stikt lolos")
