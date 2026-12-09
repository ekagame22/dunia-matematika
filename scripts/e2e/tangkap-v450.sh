#!/bin/bash
# Tangkap tangkapan layar verifikasi v4.5.0 — panel guru 2 kolom (laptop)
# & layar pengerjaan siswa HP-first (390px). Mode pratinjau guru dipakai
# untuk melihat layar pengerjaan TANPA mengirim hasil apa pun.
S=/home/z/.agent-browser/tmp/screenshots
export AGENT_BROWSER_SESSION="smoke-v450"
OUT=/home/z/my-project/.shots-v450
mkdir -p "$OUT"
BASE=http://localhost:3000
ambil() {
  rm -f $S/screenshot-*.png
  agent-browser screenshot >/dev/null 2>&1
  cp $S/screenshot-*.png "$OUT/$1.png" 2>/dev/null
  echo "ok: $1 ($(du -h $OUT/$1.png | cut -f1))"
}
buka() {
  agent-browser open "$BASE/#$1" >/dev/null 2>&1
  agent-browser wait --load networkidle >/dev/null 2>&1
  sleep "${2:-1.5}"
}
kbd() { agent-browser eval "$1" >/dev/null 2>&1; }
val() { agent-browser eval "$1" 2>/dev/null | tail -1; }

# ---------- LOGIN GURU (sekali; sesi tersimpan) ----------
agent-browser set viewport 1366 768 >/dev/null 2>&1
buka "/guru" 2
agent-browser find first "input" fill "guru" >/dev/null 2>&1
agent-browser find first "input[type=password]" fill "dian070399" >/dev/null 2>&1
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.trim()==='Login'); b?.click(); return 1})()"
sleep 3
echo "login: $(val "document.body.innerText.includes('Dashboard') ? 'OK' : 'GAGAL'")"

# ---------- 1) Dashboard 1366 — 4 kartu stat + 2 grafik berdampingan ----------
ambil 01-dashboard-1366

# ---------- 2) Daftar latihan 1366 — grid kartu 2 kolom ----------
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.trim()==='Latihan'); b?.click(); return 1})()"
sleep 2.5
ambil 02-latihan-daftar-1366

# ---------- 3) Form latihan (Ubah) 1366 — info dasar | pengaturan ----------
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>/Ubah latihan/.test(x.getAttribute('aria-label')||'')); b?.click(); return 1})()"
sleep 2.5
ambil 03-latihan-form-1366

# ---------- 4) Form latihan 1920 — editor soal 2 kolom (2xl) ----------
agent-browser set viewport 1920 1080 >/dev/null 2>&1
sleep 1.2
kbd "window.scrollBy(0, 900)" >/dev/null 2>&1
sleep 1
ambil 04-latihan-soal-2kolom-1920

# ---------- 5) Daftar materi 1366 — grid kartu ----------
agent-browser set viewport 1366 768 >/dev/null 2>&1
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.trim()==='Materi'); b?.click(); return 1})()"
sleep 2.5
ambil 05-materi-daftar-1366

# ---------- 6) Statistik 1366 — distribusi | grafik berdampingan ----------
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.trim()==='Statistik'); b?.click(); return 1})()"
sleep 3
ambil 06-statistik-1366

# ---------- 7) PONSEL 390 — layar pengerjaan (pratinjau guru):
#              daftar nomor scroll 1 baris + bilah aksi sticky bawah ----------
agent-browser set viewport 390 844 >/dev/null 2>&1
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.trim()==='Latihan'); b?.click(); return 1})()"
sleep 2.5
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>/Pratinjau soal/.test(x.getAttribute('aria-label')||'')); b?.click(); return 1})()"
sleep 3
ambil 07-quiz-mobile-atas
kbd "window.scrollBy(0, 700)" >/dev/null 2>&1
sleep 0.8
ambil 08-quiz-mobile-gulir

echo "SELESAI — $OUT"
