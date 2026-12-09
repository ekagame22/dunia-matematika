#!/bin/bash
# ============================================================================
# dev.sh — boot aplikasi DUNIA MATEMATIKA
# Dijalankan OTOMATIS oleh /start.sh setiap container start/update/deploy.
#
# SEJARAH BUG (jangan diulang): versi lama memanggil `bun run db:push`
# (Prisma) — setelah migrasi ke Firebase Firestore script itu tidak ada
# lagi, `set -e` mematikan boot, server TIDAK PERNAH jalan → preview gagal
# load setelah deploy. Aplikasi kini TANPA database lokal.
#
# Alur: install (bila perlu) → build (bila perlu) → server produksi
# standalone (145MB RAM, siap <100ms) → cek kesehatan. Fallback: dev server.
# ============================================================================

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$PROJECT_DIR"

LOG_FILE="$PROJECT_DIR/.zscripts/dev.log"
exec >>"$LOG_FILE" 2>&1

log() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*"; }

log "=== dev.sh start (boot container) ==="

# ---------------------------------------------------------------- dependensi
if [ ! -x node_modules/.bin/next ]; then
    log "bun install (node_modules belum ada)..."
    if ! bun install; then
        log "FATAL: bun install gagal — tidak bisa lanjut"
        exit 1
    fi
else
    log "node_modules sudah ada, lewati install"
fi

# ---------------------------------------------------------------- build
if [ ! -f .next/standalone/server.js ]; then
    log "build produksi (.next/standalone belum ada)..."
    if ! bun run build; then
        log "PERINGATAN: build gagal — fallback ke dev server"
        exec bun run dev
    fi
else
    log ".next/standalone sudah ada, lewati build"
fi

# ---------------------------------------------------------------- bersihkan port
# hentikan server lama (bila ada) supaya tidak konflik port 3000
# CATATAN: fuser tidak tersedia & judul proses ditimpa Next.js jadi
# "next-server (v.x)" — bunuh lewat pemilik port (ss) + pola judul proses.
for pid in $(ss -tlnpH 'sport = :3000' 2>/dev/null | grep -oE 'pid=[0-9]+' | cut -d= -f2 | sort -u); do
    kill -9 "$pid" 2>/dev/null
done
pkill -9 -f "next-server" 2>/dev/null
pkill -9 -f "standalone/server.js" 2>/dev/null
sleep 1

# ---------------------------------------------------------------- start server
log "start server produksi standalone (setsid, port 3000)..."
(
    setsid env PORT=3000 NODE_ENV=production HOSTNAME=0.0.0.0 \
        node "$PROJECT_DIR/.next/standalone/server.js" \
        </dev/null >>"$LOG_FILE" 2>&1 &
)

# ---------------------------------------------------------------- health check
for i in $(seq 1 90); do
    if curl -s --max-time 2 http://localhost:3000/ >/dev/null 2>&1; then
        log "SERVER SIAP (HTTP 200) setelah ${i}s"
        log "=== dev.sh selesai sukses ==="
        exit 0
    fi
    sleep 1
done

log "TIMEOUT 90s menunggu server — fallback ke dev server"
exec bun run dev
