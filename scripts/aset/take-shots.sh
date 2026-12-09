#!/bin/bash
# Server + seluruh tangkapan layar dalam satu sesi (server hidup selama skrip berjalan)
cd /home/z/my-project
node node_modules/.bin/next dev -p 3000 > dev.log 2>&1 &
SERVER_PID=$!
trap "kill $SERVER_PID 2>/dev/null" EXIT

# tunggu server siap
for i in $(seq 1 30); do
  code=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/ 2>/dev/null)
  [ "$code" = "200" ] && break
  sleep 1
done
echo "server: $code"

AB="agent-browser"
mkdir -p scripts/shots

# 1. beranda terang (desktop)
$AB set viewport 1280 900
$AB open http://localhost:3000/
$AB eval "localStorage.removeItem('lift-theme'); 'ok'" > /dev/null
$AB reload
$AB wait --load networkidle
$AB wait 1500
$AB screenshot scripts/shots/v3-home-light.png

# 2. hub kelas 8 terang (kode MTK8 via gerbang)
$AB eval "localStorage.setItem('lift-kelas','{\"kelas\":8,\"code\":\"MTK8\"}'); 'ok'" > /dev/null
$AB open "http://localhost:3000/#/kelas/8"
$AB wait --load networkidle
$AB wait 1200
$AB screenshot scripts/shots/v3-hub8-gate.png
# isi kode bila gerbang muncul
$AB snapshot -i > /tmp/snap.txt 2>&1
if grep -q 'Kode dari gurumu' /tmp/snap.txt; then
  REF=$(grep -o 'ref=e[0-9]*' <(grep 'Kode dari gurumu' /tmp/snap.txt) | head -1 | cut -d= -f2)
  BTN=$(grep -o 'ref=e[0-9]*' <(grep 'Buka Kelas 8' /tmp/snap.txt) | head -1 | cut -d= -f2)
  $AB fill @$REF "MTK8"
  $AB click @$BTN
  $AB wait --load networkidle
  $AB wait 1800
fi
$AB screenshot scripts/shots/v3-hub8-light.png

# 3. hub kelas 9 terang
$AB eval "localStorage.setItem('lift-kelas','{\"kelas\":9,\"code\":\"MTK9\"}'); 'ok'" > /dev/null
$AB open "http://localhost:3000/#/kelas/9"
$AB wait --load networkidle
$AB wait 1200
$AB snapshot -i > /tmp/snap9.txt 2>&1
if grep -q 'Kode dari gurumu' /tmp/snap9.txt; then
  REF9=$(grep -o 'ref=e[0-9]*' <(grep 'Kode dari gurumu' /tmp/snap9.txt) | head -1 | cut -d= -f2)
  BTN9=$(grep -o 'ref=e[0-9]*' <(grep 'Buka Kelas 9' /tmp/snap9.txt) | head -1 | cut -d= -f2)
  $AB fill @$REF9 "MTK9"
  $AB click @$BTN9
  $AB wait --load networkidle
  $AB wait 1800
fi
$AB screenshot scripts/shots/v3-hub9-light.png

# 4. beranda mode gelap (desktop)
$AB open "http://localhost:3000/"
$AB eval "localStorage.setItem('lift-theme','dark'); 'ok'" > /dev/null
$AB reload
$AB wait --load networkidle
$AB wait 1200
$AB screenshot scripts/shots/v3-home-dark.png

# 5. mobile terang + gelap
$AB set viewport 390 844
$AB eval "localStorage.removeItem('lift-theme'); 'ok'" > /dev/null
$AB reload
$AB wait --load networkidle
$AB wait 1200
$AB screenshot scripts/shots/v3-home-mobile.png
$AB eval "document.documentElement.classList.add('dark'); 'ok'" > /dev/null
$AB wait 500
$AB screenshot scripts/shots/v3-home-mobile-dark.png

# 6. halaman guru login (terang)
$AB eval "document.documentElement.classList.remove('dark'); 'ok'" > /dev/null
$AB set viewport 1280 900
$AB open "http://localhost:3000/#/guru"
$AB wait --load networkidle
$AB wait 1000
$AB screenshot scripts/shots/v3-guru-light.png

echo "--- error halaman ---"
$AB errors
echo "--- selesai ---"
$AB close
