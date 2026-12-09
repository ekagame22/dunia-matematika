#!/bin/bash
# Tangkap tangkapan layar verifikasi desain v4.3.0
S=/home/z/.agent-browser/tmp/screenshots
export AGENT_BROWSER_SESSION="smoke-v430"
OUT=/home/z/my-project/.shots-v430
mkdir -p "$OUT"
ambil() { # $1=nama berkas
  rm -f $S/screenshot-*.png
  agent-browser screenshot >/dev/null 2>&1
  cp $S/screenshot-*.png "$OUT/$1.png" 2>/dev/null
  echo "ok: $1 ($(du -h $OUT/$1.png | cut -f1))"
}
buka() { # $1=hash-url $2=tunggu
  agent-browser open "http://localhost:3000/#$1" >/dev/null 2>&1
  agent-browser wait --load networkidle >/dev/null 2>&1
  sleep "${2:-1.2}"
}

agent-browser resize 1440 900 >/dev/null 2>&1

# 1) beranda layar lebar — dua kolom hero + kartu
buka "/" 2.5
ambil 01-beranda-xl

# 2) login desktop — dua panel (kiri branding biru, kanan form)
buka "/guru" 1.8
ambil 02-login-split

# 3) login mode gelap
agent-browser eval "document.documentElement.classList.add('dark')" >/dev/null 2>&1
sleep 0.5
ambil 03-login-split-dark
agent-browser eval "document.documentElement.classList.remove('dark')" >/dev/null 2>&1

# 4) panduan melebar
buka "/panduan" 2
ambil 04-panduan-xl

# 5) analisa publik melebar
buka "/analisa" 1.8
ambil 05-analisa-xl

# 6) mobile 390 — beranda satu kolom
agent-browser resize 390 844 >/dev/null 2>&1
buka "/" 2.5
ambil 06-beranda-mobile

# 7) mobile 390 — login satu kolom (brand ringkas atas)
buka "/guru" 1.5
ambil 07-login-mobile

echo "SELESAI — $OUT"
