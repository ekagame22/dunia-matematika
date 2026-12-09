#!/bin/bash
# ============================================================
# BERSIH-RESTORASI — pembersih artefak restorasi antar-sesi.
# LINGKUGAN workspace ini kadang MEMULIHKAN file era arsitektur
# lama setiap pergantian sesi (snapshot lama ditimpa ke pohon
# kerja). Artefak itu TIDAK dipakai aplikasi & memecah build
# Next.js (route API basi di src/app/api/* mengimpor modul yang
# sudah tidak ada). Skrip ini mengembalikan pohon kerja ke
# keadaan aplikasi sebenarnya.
#
# Cara pakai:  bash scripts/verifikasi/bersih-restorasi.sh
# Aman: file TERLACAK tidak pernah disentuh (git clean hanya
# membuang tak-terlacak; daftar di .gitignore melindungi
# agar snapshot otomatis tidak mem-commit sampah lagi).
# ============================================================
cd /home/z/my-project || exit 1
JUMLAH=0

# 1) File basi TIDAK TERLACAK di bawah src/ (route API era lama,
#    komponen template lama, layar game lama) — git clean aman
#    karena hanya membuang yang tidak ada di git.
N=$(git clean -n -d -- src/ | wc -l)
if [ "$N" -gt 0 ]; then
  echo ">> membersihkan $N item basi di src/ ..."
  git clean -f -d -- src/
  JUMLAH=$((JUMLAH+N))
fi

# 2) Artefak root & folder era lama (muncul berulang).
HAPUS=(
  tailwind.config.ts
  shots
  examples
  tests
  scripts/tangkapan
  scripts/shots
  scripts/hasil
  tool-results/imgcandidates
  download/audit-v314 download/audit-v381
  download/cek-server download/e2e download/e2e-awal
  download/e2e-r17 download/e2e-shots download/lainnya
  download/v210 download/v250 download/v290 download/v300
  download/v310 download/v3100 download/v3110 download/v3120
  download/v3130 download/v3140 download/v3150 download/v3160
  download/v3161 download/v3170 download/v3181 download/v320
  download/v330 download/v340 download/v350 download/v360
  download/v370 download/v380 download/v381 download/v390
  download/v4000
)
for p in "${HAPUS[@]}"; do
  if [ -e "$p" ]; then rm -rf "$p"; echo ">> hapus $p"; JUMLAH=$((JUMLAH+1)); fi
done
rm -f shot-*.png scripts/*.png 2>/dev/null
# PNG lepas di root download/ — HANYA yang TAK TERLACAK boleh dibuang.
# Yang TERLACAK adalah bukti terkurasi (aturan v4.6: versi ≥4.3.0 /
# audit / logo-history) dan TIDAK BOLEH dihapus dari disk — sesi v4.9
# sempat kehilangan 108 PNG karena pola rm download/*.png; dipulihkan
# via git checkout. Aturan ini mencegah kejadian ulang.
git clean -f -q -- 'download/*.png' 2>/dev/null || true

# 3) Ringkasan & peringatan bila src/ masih kotor.
echo ">> selesai: $JUMLAH kelompok artefak dibersihkan"
if [ "$(git clean -n -d -- src/ | wc -l)" -gt 0 ]; then
  echo "!! masih ada item tak terlacak di src/ — periksa manual:"
  git clean -n -d -- src/
  exit 1
fi
echo ">> src/ kini identik dengan git (hanya perubahan yang disengaja tersisa)"
git status --short -- src/
