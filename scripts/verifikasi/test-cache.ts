// ============================================================
// UJI UNIT — mesin cache SWR (src/lib/fb/cache.ts) v3.17
// Memastikan semantik yang diandalkan lapisan data Firestore:
//   1. TTL: hit segar → fetcher TIDAK dipanggil ulang
//   2. SWR: data basi → balas basi seketika + segarkan di latar
//   3. dedup: panggilan serentak → fetcher sekali
//   4. invalidate: baca berikutnya refetch; fetch LAMA yang selesai
//      setelah invalidate TIDAK boleh menimpa data baru (epoch)
//   5. fresh: penegakan batas selalu baca segar
// Dijalankan: bunx tsx scripts/verifikasi/test-cache.ts
// ============================================================

import { cached, invalidate, peekCache } from '../../src/lib/fb/cache';

let gagal = 0;
function cek(nama: string, kondisi: boolean, detail = ''): void {
  if (kondisi) {
    console.log(`  LULUS — ${nama}`);
  } else {
    gagal += 1;
    console.error(`  GAGAL — ${nama}${detail ? ` (${detail})` : ''}`);
  }
}

const tidur = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

async function utama(): Promise<void> {
  console.log('1) TTL hit segar');
  {
    let panggil = 0;
    const nilai = await cached('t:ttl', 60_000, async () => {
      panggil += 1;
      return 'A';
    });
    const lagi = await cached('t:ttl', 60_000, async () => {
      panggil += 1;
      return 'B';
    });
    cek('nilai pertama', nilai === 'A');
    cek('hit segar mengembalikan nilai cache', lagi === 'A');
    cek('fetcher hanya 1x', panggil === 1, `panggil=${panggil}`);
  }

  console.log('2) SWR — basi dipakai, digarap di latar');
  {
    let panggil = 0;
    await cached('t:swr', 30, async () => {
      panggil += 1;
      return 'v1';
    });
    await tidur(60); // basi
    const saatBasi = await cached('t:swr', 30, async () => {
      panggil += 1;
      return 'v2';
    }, { swr: true });
    cek('balas nilai basi seketika', saatBasi === 'v1');
    cek('fetcher latar dipicu', panggil === 2, `panggil=${panggil}`);
    await tidur(30); // beri waktu fetch latar selesai
    const setelah = await cached('t:swr', 60_000, async () => {
      panggil += 1;
      return 'v3';
    }, { swr: true });
    cek('konsumen berikut menerima hasil refresh', setelah === 'v2', `dapat=${setelah}`);
  }

  console.log('3) Dedup panggilan serentak');
  {
    let panggil = 0;
    const [a, b, c] = await Promise.all([
      cached('t:dedup', 60_000, async () => {
        panggil += 1;
        await tidur(20);
        return 42;
      }),
      cached('t:dedup', 60_000, async () => {
        panggil += 1;
        await tidur(20);
        return 42;
      }),
      cached('t:dedup', 60_000, async () => {
        panggil += 1;
        await tidur(20);
        return 42;
      }),
    ]);
    cek('hasil sama untuk semua pemanggil', a === 42 && b === 42 && c === 42);
    cek('fetcher hanya 1x walau 3 serentak', panggil === 1, `panggil=${panggil}`);
  }

  console.log('4) Invalidate — epoch mencegah fetch lama menimpa');
  {
    let panggil = 0;
    // fetch LAMBAT dimulai (nilai "lama"), selesai SETELAH invalidate
    const janjiLama = cached('t:inv', 60_000, async () => {
      panggil += 1;
      await tidur(50);
      return 'LAMA';
    });
    await tidur(10); // fetch lama sedang berjalan
    invalidate(['t:inv']); // "tulisan" terjadi di tengah fetch
    await janjiLama; // pemanggil tetap menerima nilainya
    const baru = await cached('t:inv', 60_000, async () => {
      panggil += 1;
      return 'BARU';
    });
    cek('baca setelah invalidate mendapat data baru', baru === 'BARU', `dapat=${baru}`);
    cek('hasil fetch lama TIDAK tersimpan', peekCache('t:inv') === 'BARU');
    cek('fetcher dua kali (lama + baru)', panggil === 2, `panggil=${panggil}`);
  }

  console.log('5) Opsi fresh — lewati cache, hasil segar tersimpan');
  {
    let panggil = 0;
    await cached('t:fresh', 60_000, async () => {
      panggil += 1;
      return 'cache';
    });
    const segar = await cached('t:fresh', 60_000, async () => {
      panggil += 1;
      return 'server';
    }, { fresh: true });
    cek('fresh membaca dari fetcher', segar === 'server', `dapat=${segar}`);
    cek('hasil segar tersimpan (data terbaru)', peekCache('t:fresh') === 'server');
    cek('fetcher dua kali', panggil === 2, `panggil=${panggil}`);
    const setelah = await cached('t:fresh', 60_000, async () => {
      panggil += 1;
      return 'lain';
    });
    cek('bacaan berikut menimbang hasil fresh', setelah === 'server', `dapat=${setelah}`);
  }

  console.log('6) Invalidate prefix — hanya kunci berawalan itu');
  {
    await cached('a:1', 60_000, async () => 'a1');
    await cached('b:1', 60_000, async () => 'b1');
    invalidate(['a:']);
    cek('kunci ber-prefix dihapus', peekCache('a:1') === null);
    cek('kunci lain selamat', peekCache('b:1') === 'b1');
  }

  if (gagal > 0) {
    console.error(`\nTOTAL GAGAL: ${gagal}`);
    process.exit(1);
  }
  console.log('\nSEMUA UJI CACHE LULUS');
}

void utama();
