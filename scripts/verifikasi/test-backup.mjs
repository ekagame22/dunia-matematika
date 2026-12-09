// Uji sistem backup & restore materi (simulasi "web di-update"):
// 1. login guru → buat materi uji → cek db/backups/content-latest.json
// 2. hapus materi LANGSUNG dari database (simulasi DB ter-revert)
// 3. RESTART server (simulasi update web)
// 4. panggil /api/materi (ensureSeed → restore otomatis)
// 5. pastikan materi uji HIDUP KEMBALI
// Jalankan: node scripts/test-backup.mjs
import { PrismaClient } from '@prisma/client';
import { readFile } from 'fs/promises';
const p = new PrismaClient();

const BASE = 'http://localhost:3000';
const JUDUL = 'Uji Backup Materi';

async function main() {
  // -- 1. login & buat materi --
  const login = await fetch(`${BASE}/api/guru/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'guru', password: 'dian070399' }),
  }).then((r) => r.json());
  const token = login.token;
  if (!token) throw new Error('login gagal');

  const buat = await fetch(`${BASE}/api/guru/materi`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      kelas: 8,
      title: JUDUL,
      published: true,
      sections: [{ judul: 'Bagian Uji', penjelasan: 'Isi uji backup.', rumus: [], contoh: [] }],
    }),
  }).then((r) => r.json());
  console.log('1. materi dibuat:', JSON.stringify(buat));
  if (!buat.ok) throw new Error('gagal membuat materi');

  // tunggu snapshot async selesai
  await new Promise((r) => setTimeout(r, 1500));
  const raw = await readFile('db/backups/content-latest.json', 'utf-8');
  const backup = JSON.parse(raw);
  const ada = backup.materi.some((m) => m.title === JUDUL);
  console.log(`2. backup JSON: ${backup.materi.length} materi — "${JUDUL}" ada: ${ada ? 'YA ✓' : 'TIDAK ✗'}`);
  if (!ada) throw new Error('materi tidak masuk backup');

  // -- 3. hapus LANGSUNG dari DB (simulasi revert platform) --
  await p.$disconnect();
  const { execSync } = await import('child_process');
  const k = Number(
    execSync(
      `node -e "const{PrismaClient}=require('@prisma/client');const p=new PrismaClient();p.customMateri.deleteMany({where:{title:'${JUDUL}'}}).then(r=>{console.log(r.count);return p.\\$disconnect()})"`,
    ).toString().trim(),
  );
  console.log(`3. dihapus langsung dari DB: ${k} baris (simulasi revert)`);

  console.log('   LANJUTKAN MANUAL: restart server, lalu jalankan scripts/test-backup-restore.mjs');
}

main().catch((e) => {
  console.error('GAGAL:', e.message);
  process.exit(1);
});
