// ============================================================
// Pembersihan data uji Batch 14 (7 permintaan pengguna):
// - latihan uji "Uji E2E Batch14 (gambar + reset)" + attempts
// - log reset uji ("Uji Reset Satu/Dua/Gambar")
// Data milik pengguna (materi, kunci, visibilitas) TIDAK disentuh.
// ============================================================

import { PrismaClient } from '@prisma/client';
const db = new PrismaClient();

async function main() {
  const latihan = await db.latihan.findMany({
    where: { title: { contains: 'Uji E2E Batch14' } },
    select: { id: true, title: true, _count: { select: { attempts: true } } },
  });
  for (const l of latihan) {
    console.log(`hapus latihan uji: ${l.title} (${l._count.attempts} attempt ikut terhapus)`);
    await db.latihan.delete({ where: { id: l.id } });
  }

  const logs = await db.resetLog.deleteMany({
    where: { studentName: { in: ['Uji Reset Satu', 'Uji Reset Dua', 'Uji Gambar'] } },
  });
  console.log(`hapus log reset uji: ${logs.count}`);

  const sisa = await db.latihanAttempt.count();
  console.log(`attempt tersisa di database: ${sisa}`);
}

main().finally(() => db.$disconnect());
