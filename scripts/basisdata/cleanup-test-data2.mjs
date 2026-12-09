// Bersihkan data uji E2E: materi, latihan, attempt, kunjungan, log reset
// (bank soal bersifat kode statik — tetap ada; akun guru & KKM tetap)
import { PrismaClient } from '@prisma/client';
const db = new PrismaClient();
async function main() {
  const d1 = await db.latihanAttempt.deleteMany({});
  const d2 = await db.latihan.deleteMany({});
  const d3 = await db.customMateri.deleteMany({});
  const d4 = await db.siteVisit.deleteMany({});
  const d5 = await db.resetLog.deleteMany({});
  console.log('attempt:', d1.count, '| latihan:', d2.count, '| materi:', d3.count, '| visit:', d4.count, '| resetLog:', d5.count);
}
main().finally(() => db.$disconnect());
