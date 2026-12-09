# Panduan Publish — Dunia Matematika v7.0.3

Paket: `dunia-matematika-stage.tgz` (22 MB, 1.800 entri) — aplikasi Next.js 16 standalone
siap jalan di Linux x64 + Node.js 24, port 3000. Sudah termasuk `node_modules` produksi,
aset statis, PWA (manifest, sw.js, versi.json), dan `start.sh`.

## Cara pakai (server Linux mana pun dengan Node 24)

```bash
mkdir -p /app && tar -xzf dunia-matematika-stage.tgz -C /app
cd /app && bash start.sh        # jalan foreground di 0.0.0.0:3000
# atau di balik systemd/pm2: exec node server.js dengan NODE_ENV=production
```

Verifikasi: `curl http://localhost:3000/versi.json` → `{"versi":"7.0.3"}`

## Publish via ZCode Sites (bila kredensial tersedia)

Di sesi ZCode yang plugin Sites-nya aktif dan sudah sign-in:

```bash
node skills/site-deploy/scripts/zcode-site.mjs deploy .zcode-site/stage \
  --new --name "Dunia Matematika" --prefix dunia-matematika
```

## Sudah diverifikasi di sandbox ini

- `zcode-site check` lokal: **live, HTTP 200**
- Paket lolos kontrak ZCode Sites (23 MB terkompresi < 200 MB; 1.528 file < 20.000;
  binari native sharp = linux x64 ✓)
- `.env` TIDAK ikut (rahasia `DATABASE_URL` tidak dipakai runtime — data via Firebase)

## Catatan

- Fitur **Generate AI** di Panel Guru butuh kredensial `z-ai-web-dev-sdk` yang tidak
  tersedia di cloud — fitur lain (belajar, kuis, analisa, ekspor nilai/PDF/Excel, PWA)
  berjalan normal.
- Data aplikasi tetap di Firebase proyek Anda sendiri.
