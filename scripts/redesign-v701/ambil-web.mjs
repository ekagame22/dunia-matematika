// ============================================================
// DUNIA MATEMATIKA — pengambil halaman sumber riset (v7.0.1)
// Mengunduh halaman/API yang menjadi rujukan laporan riset, menimbang
// teksnya (HTML → teks polos; JSON GitHub → body/komentar) lalu mencetak
// kalimat-kalimat yang memuat kata kunci. Teks lengkap disimpan di
// .audit-v600/riset/web/ agar klaim laporan dapat ditelusuri ke sumbernya.
// Pemakaian: node scripts/redesign-v701/ambil-web.mjs
// ============================================================
import fs from 'node:fs';

const HAL = [
  ['react-19-3', 'https://react.dev/blog/2026/09/09/react-19-3', /stable|experimental|canary|ViewTransition|Fragment|browser\(\)|breaking|upgrade|19\.3/i],
  ['react-viewtransition', 'https://react.dev/reference/react/ViewTransition', /startTransition|default=|children|view-transition-name|class|activation|update|enter|exit|share|navigation|suspend|retrigger/i],
  ['firebase-13.0.0', 'https://api.github.com/repos/firebase/firebase-js-sdk/releases/tags/firebase@13.0.0', /breaking|removed|renamed|deprecat|major|drop|Node\.js|minimum|React Native|no longer|requires|support/i],
  ['tseslint-12518', 'https://api.github.com/repos/typescript-eslint/typescript-eslint/issues/12518', /.*/],
  ['tseslint-12518-komentar', 'https://api.github.com/repos/typescript-eslint/typescript-eslint/issues/12518/comments?per_page=100', /support|7\.0|6\.x|6\.1|workaround|wait|block|typescript-eslint@|v9|tsgo|native|release/i],
  ['ts7', 'https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/', /10x|faster|typescript-eslint|API|6\.0|deprecat|not supported|checker|Strada|Corsi|migration|native|parallel|memory|JavaScript|unbundled|options|module|ignoreDeprecations/i],
  ['turbopack-chunking', 'https://nextjs.org/blog/turbopack-chunking', /chunk|%|KB|smaller|shared|runtime|production|HMR|cache|export|mangl/i],
  ['firebase-rilis-js', 'https://firebase.google.com/support/release-notes/js', /13\.\d+\.\d+|Breaking|breaking|Removed|renamed|deprecated|Node\.js|React Native|@firebase\//i],
];

fs.mkdirSync('.audit-v600/riset/web', { recursive: true });
const htmlKeTeks = (h) =>
  h
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/\s+/g, ' ');

for (const [nama, url, re] of HAL) {
  console.log(`\n===== ${nama}  <${url}>`);
  let teks = '';
  try {
    const r = await fetch(url, {
      signal: AbortSignal.timeout(45000),
      headers: {
        'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) riset-duniamatematika/7.0.1',
        accept: url.includes('api.github.com') ? 'application/vnd.github+json' : 'text/html,application/xhtml+xml',
      },
    });
    if (!r.ok) {
      console.log(`HTTP ${r.status}`);
      continue;
    }
    const mentah = await r.text();
    if (url.includes('api.github.com')) {
      const j = JSON.parse(mentah);
      if (Array.isArray(j)) {
        // komentar: urutkan lama → baru, cetak 7 terakhir
        j.sort((a, b) => a.created_at.localeCompare(b.created_at));
        teks = j.map((c) => `[${c.created_at.slice(0, 10)} ${c.user?.login}] ${c.body ?? ''}`).join('\n');
        console.log(`${j.length} komentar; 7 terakhir:`);
        for (const c of j.slice(-7)) console.log(`  [${c.created_at.slice(0, 10)} ${c.user?.login}] ${(c.body ?? '').replace(/\s+/g, ' ').slice(0, 700)}`);
      } else {
        teks = `# ${j.title ?? j.name ?? ''}\n${j.state ? `state: ${j.state} · dibuat ${j.created_at} · ditutup ${j.closed_at}\n` : ''}${j.published_at ? `terbit ${j.published_at}\n` : ''}${j.body ?? ''}`;
        console.log(teks.replace(/\s+/g, ' ').slice(0, 2600));
      }
    } else {
      teks = htmlKeTeks(mentah);
      const kalimat = teks.split(/(?<=[.!?])\s+/).filter((s) => re.test(s));
      console.log(`(${mentah.length} byte HTML → ${teks.length} karakter teks; ${kalimat.length} kalimat kunci)`);
      kalimat.slice(0, 22).forEach((s, i) => console.log(`  ${i + 1}. ${s.slice(0, 330)}`));
    }
    fs.writeFileSync(`.audit-v600/riset/web/${nama}.txt`, `SUMBER: ${url}\nDIAMBIL: ${new Date().toISOString()}\n\n${teks}`);
  } catch (e) {
    console.log(`GAGAL: ${String(e).slice(0, 160)}`);
  }
}
