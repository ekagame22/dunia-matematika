#!/usr/bin/env python3
"""Validator mendalam untuk xlsx buatan sendiri — memeriksa semua
kendala yang Excel desktop periksa secara ketat."""
import sys, re, zipfile
from xml.etree import ElementTree as ET

path = sys.argv[1] if len(sys.argv) > 1 else '/home/z/my-project/scripts/hasil/uji-rekap.xlsx'
z = zipfile.ZipFile(path)
NS = {'m': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}

issues = []

def err(msg):
    issues.append(msg)

# ---------- styles.xml ----------
styles = z.read('xl/styles.xml').decode('utf-8')
root = ET.fromstring(styles)
fonts = root.find('m:fonts', NS)
fills = root.find('m:fills', NS)
borders = root.find('m:borders', NS)
csx = root.find('m:cellStyleXfs', NS)
cxfs = root.find('m:cellXfs', NS)
n_fonts = int(fonts.get('count')); n_fills = int(fills.get('count'))
n_borders = int(borders.get('count')); n_csx = int(csx.get('count')); n_cxfs = int(cxfs.get('count'))
if len(list(fonts)) != n_fonts: err(f'fonts count={n_fonts} tapi elemen {len(list(fonts))}')
if len(list(fills)) != n_fills: err(f'fills count={n_fills} tapi elemen {len(list(fills))}')
if len(list(borders)) != n_borders: err(f'borders count={n_borders} tapi elemen {len(list(borders))}')
if len(list(csx)) != n_csx: err(f'cellStyleXfs count mismatch')
if len(list(cxfs)) != n_cxfs: err(f'cellXfs count={n_cxfs} tapi elemen {len(list(cxfs))}')
print(f'styles: fonts={n_fonts} fills={n_fills} borders={n_borders} cellXfs={n_cxfs}')
for i, xf in enumerate(cxfs):
    fid, flid, bid = int(xf.get('fontId')), int(xf.get('fillId')), int(xf.get('borderId'))
    if fid >= n_fonts: err(f'xf {i}: fontId {fid} >= {n_fonts}')
    if flid >= n_fills: err(f'xf {i}: fillId {flid} >= {n_fills}')
    if bid >= n_borders: err(f'xf {i}: borderId {bid} >= {n_borders}')

# fill 0 = none, fill 1 = gray125 (harus, warisan)
fill_list = list(fills)
pt0 = fill_list[0].find('m:patternFill', NS)
pt1 = fill_list[1].find('m:patternFill', NS)
if pt0 is None or pt0.get('patternType') != 'none': err('fill 0 bukan none')
if pt1 is None or pt1.get('patternType') != 'gray125': err('fill 1 bukan gray125')

# ---------- sheet1 ----------
sheet = z.read('xl/worksheets/sheet1.xml').decode('utf-8')
sroot = ET.fromstring(sheet)
data = sroot.find('m:sheetData', NS)
rows = list(data)
prev_r = 0
cell_refs = set()
for row in rows:
    rn = int(row.get('r'))
    if rn <= prev_r: err(f'row r={rn} tidak naik (prev {prev_r})')
    prev_r = rn
    for c in row.findall('m:c', NS):
        ref = c.get('r')
        if ref in cell_refs: err(f'duplikat ref {ref}')
        cell_refs.add(ref)
        s = int(c.get('s', '0'))
        if s >= n_cxfs: err(f'{ref}: style s={s} >= cellXfs {n_cxfs}')
        # cek tipe isi
        t = c.get('t')
        if t == 'inlineStr':
            is_el = c.find('m:is', NS)
            if is_el is None or is_el.find('m:t', NS) is None:
                err(f'{ref}: inlineStr tanpa <is><t>')
        elif c.find('m:v', NS) is not None:
            v = c.find('m:v', NS).text
            if v and not re.fullmatch(r'-?\d+(\.\d+)?([eE][+-]?\d+)?', v):
                err(f'{ref}: <v> bukan angka: {v!r}')

# ---------- merges ----------
mc = sroot.find('m:mergeCells', NS)
if mc is not None:
    n = int(mc.get('count'))
    els = list(mc)
    if len(els) != n: err(f'mergeCells count={n} tapi elemen {len(els)}')
    seen = []
    for m in els:
        ref = m.get('ref')
        m2 = re.fullmatch(r'([A-Z]+)(\d+):([A-Z]+)(\d+)', ref)
        if not m2: err(f'merge ref aneh: {ref}'); continue
        c1, r1, c2, r2 = m2.group(1), int(m2.group(2)), m2.group(3), int(m2.group(4))
        if c1 != c2 and r1 != r2: err(f'merge 2D (rect): {ref}')
        if r2 < r1: err(f'merge terbalik: {ref}')
        for (pc1, pr1, pc2, pr2) in seen:
            # overlap baris & kolom?
            lo_c = max(c1, pc1); hi_c = min(c2, pc2)
            lo_r = max(r1, pr1); hi_r = min(r2, pr2)
            same_col = min(c1, c2) <= max(pc1, pc2) and min(pc1, pc2) <= max(c1, c2)
            if lo_r <= hi_r and same_col:
                err(f'merge BERTABRAKAN: {ref} vs sebelumnya')
        seen.append((c1, r1, c2, r2))
        # sel merge yang ADA harus punya ref yang sah (sel kosong dalam merge legal)

# ---------- autoFilter vs merges ----------
af = sroot.find('m:autoFilter', NS)
if af is not None:
    m2 = re.fullmatch(r'([A-Z]+)(\d+):([A-Z]+)(\d+)', af.get('ref'))
    a_c1, a_r1, a_c2, a_r2 = m2.group(1), int(m2.group(2)), m2.group(3), int(m2.group(4))
    print(f'autoFilter: {af.get("ref")}')
    if mc is not None:
        for m in list(mc):
            r2_ = re.fullmatch(r'([A-Z]+)(\d+):([A-Z]+)(\d+)', m.get('ref'))
            mc1, mr1, mcc2, mr2 = r2_.group(1), int(r2_.group(2)), r2_.group(3), int(r2_.group(4))
            lo_r = max(a_r1, mr1); hi_r = min(a_r2, mr2)
            same_col = min(a_c1, a_c2) <= max(mc1, mcc2) and min(mc1, mcc2) <= max(a_c1, a_c2)
            if lo_r <= hi_r and same_col:
                err(f'autoFilter {af.get("ref")} OVERLAP merge {m.get("ref")}')
    # header autofilter harus baris dengan isi
    hdr_ok = any(int(row.get('r')) == a_r1 for row in rows)
    if not hdr_ok: err(f'baris header autofilter {a_r1} tidak ada')

# ---------- urutan elemen worksheet (skema CT_Worksheet) ----------
ORDER = ['sheetPr','dimension','sheetViews','sheetFormatPr','cols','sheetData',
         'sheetCalcPr','sheetProtection','protectedRanges','scenarios','autoFilter',
         'sortState','dataConsolidate','customSheetViews','mergeCells','phoneticPr',
         'conditionalFormatting','dataValidations','hyperlinks','printOptions',
         'pageMargins','pageSetup','headerFooter','rowBreaks','colBreaks',
         'customProperties','cellWatches','ignoredErrors','smartTags','drawing',
         'legacyDrawing','legacyDrawingHF','picture','oleObjects','controls',
         'webPublishItems','tableParts','extLst']
seq = [re.sub(r'\{.*\}', '', ch.tag) for ch in sroot]
filtered = [s for s in seq if s in ORDER]
ranks = [ORDER.index(s) for s in filtered]
if ranks != sorted(ranks):
    err(f'urutan elemen worksheet salah: {seq}')

# ---------- workbook ----------
wb = z.read('xl/workbook.xml').decode('utf-8')
wbroot = ET.fromstring(wb)
sheets = wbroot.find('m:sheets', NS)
n_sheets = len(list(sheets))
print(f'sheets: {n_sheets}')
for dn in wbroot.findall('m:definedNames/m:definedName', NS):
    local = dn.get('localSheetId')
    if local is not None and int(local) >= n_sheets:
        err(f'definedName localSheetId {local} >= jumlah sheet')
    val = dn.text
    print(f'definedName: {dn.get("name")} localSheetId={local} val={val}')
    # cek ref sheet terkutip cocok dengan nama sheet nyata
    m3 = re.match(r"'?([^'!]+)'?!", val)
    if m3:
        nm = m3.group(1).replace("''", "'")
        actual = [s.get('name') for s in sheets]
        if nm not in actual: err(f'definedName sheet {nm} tidak ada di {actual}')

# ---------- content types vs parts ----------
ct = z.read('[Content_Types].xml').decode('utf-8')
ctroot = ET.fromstring(ct)
overrides = [o.get('PartName') for o in ctroot]
for part in z.namelist():
    if part.endswith('.xml') and part != '[Content_Types].xml':
        if f'/{part}' not in overrides:
            # mungkin tertutup Default xml
            has_default_xml = any(d.get('Extension') == 'xml' for d in ctroot)
            if not has_default_xml:
                err(f'part {part} tak punya Override/Default di Content_Types')
print('Content_Types overrides:', overrides)

# ---------- rels ----------
rels = z.read('xl/_rels/workbook.xml.rels').decode('utf-8')
rroot = ET.fromstring(rels)
targets = [r.get('Target') for r in rroot]
print('workbook rels targets:', targets)
for t in targets:
    p = 'xl/' + t
    if p not in z.namelist(): err(f'rels target hilang: {p}')

print()
if issues:
    print(f'❌ {len(issues)} MASALAH:')
    for i in issues: print('  -', i)
    sys.exit(1)
else:
    print('✅ semua pemeriksaan ketat LULUS')
