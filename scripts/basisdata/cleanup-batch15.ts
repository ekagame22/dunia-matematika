// Bersihkan data uji sesi Task 15: attempt "Uji Siswa" (latihan uji E2E)
import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();

async function main() {
  // hapus attempt uji (nama ternormalisasi "uji siswa" — SQLite: raw LOWER())
  const deleted = await db.$executeRawUnsafe(
    "DELETE FROM LatihanAttempt WHERE LOWER(TRIM(REPLACE(studentName, '  ', ' '))) = 'uji siswa'",
  );
  console.log(`Attempt 'Uji Siswa' dihapus: ${deleted}`);
  const sisa = await db.latihanAttempt.count();
  console.log(`Attempt tersisa (milik pengguna): ${sisa}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => void db.$disconnect());
