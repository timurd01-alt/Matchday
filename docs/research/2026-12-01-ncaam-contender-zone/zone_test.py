"""Which pair of Matchday's own Selection Sunday numbers best fences off deep
NCAA tournament runs, judged only on seasons the zone was not fitted on?"""
import json, statistics as st, itertools, sys
from ranks import load, DEEP

D = load()
SEASONS = sorted(D)

def feats(season):
    v = D[season]; T = v["teams"]; n = len(T)
    top50 = {tid for tid, t in T.items() if t["rk"] <= 50}
    rows = []
    for tid, t in T.items():
        log = t.get("log") or []
        vs = [g[1] for g in log if g[2] in top50]
        road = [g[1] for g in log if g[3] <= 0]
        r = dict(tid=tid, name=t["name"], season=season, seed=t["seed"], reached=t["reached"],
                 em=t["adj_em"], o=t["adj_o"], d=t["adj_d"], tempo=t["adj_t"],
                 o_pct=100 * (1 - (t["ro"] - 1) / (n - 1)), d_pct=100 * (1 - (t["rd"] - 1) / (n - 1)),
                 rk=t["rk"], last10=t.get("last10"), sd=t.get("sd"), three=t.get("three_rate"),
                 top50=st.mean(vs) if len(vs) >= 3 else None, n50=len(vs),
                 road=st.mean(road) if len(road) >= 5 else None)
        r["weak"] = min(r["o_pct"], r["d_pct"])
        r["deep"] = r["reached"] in DEEP
        r["f4"] = r["reached"] in ("F4", "F", "champion")
        r["champ"] = r["reached"] == "champion"
        rows.append(r)
    return rows

ALL = {s: feats(s) for s in SEASONS}
FIELD = {s: [r for r in ALL[s] if r["seed"]] for s in SEASONS}

# A zone is {y >= b} and {x >= a} (or x <= a when sign = -1). y is always AdjEM
# except the offence/defence pair, where both axes are percentiles.
PAIRS = {
    "AdjEM only (baseline)": ("em", None, 1),
    "Seed only (committee, reference)": ("negseed", None, 1),
    "Offense pct x Defense pct": ("o_pct", "d_pct", 1),
    "AdjEM x weaker side pct": ("em", "weak", 1),
    "AdjEM x vs top-50 opponents": ("em", "top50", 1),
    "AdjEM x away/neutral form": ("em", "road", 1),
    "AdjEM x last-10 form": ("em", "last10", 1),
    "AdjEM x consistency (low SD)": ("em", "sd", -1),
    "AdjEM x three-point rate (low)": ("em", "three", -1),
    "AdjEM x three-point rate (high)": ("em", "three", 1),
    "AdjEM x tempo (Sperber-style ref)": ("em", "tempo", 1),
    "AdjEM x tempo low (ref)": ("em", "tempo", -1),
}
for s in SEASONS:
    for r in ALL[s]:
        r["negseed"] = -(r["seed"] or 99)

def grid(rows, key, k=24):
    vals = sorted(r[key] for r in rows if r[key] is not None)
    return sorted({vals[int(i * (len(vals) - 1) / k)] for i in range(k + 1)})

def inzone(r, z):
    y, x, sign, b, a = z
    if r[y] is None or r[y] < b: return False
    if x is None: return True
    if r[x] is None: return False
    return r[x] >= a if sign > 0 else r[x] <= a

def score(rows, z, target):
    tp = sum(1 for r in rows if inzone(r, z) and r[target]); fp = sum(1 for r in rows if inzone(r, z) and not r[target])
    fn = sum(1 for r in rows if not inzone(r, z) and r[target])
    return tp, fp, fn

def f_beta(tp, fp, fn, beta=1.0):
    if tp == 0: return 0.0
    p, r = tp / (tp + fp), tp / (tp + fn)
    return (1 + beta**2) * p * r / (beta**2 * p + r)

def fit(train, y, x, sign, target, beta):
    best = None
    for b in grid(train, y):
        for a in ([None] if x is None else grid(train, x)):
            z = (y, x, sign, b, a)
            f = f_beta(*score(train, z, target), beta)
            # ties: prefer the smaller zone (fewer flagged teams)
            size = sum(1 for r in train if inzone(r, z))
            if best is None or (f, -size) > (best[0], -best[1]): best = (f, size, z)
    return best[2]

def evaluate(target, beta, scheme):
    res = {}
    for name, (y, x, sign) in PAIRS.items():
        tp = fp = fn = 0; zones = []; non_field = 0
        tests = SEASONS if scheme == "loso" else SEASONS[2:]
        for s in tests:
            train_s = [t for t in SEASONS if t != s] if scheme == "loso" else [t for t in SEASONS if t < s]
            z = fit([r for t in train_s for r in FIELD[t]], y, x, sign, target, beta)
            a, b, c = score(FIELD[s], z, target); tp += a; fp += b; fn += c; zones.append(z)
            if y != "negseed": non_field += sum(1 for r in ALL[s] if not r["seed"] and inzone(r, z))
        res[name] = dict(tp=tp, fp=fp, fn=fn, recall=tp / (tp + fn), precision=tp / max(1, tp + fp),
                         f=f_beta(tp, fp, fn, beta), zones=zones, non_field=non_field)
    return res

if __name__ == "__main__":
    out = {}
    for target in ("deep", "f4"):
        for scheme in ("loso", "forward"):
            res = evaluate(target, 1.0, scheme)
            out[f"{target}/{scheme}"] = res
            tot = sum(r[target] for s in (SEASONS if scheme == "loso" else SEASONS[2:]) for r in FIELD[s])
            print(f"\n== target {target} ({tot} teams), {scheme} held-out ==")
            for name, m in sorted(res.items(), key=lambda kv: -kv[1]["f"]):
                print(f"  {name:36} F1 {m['f']:.3f}  hit {m['tp']:2}/{m['tp']+m['fn']:2} ({m['recall']:.0%})  "
                      f"flagged {m['tp']+m['fp']:3}  precision {m['precision']:.0%}  non-field in zone {m['non_field']}")
    json.dump({k: {n: {kk: vv for kk, vv in m.items()} for n, m in v.items()} for k, v in out.items()},
              open("zone_results.json", "w"), default=str, indent=1)
