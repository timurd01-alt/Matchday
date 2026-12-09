"""Week 2 (Nov 9-15): did the market know early what our ratings learned later?"""
import json, math, collections
from statistics import NormalDist
N = NormalDist(); SIG = 11.5
R = json.load(open("ratings.json")); L = json.load(open("lock_rows.json"))
byname = {k: {v["name"]: v for v in d.values()} for k, d in R.items()}
def em(stamp, team): v = byname[stamp].get(team); return None if v is None else v["em"]
def ols(xs, ys):
    mx, my = sum(xs)/len(xs), sum(ys)/len(ys); sxx = sum((a-mx)**2 for a in xs)
    b = sum((a-mx)*(c-my) for a, c in zip(xs, ys))/sxx
    se = math.sqrt(sum((c-my-b*(a-mx))**2 for a, c in zip(xs, ys))/(len(xs)-2)/sxx); return b, se
def corr(xs, ys):
    mx, my = sum(xs)/len(xs), sum(ys)/len(ys)
    return sum((a-mx)*(c-my) for a, c in zip(xs, ys))/math.sqrt(sum((a-mx)**2 for a in xs)*sum((c-my)**2 for c in ys))
def phase(day):
    return "wk1" if day < "2026-11-09" else "wk2" if day < "2026-11-16" else "wk3-4" if day < "2026-11-30" else "wk5"
rows = []
for r in L:
    if r["market"] is None or not 0.01 < r["market"] < 0.99: continue
    h, a = r["home"], r["away"]
    need = [em(s, t) for s in ("2026:2026-10-05", "2027:2026-11-01", "2027:2026-12-07") for t in (h, a)]
    if any(x is None for x in need): continue
    last_h, last_a, pri_h, pri_a, late_h, late_a = need
    rows.append({**r, "ph": phase(r["day"]),
        "mkt_m": SIG*N.inv_cdf(r["market"]),                  # market margin on our scale
        "late_shift": (late_h-late_a) - (pri_h-pri_a),         # what the season taught, home minus away (per-100)
        "roster": (pri_h-last_h) - (pri_a-last_a),             # prior minus last season's final
    })
print(len(rows), "priced locks with all three rating stamps")
for ph in ("wk1", "wk2", "wk3-4", "wk5"):
    g = [r for r in rows if r["ph"] == ph]
    if len(g) < 25: continue
    gap = [r["mkt_m"]-r["production_margin"] for r in g]
    print(f"{ph:6} n={len(g):3}  corr(market-minus-model, later rating shift)={corr(gap, [r['late_shift'] for r in g]):+.2f}"
          f"  corr(market-minus-model, roster adj)={corr(gap, [r['roster'] for r in g]):+.2f}"
          f"  mean |gap| {sum(map(abs,gap))/len(gap):.1f} pts  actual-model {sum(r['actual']-r['production_margin'] for r in g)/len(g):+.2f}"
          f"  actual-mkt {sum(r['actual']-r['mkt_m'] for r in g)/len(g):+.2f}")
# who is wrong in week 2: list teams appearing in week-2 disagreements, with prior, roster, late shift
print("\nWeek 2 games where model and market disagree by 5+ pts, worst misses first:")
g = [r for r in rows if r["ph"] == "wk2" and abs(r["mkt_m"]-r["production_margin"]) >= 5]
g.sort(key=lambda r: -(abs(r["actual"]-r["production_margin"]) - abs(r["actual"]-r["mkt_m"])))
for r in g[:30]:
    print(f"  {r['day']} {r['away'][:24]:24} @ {r['home'][:24]:24} {'N' if r['neutral'] else ' '} model {r['production_margin']:+6.1f} mkt {r['mkt_m']:+6.1f} actual {r['actual']:+5.0f}"
          f" | roster {r['roster']:+5.1f} late shift {r['late_shift']:+5.1f}")
print("n disagreements wk2:", len(g), " model closer:", sum(abs(r['actual']-r['production_margin']) < abs(r['actual']-r['mkt_m']) for r in g))
