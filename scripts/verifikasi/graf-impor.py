#!/usr/bin/env python3
"""Peta grafimpor dari pintu aplikasi (app/page.tsx + layout.tsx).
Menentukan berkas mana di src/ yang BENAR-BENAR terpakai vs kode mati.
Disimpan karena hasilnya dipakai untuk bersih-bersih error TypeScript."""

import os
import re
import sys
from pathlib import Path

ROOT = Path('/home/z/my-project')
SRC = ROOT / 'src'

IMPORT_RE = re.compile(
    r'(?:import\s[^;]*?from\s*|import\s*\(\s*|export\s[^;]*?from\s*)'
    r'["\']([^"\']+)["\']'
)

def resolve(spec: str, from_file: Path):
    """resolve '@/x' -> src/x dan relatif './x' — kembalikan path bila .ts/.tsx ada."""
    if spec.startswith('@/'):
        base = SRC / spec[2:]
    elif spec.startswith('.'):
        base = (from_file.parent / spec).resolve()
    else:
        return None  # paket eksternal
    for cand in (base, base.with_suffix('.ts'), base.with_suffix('.tsx'),
                 base / 'index.ts', base / 'index.tsx'):
        if cand.is_file():
            return cand.resolve()
    return None

def walk(start: Path):
    seen, queue = set(), [start]
    while queue:
        f = queue.pop()
        if f in seen:
            continue
        seen.add(f)
        try:
            text = f.read_text(encoding='utf-8', errors='ignore')
        except Exception:
            continue
        for spec in IMPORT_RE.findall(text):
            t = resolve(spec, f)
            if t and str(t).startswith(str(SRC)):
                queue.append(t)
    return seen

entry_files = [SRC / 'app' / 'page.tsx', SRC / 'app' / 'layout.tsx']
reachable = set()
for e in entry_files:
    if e.exists():
        reachable |= walk(e)

all_src = {p.resolve() for p in SRC.rglob('*') if p.suffix in ('.ts', '.tsx') and p.is_file()}
dead = sorted(all_src - reachable)

print(f'TERJANGKAU : {len(reachable)} berkas')
print(f'TOTAL src/ : {len(all_src)} berkas')
print(f'KODE MATI  : {len(dead)} berkas')
for d in dead:
    print('  MATI:', str(d.relative_to(ROOT)))
