// ============================================================
// DUNIA MATEMATIKA — Sanitasi HTML materi (mode "HTML / tempel
// dari AI lain"). Guru menempel HTML lepasan AI lain (mirip
// menulis postingan Blogger/Blogspot); sebelum disimpan &
// ditampilkan ke siswa, HTML dibersihkan dari elemen/atribut
// berbahaya.
//
// DUA LAPIS (v3.14.1):
//   1. sanitizeMateriHtml      — pembersih string (heuristik,
//      aman dipakai klien & server / Node tanpa DOM).
//   2. sanitizeMateriHtmlDeep  — lapisan 1 + pembersih DOM di
//      peramban (AUTHORITATIVE): DOMParser mem-parse HTML persis
//      seperti peramban — entity ter-decode otomatis, atribut
//      dipisah `/` pun terbaca — lalu seluruh node diperiksa
//      dan atribut berbahaya dibuang. Menutup bypass yang ditemukan
//      audit: <img/src="x"/onerror="…">, href="javascript&colon;…",
//      <script/src="…">.
// ============================================================

/** Panjang maksimal HTML per sub-materi (±40 ribu karakter) */
export const HTML_MAX_CHARS = 40_000;

/**
 * Tag yang DIHAPUS bersama isinya (bukan sekadar tag-nya —
 * seluruh blok dibuang supaya skrip tidak sempat dieksekusi).
 */
const STRIP_WITH_CONTENT = [
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'form',
  'template',
  'svg',
  'math',
  'noscript',
];

/**
 * Tag yang dihapus TANPA membuang isinya (tag dibuka-tutup saja,
 * teks di dalamnya tetap tampil).
 */
const UNWRAP_TAGS = ['html', 'head', 'body', 'title', 'meta', 'link', 'base', 'button', 'input', 'select', 'textarea', 'audio', 'video', 'source', 'track', 'canvas', 'dialog', 'portal'];

/**
 * Bersihkan HTML dari materi (LAPIS 1 — string, heuristik):
 * - buang <script>/<style>/<iframe>/… beserta isinya
 * - buang atribut berbahaya: on* (onclick dsb.), javascript: URL
 * - buang komentar HTML & doctype
 * - pangkas ke panjang maksimal
 * Tag & gaya inline umum (h2, p, table, span, div, font, img, a…)
 * dibiarkan agar template blogspot tetap tampil apa adanya.
 *
 * v3.14.1 penguatan: tag pembuka kini juga menangkap pemisah `/`
 * (mis. <script/src=…>); atribut on* ditangkap walau dipisah `/`
 * atau langsung menempel setelah tanda kutip (src="x"onerror=…);
 * skema URL entity (javascript&colon;, &#106;avascript:) ikut dibuang.
 */
export function sanitizeMateriHtml(input: string): string {
  if (!input) return '';
  let s = input;

  // buang blok tag berbahaya BESERTA isinya — `[\s/>]` setelah nama
  // tag memastikan nama tag sudah berakhir (menangkap <script/src=…>)
  for (const tag of STRIP_WITH_CONTENT) {
    s = s.replace(
      new RegExp(`<${tag}([\\s/>][^>]*)?>[\\s\\S]*?<\\/${tag}\\s*>`, 'gi'),
      '',
    );
    // blok tak berpasangan (mis. <script> tanpa penutup) → buang sisanya
    s = s.replace(new RegExp(`<${tag}([\\s/>][^>]*)?>[\\s\\S]*$`, 'gi'), '');
  }

  // buang komentar HTML & doctype
  s = s.replace(/<!--[\s\S]*?-->/g, '');
  s = s.replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, '');
  s = s.replace(/<!DOCTYPE[^>]*>/gi, '');

  // buang tag pembungkus tanpa menghapus teksnya
  for (const tag of UNWRAP_TAGS) {
    s = s.replace(new RegExp(`</?${tag}(\\s[^>]*)?>`, 'gi'), '');
  }

  // buang atribut event handler (onclick, onerror, onload, …).
  // Pemisah sebelum "on…" boleh spasi, kutip (menempel di nilai
  // atribut sebelumnya: src="x"onerror=…), atau garis miring
  // (<img/src="x"/onerror=…>). Pemisah DIPERTAHANKAN ($1) supaya
  // nilai atribut sebelumnya tidak rusak.
  s = s.replace(/([\s"'/])(on[a-z]+)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '$1');

  // buang URL skema berbahaya pada href/src/action/formaction —
  // v3.14.1: nilai atribut di-DECODE dulu (entity numerik, hex, dan
  // &colon; — peramban mendecode entity SETELAH sanitasi, jadi cek
  // literal saja tidak cukup: href="&#106;avascript:…" harus ikut
  // tertangkap), lalu skemanya diperiksa pada hasil decode.
  const decodeEntity = (v: string): string =>
    v
      .replace(/&#x([0-9a-f]+);?/gi, (_m, h: string) => {
        try {
          return String.fromCodePoint(parseInt(h, 16));
        } catch {
          return '';
        }
      })
      .replace(/&#(\d+);?/g, (_m, d: string) => {
        try {
          return String.fromCodePoint(parseInt(d, 10));
        } catch {
          return '';
        }
      })
      .replace(/&colon;/gi, ':')
      .replace(/&sol;/gi, '/');
  const nilaiBahaya = (val: string): boolean => {
    const dec = decodeEntity(val).replace(/[\x00-\x1f\x7f\s]/g, '').toLowerCase();
    return /^(javascript|vbscript|livescript|mocha):/.test(dec) || /^data:text\/html/.test(dec);
  };
  // varian berkutip: href="…"
  s = s.replace(
    /((?:href|src|action|formaction)\s*=\s*)(["'])([\s\S]*?)\2/gi,
    (m, pre: string, _q: string, val: string) => (nilaiBahaya(val) ? `${pre}"#"` : m),
  );
  // varian tanpa kutip: href=javascript:… (entity juga ter-decode peramban)
  s = s.replace(
    /((?:href|src|action|formaction)\s*=\s*)([^\s"'>][^\s>]*)/gi,
    (m, pre: string, val: string) => (nilaiBahaya(val) ? `${pre}"#"` : m),
  );

  // target=_blank tanpa rel → paksa rel="noopener"
  s = s.replace(/<a\b([^>]*target\s*=\s*["']?_blank["']?[^>]*)>/gi, (m, attrs: string) => {
    if (/rel\s*=/i.test(attrs)) return m;
    return `<a${attrs} rel="noopener noreferrer">`;
  });

  // pangkas ke batas aman (di batas tag bila memungkinkan)
  if (s.length > HTML_MAX_CHARS) {
    const cut = s.slice(0, HTML_MAX_CHARS);
    const lastOpen = cut.lastIndexOf('<');
    s = lastOpen > HTML_MAX_CHARS - 100 ? cut.slice(0, lastOpen) : cut;
  }

  return s.trim();
}

// ============================================================
// LAPIS 2 — pembersih DOM (peramban, AUTHORITATIVE)
// ============================================================

const DROP_ELEMENTS = new Set([...STRIP_WITH_CONTENT, 'link', 'meta', 'base', 'frame', 'frameset', 'applet']);
const UNWRAP_SET = new Set(['html', 'head', 'body', 'title', 'button', 'input', 'select', 'textarea', 'audio', 'video', 'source', 'track', 'canvas', 'dialog', 'portal']);

/** Atribut yang memuat URL — skemanya divalidasi */
const URL_ATTRS = ['href', 'src', 'action', 'formaction', 'srcset', 'background'];

/**
 * Validasi skema URL (nilai SUDAH ter-decode oleh DOM — entity
 * bypass seperti javascript&colon; terlihat mentah di sini).
 * Mengembalikan nilai asli bila aman, atau null bila ditolak.
 */
function safeUrlValue(raw: string): string | null {
  const t = raw.trim().toLowerCase().replace(/[\x00-\x1f\x7f]/g, '');
  if (t === '' || t.startsWith('#')) return raw; // kosong / fragment
  if (!t.includes(':')) return raw; // relatif (materi: /images/materi/x.jpg)
  if (/^\/\//.test(t)) return raw; // protokol-relatif → http(s)
  const scheme = t.slice(0, t.indexOf(':')).replace(/[^a-z0-9+.-]/g, '');
  if (scheme === 'http' || scheme === 'https' || scheme === 'mailto' || scheme === 'tel') return raw;
  if (scheme === 'data') {
    // hanya gambar raster — svg+xml DITOLAK (bisa memuat skrip)
    return /^data:image\/(png|jpe?g|gif|webp|bmp|avif)[;,]/.test(t) ? raw : null;
  }
  return null; // javascript:, vbscript:, file:, dan skema tak dikenal
}

/**
 * Sanitasi MENDALAM untuk titik render di peramban: lapis 1 dulu,
 * lalu HTML di-parse dengan DOMParser (persis seperti peramban —
 * entity otomatis ter-decode, `/` dianggap pemisah atribut) dan
 * setiap node dibersihkan:
 *   • elemen berbahaya dibuang utuh · tag pembungkus di-unwrap
 *   • SEMUA atribut on* dibuang · srcdoc dibuang
 *   • href/src/action/formaction/srcset divalidasi skemanya
 *   • style yang memuat javascript:/expression( dibuang
 *   • <a target=_blank> tanpa rel diberi rel noopener
 * Di lingkungan tanpa DOMParser (server/Node), kembalikan hasil
 * lapis 1 apa adanya — pemanggil di klien selalu punya DOMParser.
 */
export function sanitizeMateriHtmlDeep(input: string): string {
  const clean = sanitizeMateriHtml(input);
  if (!clean) return '';
  if (typeof DOMParser === 'undefined' || typeof window === 'undefined') return clean;
  try {
    const parsed = new DOMParser().parseFromString(`<div id="dm-root">${clean}</div>`, 'text/html');
    const root = parsed.getElementById('dm-root');
    if (!root) return clean;

    const unwrapInPlace = (el: Element) => {
      const parent = el.parentNode;
      if (!parent) return;
      while (el.firstChild) parent.insertBefore(el.firstChild, el);
      parent.removeChild(el);
    };

    // proses berulang sampai tidak ada lagi node berbahaya
    // (hasil querySelectorAll adalah snapshot — hapus/unwrap lalu ulangi)
    for (let pass = 0; pass < 4; pass++) {
      const bad = Array.from(root.querySelectorAll('*')).filter(
        (el) => DROP_ELEMENTS.has(el.tagName.toLowerCase()) || UNWRAP_SET.has(el.tagName.toLowerCase()),
      );
      if (bad.length === 0) break;
      for (const el of bad) {
        if (DROP_ELEMENTS.has(el.tagName.toLowerCase())) el.remove();
        else unwrapInPlace(el);
      }
    }

    for (const el of Array.from(root.querySelectorAll('*'))) {
      // 1) buang seluruh atribut event handler & srcdoc & attribute tak dikenal berbahaya
      for (const attr of Array.from(el.attributes)) {
        const name = attr.name.toLowerCase();
        if (name.startsWith('on') || name === 'srcdoc' || name === 'ping') {
          el.removeAttribute(attr.name);
          continue;
        }
        if (URL_ATTRS.includes(name)) {
          if (name === 'srcset') {
            // srcset = daftar "url lebar, url lebar" — validasi tiap url
            const parts = attr.value.split(',');
            const allSafe = parts.every((p) => safeUrlValue(p.trim().split(/\s+/)[0] ?? '') !== null);
            if (!allSafe) el.removeAttribute(attr.name);
          } else if (safeUrlValue(attr.value) === null) {
            el.removeAttribute(attr.name); // buang atribut berbahaya (bukan ganti # — tidak dipakai lagi)
          }
          continue;
        }
        if (name === 'style' && /(javascript\s*:|expression\s*\()/i.test(attr.value)) {
          el.removeAttribute(attr.name);
        }
      }
      // 2) target=_blank tanpa rel → paksa noopener
      if (el.tagName.toLowerCase() === 'a' && el.getAttribute('target') === '_blank') {
        const rel = el.getAttribute('rel');
        if (!rel || !/noopener/i.test(rel)) el.setAttribute('rel', 'noopener noreferrer');
      }
    }

    return root.innerHTML;
  } catch {
    return clean; // peristiwa luar biasa — lapis 1 tetap dipakai
  }
}

/**
 * Ambil teks polos dari HTML (untuk ringkasan daftar materi):
 * buang tag & entitas dasar, rapikan spasi.
 */
export function htmlToPlainText(input: string): string {
  if (!input) return '';
  return input
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}
