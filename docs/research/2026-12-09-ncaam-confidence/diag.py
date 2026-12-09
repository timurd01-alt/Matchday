import json, sys, math, collections, datetime as dt
from statistics import NormalDist, pstdev
N = NormalDist()
R = json.load(open(sys.argv[1]))
R = [r for r in R if r["exact_m"]]
def ols(xs, ys):
    mx, my = sum(xs)/len(xs), sum(ys)/len(ys)
    b = sum((a-mx)*(c-my) for a, c in zip(xs, ys)) / sum((a-mx)**2 for a in xs)
    return b, my - b*mx
def brier(rows, s, k=1.0):
    return sum((N.cdf(k*r["m"]/s) - r["home_won"])**2 for r in rows)/len(rows)
def report(name, g):
    if len(g) < 30: return
    res = [r["actual"]-r["m"] for r in g]
    b, a = ols([r["m"] for r in g], [r["actual"] for r in g])
    rmse = math.sqrt(sum(e*e for e in res)/len(res))
    best = min((brier(g, s), s) for s in [x/2 for x in range(18, 41)])
    print(f"{name:26} n={len(g):4} bias={sum(res)/len(res):+5.2f} rmse={rmse:5.2f} slope={b:4.2f} "
          f"brier@11.5={brier(g,11.5):.4f} best sigma {best[1]} ({best[0]:.4f})")
report("all", R)
wk = lambda r: (dt.date.fromisoformat(r["date"]) - dt.date(2026,11,2)).days//7 + 1
for w in sorted({wk(r) for r in R}): report(f"week {w}", [r for r in R if wk(r)==w])
for lo, hi in ((0,3),(3,6),(6,9),(9,99)):
    report(f"min games {lo}-{hi-1}", [r for r in R if r["home_gp"] is not None and r["away_gp"] is not None and lo<=min(r["home_gp"],r["away_gp"])<hi])
for lo, hi in ((0,4),(4,8),(8,14),(14,99)):
    report(f"|proj| {lo}-{hi}", [r for r in R if lo<=abs(r["m"])<hi])
report("pick = home", [r for r in R if r["pick_home"]])
report("pick = away", [r for r in R if not r["pick_home"]])
report("priced", [r for r in R if r["mkt_home"] is not None])
