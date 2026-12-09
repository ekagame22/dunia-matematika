#!/bin/bash
# Tangkap tangkapan layar audit desain v4.2
S=/home/z/.agent-browser/tmp/screenshots
export AGENT_BROWSER_SESSION="desain-v42"
OUT=/home/z/my-project/.shots-v420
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
