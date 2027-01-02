"""2026 only: the live locked model-only forecast against today's procedure
replayed on the same games, by week bucket. Shows how much of the 2026 record
was made by procedures that have since been fixed."""
import json, math, os, random, statistics, sys
from collections import defaultdict
from pathlib import Path
sys.path.insert(0, str(Path.home() / "Desktop" / "MatchdayEngine"))
from matchday_engine.scorecard import _names_agree
OUT = Path(os.environ.get("OUT", r"C:/MatchdayEngineData/research/2026-12-08-cfb-season-review"))
Phi = lambda z: 0.5 * (1 + math.erf(z / math.sqrt(2)))
live = json.load(open(OUT / "rows.json"))
rep = json.load(open(OUT / "replay_2026.json"))
by = defaultdict(list)
for r in rep:
    by[r["played_on"]].append(r)
pairs = []
for L in live:
    y = L["y_pick"] if L["pick_home"] else 1 - L["y_pick"]
    pm = L["model_home_p"] if L["model_home_p"] is not None else L["model_home_p_from_margin"]
    lp = L["lock_mkt_pick_p"]
    if lp is None:
        continue
    pk = lp if L["pick_home"] else 1 - lp
    for r in by.get(L["date"], []):
        if _names_agree(r["home"], L["home"]) and _names_agree(r["away"], L["away"]):
            m0 = r["rating_margin"] + r["tier"] + r["qb"]
            pairs.append({"week": L["week"], "date": L["date"], "y": y, "live": pm, "replay": Phi(m0 / 17), "mkt": pk})
            break
def boot(rows, stat, b=2000):
    d = defaultdict(list)
    for x in rows: d[x["date"]].append(x)
    ks = list(d); rnd = random.Random(20261209); v = []
    for _ in range(b):
        v.append(stat([x for k in (rnd.choice(ks) for _ in ks) for x in d[k]]))
    v.sort(); return stat(rows), v[int(.025*b)], v[int(.975*b)-1]
f = lambda a, b: (lambda g: statistics.fmean((x[a]-x["y"])**2 - (x[b]-x["y"])**2 for x in g))
print(f"matched {len(pairs)} of {len(live)} live locks to the replay")
for name, lo, hi in (("wk1-3", 0, 3), ("wk4-5", 4, 5), ("wk6-9", 6, 9), ("wk10+", 10, 99), ("all", 0, 99)):
    g = [x for x in pairs if lo <= x["week"] <= hi]
    a, b_, c = boot(g, f("live", "mkt")), boot(g, f("replay", "mkt")), boot(g, f("replay", "live"))
    print(f"{name}: n={len(g)} live-market {a[0]:+.4f} ({a[1]:+.4f} to {a[2]:+.4f}); replay-market {b_[0]:+.4f} ({b_[1]:+.4f} to {b_[2]:+.4f}); replay-live {c[0]:+.4f} ({c[1]:+.4f} to {c[2]:+.4f})")
