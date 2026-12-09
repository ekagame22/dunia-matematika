// Tahap 2 uji backup (jalankan SETELAH server direstart):
// pastikan materi uji yang dihapus dari DB HIDUP KEMBALI lewat
// restore otomatis (ensureSeed → restoreContentIfMissing).
import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
const JUDUL = 'Uji Backup Materi';
const BASE = 'http://localhost:3000';

async function main() {
  // sentuh API publik → ensureSeed → restore berjalan
  await fetch(`${BASE}/api/materi`);
  await new Promise((r) => setTimeout(r, 1000));

  const hidup = await p.customMateri.findFirst({ where: { title: JUDUL } });
  console.log(`4. setelah restart + restore otomatis: "${JUDUL}" ${hidup ? 'HIDUP KEMBALI ✓' : 'TETAP HILANG ✗'}`);

  if (hidup) {
    // bersihkan: hapus via API (supaya backup ikut diperbarui)
    const login = await fetch(`${BASE}/api/guru/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'guru', password: 'dian070399' }),
    }).then((r) => r.json());
    await fetch(`${BASE}/api/guru/materi?id=${hidup.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${login.token}` },
    });
    await new Promise((r) => setTimeout(r, 1200));
    const cek = await p.customMateri.findFirst({ where: { title: JUDUL } });
    console.log(`5. pembersihan data uji: ${cek ? 'masih ada ✗' : 'bersih ✓'}`);
  }
  await p.$disconnect();
  process.exit(hidup ? 0 : 1);
}

main().catch((e) => {
  console.error('GAGAL:', e.message);
  process.exit(1);
});
