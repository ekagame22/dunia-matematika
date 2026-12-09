// ============================================================
// DUNIA MATEMATIKA — Konversi dokumen Firestore → tipe aplikasi
// Struktur koleksi MIRROR skema Prisma lama (nama kolom sama)
// sehingga logika tampilan tidak berubah:
//   materi/{id}    : kelas, title, order, published, sections(JSON),
//                    htmlFull, createdAt, updatedAt
//   latihan/{id}   : kelas, title, target, order, published,
//                    difficulty, kind, accessCode, timeLimit,
//                    openAt, closeAt, briefing, items(JSON), …
//   attempts/{id}  : latihanId, student*, deviceId, skor, answers(JSON), finishedAt
//   attemptState/… : penghitung pengerjaan per perangkat & per nama (publik)
//   kkm/{kelas}    : value
//   resetLog/{id}  : jejak atur-ulang kesempatan
//   appMeta/seed   : marker auto-seed awal
// (v3.2: koleksi "visits" dihapus — pelacakan kunjungan tidak ada lagi)
// ============================================================

import type { Timestamp } from 'firebase/firestore';
import type {
  CustomMateri,
  KelasId,
  Latihan,
  LatihanKind,
  LatihanSummary,
  LatihanTarget,
  MateriSection,
  QuizItem,
} from '@/lib/content/types';
import { ACCESS_CODE_LENGTH, parseLatihanKind } from '@/lib/content/types';
import seedJson from './seed-data.json';

// ---------------- Seed terbundel (fallback lokal) ----------------

export interface SeedMateriRow {
  id: string;
  kelas: number;
  title: string;
  order: number;
  published: boolean;
  sections: string;
  htmlFull: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SeedLatihanRow {
  id: string;
  kelas: number;
  title: string;
  target: string;
  order: number;
  published: boolean;
  difficulty: string;
  kind: string;
  accessCode: string | null;
  timeLimit: number | null;
  openAt: string | null;
  closeAt: string | null;
  briefing: string | null;
  items: string;
  createdAt: string;
  updatedAt: string;
}

export interface SeedBundle {
  version: number;
  extractedAt: string;
  materi: SeedMateriRow[];
  latihan: SeedLatihanRow[];
  kkm: { kelas: number; value: number }[];
}

/** Snapshot data saat migrasi SQLite → Firestore (dibundel ke app) */
export const seedBundle = seedJson as unknown as SeedBundle;

// ---------------- helper umum ----------------

export function toKelas(raw: number | undefined | null): KelasId {
  return raw === 7 || raw === 8 || raw === 9 ? raw : 7;
}


export function toDate(ts: Timestamp | null | undefined): Date {
  return ts ? ts.toDate() : new Date(0);
}

function parseJsonArray<T>(raw: string | undefined | null): T[] {
  try {
    const parsed = JSON.parse(raw ?? '[]') as T[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// ---------------- materi ----------------

export interface MateriDocData {
  kelas?: number;
  title?: string;
  order?: number;
  published?: boolean;
  sections?: string;
  htmlFull?: string | null;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface MateriRowLike {
  id: string;
  kelas: number;
  title: string;
  order: number;
  published: boolean;
  sections: string;
  htmlFull: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/** Baris materi Firestore → tipe CustomMateri (bentuk API lama) */
export function materiRowToView(row: MateriRowLike): CustomMateri {
  return {
    id: row.id,
    kelas: toKelas(row.kelas),
    title: row.title,
    published: row.published,
    htmlFull: row.htmlFull && row.htmlFull.trim().length > 0 ? row.htmlFull : undefined,
    sections: parseJsonArray<MateriSection>(row.sections),
  };
}

/** Urutan standar: kelas → order → waktu dibuat */
export function sortMateriRows<T extends { kelas: number; order: number; createdAt: Date }>(rows: T[]): T[] {
  return [...rows].sort(
    (a, b) => a.kelas - b.kelas || a.order - b.order || a.createdAt.getTime() - b.createdAt.getTime(),
  );
}

// ---------------- latihan ----------------

export interface LatihanDocData {
  kelas?: number;
  title?: string;
  target?: string;
  order?: number;
  published?: boolean;
  difficulty?: string;
  kind?: string | null;
  accessCode?: string | null;
  timeLimit?: number | null;
  openAt?: Timestamp | null;
  closeAt?: Timestamp | null;
  briefing?: string | null;
  items?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface LatihanRowLike {
  id: string;
  kelas: number;
  title: string;
  target: string;
  order: number;
  published: boolean;
  kind: string | null;
  accessCode: string | null;
  timeLimit: number | null;
  openAt: Date | null;
  closeAt: Date | null;
  briefing: string | null;
  items: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface LatihanParsed extends Latihan {
  itemsRaw: string;
}

/** Baris latihan → tipe Latihan (bentuk API lama) + items mentah */
export function latihanRowToParsed(row: LatihanRowLike): LatihanParsed | null {
  const items = parseJsonArray<QuizItem>(row.items);
  if (items.length === 0) return null;
  return {
    id: row.id,
    kelas: toKelas(row.kelas),
    title: row.title,
    target: row.target as LatihanTarget,
    published: row.published,
    kind: parseLatihanKind(row.kind ?? 'latihan'),
    accessCode: row.accessCode ?? '',
    timeLimit: row.timeLimit ?? null,
    openAt: row.openAt ? row.openAt.toISOString() : null,
    closeAt: row.closeAt ? row.closeAt.toISOString() : null,
    briefing: row.briefing ?? null,
    items,
    itemsRaw: row.items,
  };
}

/** Urutan standar latihan: kelas → order → waktu dibuat */
export function sortLatihanRows<T extends { kelas: number; order: number; createdAt: Date }>(rows: T[]): T[] {
  return [...rows].sort(
    (a, b) => a.kelas - b.kelas || a.order - b.order || a.createdAt.getTime() - b.createdAt.getTime(),
  );
}

/** Ringkasan latihan (bentuk API lama) dari baris + KKM */
export function latihanRowToSummary(
  row: LatihanRowLike,
  kkm: number,
  withTarget: boolean,
): LatihanSummary & { target?: string } {
  const items = parseJsonArray<QuizItem>(row.items);
  const summary: LatihanSummary & { target?: string } = {
    id: row.id,
    title: row.title,
    count: items.length,
    kind: parseLatihanKind(row.kind ?? 'latihan'),
    requiresCode: !!row.accessCode && row.accessCode.length === ACCESS_CODE_LENGTH, // v3.15.0: konstanta bersama — dulu angka sihir 4
    timeLimit: row.timeLimit ?? null,
    openAt: row.openAt ? row.openAt.toISOString() : null,
    closeAt: row.closeAt ? row.closeAt.toISOString() : null,
    kkm,
  };
  if (withTarget) summary.target = row.target;
  return summary;
}

export function latihanKindOf(row: { kind?: string | null }): LatihanKind {
  return parseLatihanKind(row.kind ?? 'latihan');
}
