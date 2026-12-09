"""Compare each lock's model margin with the margin its rating stamp implies; find the outliers."""
import json, collections
from statistics import NormalDist
N = NormalDist()
d = json.load(open("gen.json")); R = d["R"]; stamps = sorted(R)
S = {(r["home"], r["date"]): r for r in json.load(open("live_rows.json"))}
rows = []
for x in d["locks"]:
    s = max([s for s in stamps if s <= x["gen"][:10]], default=None)
    card = S.get((x["home"], x["day"]))
    if s is None or card is None or not card["exact_m"]: continue
    h, a = R[s].get(x["home"]), R[s].get(x["away"])
    if not h or not a: continue
    tempo = (h[1] + a[1]) / 100 if h[1] and a[1] else 0.68
    implied = (h[0] - a[0]) * tempo / 1.0 * 0.5 * 2 / 2  # EM per 100 poss * possessions/100 (both teams' mean tempo)
    implied = (h[0] - a[0]) * ((h[1] + a[1]) / 2) / 100 if h[1] and a[1] else (h[0]-a[0])*0.68
    rows.append({"day": x["day"], "gen": x["gen"][:16], "stamp": s, "home": x["home"], "away": x["away"],
                 "model": card["m"], "implied": implied, "dev": card["m"] - implied, "mkt": card["mkt_home"],
                 "won": card["home_won"], "p": card["p_home"], "actual": card["actual"]})
by = collections.defaultdict(list)
for r in rows: by["wk1" if r["day"] < "2026-11-09" else "wk2" if r["day"] < "2026-11-16" else "wk3-4" if r["day"] < "2026-11-30" else "wk5"].append(r)
for k in ("wk1", "wk2", "wk3-4", "wk5"):
    g = by[k]; devs = sorted(r["dev"] for r in g)
    big = [r for r in g if abs(r["dev"] - devs[len(devs)//2]) > 6]
    print(f"{k:6} n={len(g):4} median(model - rating-implied) {devs[len(devs)//2]:+.2f}  off by >6 pts from that: {len(big)}")
wk2 = sorted(by["wk2"], key=lambda r: r["dev"])
print("\nWeek 2, largest gaps between the locked margin and its own ratings:")
for r in wk2[:12] + wk2[-6:]:
    print(f"  {r['day']} gen {r['gen']} stamp {r['stamp']} {r['away'][:22]:22} @ {r['home'][:22]:22} model {r['model']:+6.1f} ratings {r['implied']:+6.1f} mkt {'' if r['mkt'] is None else round(r['mkt'],2)} actual {r['actual']:+d}")
json.dump(rows, open("mismatch_rows.json", "w"))
