#!/bin/bash
# Tangkap baseline (SEBELUM perubahan) layout 2-kolom v4.7.0
cd /home/z/my-project
AB="agent-browser"
OUT=/home/z/my-project/.shots-v470
mkdir -p $OUT
SUF="${1:-before}"
rm -f $OUT/*-$SUF.png

$AB open about:blank > /dev/null 2>&1
$AB set viewport 1366 768 > /dev/null

# --- login guru (firebase tersimpan bila sudah login) ---
$AB open "http://localhost:3000/#/guru" > /dev/null 2>&1
$AB wait 3000 > /dev/null 2>&1
$AB eval "(function(){if(document.querySelector('#guru-username')){const setv=(el,v)=>{const s=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set;s.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));};setv(document.querySelector('#guru-username'),'guru');setv(document.querySelector('#guru-password'),'dian070399');const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Login');if(b)b.click();return 'login-dikirim'}return 'sudah-di-panel'})()" > /dev/null 2>&1
$AB wait 4000 > /dev/null 2>&1

# --- beranda ---
$AB open "http://localhost:3000/" > /dev/null 2>&1
$AB wait 2500 > /dev/null 2>&1
$AB screenshot "$OUT/01-beranda-$SUF.png" > /dev/null 2>&1
echo "shot: 01-beranda-$SUF"

# --- kelas 7 ---
$AB open "http://localhost:3000/#/kelas/7" > /dev/null 2>&1
$AB wait 3000 > /dev/null 2>&1
$AB screenshot "$OUT/02-kelas7-$SUF.png" > /dev/null 2>&1
echo "shot: 02-kelas7-$SUF"

# --- dashboard guru ---
$AB open "http://localhost:3000/#/guru" > /dev/null 2>&1
$AB wait 3000 > /dev/null 2>&1
$AB eval "(function(){const b=document.querySelector('button[title=\"Dashboard\"]');if(b)b.click();return 'ok'})()" > /dev/null 2>&1
$AB wait 2500 > /dev/null 2>&1
$AB screenshot "$OUT/03-dashboard-$SUF.png" > /dev/null 2>&1
echo "shot: 03-dashboard-$SUF"

# --- pengaturan kelas (tab Pengaturan) ---
$AB eval "(function(){const b=document.querySelector('button[title=\"Pengaturan\"]');if(b)b.click();return 'ok'})()" > /dev/null 2>&1
$AB wait 2800 > /dev/null 2>&1
$AB screenshot "$OUT/04-pengaturan-$SUF.png" > /dev/null 2>&1
echo "shot: 04-pengaturan-$SUF"

# --- buka kunci (tab Buka Kunci) ---
$AB eval "(function(){const b=document.querySelector('button[title=\"Buka Kunci\"]');if(b)b.click();return 'ok'})()" > /dev/null 2>&1
$AB wait 2800 > /dev/null 2>&1
$AB screenshot "$OUT/05-kunci-$SUF.png" > /dev/null 2>&1
echo "shot: 05-kunci-$SUF"

pkill -f agent-browser 2>/dev/null
echo "selesai: $OUT/*-$SUF.png"
