#!/bin/bash
# Mainkan 10 soal lift Level 1: baca soal, hitung, klik jawaban benar
cd /home/z/my-project
for i in $(seq 1 10); do
  TXT=$(agent-browser eval "document.body.innerText" 2>/dev/null)
  # ekstrak persamaan setelah "Soal X/10"
  EQ=$(echo "$TXT" | python3 -c "
import sys, re
s = sys.stdin.read()
m = re.search(r'Soal \d+/10\n(.*?)\n1\n', s, re.S)
eq = m.group(1) if m else ''
nums = [n for n in re.split(r'\\\\n|\s+', eq) if re.fullmatch(r'-?\+?\d+', n)]
nums = [int(n) for n in nums]
print(sum(nums) if nums else 0)
")
  # cari tombol jawaban dengan teks hasil (+N atau N)
  WANT=$(python3 -c "
v = $EQ
print(f'+{v}' if v > 0 else str(v))
")
  REF=$(agent-browser snapshot -i -c 2>/dev/null | python3 -c "
import sys, re
want = '$WANT'
for line in sys.stdin:
    m = re.search(r'button \"Jawaban (\d+): (\S+)\" \[ref=(\S+)\]', line)
    if m and m.group(2) == want:
        print(m.group(3)); break
")
  if [ -z "$REF" ]; then echo "Q$i: tidak ketemu tombol utk $WANT"; agent-browser snapshot -i -c | rg "Jawaban"; break; fi
  agent-browser click "$REF" > /dev/null 2>&1
  # tunggu pembahasan lalu lanjut otomatis (mode latihan tombol Lanjut)
  sleep 1.6
  # klik tombol Lanjut bila ada
  agent-browser find role button click --name "Lanjut" > /dev/null 2>&1 || true
  sleep 0.9
done
echo "SELESAI 10 soal"
