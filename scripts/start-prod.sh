#!/bin/bash
# DUNIA MATEMATIKA - restart manual server produksi (untuk agent)
# Build otomatis bila .next/standalone belum ada, lalu start double-fork.
cd /home/z/my-project

# build bila perlu
if [ ! -f .next/standalone/server.js ]; then
  echo "build produksi belum ada — menjalankan npm run build..."
  npm run build || exit 1
fi

# pastikan tidak ada server lama di port 3000 (fuser tak ada; judul proses
# tertimpa "next-server" — bunuh lewat pemilik port ss + pola judul)
for pid in $(ss -tlnpH 'sport = :3000' 2>/dev/null | grep -oE 'pid=[0-9]+' | cut -d= -f2 | sort -u); do
  kill -9 "$pid" 2>/dev/null
done
pkill -9 -f "next-server" 2>/dev/null
sleep 1

# double-fork supaya proses lepas dari sesi shell & tidak mati saat agent selesai
( setsid env PORT=3000 NODE_ENV=production HOSTNAME=0.0.0.0 \
    node /home/z/my-project/.next/standalone/server.js \
    </dev/null >> /home/z/my-project/server.log 2>&1 & )

sleep 4
# verifikasi cepat
curl -s -o /dev/null -w "server HTTP %{http_code}\n" http://localhost:3000/ || echo "GAGAL start"
