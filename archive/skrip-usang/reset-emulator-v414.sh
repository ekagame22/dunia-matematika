#!/bin/bash
# DUNIA MATEMATIKA — Reset emulator Firestore (data in-memory) + seed ulang
# untuk uji E2E v4.14. Emulator dijalankan double-fork agar bertahan.
# PRASYARAT (sekali saja, tidak disimpan sebagai dependensi proyek):
#   npm i -D firebase-tools --no-audit --no-fund
# Jalankan: bash scripts/reset-emulator-v414.sh
cd /home/z/my-project
pkill -9 -f "firebase emulators" 2>/dev/null
pkill -9 -f "cloud-firestore-emulator" 2>/dev/null
pkill -9 -f "firebase-tools" 2>/dev/null
sleep 2
( setsid node_modules/.bin/firebase emulators:start --only firestore,auth \
    --project duniamatematika-100126 </dev/null >> /tmp/emu.log 2>&1 & )
for i in $(seq 1 40); do
  sleep 3
  code=$(curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:8080/ 2>/dev/null)
  if [ "$code" = "200" ]; then echo "emulator siap (percobaan $i)"; break; fi
done
# seed dengan retry — emulator kadang baru "siap penuh" beberapa detik
# setelah port terbuka (auth/rules masih menghangat)
for coba in 1 2 3 4 5; do
  out=$(timeout 60 node scripts/verifikasi/seed-emulator-v414.mjs 2>&1 | grep -Ev "Warning|trace-warnings|Reparsing|eliminate" | tail -2)
  echo "$out"
  if echo "$out" | grep -q "^OK:"; then break; fi
  echo "(seed percobaan $coba gagal — tunggu 4s lalu ulang)"
  sleep 4
done
