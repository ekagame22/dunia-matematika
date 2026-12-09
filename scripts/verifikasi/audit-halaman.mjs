// Fungsi audit yang dijalankan DI DALAM halaman (dipakai bersama oleh
// audit-v600.mjs dan audit-v600-alur.mjs). Playwright menserialisasi
// sumber fungsi ini lewat page.evaluate — jangan merujuk variabel luar.
export function auditHalaman() {
  const vw = document.documentElement.clientWidth;
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const cx = canvas.getContext('2d', { willReadFrequently: true });
  const cache = new Map();
  const toRGBA = (c) => {
    if (!c) return { r: 0, g: 0, b: 0, a: 0 };
    let v = cache.get(c);
    if (v) return v;
    let m = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+)(%)?)?\s*\)$/.exec(c);
    if (m) {
      const a = m[4] === undefined ? 1 : m[5] ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
      v = { r: +m[1], g: +m[2], b: +m[3], a };
    } else {
      m = /^color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\)$/.exec(c);
      if (m) v = { r: +m[1] * 255, g: +m[2] * 255, b: +m[3] * 255, a: m[4] === undefined ? 1 : +m[4] };
      else {
        cx.clearRect(0, 0, 1, 1);
        cx.fillStyle = c;
        cx.fillRect(0, 0, 1, 1);
        const d = cx.getImageData(0, 0, 1, 1).data;
        v = { r: d[0], g: d[1], b: d[2], a: d[3] / 255 };
      }
    }
    cache.set(c, v);
    return v;
  };
  const mix = (t, b) => ({
    r: t.r * t.a + b.r * (1 - t.a),
    g: t.g * t.a + b.g * (1 - t.a),
    b: t.b * t.a + b.b * (1 - t.a),
    a: 1,
  });
  const lum = (c) => {
    const f = (x) => {
      x /= 255;
      return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  };
  const ratio = (a, b) => {
    const l1 = lum(a);
    const l2 = lum(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };
  const hex = (c) => '#' + [c.r, c.g, c.b].map((x) => Math.round(x).toString(16).padStart(2, '0')).join('');

  /** latar efektif: susun lapisan dari elemen ke leluhur sampai latar pekat */
  const latarEfektif = (el) => {
    const layers = [];
    let dasar = { r: 255, g: 255, b: 255, a: 1 };
    for (let e = el; e; e = e.parentElement) {
      const cs = getComputedStyle(e);
      const bg = toRGBA(cs.backgroundColor);
      const img = cs.backgroundImage;
      if (img && img !== 'none') {
        // hanya stopwarna dari segmen linear-gradient (radial/aurora diabaikan)
        const idx = img.indexOf('linear-gradient(');
        const seg = idx >= 0 ? img.slice(idx) : '';
        const stops = [...seg.matchAll(/rgba?\(([^)]+)\)/g)].map((s) => {
          const p = s[1].split(/[\s,/]+/).filter(Boolean).map(Number);
          return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
        });
        if (stops.length) {
          const n = stops.length;
          const avg = stops.reduce(
            (acc, s) => ({ r: acc.r + s.r / n, g: acc.g + s.g / n, b: acc.b + s.b / n, a: acc.a + s.a / n }),
            { r: 0, g: 0, b: 0, a: 0 },
          );
          layers.push(avg.a > 0 ? { ...avg, a: Math.min(1, avg.a * 1.6) } : bg);
        }
      } else if (bg.a > 0) {
        layers.push(bg);
      }
      if (e === document.documentElement) {
        dasar = bg.a > 0 ? bg : { r: 255, g: 255, b: 255, a: 1 };
        break;
      }
    }
    let out = dasar;
    for (let i = layers.length - 1; i >= 0; i--) out = mix(layers[i], out);
    return out;
  };

  const inc = (m, k, n = 1) => m.set(k, (m.get(k) ?? 0) + n);
  const seen = new WeakSet();
  const kontras = new Map(); // key → { fg, bg, ratio, n, samples, sizes, cls }
  const kecil = new Map(); // px → { n, samples }
  const token = {
    warnaTeks: new Map(),
    ukuran: new Map(),
    font: new Map(),
    berat: new Map(),
    latar: new Map(),
    border: new Map(),
    radius: new Map(),
    bayangan: new Map(),
  };
  const terlihat = (cs, el) => {
    if (cs.visibility === 'hidden' || cs.display === 'none') return false;
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  };
  const opaLeluhur = (el) => {
    let o = 1;
    for (let e = el; e; e = e.parentElement) o *= parseFloat(getComputedStyle(e).opacity || '1');
    return o;
  };
  const singkat = (el) =>
    (el.tagName.toLowerCase() +
      '.' +
      [...el.classList].slice(0, 3).join('.'))
      .slice(0, 70);

  // ---- jalur teks ----
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node;
  let jumlahRun = 0;
  while ((node = walker.nextNode())) {
    const teks = node.nodeValue;
    if (!teks || !teks.trim()) continue;
    const el = node.parentElement;
    if (!el) continue;
    const tag = el.tagName;
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'SVG' || tag === 'TITLE') continue;
    if (el.closest('sr-only, [aria-hidden="true"]') || el.classList.contains('sr-only')) continue;
    // WCAG 1.4.3 pengecualian: kontrol NONAKTIF (disabled / aria-disabled)
    // dibebaskan dari syarat kontras — teksnya sengaja pudar sebagai sinyal
    // "tidak bisa dipakai", bukan cacat desain.
    if (el.closest('button:disabled, [aria-disabled="true"], input:disabled, select:disabled, textarea:disabled, a[aria-disabled="true"]')) continue;
    const cs = getComputedStyle(el);
    if (!terlihat(cs, el)) continue;
    if ((cs.webkitBackgroundClip === 'text' || cs.backgroundClip === 'text') && cs.color.includes('0, 0, 0, 0)')) continue; // teks bergradasi
    const r = document.createRange();
    r.selectNodeContents(node);
    if (r.getClientRects().length === 0) continue;
    const px = parseFloat(cs.fontSize);
    const berat = parseInt(cs.fontWeight, 10) || 400;
    const op = opaLeluhur(el);
    if (op < 0.35) continue; // kerangka muat / hiasan sengaja samar
    const fg = toRGBA(cs.color);
    const bg = latarEfektif(el);
    const teksNyata = mix({ ...fg, a: fg.a * op }, bg);
    const cr = ratio(teksNyata, bg);
    const besar = px >= 24 || (px >= 18.66 && berat >= 700);
    const butuh = besar ? 3 : 4.5;
    jumlahRun++;
    inc(token.warnaTeks, hex(teksNyata));
    inc(token.ukuran, px);
    inc(token.font, cs.fontFamily.split(',')[0].replace(/["']/g, '').trim());
    inc(token.berat, berat);
    const sampel = teks.trim().replace(/\s+/g, ' ').slice(0, 34);
    if (px < 12) {
      const k = kecil.get(px) ?? { n: 0, samples: [] };
      k.n++;
      if (k.samples.length < 3) k.samples.push(sampel);
      kecil.set(px, k);
    }
    if (cr < butuh - 0.005) {
      const key = `${hex(teksNyata)}|${hex(bg)}|${berat >= 700 ? 'b' : 'n'}`;
      // warnaAsli = RGBA asli teks (0–255 + alfa, termasuk opasitas leluhur)
      // untuk verifikasi piksel di audit-lib.mjs — dikirim sebagai angka,
      // bukan string, supaya format color(srgb …)/oklab(…) tidak salah baca
      const d = kontras.get(key) ?? { fg: hex(teksNyata), bg: hex(bg), tebal: berat >= 700, ratio: cr, n: 0, samples: [], sizes: new Set(), cls: new Map(), kotak: [], warnaAsli: { r: fg.r, g: fg.g, b: fg.b, a: fg.a * op }, butuh };
      d.n++;
      d.ratio = Math.min(d.ratio, cr);
      if (d.samples.length < 3) d.samples.push(sampel);
      d.sizes.add(px);
      inc(d.cls, singkat(el));
      // kotak untuk verifikasi piksel (koordinat dokumen) — hanya bila titik
      // tengah run memang milik elemen ini (tidak tertutup elemen lain)
      const rr0 = r.getClientRects()[0];
      if (rr0 && d.kotak.length < 400) {
        const sx = scrollX;
        const sy = scrollY;
        const at = document.elementFromPoint(rr0.left + rr0.width / 2, rr0.top + rr0.height / 2);
        if (at && (at === el || at.contains(el) || el.contains(at))) d.kotak.push([rr0.left + sx, rr0.top + sy, rr0.width, rr0.height]);
      }
      kontras.set(key, d);
    }
  }

  // ---- token elemen ----
  for (const el of document.body.querySelectorAll('*')) {
    if (seen.has(el)) continue;
    const tag = el.tagName;
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT') continue;
    const cs = getComputedStyle(el);
    if (!terlihat(cs, el)) continue;
    const bg = toRGBA(cs.backgroundColor);
    if (bg.a > 0) inc(token.latar, hex(bg));
    for (const sisi of ['Top', 'Right', 'Bottom', 'Left']) {
      const w = parseFloat(cs['border' + sisi + 'Width']);
      if (w > 0) {
        inc(token.border, `${hex(toRGBA(cs['border' + sisi + 'Color']))} ${w}px ${cs['border' + sisi + 'Style']}`);
        break;
      }
    }
    const rr = cs.borderTopLeftRadius;
    if (rr !== '0px') inc(token.radius, rr);
    if (cs.boxShadow !== 'none') inc(token.bayangan, cs.boxShadow.slice(0, 90));
  }

  // ---- a11y ----
  // Nama aksesibel mengikuti urutan accname: aria-label → aria-labelledby →
  // <label for> (hanya kontrol form) → isi teks → title → alt gambar →
  // value (tombol form). Input yang HANYA punya placeholder dicatat
  // terpisah (placeholder hilang saat diketik — bukan nama yang andal).
  const teksLabel = (el) =>
    [...(el.labels ?? [])]
      .map((l) => (l.innerText || '').trim())
      .filter(Boolean)
      .join(' ');
  const namaAksesibel = (el, isForm) =>
    el.getAttribute('aria-label')?.trim() ||
    (el.getAttribute('aria-labelledby') ?? '')
      .split(/\s+/)
      .map((id) => document.getElementById(id)?.textContent ?? '')
      .join(' ')
      .trim() ||
    (isForm ? teksLabel(el) : '') ||
    (el.innerText || '').trim() ||
    el.getAttribute('title')?.trim() ||
    (el.tagName === 'INPUT' && ['button', 'submit', 'reset'].includes(el.type) ? (el.value || '').trim() : '') ||
    el.querySelector('img[alt]')?.getAttribute('alt')?.trim() ||
    '';
  const tanpaNama = [];
  const namaPlaceholder = [];
  const targetKecil = { diBawah24: 0, diBawah32: 0, samples: [] };
  const tipeForm = new Set(['text', 'email', 'password', 'number', 'search', 'tel', 'url', 'date', 'time', 'checkbox', 'radio', 'file']);
  const tanpaLabel = [];
  const interaktif = document.body.querySelectorAll(
    'button, a[href], [role="button"], [role="link"], [role="tab"], [role="menuitem"], [role="switch"], [role="checkbox"], summary, input, select, textarea',
  );
  for (const el of interaktif) {
    const isForm = el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || (el.tagName === 'INPUT' && !['button', 'submit', 'reset', 'image', 'hidden'].includes(el.type));
    const cs = getComputedStyle(el);
    if (!terlihat(cs, el)) continue;
    if (el.closest('[aria-hidden="true"]')) continue; // latar di belakang dialog (dijadikan inert)
    const r = el.getBoundingClientRect();
    const kecilDim = Math.min(r.width, r.height);
    if (vw <= 480 && kecilDim > 0) {
      if (kecilDim < 24) {
        targetKecil.diBawah24++;
        if (targetKecil.samples.length < 8) targetKecil.samples.push(`${singkat(el)} ${Math.round(r.width)}x${Math.round(r.height)}`);
      } else if (kecilDim < 32) targetKecil.diBawah32++;
    }
    if (isForm && !teksLabel(el) && !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby') && !el.getAttribute('title')) {
      tanpaLabel.push(singkat(el) + ` type=${el.getAttribute('type') ?? el.tagName.toLowerCase()}`);
    }
    if (!namaAksesibel(el, isForm)) tanpaNama.push(singkat(el) + ' :: ' + el.outerHTML.slice(0, 110));
    else if (isForm && !teksLabel(el) && !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby') && !el.getAttribute('title')) namaPlaceholder.push(singkat(el));
  }
  const imgTanpaAlt = [...document.body.querySelectorAll('img')].filter((i) => !i.hasAttribute('alt') && terlihat(getComputedStyle(i), i)).map(singkat);
  const idPeta = new Map();
  for (const el of document.querySelectorAll('[id]')) inc(idPeta, el.id);
  const idGanda = [...idPeta.entries()].filter(([, n]) => n > 1).map(([id, n]) => `${id}×${n}`);
  const judul = [...document.body.querySelectorAll('h1,h2,h3,h4,h5,h6')].map((h) => ({ lvl: +h.tagName[1], teks: (h.innerText || '').trim().slice(0, 40) }));
  const lompatanJudul = [];
  let sebelumnya = 0;
  for (const j of judul) {
    if (sebelumnya && j.lvl > sebelumnya + 1) lompatanJudul.push(`h${sebelumnya} → h${j.lvl}: ${j.teks}`);
    sebelumnya = j.lvl;
  }
  const blankTanpaNoopener = [...document.body.querySelectorAll('a[target="_blank"]')].filter(
    (a) => !/noopener|noreferrer/i.test(a.getAttribute('rel') ?? ''),
  ).length;

  // ---- kelas tertempeli (bug kodemod: dua utilitas menempel tanpa spasi) ----
  const reTempel = /[\w\[\]/.#%(),+-]+(?:dark:|sm:|md:|lg:|xl:|2xl:|hover:|focus:|text-|bg-|border-|font-|ring-|from-|via:|to-|p-|m-|h-|w-)/;
  const kelasMenempel = [];
  for (const el of document.body.querySelectorAll('[class]')) {
    for (const k of el.classList) {
      if (!reTempel.test(k)) continue;
      if (/(?:\[&(?:[^\]]*)\]|\[[^\]]*[=:][^\]]*\]):/.test(k)) continue; // varian arbitrer yang sah
      if (kelasMenempel.length < 12) kelasMenempel.push(k.slice(0, 90));
    }
  }

  // ---- overflow ----
  const sw = document.documentElement.scrollWidth;
  const overflow = sw - vw;
  const penyebab = [];
  if (overflow > 1) {
    for (const el of document.body.querySelectorAll('*')) {
      const cs = getComputedStyle(el);
      if (cs.position === 'fixed' || cs.visibility === 'hidden') continue;
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.right > vw + 1) {
        let terpotong = false;
        for (let p = el.parentElement; p; p = p.parentElement) {
          const o = getComputedStyle(p);
          if (/(hidden|clip)/.test(o.overflowX) || /(hidden|clip)/.test(o.overflow)) {
            terpotong = true;
            break;
          }
        }
        if (!terpotong) penyebab.push(`${singkat(el)} kanan=${Math.round(r.right)}`);
        if (penyebab.length >= 6) break;
      }
    }
  }

  const mapKeObjek = (m) => Object.fromEntries([...m.entries()].sort((a, b) => b[1] - a[1]));
  return {
    judulDokumen: document.title,
    lang: document.documentElement.lang,
    jumlahH1: judul.filter((j) => j.lvl === 1).length,
    jumlahRun,
    overflow,
    penyebabOverflow: penyebab,
    kontras: [...kontras.values()]
      .sort((a, b) => b.n - a.n)
      .map((d) => ({ ...d, ratio: +d.ratio.toFixed(2), sizes: [...d.sizes], cls: Object.fromEntries([...d.cls.entries()].sort((x, y) => y[1] - x[1]).slice(0, 3)) })),
    teksKecil: [...kecil.entries()].sort((a, b) => a[0] - b[0]).map(([px, k]) => ({ px, n: k.n, samples: k.samples })),
    token: {
      warnaTeks: mapKeObjek(token.warnaTeks),
      ukuran: mapKeObjek(token.ukuran),
      font: mapKeObjek(token.font),
      berat: mapKeObjek(token.berat),
      latar: mapKeObjek(token.latar),
      border: mapKeObjek(token.border),
      radius: mapKeObjek(token.radius),
      bayangan: mapKeObjek(token.bayangan),
    },
    a11y: { tanpaNama, namaPlaceholder, tanpaLabel, imgTanpaAlt, idGanda, lompatanJudul, blankTanpaNoopener, targetKecil, jumlahJudul: judul.length, outline: judul.slice(0, 14) },
    kelasMenempel,
  };
}
