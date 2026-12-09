#!/bin/bash
# Menyelesaikan sisa soal Level 1 (semua numerik positif) secara otomatis,
# lalu memverifikasi layar Hasil.
# Parsing soal dilakukan pada elemen persamaan terakhir di kartu soal
# agar tidak tercampur teks badge ("Soal 4/10" dsb.).

max_iter=40
iter=0
result_seen=0

while [ $iter -lt $max_iter ]; do
  iter=$((iter+1))

  # 1. Klik "Lihat Hasil" / "Lanjut" bila ada
  for name in "Lihat Hasil" "Lanjut"; do
    r=$(agent-browser find role button click --name "$name" 2>/dev/null | tail -1)
    if echo "$r" | grep -q "Done"; then
      agent-browser wait 900
      continue 2
    fi
  done

  # 2. Sudah di layar hasil?
  is_result=$(agent-browser eval "document.body.textContent.includes('SKOR AKHIR')" 2>/dev/null)
  if echo "$is_result" | grep -q "true"; then
    result_seen=1
    break
  fi

  # 3. Jawab soal: baca elemen persamaan (child terakhir kartu), hitung jumlahnya
  out=$(agent-browser eval "
    (() => {
      const card = document.querySelector('main .rounded-2xl.border');
      if (!card) return 'no-card';
      const eq = card.children[card.children.length - 1].textContent;
      if (!eq.includes('=')) return 'no-eq:' + eq.slice(0, 30);
      const body = eq.replace('=', '').replace('?', '');
      const parts = body.split('+').map(s => Number(s.replace(/[()]/g, '')));
      if (parts.some(isNaN)) return 'parse-fail:' + body;
      const sum = parts.reduce((a, b) => a + b, 0);
      const want = sum > 0 ? '+' + sum : String(sum);
      const btn = Array.from(document.querySelectorAll('[role=group] button'))
        .find(b => (b.getAttribute('aria-label') || '').endsWith(': ' + want));
      if (btn) { btn.click(); return 'ok:' + body + '=' + want; ; }
      return 'not-found:' + body + ' -> ' + want;
    })()
  " 2>/dev/null)

  echo "[$iter] $out"

  # tunggu animasi + auto-advance (jawaban benar mode latihan)
  agent-browser wait 7000
done

echo "---- result_seen=$result_seen iter=$iter ----"
agent-browser eval "
  (() => {
    const t = document.body.textContent;
    return JSON.stringify({
      skorAkhir: t.includes('SKOR AKHIR') ? 'ada' : 'TIDAK',
      predikat: (t.match(/(SEMPURNA!|Luar Biasa!|Bagus!|Ayo Coba Lagi!)/) || [null])[0],
      lulusLevel2: t.includes('Level 2 terbuka') ? 'TERBUKA' : 'tidak',
      mainLagi: t.includes('Main Lagi') ? 'ada' : 'TIDAK',
      levelBerikutnya: t.includes('Level Berikutnya') ? 'ada' : 'TIDAK',
      prestasiBaru: (t.match(/Prestasi baru terbuka([\s\S]{0,80})/) || [null, null])[1] || 'tidak',
    });
  })()
"
