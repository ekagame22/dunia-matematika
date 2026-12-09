#!/bin/bash
# Tangkap tangkapan layar verifikasi lebar penuh v4.4.0
S=/home/z/.agent-browser/tmp/screenshots
export AGENT_BROWSER_SESSION="smoke-v440"
OUT=/home/z/my-project/.shots-v440
mkdir -p "$OUT"
ambil() {
  rm -f $S/screenshot-*.png
  agent-browser screenshot >/dev/null 2>&1
  cp $S/screenshot-*.png "$OUT/$1.png" 2>/dev/null
  echo "ok: $1 ($(du -h $OUT/$1.png | cut -f1))"
}
buka() {
  agent-browser open "http://localhost:3000/#$1" >/dev/null 2>&1
  agent-browser wait --load networkidle >/dev/null 2>&1
  sleep "${2:-1.5}"
}

agent-browser set viewport 1920 1080 >/dev/null 2>&1

# 1) beranda 1920 — dua kolom + kartu alat guru melebar
buka "/" 2.5
ambil 01-beranda-1920

# 2) panduan 1920 — stasiun 2 kolom
buka "/panduan" 2.2
ambil 02-panduan-1920

# 3) analisa 1920 — konten melebar
buka "/analisa" 1.8
ambil 03-analisa-1920

# 4) hub kelas 7 1920 — grid materi 4 kolom
buka "/kelas/7" 2.5
ambil 04-kelas7-1920

# 5) mobile 390 — beranda tetap satu kolom rapi
agent-browser set viewport 390 844 >/dev/null 2>&1
buka "/" 2.2
ambil 05-beranda-mobile

# 6) mobile 390 — panduan tetap satu kolom
buka "/panduan" 1.8
ambil 06-panduan-mobile

echo "SELESAI — $OUT"
