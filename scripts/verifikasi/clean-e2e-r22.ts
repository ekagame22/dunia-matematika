// ============================================================
// Bersihkan data uji E2E ronde 22: hapus latihan "Uji R22 *" +
// attempt terkait. Draf lokal dihapus terpisah di browser.
// ============================================================

const { PrismaClient } = require('@prisma/client');
const db = new PrismaClient();

async function main() {
  const rows = await db.latihan.findMany({
    where: { title: { contains: 'Uji R22' } },
    select: { id: true, title: true },
  });
  console.log('menghapus', rows.length, 'paket uji:', rows.map((r) => r.title));
  for (const r of rows) {
    await db.latihanAttempt.deleteMany({ where: { latihanId: r.id } });
    await db.latihan.delete({ where: { id: r.id } });
  }
  console.log('SELESAI');
}

main()
  .catch((e) => {
    console.error('ERROR:', e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());

export {};
