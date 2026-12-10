#!/usr/bin/env bash
# Terbitkan Dunia Matematika ke ZCode Sites — sekali perintah.
# Pemakaian (dalam sesi yang kredensialnya hidup): bash scripts/terbitkan-730.sh
# Langkah: pastikan stage ada (bangun bila perlu) → deploy → verifikasi versi live.
set -euo pipefail
cd /home/z/my-project

SITE_ID=2130459690782453760
CLI=skills/site-deploy/scripts/zcode-site.mjs
LIVE=https://dunia-matematika-fqmt.zai-ai.site/versi.json

# 1) stage siap?
if [ ! -f .zcode-site/stage/start.sh ]; then
  [ -f .next/standalone/server.js ] || npm run build
  bash scripts/bangun-stage-deploy.sh
fi
echo "stage versi: $(cat .zcode-site/stage/public/versi.json)"

# 2) deploy
node "$CLI" deploy .zcode-site/stage --site "$SITE_ID"

# 3) verifikasi versi live (tunggu propagasi singkat)
sleep 5
echo "live versi: $(curl -sS --max-time 30 "$LIVE")"
