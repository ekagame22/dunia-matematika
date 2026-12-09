// Bersihkan data uji E2E ronde 21: 6 latihan uji + attempt siswa uji
import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();

async function main() {
  const judul = [
    'Uji Briefing & Draf',
    'Uji Timer 5 Menit',
    'Uji Tutup 30 Menit',
    'Uji Belum Buka',
    'Uji Sudah Tutup',
    'Uji Nav 15 Soal',
  ];

  // hapus attempt dari siswa uji (kalau ada)
  const attempts = await db.latihanAttempt.deleteMany({
    where: { studentName: 'Siswa Uji Draf' },
  });
  console.log(`attempts terhapus: ${attempts.count}`);

  let total = 0;
  for (const j of judul) {
    const r = await db.latihan.deleteMany({ where: { title: j } });
    total += r.count;
  }
  console.log(`latihan uji terhapus: ${total}`);
  const sisa = await db.latihan.count();
  console.log(`latihan tersisa di db: ${sisa}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
