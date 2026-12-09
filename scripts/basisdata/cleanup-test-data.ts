// Bersihkan data uji hasil verifikasi E2E (attempt siswa uji & lock yatim).
import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();

const names = ['Uji Navigasi', 'siti', 'Budi Santoso', 'Sinta Uji'];
for (const n of names) {
  const r = await db.latihanAttempt.deleteMany({ where: { studentName: n } });
  if (r.count > 0) console.log(`hapus ${r.count} attempt "${n}"`);
}
// pastikan state kunci kembali default (semua topik terkunci)
for (const k of [7, 8, 9]) {
  await db.materiLock.updateMany({ where: { kelas: k }, data: { unlocked: false } });
}
const locks = await db.materiLock.findMany();
console.log('kunci:', locks.map((l) => `K${l.kelas}:${l.target}=${l.unlocked}`).join(' '));
await db.$disconnect();
console.log('OK — data uji dibersihkan');
