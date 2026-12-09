// Reset password akun guru ke default (dian070399) — sinkron dengan seed.ts.
import { PrismaClient } from '@prisma/client';
import { randomBytes, scryptSync } from 'node:crypto';

const db = new PrismaClient();
const salt = randomBytes(16).toString('hex');
const hash = scryptSync('dian070399', salt, 64).toString('hex');
await db.guru.update({
  where: { username: 'guru' },
  data: { passwordHash: `${salt}:${hash}` },
});
await db.$disconnect();
console.log('OK: password guru direset ke dian070399');
