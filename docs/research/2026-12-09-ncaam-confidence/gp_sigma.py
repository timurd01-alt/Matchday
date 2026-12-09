"""Candidate: sigma depends on games played by the fewer-games team, fitted on history, tested live."""
import json, sys, math, random, collections
from statistics import NormalDist
N = NormalDist()
hist = json.load(open(sys.argv[1])); S = json.load(open("live_rows.json"))
B = ((0, 3), (3, 6), (6, 9), (9, 999))
bucket = lambda g: next(i for i, (lo, hi) in enumerate(B) if lo <= g < hi)
H = [(r["raw"], 1.0 if r["actual"] > 0 else 0.0, min(r["home_games"], r["away_games"])) for r in hist if r["season"] in (2025, 2026) and r["actual"] != 0]
fit = {}
for i in range(len(B)):
    g = [(m, y) for m, y, gp in H if bucket(gp) == i]
    fit[i] = min((sum((N.cdf(m/s)-y)**2 for m, y in g)/len(g), s) for s in [x/4 for x in range(40, 81)])[1]
print("fitted sigma by fewer-games bucket:", {f"{B[i][0]}-{B[i][1]-1}": fit[i] for i in fit})
L = [r for r in S if r["exact_m"] and r["home_gp"] is not None and r["away_gp"] is not None]
def boot(byday, draws=4000):
    groups = list(byday.values()); flat = [x for g in groups for x in g]; rng = random.Random(20261209); ms = []
    for _ in range(draws):
        pick = [x for _ in groups for x in rng.choice(groups)]; ms.append(sum(pick)/len(pick))
    ms.sort(); return sum(flat)/len(flat), ms[100], ms[3899]
for label, rows in (("all", L), ("priced", [r for r in L if r["mkt_home"] is not None])):
    bd = collections.defaultdict(list)
    for r in rows:
        s = fit[bucket(min(r["home_gp"], r["away_gp"]))]; y = r["home_won"]
        bd[r["date"]].append((N.cdf(r["m"]/s)-y)**2 - (N.cdf(r["m"]/11.5)-y)**2)
    m, lo, hi = boot(bd); print(f"live {label:6} n={len(rows)} Brier diff {m:+.4f} ({lo:+.4f} to {hi:+.4f})")
