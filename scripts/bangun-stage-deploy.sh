#!/usr/bin/env bash
# Bangun ulang stage deploy ZCode Sites untuk Dunia MATEMATIKA v7.0.3.
# Stage = salinan minimal Next.js standalone (server + statik + node_modules linux x64).
# Sumber: .next/standalone (hasil `next build` output:standalone) + .next/static + public/.
set -euo pipefail
cd /home/z/my-project

STAGE=.zcode-site/stage
rm -rf .zcode-site
mkdir -p "$STAGE"

# 1) Inti standalone (server.js, package.json, node_modules produksi, .next server)
cp -r .next/standalone/. "$STAGE/"
# RAHASIA tidak pernah dikemas: .env (DATABASE_URL tak dipakai runtime —
# data via Firebase; kontrak ZCode Sites juga melarang mengemas .env).
rm -f "$STAGE/.env"

# 2) Aset statis _next/static — standalone tidak menyertakannya
mkdir -p "$STAGE/.next/static"
cp -r .next/static/. "$STAGE/.next/static/"

# 3) public/ (PWA: manifest, sw.js, versi.json, ikon)
cp -r public/. "$STAGE/public/" 2>/dev/null || mkdir -p "$STAGE/public"

# 4) start.sh — sesuai kontrak ZCode Sites (foreground, 0.0.0.0:3000, tanpa instalasi)
cat > "$STAGE/start.sh" <<'START'
#!/usr/bin/env bash
# ZCode Sites start.sh — DUNIA MATEMATIKA (Next.js standalone)
# Server dijalankan foreground di 0.0.0.0:3000; semua dependensi
# sudah terkemas di ./node_modules (linux x64) — tidak ada instalasi.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"

export NODE_ENV=production
export PORT="${PORT:-3000}"
# Framework berbeda membaca variabel berbeda untuk alamat bind — set semua.
export HOST=0.0.0.0 HOSTNAME=0.0.0.0
# Instance punya 1 GB — sisakan ruang untuk memori non-heap.
export NODE_OPTIONS="${NODE_OPTIONS:---max-old-space-size=768}"
# Penyimpanan bisa-tulis sementara (hilang saat instance didaur ulang).
export DATA_DIR="${DATA_DIR:-$PWD/data}"
mkdir -p "$DATA_DIR"

exec node server.js
START
chmod +x "$STAGE/start.sh"

echo "== stage dibangun =="
du -sh "$STAGE"
find "$STAGE" -maxdepth 1 | sort
