#!/bin/sh
# ============================================================================
# db-push.sh — DUNIA MATEMATIKA memakai Firebase Firestore (tanpa DB lokal).
#
# SEJARAH BUG (jangan diulang): skrip build-deploy platform
# (.zscripts/database-runtime-build.sh) mensyaratkan file basis data ADA
# setelah `bun run db:push` — jika tidak, build deploy exit 1 →
# "Sorry, there was a problem deploying the code".
# Ketika db/custom.db dihapus saat pembersihan berkas (dianggap tak terpakai),
# deploy gagal total. Skrip ini menjaga kontrak tersebut:
#   1. Pastikan db/custom.db selalu ada di proyek (placeholder bila hilang).
#   2. Bila DATABASE_URL di-set (path target build deploy), pastikan file
#      target juga ada.
# Aplikasi tidak pernah membuka file ini — murni kontrak build deploy.
# ============================================================================
set -e

mkdir -p db
[ -f db/custom.db ] || touch db/custom.db

if [ -n "${DATABASE_URL:-}" ]; then
    target=${DATABASE_URL#file:}
    if [ -n "$target" ] && [ "$target" != "$DATABASE_URL" ]; then
        mkdir -p "$(dirname "$target")"
        [ -f "$target" ] || touch "$target"
    fi
fi

echo "[db:push] OK - aplikasi memakai Firebase Firestore; file basis data lokal dijaga agar build deploy lulus."
