#!/bin/bash
# ============================================================
# UJI E2E v4.0.0 — detak timer HUD, dynamic import ekspor,
# editor soal memo, nama berkas singkat, versi, 0 galat.
# Produksi lokal: http://localhost:3000 (server hasil build baru).
# AMAN untuk data produksi:
#   • editor soal dites lalu DIBATALKAN (tidak disimpan)
#   • timer dipasang → dipratinjau → DIKOSONGKAN kembali
#   • pratinjau mode guru tidak mengirim hasil apa pun
# Jalankan: bash scripts/e2e/uji-v400.sh
# ============================================================
BASE="http://localhost:3000"
PASS=0; FAIL=0
ok()  { PASS=$((PASS+1)); echo "  ok: $1"; }
fail(){ FAIL=$((FAIL+1)); echo "  GAGAL: $1"; }
cek() { if [ "$2" = "1" ]; then ok "$1"; else fail "$1"; fi; }
val() { agent-browser eval "$1" 2>/dev/null | tail -1 | tr -d '"'; }
kbd() { agent-browser eval "$1" >/dev/null 2>&1; }

echo "── 1. Versi 4.0.0 ──"
agent-browser open "$BASE/#/" >/dev/null
agent-browser wait --load networkidle >/dev/null
agent-browser errors --clear >/dev/null 2>&1
V=$(kbd_true=1; val "fetch('/sw.js').then(r=>r.text()).then(t=>(t.match(/v4\.0\.0/)||['TIDAK'])[0])")
cek "service worker v4.0.0 (dapat: $V)" "$([ "$V" = "v4.0.0" ] && echo 1 || echo 0)"

echo "── 2. Hub kelas 7 ──"
agent-browser open "$BASE/#/kelas/7" >/dev/null
agent-browser wait --load networkidle >/dev/null
sleep 1.5
cek "materi 'Bilangan Bulat' tampil" "$([ "$(val "document.body.innerText.includes('Bilangan Bulat') ? '1' : '0'")" = "1" ] && echo 1 || echo 0)"

echo "── 3. Analisa mandiri: dynamic import + nama berkas ──"
agent-browser open "$BASE/#/analisa" >/dev/null
agent-browser wait --load networkidle >/dev/null
sleep 1.2
kbd "(()=>{const b=[...document.querySelectorAll('[role=tab]')].find(x=>/Input Langsung/.test(x.innerText)); b?.click(); return 1})()"
sleep 0.6
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.includes('Isi Contoh Data')); b?.click(); return 1})()"
sleep 0.8
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.includes('Hitung Analisa Butir')); b?.click(); return 1})()"
sleep 1.4
cek "hasil analisa + Penjelasan tampil" "$(val "document.body.innerText.includes('Penjelasan Hasil Analisa') ? '1' : '0'")"
kbd "(()=>{window.__dl=[]; const oc=HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click=function(){window.__dl.push(this.download); return oc.call(this)}; return 1})()"
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.trim()==='Ekspor Excel'); b?.click(); return 1})()"
sleep 2
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.trim()==='Ekspor PDF'); b?.click(); return 1})()"
sleep 2
NAMA=$(val "JSON.stringify(window.__dl)")
echo "    nama berkas: $NAMA"
cek "ekspor analisa sukses (dynamic import)" "$(val "window.__dl.length >= 2 && window.__dl[0].startsWith('Analisa-') ? '1' : '0'")"

echo "── 4. Login guru ──"
agent-browser open "$BASE/#/guru" >/dev/null
agent-browser wait --load networkidle >/dev/null
sleep 1.2
agent-browser find first "input" fill "guru" >/dev/null 2>&1
agent-browser find first "input[type=password]" fill "dian070399" >/dev/null 2>&1
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.trim()==='Login'); b?.click(); return 1})()"
sleep 2.6
cek "login guru → panel Dashboard" "$(val "document.body.innerText.includes('Dashboard') ? '1' : '0'")"

echo "── 5. Timer HUD berdetak (pasang → pratinjau → kembalikan) ──"
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.trim()==='Latihan'); b?.click(); return 1})()"
sleep 1.6
KODE_AWAL=$(val "document.body.innerText.match(/Kode akses untuk siswa: ([A-Z0-9]{4})/)?.[1] ?? '?'")
TIMER_AWAL=$(val "/\\d+\\s*mnt/.test(document.body.innerText) ? 'ADA' : 'TIDAK'")
echo "    kondisi awal: kode=$KODE_AWAL timer-badge=$TIMER_AWAL"
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>/Ubah latihan/.test(x.getAttribute('aria-label')||'')); b?.click(); return 1})()"
sleep 1.8
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.includes('Pengaturan Pengerjaan')); b?.click(); return 1})()"
sleep 0.5
kbd "(()=>{const el=document.getElementById('latihan-timer'); const s=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; s.call(el,'5'); el.dispatchEvent(new Event('input',{bubbles:true})); return 1})()"
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.trim()==='Simpan'); b?.click(); return 1})()"
sleep 2.4
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>/Pratinjau soal/.test(x.getAttribute('aria-label')||'')); b?.click(); return 1})()"
sleep 2
ADA_TIMER=$(val "document.querySelector('[role=timer]') ? '1' : '0'")
if [ "$ADA_TIMER" = "1" ]; then
  T0=$(val "document.querySelector('[role=timer]').innerText.replace(/[^0-9:]/g,'')")
  sleep 2.4
  T1=$(val "document.querySelector('[role=timer]').innerText.replace(/[^0-9:]/g,'')")
  cek "timer HUD berdetak ($T0 → $T1)" "$([ -n "$T0" ] && [ "$T0" != "$T1" ] && echo 1 || echo 0)"
else
  fail "HUD tidak menampilkan countdown setelah timer dipasang"
fi
cek "kartu soal tampil (SOAL 1/)" "$(val "document.body.innerText.toUpperCase().includes('SOAL 1/') ? '1' : '0'")"
agent-browser find first "button[aria-label='Keluar dari pengerjaan']" click >/dev/null 2>&1
sleep 0.8
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.trim()==='Keluar'); b?.click(); return 1})()"
sleep 1.6

echo "── 6. Kembalikan timer produksi ──"
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>/Ubah latihan/.test(x.getAttribute('aria-label')||'')); b?.click(); return 1})()"
sleep 1.8
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.includes('Pengaturan Pengerjaan')); b?.click(); return 1})()"
sleep 0.5
kbd "(()=>{const el=document.getElementById('latihan-timer'); const s=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; s.call(el,''); el.dispatchEvent(new Event('input',{bubbles:true})); return 1})()"
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.trim()==='Simpan'); b?.click(); return 1})()"
sleep 2.4
cek "timer dikosongkan kembali (tersimpan)" "$(val "/tersimpan|Tersimpan/.test(document.body.innerText) && !/\\d+\\s*mnt/.test(document.body.innerText) ? '1' : '0'")"

echo "── 7. Editor soal memo: ketik + soal baru → BATAL ──"
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>/Ubah latihan/.test(x.getAttribute('aria-label')||'')); b?.click(); return 1})()"
sleep 1.8
N0=$(val "document.querySelectorAll('textarea[id^=\"lat-\"]').length")
kbd "(()=>{const ta=document.querySelector('textarea[id^=\"lat-0-prompt\"]'); const s=Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype,'value').set; s.call(ta, ta.value + ' [uji ketik v4]'); ta.dispatchEvent(new Event('input',{bubbles:true})); return 1})()"
sleep 0.6
cek "menget di soal #1 terbaca" "$(val "document.querySelector('textarea[id^=\"lat-0-prompt\"]').value.includes('[uji ketik v4]') ? '1' : '0'")"
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.includes('Soal Baru')); b?.click(); return 1})()"
sleep 0.8
N1=$(val "document.querySelectorAll('textarea[id^=\"lat-\"]').length")
cek "Soal Baru menambah kartu ($N0 → $N1)" "$([ "$N1" -gt "$N0" ] 2>/dev/null && echo 1 || echo 0)"
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.trim()==='Batal'); b?.click(); return 1})()"
sleep 0.8
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.trim()==='Ya, Batalkan'); b?.click(); return 1})()"
sleep 1.2
cek "draf dibatalkan — kembali ke daftar" "$(val "document.body.innerText.includes('Latihan & Ulangan') ? '1' : '0'")"

echo "── 8. Ekspor soal (dynamic import + nama singkat) ──"
kbd "(()=>{window.__dl=[]; const oc=HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click=function(){window.__dl.push(this.download); return oc.call(this)}; const b=[...document.querySelectorAll('button')].find(x=>/Ekspor soal/.test(x.getAttribute('aria-label')||'')); b?.click(); return 1})()"
sleep 1.2
cek "dialog ekspor soal terbuka" "$(val "document.body.innerText.includes('Soal + Kunci') ? '1' : '0'")"
kbd "(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.includes('Excel (.xlsx)')); b?.click(); return 1})()"
sleep 2.2
NAMA2=$(val "JSON.stringify(window.__dl)")
echo "    nama berkas: $NAMA2"
cek "lembar soal terunduh dengan nama Soal-kunci-…" "$(val "window.__dl.some(n=>n.startsWith('Soal-kunci-')) ? '1' : '0'")"
agent-browser press Escape >/dev/null 2>&1

echo "── 9. Galat halaman ──"
NERR=$(agent-browser errors --json 2>/dev/null | python3 -c "import sys,json; d=json.load(sys.stdin); print(len(d['data']['errors']))" 2>/dev/null || echo "?")
cek "0 galat halaman (dapat: $NERR)" "$([ "$NERR" = "0" ] && echo 1 || echo 0)"

echo ""
echo "════════ HASIL: $PASS lulus · $FAIL gagal ════════"
[ "$FAIL" = "0" ]
