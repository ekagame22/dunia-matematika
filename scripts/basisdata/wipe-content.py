#!/usr/bin/env python3
"""Wipe all content data: materi, latihan (+ attempts), locks, reset log.
Keeps: guru account, class codes, KKM settings."""
import sqlite3

DB = '/home/z/my-project/db/custom.db'

con = sqlite3.connect(DB)
cur = con.cursor()

tables = ['CustomMateri', 'Latihan', 'LatihanAttempt', 'MateriLock', 'ResetLog']
for t in tables:
    try:
        cur.execute(f'DELETE FROM "{t}"')
        print(f'{t}: deleted {cur.rowcount} rows')
    except Exception as e:
        print(f'{t}: {e}')

# Drop leftover tables from removed models (bila masih ada)
for t in ['CustomQuiz', 'GameAttempt', 'TopicVisibility', 'TopicOverride']:
    try:
        cur.execute(f'DROP TABLE IF EXISTS "{t}"')
        print(f'{t}: dropped')
    except Exception as e:
        print(f'{t}: {e}')

con.commit()

print('\n--- SISA DATA ---')
for t in ['Guru', 'ClassCode', 'CustomMateri', 'Latihan', 'LatihanAttempt', 'MateriLock', 'ResetLog', 'KkmSetting']:
    try:
        cur.execute(f'SELECT COUNT(*) FROM "{t}"')
        print(f'{t}: {cur.fetchone()[0]}')
    except Exception as e:
        print(f'{t}: ERR {e}')
con.close()
print('DONE')
