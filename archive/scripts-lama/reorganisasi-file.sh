#!/bin/bash
# =============================================================
# DUNIA MATEMATIKA — Reorganisasi & Klasifikasi Berkas Proyek
# -------------------------------------------------------------
# Tujuan: merapikan berkas yang tercecer agar terklasifikasi:
#   download/  = bukti & hasil kerja (tangkapan layar per versi)
#   scripts/   = alat kerja (skrip per kategori + tangkapan + hasil uji)
#   docs/      = dokumentasi proyek
#   archive/   = sisa template init yang tidak dipakai
#
# KEAMANAN WEBSITE (tidak disentuh sama sekali):
#   src/ public/ .next/ node_modules/ db/ prisma/ .env .git
#   .zscripts/ mini-services/ tool-results/ upload/ worklog.md
#   semua konfigurasi root (package.json, next.config.ts, Caddyfile, dll.)
#
# Ter-path-pin (TIDAK dipindah, dirujuk package.json / proses produksi):
#   scripts/db-push.sh        -> npm run db:push
#   scripts/verify-firebase.mjs -> npm run fb:verify
#   scripts/start-prod.sh     -> entry operasional server produksi
# =============================================================
set -u
shopt -s nullglob
cd /home/z/my-project

mv_n() { # mv no-clobber, diam bila glob kosong
  [ $# -gt 1 ] || return 0
  mv -n "$@"
}

echo "== [1/8] Membuat struktur folder target =="
mkdir -p docs archive \
  download/v210 download/v250 download/v290 download/v300 download/v310 \
  download/v320 download/v330 download/lainnya download/e2e-awal \
  scripts/tangkapan scripts/hasil scripts/e2e scripts/verifikasi \
  scripts/basisdata scripts/aset scripts/tema

echo "== [2/8] ROOT: tangkapan layar lepas & folder shots/ =="
mv_n shot-*.png download/lainnya/
mv_n -- "--full-page" "download/lainnya/tangkapan-fullpage.png"
mv_n shots/* download/e2e-awal/ && rmdir shots 2>/dev/null

echo "== [3/8] ROOT: dokumentasi & arsip template init =="
mv_n FIREBASE-SETUP.md docs/
mv_n examples archive/examples
mv_n tests archive/tests

echo "== [4/8] DOWNLOAD: PNG lepas -> folder per versi =="
mv_n download/v210-*.png  download/v210/
mv_n download/v250-*.png  download/v250/
mv_n download/v290-*.png  download/v290/
mv_n download/v300-*.png  download/v300/
mv_n download/v310-*.png  download/v310/
mv_n download/v320-*.png  download/v320/
mv_n download/v320r2-*.png download/v320/
mv_n download/v330-*.png  download/v330/
mv_n download/e2e-*.png   download/e2e/
# tanpa tag versi -> lainnya/
mv_n download/kelas-hub-mobile.png download/kelas-hub-baru.png \
      download/nilai-current.png download/prod-dashboard.png \
      download/bagikan-latihan.png download/cloud-icon-navbar.png \
      download/deploy-check-beranda.png download/nilai-tabel-desktop.png \
      download/nilai-tabel-mobile.png download/nilai-tabel-dark.png \
      download/nilai-tab-ulangan.png download/lainnya/

echo "== [5/8] SCRIPTS: pisahkan tangkapan layar & hasil uji dari skrip =="
mv_n scripts/*.png scripts/tangkapan/            # 165 tangkapan dev
mv_n scripts/shots/*.png scripts/tangkapan/      # lebur shots/ ke tangkapan/
mv_n scripts/shots/*.json scripts/hasil/ 2>/dev/null
rmdir scripts/shots 2>/dev/null
mv_n scripts/*.json scripts/hasil/               # 40 JSON hasil VLM/OG/dsb.
mv_n scripts/*.xlsx scripts/hasil/               # 7 XLSX uji rekap
mv_n scripts/uji-pdf-baru.pdf scripts/hasil/
mv_n scripts/served.css scripts/served2.css scripts/hasil/

echo "== [6/8] SCRIPTS: klasifikasi 86 skrip -> 6 kategori =="
mv_n scripts/play-lift.py scripts/play-lift.sh scripts/play-quiz.py \
      scripts/finish-level1.sh scripts/answer-correct.js scripts/load-test-30.py \
      scripts/seed-test-latihan.mjs scripts/setup-flex-e2e.mjs \
      scripts/setup-e2e-r21.ts scripts/setup-e2e-r22.ts \
      scripts/clean-e2e-r20.mts scripts/clean-e2e-r21.ts scripts/e2e/

mv_n scripts/verify-batch13.sh scripts/verify-bank-all.mjs \
      scripts/verify-bank-k7.ts scripts/verify-bank-k8.ts \
      scripts/verify-bank-k9.mjs scripts/verify-bank-k9.ts \
      scripts/verify-questions.ts scripts/vlm-aesthetic.mjs scripts/vlm-check.mjs \
      scripts/vlm-img-pick.mjs scripts/vlm-palette.mjs scripts/vlm-v320.mjs \
      scripts/vlm-v330.mjs scripts/check-db.mjs scripts/check-defaults.ts \
      scripts/check-umum-latihan.mts scripts/cek-emulator.mjs scripts/cek-produksi.mjs \
      scripts/cek-resetlog.mjs scripts/uji-pdf-baru.mts scripts/uji-qr.mts \
      scripts/uji-slot-hapus.mjs scripts/uji-xlsx-baru.mts scripts/uji-xlsx-sekarang.mts \
      scripts/test-backup-restore.mjs scripts/test-backup.mjs scripts/test-extract-fixed.ts \
      scripts/test-generate-pipeline.ts scripts/test-pdf.ts scripts/test-rules-emulator.mjs \
      scripts/test-share-template.ts scripts/test-thinking.ts scripts/test-video-api.sh \
      scripts/test-xlsx.ts scripts/validasi-xlsx.py scripts/validasi-xlsx-strikt.py \
      scripts/inspect_shots.py scripts/pindai-qr.py scripts/buat-ref-openpyxl.py \
      scripts/verifikasi/

mv_n scripts/backup-firestore.mjs scripts/extract-sqlite.mjs scripts/wipe-content.py \
      scripts/update-materi.mjs scripts/hapus-visits-firestore.mjs \
      scripts/hapus-visits-sqlite.py scripts/cleanup-batch14.ts scripts/cleanup-batch15.ts \
      scripts/cleanup-lock.mjs scripts/cleanup-test-data.ts scripts/cleanup-test-data2.mjs \
      scripts/reset-guru-password.mts scripts/reset-guru-password.ts scripts/rebalance-keys.mjs \
      scripts/bersihkan-log-uji.mjs scripts/remove-cara-baca.py scripts/remove-dinilai.py \
      scripts/nilai-detail.py scripts/inspect-latihan.mjs scripts/inspect-materi.mjs \
      scripts/basisdata/

mv_n scripts/make_brand_assets.py scripts/make-og-image.py scripts/buat-ikon-pwa.py \
      scripts/optimize-materi-images.py scripts/submateri-builtin.py scripts/take-shots.sh \
      scripts/aset/

mv_n scripts/extract_palette.py scripts/extract_palette2.py \
      scripts/extract_palette_new.py scripts/extract_palette_new2.py \
      scripts/check_palette.py scripts/verify_palette.py scripts/cream-theme.py \
      scripts/add-cache-bust.py scripts/unify-button-radius.mjs scripts/tema/

echo "== [7/8] AUDIT sisa berkas (harus kosong semua) =="
echo "--- sisa di scripts/ root (boleh: 4 berkas pin + 7 folder) ---"
ls -A scripts | grep -vE '^(db-push\.sh|verify-firebase\.mjs|start-prod\.sh|reorganisasi-file\.sh|tangkapan|hasil|e2e|verifikasi|basisdata|aset|tema|logo-history)$' || echo "  (bersih)"
echo "--- sisa di download/ root (boleh: README, prompt, 13 folder) ---"
ls -A download | grep -vE '^(README\.md|prompt-dunia-matematika\.md|v210|v250|v290|v300|v310|v320|v330|v340|e2e|e2e-awal|e2e-r17|e2e-shots|cek-server|lainnya)$' || echo "  (bersih)"
echo "--- sisa di root proyek (boleh: berkas website + docs + archive + logs) ---"
ls -A | grep -vE '^(\.env|\.git|\.gitignore|\.next|\.zscripts|Caddyfile|bun\.lock|components\.json|db|dev\.log|docs|download|archive|eslint\.config\.mjs|firebase\.json|firestore\.rules|mini-services|next-env\.d\.ts|next\.config\.ts|node_modules|package\.json|postcss\.config\.mjs|prisma|public|scripts|server\.log|tool-results|upload|worklog\.md)$' || echo "  (bersih)"

echo "== [8/8] Ringkasan jumlah berkas per folder =="
for d in docs archive download/v210 download/v250 download/v290 download/v300 \
         download/v310 download/v320 download/v330 download/v340 download/e2e \
         download/e2e-awal download/e2e-r17 download/e2e-shots download/cek-server \
         download/lainnya scripts/tangkapan scripts/hasil scripts/e2e \
         scripts/verifikasi scripts/basisdata scripts/aset scripts/tema scripts/logo-history; do
  printf "%-28s %s berkas\n" "$d" "$(ls -A "$d" 2>/dev/null | wc -l)"
done
echo "SELESAI — website runtime tidak tersentuh."
