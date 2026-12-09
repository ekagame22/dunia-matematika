// ============================================================
// DUNIA MATEMATIKA — rombak desain v7.0 (berbasis pengukuran DOM)
// Setiap pengganti dihitung: bila jumlah kemunculan tidak sesuai
// harapan, skrip GAGAL keras (tidak ada suntingan diam-diam).
// Pemakaian: node scripts/redesign-v700/rombak-700.mjs
// ============================================================
import fs from 'node:fs';

let gagal = 0;
const baca = (p) => fs.readFileSync(p, 'utf8');
const simpan = (p, s) => fs.writeFileSync(p, s);

/** ganti seluruh kemunculan sebuah string persis */
function ganti(berkas, dari, ke, harapan = 1) {
  const s = baca(berkas);
  const jumlah = s.split(dari).length - 1;
  if (jumlah !== harapan) {
    console.error(`GAGAL ${berkas}: "${dari.slice(0, 70)}…" muncul ${jumlah}x (harus ${harapan}x)`);
    gagal++;
    return;
  }
  simpan(berkas, s.split(dari).join(ke));
  console.log(`OK   ${berkas}: ${jumlah}x "${dari.slice(0, 50)}…"`);
}

/** ganti dengan regex; harapan = jumlah kecocokan */
function gantiRegex(berkas, re, ke, harapan = 1) {
  const s = baca(berkas);
  const jumlah = (s.match(re.global ? re : new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g')) || []).length;
  if (jumlah !== harapan) {
    console.error(`GAGAL ${berkas}: regex /${re.source.slice(0, 60)}/… muncul ${jumlah}x (harus ${harapan}x)`);
    gagal++;
    return;
  }
  simpan(berkas, s.replace(re, ke));
  console.log(`OK   ${berkas}: ${jumlah}x regex /${re.source.slice(0, 50)}/`);
}

// ------------------------------------------------------------
// 1) HALAMAN KELAS (siswa) — src/screens/Kelas.tsx
// ------------------------------------------------------------
const KELAS = 'src/screens/Kelas.tsx';

// 1a. "Cara Mengerjakan" tertutup secara bawaan (terukur: panel 510px
//     tinggi di 375px menenggelamkan kartu latihan pertama ke y=936).
ganti(
  KELAS,
  '  const [open, setOpen] = useState(true);',
  [
    '  // v7.0 — tertutup secara bawaan: materi & kartu latihan langsung terlihat di',
    '  //        layar pertama (dulu terbuka: panel setinggi 510px di 375px)',
    '  const [open, setOpen] = useState(false);',
    '',
  ].join('\n'),
);

// 1b. Kartu latihan & ulangan: ajakan tindakan yang jelas menggantikan
//     panah tipis pucat 20px. Label mengikuti status kartu.
gantiRegex(
  KELAS,
  /^([ \t]*)<Play className="h-5 w-5 shrink-0 text-slate-300 transition-colors group-hover:text-emerald-500 dark:text-slate-400 dark:group-hover:text-emerald-400" aria-hidden \/>\n/gm,
  (_m, ind) =>
    [
      `${ind}<span`,
      `${ind}  className={\`flex h-9 shrink-0 items-center gap-1 rounded-full px-3 text-xs font-bold \${`,
      `${ind}    tertutup ? 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200' : 'bg-emerald-700 text-white transition-colors group-hover:bg-emerald-800'`,
      `${ind}  }\`}`,
      `${ind}  aria-hidden`,
      `${ind}>`,
      `${ind}  <Play className="h-3.5 w-3.5" /> {tertutup ? (status === 'scheduled' ? 'Belum dibuka' : 'Ditutup') : 'Mulai'}`,
      `${ind}</span>`,
      '',
    ].join('\n'),
  2,
);

// 1c. Lencana "Kode" (informasi kunci siswa) — dari hitam pekat ke emas
//     aksen brand; putih di atas amber-700 = 4,95:1.
ganti(
  KELAS,
  'rounded-full bg-slate-800 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-white dark:bg-slate-700">',
  'rounded-full bg-amber-700 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-white dark:bg-amber-600 dark:text-amber-950">',
);

// ------------------------------------------------------------
// 2) BERANDA — src/screens/Home.tsx
// ------------------------------------------------------------
// Lencana hero pecah 2 baris di 375px (terukur 42px; di desktop 26px):
// rapatkan spasi huruf & padding di layar sempit, kembalikan di ≥640px.
ganti(
  'src/screens/Home.tsx',
  'bg-emerald-50 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 xl:mx-0',
  'bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.06em] text-emerald-800 sm:px-3.5 sm:tracking-[0.18em] dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 xl:mx-0',
);

// ------------------------------------------------------------
// 3) PANEL GURU — src/screens/Guru.tsx
// ------------------------------------------------------------
const GURU = 'src/screens/Guru.tsx';
{
  const s = baca(GURU);

  // 3a. pastikan useEffect & useRef diimpor dari 'react'
  const m = s.match(/^import \{([^}]*)\} from 'react';/m);
  if (!m) {
    console.error('GAGAL Guru.tsx: impor dari "react" tidak ditemukan');
    gagal++;
  } else {
    const nama = m[1].split(',').map((x) => x.trim()).filter(Boolean);
    const tambahan = ['useCallback'].filter((n) => !nama.includes(n));
    if (tambahan.length) {
      const baru = `import { ${[...nama, ...tambahan].join(', ')} } from 'react';`;
      simpan(GURU, s.replace(m[0], baru));
      console.log(`OK   ${GURU}: impor react += ${tambahan.join(', ')}`);
    } else {
      console.log('OK   Guru.tsx: impor react sudah lengkap');
    }
  }

  // 3b. hook petunjuk geser + ref bar tab, disisipkan setelah state tab
  const s2 = baca(GURU);
  const reState = /^(  const \[(?:tab|tabAktif), setTab\] = useState<Tab>[^\n]*\n)/m;
  if (!reState.test(s2)) {
    console.error('GAGAL Guru.tsx: state `const [tab, setTab] = useState<Tab>` tidak ditemukan');
    gagal++;
  } else {
    const hook = [
      '',
      '  // v7.0 — di bawah 1024px tujuh tab tidak muat (terukur di 375px: 4 tab tersembunyi',
      '  //        tanpa petunjuk). Tab yang dipilih otomatis digulir ke layar, dan gradasi',
      '  //        memudar di tepi kanan tampil selama masih ada tab di luar layar. Dipasang',
      '  //        lewat ref callback: bar tab baru muncul setelah login guru.',
      '  const [navSisa, setNavSisa] = useState(false);',
      '  const pasangNav = useCallback((el: HTMLDivElement | null) => {',
      '    if (!el) return;',
      '    const cek = () => setNavSisa(el.scrollWidth - el.scrollLeft - el.clientWidth > 4);',
      '    cek();',
      '    el.addEventListener(\'scroll\', cek, { passive: true });',
      '    const ro = new ResizeObserver(cek);',
      '    ro.observe(el);',
      '    return () => {',
      '      el.removeEventListener(\'scroll\', cek);',
      '      ro.disconnect();',
      '    };',
      '  }, []);',
    ].join('\n');
    simpan(GURU, s2.replace(reState, `$1${hook}\n`));
    console.log('OK   Guru.tsx: hook navRef/navSisa disisipkan');
  }

  // 3c. bar tab: pasang ref
  ganti(
    GURU,
    '<div className="nice-scroll wrap-app relative flex items-center gap-1 overflow-x-auto py-2 [scrollbar-width:none] lg:justify-start lg:overflow-visible [&::-webkit-scrollbar]:hidden">',
    '<div\n          ref={pasangNav}\n          className="nice-scroll wrap-app relative flex items-center gap-1 overflow-x-auto py-2 [scrollbar-width:none] lg:justify-start lg:overflow-visible [&::-webkit-scrollbar]:hidden">',
  );

  // 3d. klik tab → tab itu digulir masuk layar
  ganti(
    GURU,
    '                onClick={() => setTab(t)}\n                aria-current={active ? \'page\' : undefined}',
    '                onClick={(e) => {\n                  setTab(t);\n                  e.currentTarget.scrollIntoView({ inline: \'nearest\', block: \'nearest\' });\n                }}\n                aria-current={active ? \'page\' : undefined}',
  );

  // 3e. gradasi petunjuk di tepi kanan (anak <nav>, bukan wadah bergulir);
  //     <nav> bersifat sticky sehingga menjadi blok pemuat elemen absolut.
  ganti(
    GURU,
    '\n      </nav>',
    '\n          {navSisa && (\n            <div\n              aria-hidden\n              className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-surface to-transparent lg:hidden dark:from-slate-900"\n            />\n          )}\n      </nav>',
  );
}

// ------------------------------------------------------------
// 4) GLOBAL — lantai target sentuh (WCAG 2.5.8 ≥ 24×24px)
// ------------------------------------------------------------
const CSS = 'src/app/globals.css';
{
  const s = baca(CSS);
  const penanda = '/* v7.0 — lantai target sentuh';
  if (s.includes(penanda)) {
    console.log('OK   globals.css: aturan target sentuh sudah ada');
  } else {
    simpan(
      CSS,
      `${s.replace(/\s*$/, '')}

/* v7.0 — lantai target sentuh (WCAG 2.5.8): tombol apa pun di area konten
   minimal 24×24px. Terukur sebelumnya: tombol teks 16–21px tinggi di panel
   guru. Tidak berlaku pada elemen inline biasa (min-* diabaikan inline). */
main button,
main [role='button'] {
  min-width: 24px;
  min-height: 24px;
}
`,
    );
    console.log('OK   globals.css: aturan target sentuh ditambahkan');
  }
}

if (gagal) {
  console.error(`\n${gagal} pengganti GAGAL — periksa keluaran di atas.`);
  process.exit(1);
}
console.log('\nSemua pengganti v7.0 diterapkan.');
