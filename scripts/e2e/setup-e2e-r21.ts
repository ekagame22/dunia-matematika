// ============================================================
// Setup data uji E2E ronde 21 — briefing, draf, timer, jadwal
// Membuat 4 latihan uji di kelas 7 lewat API guru:
//  1. "Uji Briefing & Draf" — 6 soal, briefing custom, TANPA timer
//     (untuk alur: gate → briefing → mulai → jawab → keluar → lanjut)
//  2. "Uji Timer 5 Menit" — 4 soal, timeLimit 5 menit
//     (peringatan sisa 5 menit langsung muncul)
//  3. "Uji Tutup 30 Menit" — 4 soal, closeAt = sekarang + 30 menit
//     (badge kelap-kelip "Tutup 30 mnt lagi" + banner merah)
//  4. "Uji Belum Buka" — openAt = sekarang + 2 jam (popup belum dibuka)
//  5. "Uji Sudah Tutup" — closeAt = sekarang − 1 jam (popup sudah ditutup)
//  6. "Uji Nav 15 Soal" — 15 soal (navigator kisi tanpa scroll)
// Semua kode akses "UJI1" dst. supaya mudah dimasukkan.
// ============================================================

const BASE = 'http://localhost:3000';

async function main() {
  // login guru
  const login = await fetch(`${BASE}/api/guru/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'guru', password: 'dian070399' }),
  }).then((r) => r.json());
  if (!login.ok) throw new Error('login gagal: ' + JSON.stringify(login));
  const token = login.token;
  console.log('login ok, token:', String(token).slice(0, 12) + '…');

  const soal = (n: number) => ({
    prompt: `Berapakah hasil ${n} + ${n}?`,
    options: [String(n + n), String(n * n), String(n + n + 1), String(Math.max(1, n + n - 1))],
    answerIndex: 0,
    steps: [`${n} + ${n} = ${n + n}`],
  });

  const paket = [
    {
      judul: 'Uji Briefing & Draf',
      kode: 'UJI1',
      jumlah: 6,
      timer: null as number | null,
      openAt: null as string | null,
      closeAt: null as string | null,
      briefing: 'Baca soal dengan teliti sebelum menjawab.\nJangan bekerja sama dengan teman.\nHasil dikirim otomatis ke gurumu.',
    },
    {
      judul: 'Uji Timer 5 Menit',
      kode: 'UJI2',
      jumlah: 4,
      timer: 5,
      openAt: null,
      closeAt: null,
      briefing: 'Perhatikan sisa waktumu!',
    },
    {
      judul: 'Uji Tutup 30 Menit',
      kode: 'UJI3',
      jumlah: 4,
      timer: null,
      openAt: null,
      closeAt: new Date(Date.now() + 30 * 60000).toISOString(),
      briefing: null,
    },
    {
      judul: 'Uji Belum Buka',
      kode: 'UJI4',
      jumlah: 4,
      timer: null,
      openAt: new Date(Date.now() + 2 * 3600000).toISOString(),
      closeAt: null,
      briefing: null,
    },
    {
      judul: 'Uji Sudah Tutup',
      kode: 'UJI5',
      jumlah: 4,
      timer: null,
      openAt: null,
      closeAt: new Date(Date.now() - 3600000).toISOString(),
      briefing: null,
    },
    {
      judul: 'Uji Nav 15 Soal',
      kode: 'UJI6',
      jumlah: 15,
      timer: null,
      openAt: null,
      closeAt: null,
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
      kind: 'latihan',
      accessCode: p.kode,
      timeLimit: p.timer,
      openAt: p.openAt,
      closeAt: p.closeAt,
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
    console.log(`created: ${p.judul} (${res.id}) kode=${p.kode}`);
  }

  // simpan id untuk skrip browser
  const fs = await import('node:fs');
  fs.writeFileSync('/tmp/e2e-r21-ids.json', JSON.stringify(ids, null, 2));
  console.log('IDs tertulis ke /tmp/e2e-r21-ids.json');
  console.log('SELESAI');
}

main().catch((e) => {
  console.error('ERROR:', e);
  process.exit(1);
});

export {};
