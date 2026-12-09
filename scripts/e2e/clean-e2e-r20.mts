// Bersihkan data uji E2E (materi template, latihan umum, attempt, kunjungan)
import { PrismaClient } from '@prisma/client';
const db = new PrismaClient();
const a = await db.latihanAttempt.deleteMany({});
const l = await db.latihan.deleteMany({});
const m = await db.customMateri.deleteMany({});
const v = await db.siteVisit.deleteMany({});
const r = await db.resetLog.deleteMany({});
console.log(`dihapus: attempt=${a.count} latihan=${l.count} materi=${m.count} visit=${v.count} resetLog=${r.count}`);
await db.$disconnect();
