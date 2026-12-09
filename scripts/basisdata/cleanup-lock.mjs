import { PrismaClient } from '@prisma/client';
const db = new PrismaClient();
const rows = await db.materiLock.findMany();
const materi = await db.customMateri.findMany({ select: { id: true } });
const valid = new Set(materi.map((m) => `custom:${m.id}`));
const orphans = rows.filter((r) => r.target.startsWith('custom:') && !valid.has(r.target));
for (const o of orphans) {
  await db.materiLock.delete({ where: { kelas_target: { kelas: o.kelas, target: o.target } } });
  console.log('deleted orphan lock:', o.kelas, o.target);
}
await db.$disconnect();
console.log('done');
