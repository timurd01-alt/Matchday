import json, sys, math, collections, datetime as dt
from statistics import NormalDist
N = NormalDist()
S = json.load(open("live_rows.json")); hist = json.load(open(sys.argv[1]))
P = [r for r in S if r["mkt_home"] is not None and r["home_gp"] is not None and r["away_gp"] is not None]
def info(g):
    xs = [r["p_home"] - r["mkt_home"] for r in g]; ys = [r["home_won"] - r["mkt_home"] for r in g]
    mx, my = sum(xs)/len(xs), sum(ys)/len(ys)
    sxx = sum((a-mx)**2 for a in xs)
    b = sum((a-mx)*(c-my) for a, c in zip(xs, ys))/sxx
    resid = [c-my-b*(a-mx) for a, c in zip(xs, ys)]
    se = math.sqrt(sum(e*e for e in resid)/(len(xs)-2)/sxx)
    return b, se
def show(name, g):
    if len(g) < 40: print(f"{name:30} n={len(g)} (too few)"); return
    b, se = info(g)
    bm = sum((r["p_home"]-r["home_won"])**2 for r in g)/len(g); bk = sum((r["mkt_home"]-r["home_won"])**2 for r in g)/len(g)
    ad = sum(abs(r["p_home"]-r["mkt_home"]) for r in g)/len(g)*100
    print(f"{name:30} n={len(g):4} |model-mkt| {ad:4.1f}pts  info slope {b:+.2f}±{1.96*se:.2f}  Brier model {bm:.4f} mkt {bk:.4f}")
print("Information slope: regress (outcome - market) on (model - market), home side. 1 = model's deviation fully right, 0 = no information, <0 = wrong way.")
show("all priced", P)
gpmin = lambda r: min(r["home_gp"], r["away_gp"])
for lo, hi in ((0, 3), (3, 6), (6, 99)): show(f"fewer-games team has {lo}-{hi-1}", [r for r in P if lo <= gpmin(r) < hi])
wk = lambda r: (dt.date.fromisoformat(r["date"]) - dt.date(2026, 11, 2)).days // 7 + 1
for w in (1, 2, 3, 4, 5): show(f"week {w}", [r for r in P if wk(r) == w])
show("model leans home vs market", [r for r in P if r["p_home"] > r["mkt_home"]])
show("model leans away vs market", [r for r in P if r["p_home"] < r["mkt_home"]])
show("market home fav (>50%)", [r for r in P if r["mkt_home"] > .5])
show("market home dog (<50%)", [r for r in P if r["mkt_home"] < .5])
# historical residual SD by games played (early season)
H = [r for r in hist if r["season"] in (2025, 2026)]
print("\nHistory walk-forward, residual SD of actual around projection by the fewer-games team:")
for lo, hi in ((0, 3), (3, 6), (6, 9), (9, 13), (13, 99)):
    g = [r["actual"]-r["raw"] for r in H if lo <= min(r["home_games"], r["away_games"]) < hi]
    mu = sum(g)/len(g); print(f"  {lo}-{hi-1} games n={len(g)} mean {mu:+.2f} sd {math.sqrt(sum((x-mu)**2 for x in g)/len(g)):.2f}")
print("Live 2026-27, same:")
L = [r for r in S if r["exact_m"] and r["home_gp"] is not None and r["away_gp"] is not None]
for lo, hi in ((0, 3), (3, 6), (6, 9), (9, 99)):
    g = [r["actual"]-r["m"] for r in L if lo <= min(r["home_gp"], r["away_gp"]) < hi]
    mu = sum(g)/len(g); print(f"  {lo}-{hi-1} games n={len(g)} mean {mu:+.2f} sd {math.sqrt(sum((x-mu)**2 for x in g)/len(g)):.2f}")
