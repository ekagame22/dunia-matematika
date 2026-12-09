#!/bin/bash
# Tangkap layar uji v4.8.0 — fokus perubahan:
#   1) panel guru mendarat di NILAI (bukan dashboard) setelah login
#   2) Analisa Butir dua kolom + panduan + riwayat
#   3) Materi & Latihan desain baru
#   4) Statistik tanpa Grafik Nilai
#   5) Pengaturan: 3 versi terbaru
#   6) tampilan mobile (analisa butir & materi)
cd /home/z/my-project
AB="agent-browser"
OUT=/home/z/my-project/.shots-v480
mkdir -p $OUT

$AB open about:blank > /dev/null 2>&1
$AB set viewport 1366 768 > /dev/null 2>&1

# --- login guru (firebase tersimpan bila sudah login) ---
$AB open "http://localhost:3000/#/guru" > /dev/null 2>&1
$AB wait 3000 > /dev/null 2>&1
$AB eval "(function(){if(document.querySelector('#guru-username')){const setv=(el,v)=>{const s=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set;s.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));};setv(document.querySelector('#guru-username'),'guru');setv(document.querySelector('#guru-password'),'dian070399');const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Login');if(b)b.click();return 'login-dikirim'}return 'sudah-di-panel'})()" > /dev/null 2>&1
$AB wait 4000 > /dev/null 2>&1

# --- 01: panel guru SETELAH login — HARUS di tab Nilai ---
$AB screenshot "$OUT/01-panel-nilai-setelah-login.png" > /dev/null 2>&1
echo "shot: 01-panel-nilai-setelah-login (judul: $($AB get title))"

# --- 02: tab Analisa Butir — dua kolom + panduan + riwayat ---
$AB eval "(function(){const b=document.querySelector('button[title*=\"Kualitas tiap soal\"]');if(b)b.click();return 'ok'})()" > /dev/null 2>&1
$AB wait 2500 > /dev/null 2>&1
$AB screenshot "$OUT/02-analisa-butir-dua-kolom.png" > /dev/null 2>&1
echo "shot: 02-analisa-butir-dua-kolom"

# --- 03: tab Materi — desain baru ---
$AB eval "(function(){const b=document.querySelector('button[title*=\"Materi pembelajaran\"]');if(b)b.click();return 'ok'})()" > /dev/null 2>&1
$AB wait 2500 > /dev/null 2>&1
$AB screenshot "$OUT/03-materi-baru.png" > /dev/null 2>&1
echo "shot: 03-materi-baru"

# --- 04: tab Latihan — desain baru ---
$AB eval "(function(){const b=document.querySelector('button[title*=\"Soal latihan\"]');if(b)b.click();return 'ok'})()" > /dev/null 2>&1
$AB wait 2500 > /dev/null 2>&1
$AB screenshot "$OUT/04-latihan-baru.png" > /dev/null 2>&1
echo "shot: 04-latihan-baru"

# --- 05: tab Statistik — TANPA Grafik Nilai ---
$AB eval "(function(){const b=document.querySelector('button[title*=\"Distribusi nilai\"]');if(b)b.click();return 'ok'})()" > /dev/null 2>&1
$AB wait 3000 > /dev/null 2>&1
$AB screenshot "$OUT/05-statistik-tanpa-grafik.png" > /dev/null 2>&1
echo "shot: 05-statistik-tanpa-grafik"

# --- 06: Pengaturan → Informasi Website — 3 versi ---
$AB eval "(function(){const b=document.querySelector('button[title*=\"Identitas, backup\"]');if(b)b.click();return 'ok'})()" > /dev/null 2>&1
$AB wait 2500 > /dev/null 2>&1
$AB eval "(function(){const hdr=[...document.querySelectorAll('button,summary,h3')].find(x=>/Informasi Website/i.test(x.textContent));if(hdr)hdr.click();return 'ok'})()" > /dev/null 2>&1
$AB wait 1500 > /dev/null 2>&1
$AB screenshot "$OUT/06-pengaturan-3-versi.png" > /dev/null 2>&1
echo "shot: 06-pengaturan-3-versi"

# --- 07: alat publik #/analisa + panduan ---
$AB open "http://localhost:3000/#/analisa" > /dev/null 2>&1
$AB wait 2500 > /dev/null 2>&1
$AB screenshot "$OUT/07-analisa-publik-panduan.png" > /dev/null 2>&1
echo "shot: 07-analisa-publik-panduan"

# --- 08: beranda ---
$AB open "http://localhost:3000/" > /dev/null 2>&1
$AB wait 2500 > /dev/null 2>&1
$AB screenshot "$OUT/08-beranda.png" > /dev/null 2>&1
echo "shot: 08-beranda"

# ============ MOBILE 390x844 ============
$AB set viewport 390 844 > /dev/null 2>&1

# --- 09: analisa butir mobile ---
$AB open "http://localhost:3000/#/guru" > /dev/null 2>&1
$AB wait 3000 > /dev/null 2>&1
$AB eval "(function(){const b=document.querySelector('button[title*=\"Kualitas tiap soal\"]');if(b)b.click();return 'ok'})()" > /dev/null 2>&1
$AB wait 2500 > /dev/null 2>&1
$AB screenshot "$OUT/09-analisa-butir-mobile.png" > /dev/null 2>&1
echo "shot: 09-analisa-butir-mobile"

# --- 10: materi mobile ---
$AB eval "(function(){const b=document.querySelector('button[title*=\"Materi pembelajaran\"]');if(b)b.click();return 'ok'})()" > /dev/null 2>&1
$AB wait 2500 > /dev/null 2>&1
$AB screenshot "$OUT/10-materi-mobile.png" > /dev/null 2>&1
echo "shot: 10-materi-mobile"

echo "selesai: $OUT"
