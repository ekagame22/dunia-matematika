// ============================================================
// Setup data uji E2E ronde 22 — timer HUD kelap-kelip, pengingat
// 30/10/5 menit, popup "sudah dikerjakan 2x", info hub kelas.
// Membuat latihan uji di kelas 7 lewat API guru:
//  1. "Uji R22 Timer 33 Mnt" — 2 soal, timer 33 menit, tanpa kode
//     (dialog 30/10/5 mnt diuji lewat manipulasi deadline draf)
//  2. "Uji R22 Latihan 2X" — 2 soal, tanpa kode, tanpa timer
//     (dikerjakan 2x → klik kartu → popup "Sudah Dikerjakan 2x")
//  3. "Uji R22 Ulangan" — 2 soal ulangan (1x) tanpa kode
//     (dikerjakan 1x → klik kartu → popup "Sudah Dikerjakan 1x")
// ============================================================

const BASE = 'http://localhost:3000';

async function main() {
  const login = await fetch(`${BASE}/api/guru/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'guru', password: 'dian070399' }),
  }).then((r) => r.json());
  if (!login.ok) throw new Error('login gagal: ' + JSON.stringify(login));
  const token = login.token;
  console.log('login ok');

  const soal = (n: number) => ({
    prompt: `Berapakah hasil ${n} + ${n}?`,
    options: [String(n + n), String(n * n), String(n + n + 1), String(Math.max(1, n + n - 1))],
    answerIndex: 0,
    steps: [`${n} + ${n} = ${n + n}`],
  });

  const paket = [
    {
      judul: 'Uji R22 Timer 33 Mnt',
      kode: null as string | null,
      jumlah: 2,
      timer: 33,
      kind: 'latihan',
      briefing: 'Timer besar — perhatikan pengingat waktunya.',
    },
    {
      judul: 'Uji R22 Latihan 2X',
      kode: null,
      jumlah: 2,
      timer: null,
      kind: 'latihan',
      briefing: null,
    },
    {
      judul: 'Uji R22 Ulangan',
      kode: null,
      jumlah: 2,
      timer: null,
      kind: 'ulangan',
      briefing: null,
    },
  ];

  const ids: Record<string, string> = {};
  for (const p of paket) {
    const body = {
      kelas: 7,
      title: p.judul,
      target: 'umum',
      published: true,
      difficulty: 'sedang',
      kind: p.kind,
      accessCode: p.kode ?? '',
      timeLimit: p.timer,
      openAt: null,
      closeAt: null,
      briefing: p.briefing ?? '',
      items: Array.from({ length: p.jumlah }, (_, i) => soal(i + 2)),
    };
    const res = await fetch(`${BASE}/api/guru/latihan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    }).then((r) => r.json());
    if (!res.ok) throw new Error(`gagal buat ${p.judul}: ` + JSON.stringify(res));
    ids[p.judul] = res.id;
    console.log(`created: ${p.judul} (${res.id})`);
  }

  const fs = await import('node:fs');
  fs.writeFileSync('/tmp/e2e-r22-ids.json', JSON.stringify(ids, null, 2));
  console.log('IDs tertulis ke /tmp/e2e-r22-ids.json');
  console.log('SELESAI');
}

main().catch((e) => {
  console.error('ERROR:', e);
  process.exit(1);
});

export {};
