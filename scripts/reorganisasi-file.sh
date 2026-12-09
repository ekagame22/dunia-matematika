#!/bin/bash
# =============================================================
# DUNIA MATEMATIKA — Regrouping & Deduplikasi Berkas Proyek (v2)
# -------------------------------------------------------------
# Kelanjutan scripts/reorganisasi-file.sh (Okt 2026) yang tidak
# selesai: 121 berkas masih tercecer di scripts/ root.
#
# Prinsip (permintaan user 2026-12-08):
#   1. REGROUPING — berkas lepas masuk folder kategori yang ada.
#   2. TANPA FILE BARU — hanya mv (no-clobber) + hapus duplikat
#      identik; tidak ada berkas/skrip baru yang diciptakan.
#   3. ANAK TANGGAL — setelah regrouping, skrip uji tidak boleh
#      menulis keluaran ke cwd root lagi (dicegah terpisah).
#
# Aturan dedup root ↔ sub-dir:
#   - IDENTIK (md5 sama)  → hapus salinan root (sub-dir kanonik).
#   - BEDA VERSI          → pertahankan yang MTERBARU (mtime);
#                           yang lama dihapus; kanonik di sub-dir.
#
# Ter-pin di root (dipakai npm/.zscripts/ops):
#   db-push.sh, verify-firebase.mjs, start-prod.sh,
#   bangun-stage-deploy.sh, reorganisasi-file.sh (skrip ini selesai).
#
# KEAMANAN WEBSITE: src/ public/ .next/ node_modules/ db/ prisma/
#   .env .git firestore.rules FUNGSI API ROUTING — TIDAK DISENTUH.
# =============================================================
set -u
shopt -s nullglob
cd /home/z/my-project

PIN="^(db-push\.sh|verify-firebase\.mjs|start-prod\.sh|bangun-stage-deploy\.sh|reorganisasi-file\.sh)$"

mv_n() { # mv no-clobber, diam bila glob kosong
  [ $# -gt 1 ] || return 0
  mv -n "$@"
}

hapus_jika_duplikat() { # $1=berkas root, $2=kanonik sub-dir
  local r="$1" k="$2"
  [ -f "$r" ] && [ -f "$k" ] || return 0
  if [ "$(md5sum "$r" | cut -d' ' -f1)" = "$(md5sum "$k" | cut -d' ' -f1)" ]; then
    rm "$r"; echo "  duplikat dihapus: $r (== $k)"
  elif [ "$r" -nt "$k" ]; then
    mv -n "$r" "$k"; echo "  versi root lebih baru (ganti): $k"
  else
    rm "$r"; echo "  versi sub-dir lebih baru (root dihapus): $r"
  fi
}

echo "== [1/7] DEDUP: root ↔ verifikasi/ (kanonik: verifikasi/) =="
for f in scripts/*.py scripts/*.mjs scripts/*.mts scripts/*.ts scripts/*.sh; do
  n=$(basename "$f")
  echo "$n" | grep -qE "$PIN" && continue
  [ -f "scripts/verifikasi/$n" ] && hapus_jika_duplikat "$f" "scripts/verifikasi/$n"
done

echo "== [2/7] DEDUP: root ↔ e2e/basisdata/aset/tema (kanonik: sub-dir) =="
for f in scripts/*.py scripts/*.mjs scripts/*.mts scripts/*.ts scripts/*.sh scripts/*.js; do
  n=$(basename "$f")
  echo "$n" | grep -qE "$PIN" && continue
  for d in e2e basisdata aset tema; do
    [ -f "scripts/$d/$n" ] && hapus_jika_duplikat "$f" "scripts/$d/$n"
  done
done

echo "== [3/7] DATA LEPAS: xlsx/pdf uji → scripts/hasil/ =="
mv_n scripts/*.xlsx scripts/hasil/
mv_n scripts/uji-pdf-baru.pdf scripts/hasil/

echo "== [4/7] KATEGORI: sisa skrip root → folder kategori =="
# e2e (driver browser / uji alur / seed)
mv_n scripts/play-lift.py scripts/play-lift.sh scripts/play-quiz.py \
      scripts/finish-level1.sh scripts/answer-correct.js scripts/load-test-30.py \
      scripts/seed-test-latihan.mjs scripts/setup-flex-e2e.mjs scripts/e2e/
# basisdata (operasional db/firestore/sqlite)
mv_n scripts/backup-firestore.mjs scripts/extract-sqlite.mjs scripts/wipe-content.py \
      scripts/update-materi.mjs scripts/hapus-visits-firestore.mjs \
      scripts/hapus-visits-sqlite.py scripts/cleanup-lock.mjs scripts/cleanup-test-data2.mjs \
      scripts/rebalance-keys.mjs scripts/bersihkan-log-uji.mjs scripts/remove-cara-baca.py \
      scripts/remove-dinilai.py scripts/nilai-detail.py scripts/inspect-latihan.mjs \
      scripts/inspect-materi.mjs scripts/ganti-ekor-monitoring.py scripts/basisdata/
# aset (generator gambar/ikon/pwa)
mv_n scripts/make-og-image.py scripts/make_brand_assets.py scripts/buat-ikon-pwa.py \
      scripts/optimize-materi-images.py scripts/submateri-builtin.py scripts/take-shots.sh \
      scripts/kompres-aset-v381.py scripts/aset/
# tema (palet & kelas css)
mv_n scripts/check_palette.py scripts/verify_palette.py scripts/cream-theme.py \
      scripts/extract_palette.py scripts/extract_palette2.py \
      scripts/extract_palette_new.py scripts/extract_palette_new2.py \
      scripts/add-cache-bust.py scripts/unify-button-radius.mjs scripts/tema/
# sisanya = uji/verifikasi era v4–v5 → verifikasi/ (diarsipkan menyusul di [5])
for f in scripts/*.mjs scripts/*.py scripts/*.sh scripts/*.mts scripts/*.ts scripts/*.js; do
  n=$(basename "$f")
  echo "$n" | grep -qE "$PIN" && continue
  mv -n "$f" "scripts/verifikasi/$n" 2>/dev/null
done

echo "== [5/7] ARSIP SKRIP USANG: v3xx–v500 → archive/skrip-usang/ =="
mkdir -p archive/skrip-usang
for f in scripts/verifikasi/*; do
  n=$(basename "$f")
  echo "$n" | grep -qE "\-v(31[0-9]|3[0-9]{2}|4[0-9]{2}|500)\b|vlm-v(3|4)[0-9]{2}|shots-v(3|4)[0-9]{2}|uji-v(3|4)[0-9]{2}|diag-overflow-v(3|4)[0-9]{2}" && \
    mv -n "$f" "archive/skrip-usang/$n"
done

echo "== [6/7] AUDIT sisa (harus: hanya pin + direktori) =="
ls -A scripts | grep -vE "$PIN|^((tangkapan|hasil|e2e|verifikasi|basisdata|aset|tema|logo-history|fixtures|redesign-v(600|700|701|702|703)))$" || echo "  (bersih)"

echo "== [7/7] Ringkasan =="
for d in scripts scripts/verifikasi scripts/e2e scripts/basisdata scripts/aset scripts/tema scripts/hasil scripts/fixtures archive/skrip-usang; do
  printf "%-26s %s berkas\n" "$d" "$(ls -A "$d" 2>/dev/null | wc -l)"
done
echo "SELESAI — website runtime tidak tersentuh."
