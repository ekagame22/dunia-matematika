// ============================================================
// DUNIA MATEMATIKA — lanjutan rombak v7.0: gradasi bar tab guru
// Versi pertama memasang pengamat pada useEffect([]) — bar tab baru
// muncul setelah login guru sehingga ref masih kosong dan gradasi tidak
// pernah dihitung. Versi ini memakai ref callback (dipasang saat elemen
// benar-benar muncul). Idempoten: sudah diterapkan → tidak diubah.
// Pemakaian: node scripts/redesign-v700/rombak-700b.mjs
// ============================================================
import fs from 'node:fs';

const GURU = 'src/screens/Guru.tsx';
let s = fs.readFileSync(GURU, 'utf8');
let berubah = 0;

if (s.includes('const pasangNav = useCallback(')) {
  console.log('OK   Guru.tsx: ref callback sudah terpasang');
} else {
  const lama = [
    '  //        memudar di tepi kanan tampil selama masih ada tab di luar layar.',
    '  const navRef = useRef<HTMLDivElement>(null);',
    '  const [navSisa, setNavSisa] = useState(false);',
    '  useEffect(() => {',
    '    const el = navRef.current;',
    '    if (!el) return;',
    '    const cek = () => setNavSisa(el.scrollWidth - el.scrollLeft - el.clientWidth > 4);',
    '    cek();',
    "    el.addEventListener('scroll', cek, { passive: true });",
    '    const ro = new ResizeObserver(cek);',
    '    ro.observe(el);',
    '    return () => {',
    "      el.removeEventListener('scroll', cek);",
    '      ro.disconnect();',
    '    };',
    '  }, []);',
    '',
  ].join('\n');
  const baru = [
    '  //        memudar di tepi kanan tampil selama masih ada tab di luar layar. Dipasang',
    '  //        lewat ref callback: bar tab baru muncul setelah login guru.',
    '  const [navSisa, setNavSisa] = useState(false);',
    '  const pasangNav = useCallback((el: HTMLDivElement | null) => {',
    '    if (!el) return;',
    '    const cek = () => setNavSisa(el.scrollWidth - el.scrollLeft - el.clientWidth > 4);',
    '    cek();',
    "    el.addEventListener('scroll', cek, { passive: true });",
    '    const ro = new ResizeObserver(cek);',
    '    ro.observe(el);',
    '    return () => {',
    "      el.removeEventListener('scroll', cek);",
    '      ro.disconnect();',
    '    };',
    '  }, []);',
    '',
  ].join('\n');
  if (!s.includes(lama)) {
    console.error('GAGAL: blok hook lama tidak ditemukan di Guru.tsx');
    process.exit(1);
  }
  s = s.replace(lama, baru);
  berubah++;

  // ref pada bar tab
  const refLama = '          ref={navRef}\n';
  if (!s.includes(refLama)) {
    console.error('GAGAL: ref={navRef} pada bar tab tidak ditemukan');
    process.exit(1);
  }
  s = s.replace(refLama, '          ref={pasangNav}\n');
  berubah++;

  // impor react: useCallback masuk, useRef keluar bila tak terpakai lagi
  const m = s.match(/^import \{([^}]*)\} from 'react';/m);
  if (!m) {
    console.error('GAGAL: impor react tidak ditemukan');
    process.exit(1);
  }
  let nama = m[1].split(',').map((x) => x.trim()).filter(Boolean);
  if (!nama.includes('useCallback')) nama.push('useCallback');
  const sisa = s.replace(m[0], '');
  const useRefDipakai = /\buseRef\b/.test(sisa);
  if (!useRefDipakai) nama = nama.filter((n) => n !== 'useRef');
  s = s.replace(m[0], `import { ${nama.join(', ')} } from 'react';`);
  berubah++;
  console.log(`OK   Guru.tsx: ${berubah} bagian diperbarui (ref callback; useRef ${useRefDipakai ? 'dipertahankan' : 'dibuang'})`);
  fs.writeFileSync(GURU, s);
}
