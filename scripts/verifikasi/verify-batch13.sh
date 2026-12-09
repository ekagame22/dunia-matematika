#!/bin/bash
# ============================================================
# Verifikasi API batch fitur baru (Task 13):
# - kind latihan/ulangan + batas pengerjaan per jenis
# - skor 0–100 (float) + bestScore di response attempt
# - reset kesempatan global (latihanId opsional)
# - /api/materi (beranda)
# - progress pada job generate (GET job awal saja)
# Data uji dibersihkan di akhir.
# ============================================================
set -e
BASE=http://localhost:3000
echo "== 1. GET / =="
curl -s -o /dev/null -w "%{http_code}\n" "$BASE/"

echo "== 2. GET /api/materi (beranda) =="
curl -s "$BASE/api/materi" | head -c 300; echo

echo "== 3. GET /api/kelas/latihan?kelas=7 (kind) =="
curl -s "$BASE/api/kelas/latihan?kelas=7" | python3 -c "
import json,sys
d = json.load(sys.stdin)
items = d.get('data', [])
print('ok:', d.get('ok'), '| jumlah:', len(items))
for i in items[:4]:
    print(' -', i['title'], '| kind:', i.get('kind'), '| diff:', i.get('difficulty'))
"

echo "== 4. Login guru =="
TOKEN=$(curl -s -X POST "$BASE/api/guru/login" -H 'Content-Type: application/json' \
  -d '{"username":"guru","password":"dian070399"}' | python3 -c "import json,sys; print(json.load(sys.stdin).get('token',''))")
echo "token: ${TOKEN:0:12}…"

echo "== 5. Buat ULANGAN uji (2 soal, kelas 7, topic:bulat) =="
ULANGAN_ID=$(curl -s -X POST "$BASE/api/guru/latihan" \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{
    "kelas": 7, "title": "Ulangan Uji API", "target": "topic:bulat",
    "published": true, "difficulty": "sedang", "kind": "ulangan",
    "items": [
      {"prompt": "2 + 3 = ?", "options": ["5","6","7","8"], "answerIndex": 0, "steps": ["2 + 3 = 5"]},
      {"prompt": "10 - 4 = ?", "options": ["5","6","7","8"], "answerIndex": 1, "steps": ["10 - 4 = 6"]}
    ]
  }' | python3 -c "import json,sys; print(json.load(sys.stdin).get('id',''))")
echo "ulangan id: $ULANGAN_ID"

echo "== 6. Attempt 1 ulangan (benar 1/2 → nilai 50, bestScore 50) =="
curl -s -X POST "$BASE/api/latihan/attempt" -H 'Content-Type: application/json' \
  -d "{\"latihanId\":\"$ULANGAN_ID\",\"studentName\":\"Uji API\",\"studentKelas\":\"7A\",\"deviceId\":\"dev-uji-api-001\",\"score\":50,\"correct\":1,\"total\":2,\"answers\":[{\"outcome\":\"correct\",\"chosen\":\"5\",\"correct\":\"5\",\"points\":50},{\"outcome\":\"wrong\",\"chosen\":\"5\",\"correct\":\"6\",\"points\":0}]}"
echo

echo "== 7. Attempt 2 ulangan → harus DITOLAK 429 (ulangan 1x) =="
curl -s -o /tmp/att2.json -w "HTTP %{http_code}\n" -X POST "$BASE/api/latihan/attempt" -H 'Content-Type: application/json' \
  -d "{\"latihanId\":\"$ULANGAN_ID\",\"studentName\":\"Uji API Lain\",\"studentKelas\":\"7A\",\"deviceId\":\"dev-uji-api-001\",\"score\":100,\"correct\":2,\"total\":2,\"answers\":[]}"
cat /tmp/att2.json | head -c 300; echo

echo "== 8. Latihan biasa: 2 attempt → bestScore = 100 =="
LAT_ID=$(curl -s "$BASE/api/kelas/latihan?kelas=7" | python3 -c "
import json,sys
d = json.load(sys.stdin)
for i in d['data']:
    if i.get('kind') == 'latihan':
        print(i['id']); break
")
curl -s -X POST "$BASE/api/latihan/attempt" -H 'Content-Type: application/json' \
  -d "{\"latihanId\":\"$LAT_ID\",\"studentName\":\"Uji API\",\"studentKelas\":\"7A\",\"deviceId\":\"dev-uji-api-001\",\"score\":40,\"correct\":2,\"total\":5,\"answers\":[]}"
echo
curl -s -X POST "$BASE/api/latihan/attempt" -H 'Content-Type: application/json' \
  -d "{\"latihanId\":\"$LAT_ID\",\"studentName\":\"Uji API\",\"studentKelas\":\"7A\",\"deviceId\":\"dev-uji-api-001\",\"score\":100,\"correct\":5,\"total\":5,\"answers\":[]}"
echo

echo "== 9. Attempt ke-3 latihan → DITOLAK (2x) =="
curl -s -o /tmp/att3.json -w "HTTP %{http_code}\n" -X POST "$BASE/api/latihan/attempt" -H 'Content-Type: application/json' \
  -d "{\"latihanId\":\"$LAT_ID\",\"studentName\":\"Uji API\",\"studentKelas\":\"7A\",\"deviceId\":\"dev-uji-api-001\",\"score\":100,\"correct\":5,\"total\":5,\"answers\":[]}"
head -c 200 /tmp/att3.json; echo

echo "== 10. GET /api/guru/nilai → kind + attempts =="
curl -s "$BASE/api/guru/nilai" -H "Authorization: Bearer $TOKEN" | python3 -c "
import json,sys
d = json.load(sys.stdin)
for l in d['data']:
    if l['title'] == 'Ulangan Uji API' or any(a['studentName'] == 'Uji API' for a in l['attempts']):
        print(' -', l['title'], '| kind:', l.get('kind'), '| attempts:', len(l['attempts']))
"

echo "== 11. Reset GLOBAL (tanpa latihanId) untuk Uji API =="
curl -s -X POST "$BASE/api/guru/nilai" -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"studentName":"Uji API","studentKelas":"7A"}'
echo

echo "== 12. Setelah reset: attempt baru ulangan diterima (bestScore 100) =="
curl -s -X POST "$BASE/api/latihan/attempt" -H 'Content-Type: application/json' \
  -d "{\"latihanId\":\"$ULANGAN_ID\",\"studentName\":\"Uji API\",\"studentKelas\":\"7A\",\"deviceId\":\"dev-uji-api-001\",\"score\":100,\"correct\":2,\"total\":2,\"answers\":[]}"
echo

echo "== 13. Generate job: POST mulai + GET status (progress) =="
JOB=$(curl -s -X POST "$BASE/api/guru/generate" -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"kind":"ulangan","kelas":7,"topic":"Ulangan uji bilangan bulat","count":5,"difficulty":"mudah","target":"topic:bulat"}' \
  | python3 -c "import json,sys; print(json.load(sys.stdin).get('jobId',''))")
echo "jobId: ${JOB:0:8}…"
curl -s "$BASE/api/guru/generate?jobId=$JOB" -H "Authorization: Bearer $TOKEN" | head -c 200; echo

echo "== 14. Bersihkan data uji =="
# hapus attempt uji + ulangan uji
curl -s -X POST "$BASE/api/guru/nilai" -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"studentName":"Uji API","studentKelas":"7A"}' > /dev/null
curl -s -X POST "$BASE/api/guru/nilai" -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"studentName":"Uji API Lain","studentKelas":"7A"}' > /dev/null
curl -s -X DELETE "$BASE/api/guru/latihan?id=$ULANGAN_ID" -H "Authorization: Bearer $TOKEN"
echo
echo "SELESAI ✓"
