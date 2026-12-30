"""Week 1-2 counterfactual: swap the rating set behind each lock, keep everything else
(home edge, non-D1 offset, sigma 11.5). 'prior' = the 11-01 preseason set (no games)."""
import json, random, collections
from statistics import NormalDist
N = NormalDist()
d = json.load(open("gen.json")); R = d["R"]
rows = [r for r in json.load(open("set_rows.json")) if abs(r["err"]) < 3 and r["day"] < "2026-11-16"]
S = {(r["home"], r["date"]): r for r in json.load(open("live_rows.json"))}
def implied(s, h, a):
    H, A = R[s].get(h), R[s].get(a)
    if not H or not A: return None
    t = (H[1] + A[1]) / 200 if H[1] and A[1] else 0.68
    return (H[0] - A[0]) * t
def boot(by):
    gr = list(by.values()); flat = [x for q in gr for x in q]; rng = random.Random(5); ms = []
    for _ in range(4000):
        p = [x for _ in gr for x in rng.choice(gr)]; ms.append(sum(p)/len(p))
    ms.sort(); return len(flat), sum(flat)/len(flat), ms[100], ms[3899]
for alt, label in (("2026-11-01", "preseason prior only"),):
    for wk, lo, hi in (("week 1", "2026-11-02", "2026-11-09"), ("week 2", "2026-11-09", "2026-11-16")):
        by = collections.defaultdict(list); byp = collections.defaultdict(list)
        for r in rows:
            if not lo <= r["day"] < hi: continue
            own = implied(r["set"], r["home"], r["away"]); new = implied(alt, r["home"], r["away"])
            if own is None or new is None: continue
            m2 = r["model"] - own + new; p2 = N.cdf(m2 / 11.5); y = r["won"]
            by[r["day"]].append((p2-y)**2 - (r["p"]-y)**2)
            if r["mkt"] is not None: byp[r["day"]].append((p2-y)**2 - (r["mkt"]-y)**2)
        n, m, l, h = boot(by); n2, m2_, l2, h2 = boot(byp)
        print(f"{label}, {wk}: vs published n={n} {m:+.4f} ({l:+.4f} to {h:+.4f}) | vs market (priced) n={n2} {m2_:+.4f} ({l2:+.4f} to {h2:+.4f})")
