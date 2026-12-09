// Cek isi database: materi/latihan custom, attempts, kunjungan.
// Jalankan: node scripts/check-db.mjs
import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();

const materis = await p.customMateri.findMany({
  select: { id: true, title: true, kelas: true, published: true, createdAt: true },
  orderBy: { createdAt: 'desc' },
  take: 20,
});
console.log('CUSTOM MATERI:', materis.length);
for (const m of materis) console.log(' - materi |', m.title, '| K', m.kelas, '| pub:', m.published);

const latihans = await p.latihan.findMany({
  select: { id: true, title: true, kelas: true, kind: true, published: true, accessCode: true, createdAt: true },
  orderBy: { createdAt: 'desc' },
  take: 20,
});
console.log('LATIHAN:', latihans.length);
for (const l of latihans) console.log(' -', l.kind, '|', l.title, '| K', l.kelas, '| pub:', l.published, '| kode:', l.accessCode ?? '-');

const attempts = await p.latihanAttempt.count();
const visits = await p.siteVisit.count();
const uniqueDevices = (await p.siteVisit.groupBy({ by: ['deviceId'], _count: true })).length;
console.log('Attempts:', attempts, '| Visits:', visits, '| Unique devices:', uniqueDevices);

const jobs = await p.resetLog.count().catch(() => 'n/a');
console.log('Reset logs:', jobs);

await p.$disconnect();
