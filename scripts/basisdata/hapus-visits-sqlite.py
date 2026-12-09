#!/usr/bin/env python3
# ============================================================
# DUNIA MATEMATIKA — Hapus baris KUNJUNGAN (SiteVisit) dari SQLite
# (v3.2) Pelacakan kunjungan dihapus dari aplikasi; skrip ini
# membersihkan data lama di LAPISAN APLIKASI (DELETE baris lewat
# SQL — tabel & database TIDAK dihapus/dirombak, hanya barisnya).
# Jalankan: python3 scripts/hapus-visits-sqlite.py
# ============================================================
import sqlite3
import sys

DB = 'db/custom.db'

con = sqlite3.connect(DB)
try:
    tables = [r[0] for r in con.execute("SELECT name FROM sqlite_master WHERE type='table'")]
    if 'SiteVisit' not in tables:
        print('Tabel SiteVisit tidak ada — tidak ada yang perlu dibersihkan.')
        sys.exit(0)
    sebelum = con.execute('SELECT COUNT(*) FROM SiteVisit').fetchone()[0]
    print(f'Baris kunjungan (SiteVisit) ditemukan: {sebelum}')
    if sebelum == 0:
        print('Tabel sudah bersih — tidak ada yang dihapus.')
        sys.exit(0)
    cur = con.execute('DELETE FROM SiteVisit')
    con.commit()
    sesudah = con.execute('SELECT COUNT(*) FROM SiteVisit').fetchone()[0]
    print(f'Selesai: {cur.rowcount} baris kunjungan dihapus (tabel dipertahankan, kosong).')
    print(f'Verifikasi: sisa baris = {sesudah}')
finally:
    con.close()
