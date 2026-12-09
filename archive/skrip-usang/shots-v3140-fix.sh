#!/bin/bash
# Ambil ulang shot v3.14 yang gagal: input langsung flow, dialog
# ekspor soal, beranda segar (SW baru aktif) + dark mode.
cd /home/z/my-project
AB="agent-browser"
OUT=download/v3140

$AB set viewport 1280 900 > /dev/null

# ===== 1. BERANDA segar (SW v3.14 aktif) =====
$AB open http://localhost:3000/
$AB wait --load networkidle
$AB wait 2000
$AB screenshot $OUT/01-beranda.png
$AB scroll down 700
$AB wait 500
$AB screenshot $OUT/02-beranda-footer.png

# ===== 2. Dark mode =====
$AB eval "(() => { localStorage.setItem('lift-theme','dark'); return 'ok'; })()" > /dev/null
$AB reload
$AB wait --load networkidle
$AB wait 1800
$AB screenshot $OUT/03-beranda-dark.png
$AB eval "(() => { localStorage.removeItem('lift-theme'); return 'ok'; })()" > /dev/null

# ===== 3. ANALISA: input langsung → hasil =====
$AB open "http://localhost:3000/#/analisa"
$AB wait --load networkidle
$AB wait 1800
$AB eval "(() => { const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('Input Langsung')); if(b){b.click(); return 'klik-ok';} return 'tidak-ada'; })()"
$AB wait 1000
$AB screenshot $OUT/07-analisa-langsung.png
$AB eval "(() => { const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('Isi Contoh Data')); if(b){b.click(); return 'ok';} return 'x'; })()"
$AB wait 500
$AB eval "(() => { window.scrollTo(0, document.body.scrollHeight); return 'ok'; })()" > /dev/null
$AB eval "(() => { const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('Hitung Analisa Butir')); if(b){b.click(); return 'ok';} return 'x'; })()"
$AB wait 1500
$AB screenshot $OUT/08-analisa-hasil.png

# ===== 4. PANEL GURU: login → latihan → dialog ekspor =====
$AB open http://localhost:3000/
$AB wait --load networkidle
$AB wait 1500
$AB eval "(() => { const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Login'); if(b){b.click(); return 'ok';} return 'x'; })()"
$AB wait 1500
$AB eval "(() => { const ins=[...document.querySelectorAll('input')]; const setv=(el,v)=>{const s=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set;s.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));}; if(ins.length>=2){setv(ins[0],'guru');setv(ins[1],'dian070399');return 'isi-ok';} return 'x:'+ins.length; })()"
$AB wait 400
$AB eval "(() => { const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('Masuk')); if(b){b.click(); return 'ok';} return 'x'; })()"
$AB wait 3500
$AB screenshot $OUT/09-guru-dashboard.png

# tab latihan → tombol ekspor pertama
$AB eval "(() => { const b=[...document.querySelectorAll('button,[role=tab]')].find(x=>x.textContent.trim()==='Latihan'); if(b){b.click(); return 'ok';} return 'x'; })()"
$AB wait 2200
$AB eval "(() => { const b=[...document.querySelectorAll('button')].find(x=>(x.getAttribute('aria-label')||'').includes('Ekspor')||(x.title||'').includes('Ekspor')); if(b){b.click(); return 'ekspor-ok';} return 'x'; })()"
$AB wait 900
$AB screenshot $OUT/12-dialog-ekspor.png

# tab analisa butir — keterangan sumber web
$AB eval "(() => { const b=[...document.querySelectorAll('button,[role=tab]')].find(x=>x.textContent.trim()==='Analisa Butir'); if(b){b.click(); return 'ok';} return 'x'; })()"
$AB wait 2000
$AB screenshot $OUT/10-guru-analisa-web.png

echo "SELESAI-ULANG"
