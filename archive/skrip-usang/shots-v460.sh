#!/bin/bash
# Verifikasi visual v4.6.0 — halaman yang berubah:
# kepala seksi kanon (dashboard/generate/materi/latihan), tabel nilai,
# info versi (dipangkas + grid 2 kolom + kartu unggulan), beranda.
cd /home/z/my-project
AB="agent-browser"
OUT=/home/z/my-project/.shots-v460
mkdir -p $OUT
rm -f $OUT/*.png

$AB open about:blank > /dev/null 2>&1
$AB set viewport 1366 768 > /dev/null

# ===== login (sesi firebase tersimpan → langsung panel bila sudah login) =====
$AB open "http://localhost:3000/#/guru" > /dev/null 2>&1
$AB wait 3000 > /dev/null 2>&1
$AB eval "(function(){if(document.querySelector('#guru-username')){const setv=(el,v)=>{const s=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set;s.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));};setv(document.querySelector('#guru-username'),'guru');setv(document.querySelector('#guru-password'),'dian070399');const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Login');if(b)b.click();return 'login-dikirim'}return 'sudah-di-panel'})()" 2>&1
$AB wait 4000 > /dev/null 2>&1

shot_tab() {
  local TITLE="$1" FILE="$2" LAMA="${3:-2800}"
  $AB eval "(function(){const b=document.querySelector('button[title=\"$TITLE\"]');if(b)b.click();return b?'ok':'tab-hilang'})()" 2>&1
  $AB wait $LAMA > /dev/null 2>&1
  $AB screenshot "$OUT/$FILE" > /dev/null 2>&1
  echo "shot: $FILE"
}
shot_tab "Ringkasan pengerjaan soal"              "01-dashboard.png" 3200
shot_tab "Buat draf materi & soal dengan AI"      "02-generate.png"
shot_tab "Materi pembelajaran tiap bab"           "03-materi.png"
shot_tab "Soal latihan & ulangan"                 "04-latihan.png"
shot_tab "Rekap nilai — filter kolom & ekspor"    "05-nilai.png" 3500
shot_tab "Identitas, backup & info web"           "06-pengaturan.png"
$AB eval "(function(){const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('Informasi Website'));if(b)b.click();return b?'buka-info':'info-hilang'})()" 2>&1
$AB wait 1800 > /dev/null 2>&1
$AB eval "(function(){const el=[...document.querySelectorAll('*')].find(e=>e.children.length===0&&/versi tercatat/.test(e.textContent));if(el)el.scrollIntoView({block:'center'});return el?'fokus':'gagal'})()" 2>&1
$AB wait 900 > /dev/null 2>&1
$AB screenshot $OUT/07-info-versi.png > /dev/null 2>&1
echo "shot: info versi"

# ===== beranda desktop (nomor materi) =====
$AB eval "localStorage.clear() || 'bersih'" > /dev/null 2>&1
$AB open "http://localhost:3000/#/" > /dev/null 2>&1
$AB eval "localStorage.clear() || 'bersih'" > /dev/null 2>&1
$AB reload > /dev/null 2>&1
$AB wait 2800 > /dev/null 2>&1
$AB screenshot $OUT/08-beranda-1366.png > /dev/null 2>&1
echo "shot: beranda"

# ===== mobile: info versi satu kolom + beranda =====
$AB set viewport 390 844 > /dev/null 2>&1
$AB open "http://localhost:3000/#/" > /dev/null 2>&1
$AB wait 2600 > /dev/null 2>&1
$AB screenshot $OUT/09-beranda-mobile.png > /dev/null 2>&1
echo "shot: beranda mobile"
ls $OUT/ | wc -l
