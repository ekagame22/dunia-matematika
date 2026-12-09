// UJI UNIT — sanitizer HTML v3.14.1 (lapis string)
// Verifikasi bypass XSS yang ditemukan audit tertutup, dan materi sah tidak rusak.
// Jalankan: npx tsx scripts/verifikasi/test-sanitizer.ts
import { sanitizeMateriHtml, htmlToPlainText } from '@/lib/sanitize-html';

let gagal = 0;
function cek(nama: string, html: string, harusTidakAda: RegExp[], harusAda: RegExp[] = []) {
  const hasil = sanitizeMateriHtml(html);
  for (const re of harusTidakAda) {
    if (re.test(hasil)) {
      gagal++;
      console.log(`✗ GAGAL [${nama}] — masih ada ${re} pada: ${hasil.slice(0, 160)}`);
      return;
    }
  }
  for (const re of harusAda) {
    if (!re.test(hasil)) {
      gagal++;
      console.log(`✗ GAGAL [${nama}] — hilang ${re} pada: ${hasil.slice(0, 160)}`);
      return;
    }
  }
  console.log(`✓ LULUS [${nama}]`);
}

// ===== PAYLOAD BERBAHAYA (bypass audit) =====
cek(
  'img onerror dipisah /',
  '<p>hai</p><img/src="x"/onerror="alert(1)"><p>bye</p>',
  [/\bonerror\b/i],
  [/<p>hai<\/p>/, /<p>bye<\/p>/],
);
cek(
  'onerror menempel kutip atribut sebelumnya',
  '<img src="foto.jpg"onerror="alert(1)">',
  [/\bonerror\b/i],
  [/src="foto.jpg"/],
);
cek(
  'onerror tanpa kutip',
  '<img src=x onerror=alert(1)>',
  [/\bonerror\b/i],
  [/src=x/],
);
cek(
  'script pemisah / dibuang dengan isinya',
  '<div>teks<script/src="https://jahat/x.js">bad()</script>lanjut</div>',
  [/script|bad\(\)/i],
  [/<div>teks.*lanjut<\/div>/],
);
cek(
  'script tanpa penutup dibuang',
  '<p>a</p><script/src=x>alert(1)',
  [/script/i],
  [/<p>a<\/p>/],
);
cek(
  'javascript&colon; entity',
  '<a href="javascript&colon;alert(1)">klik</a>',
  [/javascript&colon;|javascript:/i],
  [/klik/],
);
cek(
  'entity numerik &#106;avascript',
  '<a href="&#106;avascript:alert(1)">klik</a>',
  [/&#106;avascript/i],
  [/klik/],
);
cek(
  'entity hex &#x6a;avascript',
  '<a href="&#x6a;avascript:alert(1)">klik</a>',
  [/&#x6a;avascript/i],
  [/klik/],
);
cek(
  'javascript: literal (kasus lama)',
  '<a href="javascript:alert(1)">klik</a>',
  [/javascript:/i],
  [/klik/],
);
cek(
  'vbscript:',
  '<a href="vbscript:msg">k</a>',
  [/vbscript:/i],
);
cek(
  'data:text/html',
  '<iframe src="data:text/html,<script>alert(1)</script>"></iframe>',
  [/data:text\/html/i],
);
cek(
  'onclick biasa (regresi)',
  '<button onclick="steal()">b</button>',
  [/\bonclick\b/i],
);
cek(
  'onload pada img',
  '<img src="a.png" onload="alert(1)">',
  [/\bonload\b/i],
  [/src="a\.png"/],
);

// ===== MATERI SAH TIDAK RUSAK =====
cek(
  'materi sah: rumus, tabel, gambar relatif, tautan https',
  '<h2>Judul</h2><div class="dm-rumus"><span class="dm-label">Rumus</span><p>a &gt; b</p></div><table><tr><th>Bil</th></tr></table><img src="/images/materi/pangkat-lipat-kertas.jpg" alt="lipat"><a href="https://contoh.id" target="_blank">tautan</a><blockquote>Tips</blockquote>',
  [],
  [/<h2>Judul<\/h2>/, /dm-rumus/, /Rumus/, /a &gt; b/, /<table>/, /<th>Bil<\/th>/, /src="\/images\/materi\/pangkat-lipat-kertas\.jpg"/, /href="https:\/\/contoh\.id"/, /rel="noopener noreferrer"/, /<blockquote>Tips<\/blockquote>/],
);
cek(
  'data:image/png aman tetap ada',
  '<img src="data:image/png;base64,AAAA">',
  [],
  [/data:image\/png;base64,AAAA/],
);
cek(
  'kutipan teks mengandung kata "konstanta=" tidak rusak',
  '<p>Nilai konstanta= 9.8 pada rumus.</p>',
  [],
  [/Nilai konstanta= 9\.8/],
);

// ===== teks polos =====
const plain = htmlToPlainText('<p>Halo <b>dunia</b> &amp; semuanya</p>');
if (plain !== 'Halo dunia & semuanya') {
  gagal++;
  console.log(`✗ GAGAL [htmlToPlainText] → "${plain}"`);
} else {
  console.log('✓ LULUS [htmlToPlainText]');
}

console.log(gagal === 0 ? '\nSEMUA LULUS' : `\n${gagal} UJI GAGAL`);
process.exit(gagal === 0 ? 0 : 1);
