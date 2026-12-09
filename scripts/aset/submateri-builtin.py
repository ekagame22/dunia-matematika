#!/usr/bin/env python3
# Pasang SUB-MATERI di 4 materi bawaan:
# 1. tambah SubMateriNav ke import './materi-ui'
# 2. tiap <section> teratas diberi id="sub-N" + scroll-mt-24
# 3. label sr-only "Bagian N:" → "Sub-materi N:"
# 4. const SUB_MATERI (daftar judul) + render <SubMateriNav> di atas
import re
import pathlib

BASE = pathlib.Path('/home/z/my-project/src/screens/materi')

FILES = {
    'BulatMateri.tsx': ('bulat', 'emerald', [
        'Apa itu Bilangan Bulat?',
        'Garis Bilangan: Arah Naik & Turun',
        'Tiga Aturan Penjumlahan',
        'Contoh Bertahap',
        'Hati-Hati, Kesalahan Umum!',
        'Cek Pemahaman',
    ]),
    'PangkatMateri.tsx': ('pangkat', 'amber', [
        'Apa itu Bilangan Berpangkat?',
        'Cara Membaca & Menghitung',
        'Aturan Perkalian & Pembagian Sebasis',
        'Pangkat Nol',
        'Pangkat Negatif',
        'Pangkat Bertingkat',
        'Soal Cerita: Berlipat Ganda',
        'Hati-Hati, Kesalahan Umum!',
        'Cek Pemahaman',
    ]),
    'AkarMateri.tsx': ('akar', 'teal', [
        'Apa itu Bentuk Akar (Akar Kuadrat)?',
        'Akar Kubik',
        'Menyederhanakan Bentuk Akar',
        'Operasi Bentuk Akar',
        'Merasionalkan Penyebut & Penerapan',
        'Hati-Hati, Kesalahan Umum!',
        'Cek Pemahaman',
    ]),
    'SpldvMateri.tsx': ('spldv', 'rose', [
        'Apa itu SPLDV?',
        'Memeriksa Penyelesaian (Uji Balik)',
        'Metode Eliminasi',
        'Metode Substitusi',
        'Soal Cerita',
        'Hati-Hati, Kesalahan Umum!',
        'Cek Pemahaman',
    ]),
}

for fname, (topic, accent, titles) in FILES.items():
    p = BASE / fname
    s = p.read_text()
    orig = s

    # 1) import SubMateriNav (alfabetis: setelah SectionIntro)
    assert '  SectionIntro,\n} from \'./materi-ui\';' in s, f'{fname}: pola import tidak ditemukan'
    s = s.replace(
        "  SectionIntro,\n} from './materi-ui';",
        "  SectionIntro,\n  SubMateriNav,\n} from './materi-ui';",
        1,
    )

    # 2) id + scroll-mt pada tiap section teratas
    pat = re.compile(r'<section className=\{CARD_CLS\} aria-labelledby="materi-%s-(\d+)">' % topic)

    def sec_repl(m):
        n = m.group(1)
        return (
            '<section id="sub-%s" className={`${CARD_CLS} scroll-mt-24`} '
            'aria-labelledby="materi-%s-%s">' % (n, topic, n)
        )

    s, n_sec = pat.subn(sec_repl, s)
    assert n_sec == len(titles), f'{fname}: {n_sec} section ≠ {len(titles)} judul'

    # 3) label sr-only "Bagian N:" → "Sub-materi N:"
    s, n_sr = re.subn(r'(className="sr-only">\s*)Bagian (\d+):', r'\g<1>Sub-materi \2:', s)
    assert n_sr == len(titles), f'{fname}: {n_sr} label sr-only ≠ {len(titles)}'

    # 4) const SUB_MATERI + render SubMateriNav setelah "return ( <>"
    entries = '\n'.join(
        "  { no: %d, title: %r }," % (i + 1, t) for i, t in enumerate(titles)
    ).replace("'", "'")
    nav_const = (
        '/** Daftar sub-materi — dipakai navigasi lompat di bagian atas halaman */\n'
        'const SUB_MATERI: { no: number; title: string }[] = [\n%s\n];\n\n' % entries
    )
    assert 'export default function' in s
    s = s.replace('export default function', nav_const + 'export default function', 1)

    ret_pat = '  return (\n    <>\n'
    assert ret_pat in s, f'{fname}: pola return tidak ditemukan'
    s = s.replace(
        ret_pat,
        '  return (\n    <>\n      <SubMateriNav items={SUB_MATERI} accent="%s" />\n' % accent,
        1,
    )

    p.write_text(s)
    print(f'OK {fname}: {n_sec} section diberi id, nav {len(titles)} item, aksen {accent}')
    assert s != orig
