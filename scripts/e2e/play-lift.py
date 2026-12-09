#!/usr/bin/env python3
"""Mainkan 1 level lift lewat agent-browser CLI (state machine):
- baca soal → hitung → klik jawaban benar
- bila ada tombol Lanjut → klik
- selesai saat layar hasil terdeteksi (SKOR AKHIR / Level selesai)
"""
import re
import subprocess
import sys
import time


def ab(*args, timeout=45):
    return subprocess.run(
        ['agent-browser', *args],
        capture_output=True, text=True, timeout=timeout,
    ).stdout.strip()


def eval_js(js):
    out = ab('eval', js)
    if out.startswith('"') and out.endswith('"'):
        return out[1:-1]
    return out


def snapshot():
    return ab('snapshot', '-i', '-c')


def click_ref(ref):
    return ab('click', ref)


def click_by_name(name):
    try:
        r = subprocess.run(
            ['agent-browser', 'find', 'role', 'button', 'click', '--name', name],
            capture_output=True, text=True, timeout=30,
        )
        return r.returncode == 0
    except subprocess.TimeoutExpired:
        return False


def main():
    answered = 0
    for it in range(160):
        txt = eval_js("document.body.innerText")
        # layar hasil?
        if re.search(r'SKOR AKHIR|LEVEL SELESAI|LATIHAN SELESAI|BELUM LULUS|LULUS', txt):
            print(f'HASIL tercapai setelah {answered} soal dijawab')
            return 0
        # tombol Lanjut tampil → klik dulu
        if '\\nLanjut\\n' in txt or '\nLanjut\n' in txt or re.search(r'\\nLanjut\\n', txt):
            if click_by_name('Lanjut'):
                time.sleep(1.1)
                continue
        # soal aktif → jawab
        m = re.search(r'Soal \d+/10\\n((?:[-+]?\d+\\n)+)=\\n\?', txt)
        if not m:
            m2 = re.search(r'Soal \d+/10\\n(.*?)=\\n\?', txt)
            nums = [int(x) for x in re.findall(r'[-+]?\d+', m2.group(1))] if m2 else []
        else:
            nums = [int(x) for x in re.findall(r'[-+]?\d+', m.group(1))]
        if nums:
            hasil = sum(nums)
            want = f'+{hasil}' if hasil > 0 else str(hasil)
            snap = snapshot()
            ref = None
            for line in snap.splitlines():
                mm = re.search(r'button "Jawaban \d+: (\S+)" \[ref=(\S+)\]', line)
                if mm and mm.group(1) == want:
                    ref = mm.group(2)
                    break
            if ref:
                click_ref(ref)
                answered += 1
                time.sleep(1.4)
                continue
        time.sleep(0.9)
    print(f'Batas iterasi tercapai ({answered} soal dijawab)')
    return 1


if __name__ == '__main__':
    sys.exit(main())
