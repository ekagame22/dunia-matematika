// Cek kode akses latihan umum di DB (untuk uji E2E)
import { PrismaClient } from '@prisma/client';
const db = new PrismaClient();
const l = await db.latihan.findFirst({ where: { target: 'umum' }, select: { id: true, title: true, accessCode: true, target: true, items: true } });
console.log(JSON.stringify(l ? { id: l.id, title: l.title, accessCode: l.accessCode, target: l.target, items: JSON.parse(l.items).length } : null));
await db.$disconnect();
