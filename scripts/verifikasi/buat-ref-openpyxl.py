#!/usr/bin/env python3
"""Buat file referensi openpyxl dengan fitur yang sama (autofilter, merge,
freeze pane, print titles, tabColor, fitToWidth) lalu dump XML-nya untuk
perbandingan dengan file buatan-tangan."""
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.properties import WorksheetProperties, PageSetupProperties
from openpyxl.utils import get_column_letter

wb = openpyxl.Workbook()
ws = wb.active
ws.title = 'Rekap Kelas 7B'

# judul + merge
ws['A1'] = 'REKAP NILAI LATIHAN/ULANGAN'
ws.merge_cells('A1:F1')
ws['A2'] = 'Latihan: Lathan Operasi Bilangan Bulat'
ws.merge_cells('A2:F2')

# meta
ws['A5'] = 'Nama Kegiatan'; ws['B5'] = 'Lathan Operasi Bilangan Bulat'

# header row 11
headers = ['No', 'Nama Siswa', 'Kelas', 'Percobaan', 'Tertinggi', 'Status']
for i, h in enumerate(headers, 1):
    c = ws.cell(row=11, column=i, value=h)
    c.font = Font(bold=True, color='FFFFFFFF', size=10.5)
    c.fill = PatternFill('solid', fgColor='FF0D47A1')

# data
for r in range(30):
    for col, val in enumerate([r+1, f'Siswa {r+1}', '7B', 1, 90, 'Tuntas'], 1):
        ws.cell(row=12+r, column=col, value=val)

ws.auto_filter.ref = 'A11:F41'
ws.freeze_panes = 'A12'
ws.print_title_rows = '11:11'
ws.sheet_properties.tabColor = '1565C0'
ws.sheet_properties.pageSetUpPr = PageSetupProperties(fitToPage=True)
ws.page_setup.paperSize = 9
ws.page_setup.fitToWidth = 1
ws.page_setup.fitToHeight = 0
ws.merge_cells('A43:F43')
ws['A43'] = 'catatan'

for i, w in enumerate([7, 21, 10, 14, 14, 15], 1):
    ws.column_dimensions[get_column_letter(i)].width = w

wb.save('/home/z/my-project/scripts/hasil/ref-openpyxl.xlsx')
print('OK ref-openpyxl.xlsx')

# dump XML perbandingan
import zipfile
z = zipfile.ZipFile('/home/z/my-project/scripts/hasil/ref-openpyxl.xlsx')
print('parts:', z.namelist())
print('--- workbook.xml ---')
print(z.read('xl/workbook.xml').decode()[:1500])
print('--- sheet1.xml (awal) ---')
s = z.read('xl/worksheets/sheet1.xml').decode()
print(s[:1800])
print('--- sheet1.xml (akhir) ---')
print(s[-700:])
print('--- [Content_Types].xml ---')
print(z.read('[Content_Types].xml').decode()[:1200])
