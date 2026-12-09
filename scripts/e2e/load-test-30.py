#!/usr/bin/env python3
"""Uji beban: simulasi 30 siswa membuka beranda + masuk kelas +
halaman materi secara SERENTAK terhadap server produksi.
Ukuran: latensi, status, dan kegagalan."""
import concurrent.futures as cf
import time
import urllib.request
import json

BASE = 'http://localhost:3000'
N = 30  # jumlah "siswa"

# perjalanan khas satu siswa: beranda → konten kelas 7 → kunci → materi topik → daftar latihan
PATHS = [
    ('beranda-html', f'{BASE}/'),
    ('beranda-materi', f'{BASE}/api/materi'),
    ('kelas-content-7', f'{BASE}/api/kelas/content?kelas=7'),
    ('kelas-locks-7', f'{BASE}/api/kelas/locks?kelas=7'),
    ('materi-topic-bulat', f'{BASE}/api/materi/topic?target=topic:bulat'),
    ('latihan-list', f'{BASE}/api/kelas/latihan?target=topic:bulat'),
]


def fetch(tag_url):
    tag, url = tag_url
    t0 = time.perf_counter()
    try:
        with urllib.request.urlopen(url, timeout=30) as r:
            body = r.read()
            dt = (time.perf_counter() - t0) * 1000
            ok = 200 <= r.status < 300
            return tag, r.status, dt, len(body), ok
    except Exception as e:  # noqa: BLE001
        return tag, 0, (time.perf_counter() - t0) * 1000, 0, False


def run_wave(label, tasks):
    t0 = time.perf_counter()
    with cf.ThreadPoolExecutor(max_workers=len(tasks)) as ex:
        results = list(ex.map(fetch, tasks))
    total = (time.perf_counter() - t0) * 1000
    fails = [r for r in results if not r[4]]
    lat = sorted(r[2] for r in results)
    p50 = lat[len(lat) // 2]
    p95 = lat[int(len(lat) * 0.95)]
    print(f'{label}: {len(tasks)} permintaan serentak dalam {total:.0f} ms '
          f'| p50 {p50:.0f} ms | p95 {p95:.0f} ms | gagal {len(fails)}')
    for f in fails[:5]:
        print('  GAGAL:', f[0], f[1])
    return len(fails)


total_fails = 0
# gelombang 1: 30 siswa buka beranda pada saat yang sama
total_fails += run_wave('Gelombang beranda', [('beranda-html', f'{BASE}/')] * N)
# gelombang 2: 30 siswa masuk kelas & membaca materi (5 endpoint x 30)
tasks = []
for _ in range(N):
    for name, url in PATHS[1:]:
        tasks.append((name, url))
total_fails += run_wave('Gelombang kelas+materi', tasks)
# gelombang 3: ulang gelombang 2 (semua harus kena cache → jauh lebih cepat)
total_fails += run_wave('Gelombang ulang (cache)', tasks)

# sanity: isi respons masih benar
with urllib.request.urlopen(f'{BASE}/api/materi') as r:
    data = json.loads(r.read())
    print('sanity /api/materi: ok =', data.get('ok'), '| jumlah materi =', len(data.get('data', [])))
with urllib.request.urlopen(f'{BASE}/api/kelas/locks?kelas=7') as r:
    data = json.loads(r.read())
    print('sanity /api/kelas/locks: ok =', data.get('ok'), '| kunci terbuka =', len(data.get('locks', {})))

print('TOTAL GAGAL:', total_fails)
