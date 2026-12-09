// ============================================================
// DUNIA MATEMATIKA — Ekstrak data SQLite → seed bundle Firestore
// (dijalankan SEKALI saat migrasi Prisma/SQLite → Firestore)
// Hasil: src/lib/fb/seed-data.json — dibundel ke dalam web app
// sebagai fallback lokal + data auto-seed awal ke Firestore.
// ============================================================

import { PrismaClient } from '@prisma/client';
import { writeFileSync, mkdirSync } from 'node:fs';

const db = new PrismaClient();

const materi = await db.customMateri.findMany({
  orderBy: [{ kelas: 'asc' }, { order: 'asc' }, { createdAt: 'asc' }],
});
const latihan = await db.latihan.findMany({
  orderBy: [{ kelas: 'asc' }, { order: 'asc' }, { createdAt: 'asc' }],
});
const visits = await db.siteVisit.findMany({ orderBy: { visitedAt: 'asc' } });
const kkm = await db.kkmSetting.findMany();

const payload = {
  version: 1,
  extractedAt: new Date().toISOString(),
  materi: materi.map((m) => ({
    id: m.id,
    kelas: m.kelas,
    title: m.title,
    order: m.order,
    published: m.published,
    sections: m.sections,
    htmlFull: m.htmlFull ?? null,
    createdAt: m.createdAt.toISOString(),
    updatedAt: m.updatedAt.toISOString(),
  })),
  latihan: latihan.map((l) => ({
    id: l.id,
    kelas: l.kelas,
    title: l.title,
    target: l.target,
    order: l.order,
    published: l.published,
    difficulty: l.difficulty,
    kind: l.kind ?? 'latihan',
    accessCode: l.accessCode ?? null,
    timeLimit: l.timeLimit ?? null,
    openAt: l.openAt ? l.openAt.toISOString() : null,
    closeAt: l.closeAt ? l.closeAt.toISOString() : null,
    briefing: l.briefing ?? null,
    items: l.items,
    createdAt: l.createdAt.toISOString(),
    updatedAt: l.updatedAt.toISOString(),
  })),
  visits: visits.map((v) => ({
    deviceId: v.deviceId,
    kelas: v.kelas ?? null,
    screen: v.screen ?? null,
    visitedAt: v.visitedAt.toISOString(),
  })),
  kkm: kkm.map((k) => ({ kelas: k.kelas, value: k.value })),
};

mkdirSync('/home/z/my-project/src/lib/fb', { recursive: true });
writeFileSync('/home/z/my-project/src/lib/fb/seed-data.json', JSON.stringify(payload, null, 2));

console.log('=== HASIL EKSTRAKSI ===');
console.log('materi  :', payload.materi.length, payload.materi.map((m) => `K${m.kelas}:${m.title}`).join(', '));
console.log('latihan :', payload.latihan.length);
console.log('visits  :', payload.visits.length);
console.log('kkm     :', JSON.stringify(payload.kkm));
console.log('→ ditulis ke src/lib/fb/seed-data.json');
await db.$disconnect();
