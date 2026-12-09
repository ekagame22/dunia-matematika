#!/usr/bin/env python3
# ============================================================
# UKUR EFEKSIENSI v4.0.0 — bandingkan bundle SEBELUM (HEAD~1)
# vs SESUDAH (HEAD) dari hasil build masing-masing.
# ============================================================
import re, os, glob, urllib.request, json

def ukur(root):
    """Ukur hasil build di `root`: payload JS awal + chunk analisa + lokasi zod."""
    html_path = os.path.join(root, '.next', 'static')
    # HTML prerender ada di .next/server/app/index.html (Next 16) —
    # alternatif: start server? Tidak — pakai daftar chunk yang
    # direferensikan .next/static + app-build-manifest.
    # Cara paling stabil: baca *build manifest* untuk halaman "/".
    mani = os.path.join(root, '.next', 'app-build-manifest.json')
    if not os.path.exists(mani):
        return None
    m = json.load(open(mani))
    pages = m.get('pages', {})
    root_js = sorted(set(pages.get('/', {}).get('files', [])).union(
                     set(pages.get('/_not-found', {}).get('files', []))))
    initial = []
    for f in root_js:
        if not f.endswith('.js'):
            continue
        p = os.path.join(root, '.next', f.lstrip('/'))
        if os.path.exists(p):
            initial.append((f, os.path.getsize(p)))
    total_awal = sum(s for _, s in initial)

    chunks = glob.glob(os.path.join(root, '.next/static/chunks/*.js'))
    analisa = None
    zod_chunks = []
    ekspor_chunks = set()
    for p in chunks:
        s = open(p, encoding='utf-8', errors='ignore').read()
        if 'Periksa Kualitas Soal Ulanganmu' in s:
            analisa = (p, os.path.getsize(p), s)
        if 'Nama minimal 2 karakter' in s:
            zod_chunks.append(os.path.basename(p))
        if 'Kunci Jawaban & Info Soal' in s or 'DCTDecode' in s:
            ekspor_chunks.add(os.path.basename(p))
    return {
        'initial_files': len(initial),
        'initial_bytes': total_awal,
        'analisa_chunk': (os.path.basename(analisa[0]), analisa[1]) if analisa else None,
        'analisa_memuat_zod': (analisa and 'Nama minimal 2 karakter' in analisa[2]),
        'analisa_memuat_ekspor': (analisa and ('Kunci Jawaban & Info Soal' in analisa[2] or 'DCTDecode' in analisa[2])),
        'zod_chunks': zod_chunks,
        'ekspor_chunks': sorted(ekspor_chunks),
        'semua_chunk_bytes': sum(os.path.getsize(p) for p in chunks),
        'semua_chunk_n': len(chunks),
    }

before = ukur('/home/z/my-project/.tmp-prev')
after = ukur('/home/z/my-project')

print(json.dumps({'before': before, 'after': after}, indent=2, default=str))

def pct(a, b):
    if not a: return None
    return round((a - b) / a * 100, 1)

print('\n==== RINGKASAN PERUBAHAN ====')
ib, ia = before['initial_bytes'], after['initial_bytes']
print(f"JS AWAL (halaman '/'): {ib:,} B → {ia:,} B  ({pct(ib, ia)}% lebih kecil)")
ab, aa = before['analisa_chunk'][1], after['analisa_chunk'][1]
print(f"CHUNK ALAT ANALISA: {ab:,} B → {aa:,} B  ({pct(ab, aa)}% lebih kecil)")
print(f"zod di chunk analisa: sebelum={before['analisa_memuat_zod']} sesudah={after['analisa_memuat_zod']}")
print(f"generator ekspor di chunk analisa: sebelum={before['analisa_memuat_ekspor']} sesudah={after['analisa_memuat_ekspor']}")
print(f"chunk generator ekspor (lenyap, dimuat saat ekspor): {after['ekspor_chunks']}")
