#!/bin/bash
# Ukur transfer nyata: sesi terpisah, SW dilepas + cache dibersihkan, lalu reload.
PORT="$1"; LABEL="$2"; SESS="$3"
ab() { agent-browser --session "$SESS" "$@"; }
ab open "about:blank" >/dev/null 2>&1
ab open "http://localhost:$PORT/#/" >/dev/null 2>&1
sleep 3
ab eval "navigator.serviceWorker.getRegistrations().then(rs=>Promise.all(rs.map(r=>r.unregister()))).then(async()=>{const k=await caches.keys();await Promise.all(k.map(n=>caches.delete(n)));localStorage.clear();return 'sw-lepas'})" >/dev/null 2>&1
sleep 1
ab open "about:blank" >/dev/null 2>&1
sleep 1

ukur() {
  ab open "http://localhost:$PORT/$1" >/dev/null 2>&1
  ab wait --load networkidle >/dev/null 2>&1
  sleep 3.5
  ab eval "(()=>{const r=performance.getEntriesByType('resource'); const js=r.filter(e=>e.name.endsWith('.js')); return JSON.stringify({n_js:js.length, kb_js:Math.round(js.reduce((a,e)=>a+(e.transferSize||e.encodedBodySize||0),0)/1024), kb_all:Math.round(r.reduce((a,e)=>a+(e.transferSize||e.encodedBodySize||0),0)/1024), dari_cache:r.filter(e=>(e.transferSize||0)===0).length})})()" 2>/dev/null | python3 -c "import sys,re; s=sys.stdin.read(); m=re.search(r'\{.*\}', s, re.S); print(m.group(0) if m else s.strip()[:150])"
}

echo "== $LABEL =="
echo "  beranda : $(ukur '#/')"
echo "  analisa : $(ukur '#/analisa')"
echo "  hub7    : $(ukur '#/kelas/7')"
