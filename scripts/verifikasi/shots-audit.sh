#!/bin/bash
# Audit layout v4.5.0 → pra-refine: tangkap semua halaman utama
# desktop 1366×768 (laptop guru) + mobile 390×844 (HP siswa).
# CATATAN:
# - path screenshot HARUS absolut (daemon resolve relatif ke CWD-nya)
# - eval HARUS ekspresi tunggal (tanpa `; 'ok'` — wrapper memakai
#   expression-eval → SyntaxError Unexpected token ';')
# - tab panel guru dipilih via atribut title yang unik per tab
cd /home/z/my-project
AB="agent-browser"
OUT=/home/z/my-project/.shots-audit
mkdir -p $OUT
rm -f $OUT/*.png

$AB open about:blank > /dev/null 2>&1
$AB set viewport 1366 768 > /dev/null

# ===== 1. LOGIN SPLIT (desktop) — pastikan logout =====
$AB open "http://localhost:3000/#/guru" > /dev/null 2>&1
$AB wait 2500 > /dev/null 2>&1
$AB eval "localStorage.removeItem('materi-mtk-guru-v1') || 'bersih'" > /dev/null 2>&1
$AB reload > /dev/null 2>&1
$AB wait 3000 > /dev/null 2>&1
$AB screenshot $OUT/01-login-1366.png > /dev/null 2>&1
echo "shot: login"

# ===== 2. LOGIN GURU =====
$AB eval "(function(){const setv=(el,v)=>{const s=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set;s.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));};const u=document.querySelector('#guru-username');const p=document.querySelector('#guru-password');if(u)setv(u,'guru');if(p)setv(p,'dian070399');return u?'form-terisi':'form-tidak-ada'})()" 2>&1
$AB eval "(function(){const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Login');if(b)b.click();return b?'klik-login':'tomblol-login-hilang'})()" 2>&1
$AB wait 4500 > /dev/null 2>&1
$AB eval "document.body.innerText.includes('Dashboard') ? 'LOGIN-OK' : 'LOGIN-GAGAL'" 2>&1

# ===== 3–10. TAB PANEL GURU (1366) — klik via title unik =====
shot_tab() {
  local TITLE="$1" FILE="$2" LAMA="${3:-2800}"
  $AB eval "(function(){const b=document.querySelector('button[title=\"$TITLE\"]');if(b)b.click();return b?'ok':'tab-hilang'})()" 2>&1
  $AB wait $LAMA > /dev/null 2>&1
  $AB screenshot "$OUT/$FILE" > /dev/null 2>&1
  echo "shot: $FILE"
}
shot_tab "Ringkasan pengerjaan soal"              "02-guru-dashboard.png" 3200
shot_tab "Buat draf materi & soal dengan AI"      "03-guru-generate.png"
shot_tab "Materi pembelajaran tiap bab"           "04-guru-materi.png"
shot_tab "Soal latihan & ulangan"                 "05-guru-latihan.png"
shot_tab "Rekap nilai — filter kolom & ekspor"    "06-guru-nilai.png" 3500
shot_tab "Kualitas tiap soal: P, daya pembeda, validitas & reliabilitas" "07-guru-analisa.png"
shot_tab "Distribusi nilai, grafik & analisa per kelas, latihan & siswa" "08-guru-statistik.png" 3500
shot_tab "Identitas, backup & info web"           "09-guru-pengaturan.png"
# buka seksi Informasi Website (verifikasi changelog terpangkas)
$AB eval "(function(){const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('Informasi Website'));if(b)b.click();return b?'buka-info':'info-hilang'})()" 2>&1
$AB wait 1800 > /dev/null 2>&1
$AB eval "(function(){const el=[...document.querySelectorAll('*')].find(e=>e.children.length===0&&/versi tercatat/.test(e.textContent));if(el)el.scrollIntoView({block:'center'});return el?'fokus-info':'cari-gagal'})()" 2>&1
$AB wait 900 > /dev/null 2>&1
$AB screenshot $OUT/10-guru-info-versi.png > /dev/null 2>&1
echo "shot: info versi"

# ===== 11–14. HALAMAN PUBLIK (1366) — logout =====
$AB eval "localStorage.clear() || 'bersih'" > /dev/null 2>&1
$AB open "http://localhost:3000/#/" > /dev/null 2>&1
$AB eval "localStorage.clear() || 'bersih'" > /dev/null 2>&1
$AB reload > /dev/null 2>&1
$AB wait 2800 > /dev/null 2>&1
$AB screenshot $OUT/11-beranda-1366.png > /dev/null 2>&1
$AB open "http://localhost:3000/#/panduan" > /dev/null 2>&1; $AB wait 2200 > /dev/null 2>&1
$AB screenshot $OUT/12-panduan-1366.png > /dev/null 2>&1
$AB open "http://localhost:3000/#/analisa" > /dev/null 2>&1; $AB wait 2200 > /dev/null 2>&1
$AB screenshot $OUT/13-analisa-1366.png > /dev/null 2>&1
$AB open "http://localhost:3000/#/kelas/7" > /dev/null 2>&1; $AB wait 2800 > /dev/null 2>&1
$AB screenshot $OUT/14-kelas7-1366.png > /dev/null 2>&1
echo "shot: halaman publik selesai"

# ===== 15–16. MOBILE 390×844 (siswa) =====
$AB set viewport 390 844 > /dev/null 2>&1
$AB open "http://localhost:3000/#/" > /dev/null 2>&1; $AB wait 2600 > /dev/null 2>&1
$AB screenshot $OUT/15-beranda-mobile.png > /dev/null 2>&1
$AB open "http://localhost:3000/#/kelas/7" > /dev/null 2>&1; $AB wait 2800 > /dev/null 2>&1
$AB screenshot $OUT/16-kelas7-mobile.png > /dev/null 2>&1
echo "shot: mobile selesai"
ls $OUT/ | wc -l
