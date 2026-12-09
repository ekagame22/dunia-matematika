#!/usr/bin/env python3
"""Sisipkan cacheBust() pada route mutasi guru agar cache publik langsung
hangus setelah guru menambah/mengubah/menghapus konten."""
import re
from pathlib import Path

BASE = Path('/home/z/my-project/src/app/api/guru')

# file -> daftar pola baris sukses (insert cacheBust() sebelum baris tsb)
TARGETS = {
    'materi/route.ts': [
        "    return Response.json({ ok: true, id: row.id });",
        "    return Response.json({ ok: true, id });",
        "    return Response.json({ ok: true });\n  } catch {\n    return Response.json({ ok: false, error: 'Gangguan server' }, { status: 500 });\n  }\n}\n\n// PATCH",
        "    return Response.json({ ok: true, swapped: true });",
    ],
    'topic-materi/route.ts': [
        "    return Response.json({ ok: true });\n  } catch {\n    return Response.json({ ok: false, error: 'Gangguan server' }, { status: 500 });\n  }\n}\n\nexport async function DELETE",
        "    return Response.json({ ok: true });\n  } catch {\n    return Response.json({ ok: false, error: 'Gangguan server' }, { status: 500 });\n  }\n}\n",
    ],
    'quiz/route.ts': [
        "    return Response.json({ ok: true, id: row.id });",
        "    return Response.json({ ok: true, id });",
        "    return Response.json({ ok: true });\n  } catch {\n    return Response.json({ ok: false, error: 'Gangguan server' }, { status: 500 });\n  }\n}\n",
    ],
    'latihan/route.ts': [
        "    return Response.json({ ok: true, published });",
        "    return Response.json({ ok: true, id: row.id });",
        "    return Response.json({ ok: true, id });",
        "    return Response.json({ ok: true });\n  } catch {\n    return Response.json({ ok: false, error: 'Gangguan server' }, { status: 500 });\n  }\n}\n",
    ],
}


def add_import(src: str) -> str:
    if 'cacheBust' in src:
        return src
    return src.replace(
        "import { db } from '@/lib/db';",
        "import { db } from '@/lib/db';\nimport { cacheBust } from '@/lib/server/cache';",
        1,
    )


def insert_bust(src: str, marker: str) -> str:
    idx = src.find(marker)
    if idx < 0:
        raise SystemExit(f'MARKER TIDAK DITEMUKAN: {marker[:60]!r}')
    line_start = src.rfind('\n', 0, idx) + 1
    indent = re.match(r'\s*', src[line_start:]).group(0)
    insertion = f'{indent}cacheBust();\n'
    return src[:line_start] + insertion + src[line_start:]


for rel, markers in TARGETS.items():
    p = BASE / rel
    src = p.read_text()
    src = add_import(src)
    for m in markers:
        if m not in src:
            raise SystemExit(f'{rel}: marker hilang {m[:60]!r}')
        src = insert_bust(src, m)
    p.write_text(src)
    print(f'OK {rel}')
