#!/bin/bash
# ============================================================
# UJI E2E v4.1.0 — pratinjau PDF besar + analisa lanskap.
# Produksi lokal: http://localhost:3000 (server hasil build baru).
# AMAN untuk data produksi:
#   • analisa mandiri memakai data contoh LOKAL (tanpa tulis Firestore)
#   • unduhan PDF/Excel hanya menangkap nama berkas (spy anchor)
#   • dialog ekspor soal dibuka lalu DITUTUP (produksi tak tersentuh)
# Jalankan: bash scripts/e2e/uji-v410.sh
# ============================================================
BASE="http://localhost:3000"
# Sesi terisolasi PENUH (profil browser baru) — cache HTTP/SW sesi
# lama memuat chunk v4.0.0 yang sudah tak ada di disk → harus bersih.
export AGENT_BROWSER_SESSION="uji-v410"
PASS=0; FAIL=0
ok()  { PASS=$((PASS+1)); echo "  ok: $1"; }
fail(){ FAIL=$((FAIL+1)); echo "  GAGAL: $1"; }
cek() { if [ "$2" = "1" ]; then ok "$1"; else fail "$1"; fi; }
val() { agent-browser eval "$1" 2>/dev/null | tail -1 | tr -d '"'; }
kbd() { agent-browser eval "$1" >/dev/null 2>&1; }

echo "── 1. Versi 4.1.0 (sesi browser segar) ──"
agent-browser open "$BASE/#/" >/dev/null
agent-browser wait --load networkidle >/dev/null
agent-browser errors --clear >/dev/null 2>&1
V=$(val "fetch('/sw.js').then(r=>r.text()).then(t=>(t.match(/v4\.1\.0/)||['TIDAK'])[0])")
cek "service worker v4.1.0 (dapat: $V)" "$([ "$V" = "v4.1.0" ] && echo 1 || echo 0)"
# pastikan halaman merujuk chunk JS baru (bukan sisa cache lama)
CH=$(val "fetch('/').then(r=>r.text()).then(t=>{const m=[...t.matchAll(/src=\"([^\"]+\.js)\"/g)].map(x=>x[1]).filter(s=>s.includes('/chunks/')); return m.length>0?'1':'0'})")
cek "HTML merujuk chunk baru" "$CH"
sleep 0.5

echo "── 2. Analisa mandiri → HasilAnalisa ──"
agent-browser open "$BASE/#/analisa" >/dev/null
agent-browser wait --load networkidle >/dev/null
sleep 1.2
kbd "(()=>{const b=[...document.querySelectorAll('[role=tab]')].find(x=>/Input Langsung/.test(x.innerText)); b?.click(); return 1})()"
sleep 0.6
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.includes('Isi Contoh Data')); b?.click(); return 1})()"
sleep 0.8
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.includes('Hitung Analisa Butir')); b?.click(); return 1})()"
sleep 1.4
cek "hasil analisa tampil" "$(val "document.body.innerText.includes('Penjelasan Hasil Analisa') ? '1' : '0'")"
cek "tombol kini berlabel 'Pratinjau PDF'" "$(val "[...document.querySelectorAll('button')].some(b=>b.innerText.includes('Pratinjau PDF')) ? '1' : '0'")"

echo "── 3. Dialog pratinjau PDF besar + byte LANDSKAP ──"
kbd "(()=>{window.__dl=[]; const oc=HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click=function(){window.__dl.push(this.download); return oc.call(this)}; return 1})()"
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.includes('Pratinjau PDF')); b?.click(); return 1})()"
sleep 2.2
cek "dialog pratinjau terbuka (judul)" "$(val "document.body.innerText.includes('Pratinjau Analisa Butir Soal') ? '1' : '0'")"
cek "iframe blob tampil (preview hidup)" "$(val "(()=>{const f=document.querySelector('iframe'); return f && f.src.startsWith('blob:') && f.title.includes('Analisa') ? '1':'0'})()")"
cek "tombol Unduh/Cetak/Tab Baru tersedia" "$(val "(()=>{const t=document.body.innerText; return t.includes('Unduh PDF')&&t.includes('Cetak')&&t.includes('Tab Baru')?'1':'0'})()")"
# baca byte PDF dari blob URL pratinjau → MediaBox harus LANDSKAP
MBOX=$(val "(async()=>{const f=document.querySelector('iframe'); if(!f) return 'TIDAK-ADA'; const r=await fetch(f.src); const b=new Uint8Array(await r.arrayBuffer()); const s=new TextDecoder('latin1').decode(b); return s.includes('/MediaBox [0 0 841.89 595.28]')?'LANSKAP':'POTRET';})()")
cek "byte pratinjau = A4 LANDSKAP (dapat: $MBOX)" "$([ "$MBOX" = "LANSKAP" ] && echo 1 || echo 0)"
HEX=$(val "(async()=>{const f=document.querySelector('iframe'); if(!f) return '0'; const r=await fetch(f.src); const s=new TextDecoder('latin1').decode(new Uint8Array(await r.arrayBuffer())); const heks='Kategori r'.split('').map(c=>c.charCodeAt(0).toString(16).padStart(2,'0')).join(''); return s.includes(heks)||s.includes(heks.toUpperCase())?'1':'0';})()")
cek "kolom 'Kategori r' terenkode di byte pratinjau" "$HEX"

echo "── 4. Unduh dari dialog pratinjau ──"
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.trim().includes('Unduh PDF')); b?.click(); return 1})()"
sleep 1.2
NAMA=$(val "JSON.stringify(window.__dl)")
echo "    nama berkas: $NAMA"
cek "unduh dari pratinjau: nama 'Analisa-*.pdf'" "$(val "window.__dl.length===1 && window.__dl[0].startsWith('Analisa-') && window.__dl[0].endsWith('.pdf') ? '1' : '0'")"
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.getAttribute('aria-label')==='Tutup pratinjau'); b?.click(); return 1})()"
sleep 0.6
cek "dialog pratinjau tertutup" "$(val "document.body.innerText.includes('Pratinjau Analisa Butir Soal') ? '0' : '1'")"

echo "── 5. Regresi: Ekspor Excel langsung tetap jalan ──"
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.trim()==='Ekspor Excel'); b?.click(); return 1})()"
sleep 2
cek "ekspor Excel unduhan nama 'Analisa-*.xlsx'" "$(val "window.__dl.length===2 && window.__dl[1].endsWith('.xlsx') ? '1' : '0'")"

echo "── 6. Login guru → pratinjau lembar soal ──"
agent-browser open "$BASE/#/guru" >/dev/null
agent-browser wait --load networkidle >/dev/null
sleep 1.2
agent-browser find first "input" fill "guru" >/dev/null 2>&1
agent-browser find first "input[type=password]" fill "dian070399" >/dev/null 2>&1
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.trim()==='Login'); b?.click(); return 1})()"
sleep 2.6
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.trim()==='Latihan'); b?.click(); return 1})()"
sleep 2.5
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>(x.getAttribute('aria-label')||'').startsWith('Ekspor soal')); b?.click(); return 1})()"
sleep 1.2
cek "dialog 'Ekspor Soal' terbuka" "$(val "document.body.innerText.includes('Ekspor Soal') ? '1' : '0'")"
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.trim()==='PDF'); b?.click(); return 1})()"
sleep 2.2
cek "pratinjau lembar soal terbuka (iframe blob)" "$(val "(()=>{const f=document.querySelector('iframe'); return f && f.src.startsWith('blob:') && f.title.includes('Soal') ? '1':'0'})()")"
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.getAttribute('aria-label')==='Tutup pratinjau'); b?.click(); return 1})()"
sleep 0.5
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.trim()==='Tutup'); b?.click(); return 1})()"
sleep 0.5

echo "── 7. Galat konsol & halaman ──"
E=$(agent-browser errors 2>/dev/null | tail -1)
cek "0 galat konsol/halaman (dapat: ${E:0:20}…)" "$([ -z "$E" ] && echo 1 || echo 0)"

echo ""
echo "══════════════════════════════"
echo "LULUS: $PASS · GAGAL: $FAIL"
[ "$FAIL" = "0" ]
