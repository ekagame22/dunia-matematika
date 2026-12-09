#!/bin/bash
# ============================================================
# UJI E2E POSISI DROPDOWN v3.16.1 (v3 — pemicu selalu TERLIHAT)
# Kunci: `set viewport` (bukan `viewport`), klik mouse SUNGGUHAN
# (fokus nyata), gulir dihitung dari posisi absolut pemicu.
# PASS-rule: BAWH gap 4±1.5 / ATAS gapAtas 4±1.5 / dalamViewport.
# ============================================================
SESS="${AGENT_BROWSER_SESSION:?set AGENT_BROWSER_SESSION dulu}"
URL="http://localhost:3000/#/analisa"

pasang() { # $1=aria pemicu, $2=persen tinggi viewport utk posisi pemicu (0-100)
agent-browser eval "(() => {
  const el = document.querySelector('button[aria-label=\"$1\"]');
  const absTop = el.getBoundingClientRect().top + scrollY;
  scrollTo({ top: Math.max(0, absTop - innerHeight * $2 / 100), behavior: 'instant' });
  return 'pemicu@$2% scrollY=' + Math.round(scrollY);
})()" | tail -1
sleep 0.5
}

ukur() {
cat <<EOF | agent-browser eval --stdin
(() => {
  const t = document.querySelector('button[aria-label=\"$1\"]');
  if (!t) return { GAGAL: 'pemicu tidak ada: $1' };
  const r = t.getBoundingClientRect();
  const semua = [...document.querySelectorAll('body > div[role="listbox"]')];
  if (semua.length === 0) return { GAGAL: 'panel tidak terbuka: $1' };
  const q = semua[semua.length - 1].getBoundingClientRect();
  const gapBawah = +(q.top - r.bottom).toFixed(1);
  const gapAtas = +(r.top - q.bottom).toFixed(1);
  const arah = q.top >= r.bottom ? 'BAWAH' : 'ATAS';
  return {
    pemicu: '$1', arah,
    gap: arah === 'BAWAH' ? gapBawah : gapAtas,
    LULUS_GAP: arah === 'BAWAH' ? Math.abs(gapBawah - 4) <= 1.5 : Math.abs(gapAtas - 4) <= 1.5,
    dLeft: +(q.left - r.left).toFixed(1),
    panelW: +q.width.toFixed(1), pemicuW: +r.width.toFixed(1),
    scrollY: Math.round(scrollY), vh: innerHeight, vw: innerWidth,
    dalamViewport: q.top >= -0.5 && q.bottom <= innerHeight + 0.5 && q.left >= -0.5 && q.right <= innerWidth + 0.5,
    LULUS_POSISI: (arah === 'BAWAH' ? Math.abs(gapBawah - 4) <= 1.5 : Math.abs(gapAtas - 4) <= 1.5)
      && q.top >= -0.5 && q.bottom <= innerHeight + 0.5 && q.left >= -0.5 && q.right <= innerWidth + 0.5,
  };
})()
EOF
}

buka() { agent-browser click "button[aria-label=\"$1\"]" 2>&1 | tail -1; sleep 0.4; }
tutup() { agent-browser press Escape >/dev/null 2>&1; sleep 0.3; }

echo "═══ SIAPKAN: viewport 1280x800, tab Input Langsung, 12 baris ═══"
agent-browser set viewport 1280 800 >/dev/null
agent-browser open "$URL" >/dev/null; sleep 2
agent-browser eval "[...document.querySelectorAll('[role=\"tab\"]')].find(t=>t.textContent.includes('Input Langsung'))?.click()" >/dev/null
sleep 0.6
for i in $(seq 1 7); do agent-browser eval "document.querySelector('button[aria-label=\"Tambah Jumlah soal\"]')?.click()" >/dev/null; done
sleep 0.4

echo; echo "═══ A. Panel di BAWAH — baris 1 @30% layar (tanpa gulir besar) ═══"
pasang "Jenis soal nomor 1" 30
buka "Jenis soal nomor 1"; ukur "Jenis soal nomor 1"; tutup

echo; echo "═══ B. GULIR DALAM (bug lama!) — baris 10 @40% layar ═══"
pasang "Jenis soal nomor 10" 40
buka "Jenis soal nomor 10"; ukur "Jenis soal nomor 10"; tutup

echo; echo "═══ C. FLIP KE ATAS — baris 4 @85% layar (ruang bawah sempit) ═══"
pasang "Jenis soal nomor 4" 85
buka "Jenis soal nomor 4"; ukur "Jenis soal nomor 4"
agent-browser screenshot /home/z/my-project/download/v3161/01-flip-atas-presisi.png >/dev/null; tutup

echo; echo "═══ D. PANEL SEMPIT 90px — kunci PG baris 5 @45% layar ═══"
pasang "Kunci soal nomor 5" 45
buka "Kunci soal nomor 5"; ukur "Kunci soal nomor 5"; tutup

echo; echo "═══ E. PAPAN TIK — klik nyata, ArrowDown buka + 2x panah + Enter ═══"
pasang "Jenis soal nomor 2" 35
agent-browser click "button[aria-label=\"Jenis soal nomor 2\"]" >/dev/null; sleep 0.4
agent-browser eval "[...document.querySelectorAll('body > div[role=\"listbox\"]')].length ? 'PANEL_TERBUKA' : 'GAGAL_BUKA'" | tail -1
agent-browser press ArrowDown >/dev/null; sleep 0.2
agent-browser eval "document.querySelector('body > div[role=\"listbox\"] [data-aktif=\"true\"] span')?.textContent || 'TIDAK_ADA'" | tail -1
agent-browser press ArrowDown >/dev/null; sleep 0.2
agent-browser eval "document.querySelector('body > div[role=\"listbox\"] [data-aktif=\"true\"] span')?.textContent || 'TIDAK_ADA'" | tail -1
agent-browser press Enter >/dev/null; sleep 0.45
agent-browser eval "(() => {
  const v = document.querySelector('button[aria-label=\"Jenis soal nomor 2\"] > span')?.textContent;
  const buka = document.querySelectorAll('body > div[role=\"listbox\"]').length;
  return 'terpilih=' + v + (buka ? ' MASIH_BUKA' : ' TERTUTUP_OK');
})()" | tail -1
# kembalikan ke pg agar data rapi
agent-browser click "button[aria-label=\"Jenis soal nomor 2\"]" >/dev/null; sleep 0.35
agent-browser eval "document.querySelector('body > div[role=\"listbox\"] button[role=\"option\"]')?.click()" >/dev/null; sleep 0.3

echo; echo "═══ F. ESCAPE & KLIK-LUAR menutup (klik nyata → fokus di pemicu) ═══"
agent-browser click "button[aria-label=\"Jenis soal nomor 2\"]" >/dev/null; sleep 0.4
agent-browser press Escape >/dev/null; sleep 0.3
agent-browser eval "document.querySelectorAll('body > div[role=\"listbox\"]').length ? 'GAGAL_ESC' : 'ESC_OK'" | tail -1
agent-browser click "button[aria-label=\"Jenis soal nomor 2\"]" >/dev/null; sleep 0.4
agent-browser click "h1" >/dev/null 2>&1 || agent-browser eval "document.querySelector('h1')?.dispatchEvent(new MouseEvent('mousedown', {bubbles:true}))" >/dev/null
sleep 0.3
agent-browser eval "document.querySelectorAll('body > div[role=\"listbox\"]').length ? 'GAGAL_KLIKLUAR' : 'KLIKLUAR_OK'" | tail -1

echo; echo "═══ G. MOBILE 390x844 — baris 1, panel wajib utuh & menempel ═══"
agent-browser set viewport 390 844 >/dev/null; sleep 0.5
pasang "Jenis soal nomor 1" 35
buka "Jenis soal nomor 1"; ukur "Jenis soal nomor 1"
agent-browser screenshot /home/z/my-project/download/v3161/02-mobile-390.png >/dev/null; tutup

echo; echo "═══ H. MODE GELAP mobile — dropdown terbuka ═══"
agent-browser set media dark >/dev/null; sleep 0.4
pasang "Kunci soal nomor 3" 40
buka "Kunci soal nomor 3"
agent-browser screenshot /home/z/my-project/download/v3161/03-gelap-mobile.png >/dev/null
ukur "Kunci soal nomor 3"; tutup
agent-browser set media light >/dev/null
agent-browser set viewport 1280 800 >/dev/null

echo; echo "═══ I. GALAT KONSOL ═══"
agent-browser console 2>&1 | tail -6
echo "═══ SELESAI ═══"
