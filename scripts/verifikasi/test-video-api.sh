#!/usr/bin/env bash
# Uji API fitur video YouTube: login guru → POST materi dgn video →
# GET sebagai siswa (validasi videoUrl tersimpan) → validasi URL buruk → DELETE.
set -e
cd /home/z/my-project
npx next start -p 3000 > /tmp/next-server.log 2>&1 &
SRV=$!
sleep 6

TOKEN=$(curl -s -X POST http://localhost:3000/api/guru/login -H 'content-type: application/json' \
  -d '{"username":"guru","password":"dian070399"}' | python3 -c "import sys,json; print(json.load(sys.stdin)['token'])")
echo "TOKEN: ${TOKEN:0:12}…"

echo "--- POST materi dengan video (watch?v=) ---"
ID=$(curl -s -X POST http://localhost:3000/api/guru/materi \
  -H "content-type: application/json" -H "Authorization: Bearer $TOKEN" \
  -d '{"kelas":7,"title":"API Video Test","published":true,"sections":[{"judul":"Bag","penjelasan":"coba","videoUrl":"https://www.youtube.com/watch?v=dQw4w9WgXcQ","contoh":[]}]}' \
  | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('id','')); import sys as s; s.stderr.write(str(d)+'\n')")

echo "--- GET sebagai siswa ---"
curl -s "http://localhost:3000/api/kelas/materi?id=$ID" | python3 -c "
import sys, json
d = json.load(sys.stdin)['data']
s = d['sections'][0]
assert s.get('videoUrl') == 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', s
print('videoUrl tersimpan utuh:', s['videoUrl'])"

echo "--- POST URL bukan YouTube (harus DITOLAK 400) ---"
CODE=$(curl -s -o /tmp/rej.json -w "%{http_code}" -X POST http://localhost:3000/api/guru/materi \
  -H "content-type: application/json" -H "Authorization: Bearer $TOKEN" \
  -d '{"kelas":7,"title":"Bad","published":true,"sections":[{"judul":"B","penjelasan":"x","videoUrl":"https://vimeo.com/123456","contoh":[]}]}' ; echo)
cat /tmp/rej.json; echo "HTTP=$CODE"

echo "--- POST bentuk youtu.be/SHORTS (harus DITERIMA) ---"
ID2=$(curl -s -X POST http://localhost:3000/api/guru/materi \
  -H "content-type: application/json" -H "Authorization: Bearer $TOKEN" \
  -d '{"kelas":7,"title":"API Shorts Test","published":true,"sections":[{"judul":"S","penjelasan":"y","videoUrl":"https://youtu.be/abc123XYZ_-4","contoh":[]}]}' \
  | python3 -c "import sys,json; print(json.load(sys.stdin).get('id',''))")
echo "ID2=$ID2 (harus terisi = diterima)"

echo "--- bersihkan data uji ---"
curl -s -X DELETE "http://localhost:3000/api/guru/materi?id=$ID" -H "Authorization: Bearer $TOKEN" > /dev/null
curl -s -X DELETE "http://localhost:3000/api/guru/materi?id=$ID2" -H "Authorization: Bearer $TOKEN" > /dev/null
echo "selesai"

kill $SRV 2>/dev/null || true
wait $SRV 2>/dev/null || true
