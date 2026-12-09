#!/bin/bash
# E2E + tangkapan layar v3.14.0 — desain 2D flat (tanpa shadow),
# footer seragam, keterangan parameter sebelum analisa, dialog
# ekspor ringkas, teks dipersingkat.
cd /home/z/my-project
AB="agent-browser"
OUT=download/v3140
mkdir -p $OUT

# ---------- profil bersih ----------
$AB open about:blank > /dev/null 2>&1
$AB set viewport 1280 900 > /dev/null

# ===== 1. BERANDA terang (desktop) =====
$AB open http://localhost:3000/
$AB eval "localStorage.clear(); 'ok'" > /dev/null
$AB reload
$AB wait --load networkidle
$AB wait 1800
$AB screenshot $OUT/01-beranda.png
echo "shot: beranda"

# scroll ke footer — cek footer minimalis seragam
$AB scroll down 700
$AB wait 600
$AB screenshot $OUT/02-beranda-footer.png

# ===== 2. BERANDA mode gelap =====
$AB eval "document.documentElement.classList.add('dark'); document.documentElement.classList.add('dark')" > /dev/null
$AB eval "localStorage.setItem('lift-theme','dark'); 'ok'" > /dev/null
$AB reload
$AB wait --load networkidle
$AB wait 1500
$AB screenshot $OUT/03-beranda-dark.png
$AB eval "localStorage.removeItem('lift-theme'); 'ok'" > /dev/null

# ===== 3. BERANDA mobile 390px =====
$AB set viewport 390 844 > /dev/null
$AB reload
$AB wait --load networkidle
$AB wait 1200
$AB screenshot $OUT/04-beranda-mobile.png
$AB set viewport 1280 900 > /dev/null

# ===== 4. ALAT ANALISA PUBLIK — keterangan parameter (template) =====
$AB open "http://localhost:3000/#/analisa"
$AB wait --load networkidle
$AB wait 1500
$AB screenshot $OUT/05-analisa-template.png

# buka kartu keterangan parameter
$AB eval "document.querySelector('details summary')?.click(); 'ok'" > /dev/null
$AB wait 500
$AB screenshot $OUT/06-analisa-keterangan-buka.png

# ===== 5. ALAT ANALISA — input langsung =====
$AB eval "document.querySelectorAll('[role=tab]').length; 'x'" > /dev/null
$AB click "text=Input Langsung di Web" > /dev/null 2>&1 || $AB eval "([...document.querySelectorAll('button')].find(b=>b.textContent.includes('Input Langsung'))?.click(); 'ok')" > /dev/null
$AB wait 800
$AB screenshot $OUT/07-analisa-langsung.png
# isi contoh data → hitung → hasil analisa
$AB eval "([...document.querySelectorAll('button')].find(b=>b.textContent.includes('Isi Contoh Data'))?.click(); 'ok')" > /dev/null
$AB wait 400
$AB eval "window.scrollTo(0, document.body.scrollHeight); 'ok'" > /dev/null
$AB eval "([...document.querySelectorAll('button')].find(b=>b.textContent.includes('Hitung Analisa Butir'))?.click(); 'ok')" > /dev/null
$AB wait 1200
$AB screenshot $OUT/08-analisa-hasil.png

# ===== 6. PANEL GURU — login =====
$AB open http://localhost:3000/
$AB wait --load networkidle
$AB wait 1200
$AB eval "([...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Login')?.click(); 'ok')" > /dev/null
$AB wait 1200
$AB eval "document.querySelector('input[id*=user], input[type=text]')?.value" > /dev/null
$AB fill "input#username, input[name=username]" "guru" > /dev/null 2>&1 || $AB eval "const i=[...document.querySelectorAll('input')]; i[0].focus(); 'ok'" > /dev/null
$AB eval "
const ins=[...document.querySelectorAll('input')];
const setv=(el,v)=>{const s=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set;s.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));};
setv(ins[0],'guru'); setv(ins[1],'dian070399'); 'ok'" > /dev/null
$AB eval "([...document.querySelectorAll('button')].find(b=>b.textContent.includes('Masuk'))?.click(); 'ok')" > /dev/null
$AB wait 3000
$AB screenshot $OUT/09-guru-dashboard.png

# ===== 7. TAB ANALISA BUTIR — sumber web + keterangan =====
$AB eval "([...document.querySelectorAll('button,[role=tab]')].find(b=>b.textContent.trim()==='Analisa Butir')?.click(); 'ok')" > /dev/null
$AB wait 2000
$AB screenshot $OUT/10-guru-analisa-web.png
# buka keterangan parameter di kartu web
$AB eval "document.querySelector('details summary')?.click(); 'ok'" > /dev/null
$AB wait 500
$AB screenshot $OUT/11-guru-analisa-keterangan.png

# ===== 8. TAB LATIHAN — dialog ekspor soal (teks keterangan dihapus) =====
$AB eval "([...document.querySelectorAll('button,[role=tab]')].find(b=>b.textContent.trim()==='Latihan')?.click(); 'ok')" > /dev/null
$AB wait 2000
$AB eval "const b=[...document.querySelectorAll('button')].find(x=>x.getAttribute('aria-label')?.includes('Ekspor')||x.title?.includes('Ekspor')||x.textContent.includes('Ekspor')); b?.click(); 'ok'" > /dev/null
$AB wait 800
$AB screenshot $OUT/12-dialog-ekspor.png

# ===== 9. HALAMAN MATERI — 2D flat =====
$AB open "http://localhost:3000/#/kelas/7"
$AB wait --load networkidle
$AB wait 1500
$AB eval "([...document.querySelectorAll('button')].find(b=>b.textContent.includes('Baca materi')||b.getAttribute('aria-label')?.includes('Baca materi'))?.click(); 'ok')" > /dev/null
$AB wait 2500
$AB screenshot $OUT/13-materi.png
$AB scroll down 500
$AB wait 500
$AB screenshot $OUT/14-materi-tengah.png

# ===== 10. PANDUAN — footer seragam =====
$AB open "http://localhost:3000/#/panduan"
$AB wait --load networkidle
$AB wait 1800
$AB eval "window.scrollTo(0, document.body.scrollHeight); 'ok'" > /dev/null
$AB wait 600
$AB screenshot $OUT/15-panduan-footer.png

# konsol error?
$AB eval "window.__errs?.length ?? 0" > /dev/null 2>&1
echo "SELESAI — bukti di download/v3140/"
