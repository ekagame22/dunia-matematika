#!/usr/bin/env python3
"""Mainkan paket kuis guru (5 soal) — klik jawaban benar + Lanjut."""
import re
import subprocess
import sys
import time


def ab(*args, timeout=45):
    return subprocess.run(['agent-browser', *args], capture_output=True, text=True, timeout=timeout).stdout.strip()


def eval_js(js):
    out = ab('eval', js)
    return out[1:-1] if out.startswith('"') and out.endswith('"') else out


def snapshot():
    return ab('snapshot', '-i', '-c')


def click_by_name(name):
    try:
        r = subprocess.run(['agent-browser', 'find', 'role', 'button', 'click', '--name', name],
                           capture_output=True, text=True, timeout=30)
        return r.returncode == 0
    except subprocess.TimeoutExpired:
        return False


def main():
    answered = 0
    for it in range(120):
        txt = eval_js('document.body.innerText')
        if re.search(r'SKOR AKHIR|SEMPURNA|BELUM LULUS|LULUS', txt):
            print(f'HASIL setelah {answered} soal')
            return 0
        if re.search(r'\\nLanjut\\n', txt):
            click_by_name('Lanjut')
            time.sleep(1.0)
            continue
        # soal kuis: "a op b = ?"
        m = re.search(r'(\d+)\s*\\?\\?\\?\\??', txt)  # placeholder
        m = re.search(r'(?:SOAL \d+/5\\n)?(?:.*?)(\d+)\s*([+\-x×:])\s*(\d+)\s*=\s*\?', txt)
        if not m:
            m = re.search(r'(\d+)\s*\+\s*(\d+)\s*=\s*\?', txt)
            if m:
                nums, op = (int(m.group(1)), int(m.group(2))), '+'
            else:
                nums, op = None, None
        else:
            a, op, b = int(m.group(1)), m.group(2), int(m.group(3))
            if op == '+':
                r = a + b
            elif op == '-':
                r = a - b
            elif op in ('x', '×'):
                r = a * b
            else:
                r = a // b
            nums = None
            want = str(r)
            snap = snapshot()
            ref = None
            for line in snap.splitlines():
                mm = re.search(r'button "Jawaban (\d+): (\S+)" \[?ref=(\S+)\]?', line)
                if mm and mm.group(2) == want:
                    ref = mm.group(3).rstrip(']')
                    break
            if ref:
                ab('click', ref)
                answered += 1
                time.sleep(1.3)
                continue
        time.sleep(0.8)
    print(f'batas iterasi ({answered})')
    return 1


if __name__ == '__main__':
    sys.exit(main())
