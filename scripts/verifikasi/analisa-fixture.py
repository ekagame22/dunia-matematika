#!/usr/bin/env python3
# ============================================================
# DUNIA MATEMATIKA — Fixture uji mesin ANALISA BUTIR (Python)
# Menghasilkan dataset uji deterministik + NILAI EKSPEKTASI yang
# dihitung dengan implementasi INDEPENDEN (numpy) — untuk
# membandingkan hasil mesin TypeScript (scripts/test-analisa.ts).
# Dataset: 20 siswa × 6 soal (4 PG · 1 Benar-Salah · 1 Esai) —
# sengaja memuat soal mudah/sedang/sukar + 1 soal daya pembeda
# NEGATIF supaya seluruh cabang klasifikasi teruji.
# ============================================================
import json
import random
import numpy as np
from pathlib import Path

random.seed(42)
rng = np.random.default_rng(42)

OUT = Path(__file__).parent.parent / "fixtures"
OUT.mkdir(exist_ok=True)

# ---------------- susun data ----------------
N = 20
siswa = []
# kemampuan dasar tiap siswa (naik) — total skor akan beragam
for i in range(N):
    kemampuan = (i + 1) / N  # 0.05 .. 1.00
    s = {
        "nama": f"Siswa Uji {i+1:02d}",
        "kelas": f"7-{chr(65 + i % 3)}",
        "jawaban": [],
    }
    jawab = []

    # S1 PG kunci C — MUDAH (hampir semua benar)
    benar = random.random() < 0.35 + 0.6 * kemampuan
    jawab.append("C" if benar else random.choice(["A", "B", "D"]))
    # S2 PG kunci A — SEDANG (diskriminatif)
    benar = random.random() < 0.15 + 0.55 * kemampuan
    jawab.append("A" if benar else random.choice(["B", "C", "D"]))
    # S3 PG kunci D — SUKAR namun membedakan baik
    benar = random.random() < -0.1 + 0.65 * kemampuan
    jawab.append("D" if benar else random.choice(["A", "B", "C"]))
    # S4 PG kunci B — NEGATIF KUAT: siswa lemah justru benar, siswa kuat salah
    benar = random.random() < 0.72 - 0.85 * kemampuan
    jawab.append("B" if benar else random.choice(["A", "C", "D"]))
    # S5 BS kunci B — sedang
    benar = random.random() < 0.3 + 0.35 * kemampuan
    jawab.append("B" if benar else "S")
    # S6 ESAI skor maks 5 — proporsional kemampuan
    skor = max(0, min(5, round(5 * (0.15 + 0.75 * kemampuan) + rng.normal(0, 0.8))))
    jawab.append(skor)
    s["jawaban"] = jawab
    siswa.append(s)

soal = [
    {"no": 1, "jenis": "pg", "kunci": "C", "jumlahOpsi": 4, "skorMaks": 1, "teks": "Operasi bilangan bulat"},
    {"no": 2, "jenis": "pg", "kunci": "A", "jumlahOpsi": 4, "skorMaks": 1, "teks": "Pecahan senilai"},
    {"no": 3, "jenis": "pg", "kunci": "D", "jumlahOpsi": 4, "skorMaks": 1, "teks": "Himpunan"},
    {"no": 4, "jenis": "pg", "kunci": "B", "jumlahOpsi": 4, "skorMaks": 1, "teks": "Soal jebakan (uji negatif)"},
    {"no": 5, "jenis": "bs", "kunci": "B", "skorMaks": 1, "teks": "Benar salah pecahan"},
    {"no": 6, "jenis": "esai", "kunci": None, "skorMaks": 5, "teks": "Uraian FPB/KPK"},
]

# ---------------- hitung ekspektasi (numpy, independen) ----------------

def skor_butir(defs, j):
    maks = defs["skorMaks"]
    if defs["jenis"] == "esai":
        return float(j) if j is not None else 0.0
    if j is None:
        return 0.0
    if defs["jenis"] == "pg":
        return maks if j == defs["kunci"] else 0.0
    if defs["jenis"] == "bs":
        return maks if j == defs["kunci"] else 0.0
    return 0.0

matriks = np.array([[skor_butir(s, w["jawaban"][i]) for i, s in enumerate(soal)] for w in siswa])
total = matriks.sum(axis=1)
k = len(soal)
n = N

# kelompok 27% (dibulatkan — sama seperti mesin TS: round)
ukuran = max(1, round(0.27 * n))
urut = np.argsort(-total, kind="stable")
atas = urut[:ukuran]
bawah = urut[n - ukuran :]

butir_exp = []
sum_var_i = 0.0
for i, s in enumerate(soal):
    kol = matriks[:, i]
    maks = s["skorMaks"]
    p = kol.mean() / maks
    p_atas = kol[atas].mean() / maks
    p_bawah = kol[bawah].mean() / maks
    dp = p_atas - p_bawah
    # korelasi butir-total (numpy)
    if kol.std() > 0 and total.std() > 0:
        r = float(np.corrcoef(kol, total)[0, 1])
    else:
        r = None
    # klasifikasi (duplikasi aturan TS — sengaja: uji aturan, bukan salinan kode)
    kes = "Mudah" if p >= 0.71 else ("Sedang" if p >= 0.30 else "Sukar")
    if dp < 0:
        daya = "Negatif"
    elif dp <= 0.20:
        daya = "Rendah"
    elif dp <= 0.40:
        daya = "Cukup"
    elif dp <= 0.60:
        daya = "Baik"
    else:
        daya = "Sangat Baik"
    # pengecoh PG
    pengecoh = {}
    if s["jenis"] == "pg":
        for label in ["A", "B", "C", "D"]:
            jum = sum(1 for w in siswa if w["jawaban"][i] == label)
            pengecoh[label] = {"jumlah": jum, "persen": round(jum / n * 100, 1)}
        tj = sum(1 for w in siswa if w["jawaban"][i] is None)
        if tj:
            pengecoh["Tidak dijawab"] = {"jumlah": tj, "persen": round(tj / n * 100, 1)}
    butir_exp.append({
        "no": s["no"],
        "p": round(float(p), 3),
        "dp": round(float(dp), 3),
        "r": None if r is None else round(float(r), 3),
        "kesukaran": kes,
        "dayaPembeda": daya,
        "pengecoh": pengecoh,
        "jumlahBenar": int((kol >= maks - 1e-9).sum()),
    })
    sum_var_i += float(kol.var(ddof=0))

# alpha (ada esai → Cronbach's Alpha; sama rumus KR-20 utk dikotomus)
var_total = float(total.var(ddof=0))
alpha = k / (k - 1) * (1 - sum_var_i / var_total)

# r-tabel N=20 (tabel product-moment α=0,05): df=18, t=2.101
r_tabel = 2.101 / (2.101**2 + 18) ** 0.5

fixture = {
    "judul": "Fixture Uji Analisa Butir",
    "soal": soal,
    "siswa": siswa,
    "expected": {
        "jumlahSiswa": n,
        "jumlahSoal": k,
        "ukuranKelompok": ukuran,
        "rTabel": round(r_tabel, 3),
        "reliabilitas": round(float(alpha), 3),
        "metode": "Cronbach's Alpha",
        "butir": butir_exp,
    },
}

(OUT / "analisa-fixture.json").write_text(json.dumps(fixture, indent=1, ensure_ascii=False), encoding="utf-8")
print("fixture tertulis:", OUT / "analisa-fixture.json")
print("alpha:", round(float(alpha), 3), "· r-tabel N=20:", round(r_tabel, 3))
print("total skor unik:", len(set(total.tolist())) == n)
