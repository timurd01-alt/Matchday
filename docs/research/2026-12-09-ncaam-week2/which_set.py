"""For each lock, which stored rating set reproduces its margin best? Then score model vs market by that set."""
import json, math, random, collections
d = json.load(open("gen.json")); R = d["R"]
S = {(r["home"], r["date"]): r for r in json.load(open("live_rows.json"))}
SETS = ["2026-11-01", "2026-11-06", "2026-11-09", "2026-11-10", "2026-11-14", "2026-11-15", "2026-11-16", "2026-11-23", "2026-11-30", "2026-12-05", "2026-12-07"]
def implied(s, h, a):
    H, A = R[s].get(h), R[s].get(a)
    if not H or not A: return None
    t = (H[1] + A[1]) / 200 if H[1] and A[1] else 0.68
    return (H[0] - A[0]) * t
rows = []
for x in d["locks"]:
    c = S.get((x["home"], x["day"]))
    if c is None or not c["exact_m"]: continue
    cands = [s for s in SETS if s <= x["gen"][:10] or s == SETS[0]]
    cands = [s for s in SETS if s <= (x["gen"][:10])][-3:]       # the newest three sets on or before the forecast
    fits = []
    for s in cands:
        m = implied(s, x["home"], x["away"])
        if m is None: continue
        # home edge: 0 neutral unknown here; compare after removing each week's median intercept below
        fits.append((s, m))
    if not fits: continue
    rows.append({"day": x["day"], "gen": x["gen"], "home": x["home"], "away": x["away"], "model": c["m"], "fits": fits,
                 "mkt": c["mkt_home"], "won": c["home_won"], "p": c["p_home"]})
# intercept: model - implied median ~ home edge (~2); choose the set whose implied + 2.0 is closest
for r in rows:
    best = min(r["fits"], key=lambda f: abs(r["model"] - (f[1] + 2.0)))
    r["set"], r["err"] = best[0], r["model"] - (best[1] + 2.0)
wk2 = [r for r in rows if "2026-11-09" <= r["day"] < "2026-11-16"]
print("Week 2 locks by the rating set that reproduces their margin (within 3 pts):")
print(sorted(collections.Counter(r["set"] for r in wk2 if abs(r["err"]) < 3).items()), "unmatched", sum(abs(r["err"]) >= 3 for r in wk2))
def boot(g):
    by = collections.defaultdict(list)
    for r in g: by[r["day"]].append((r["p"]-r["won"])**2 - (r["mkt"]-r["won"])**2)
    gr = list(by.values()); flat = [x for q in gr for x in q]; rng = random.Random(3); ms = []
    for _ in range(4000):
        p = [x for _ in gr for x in rng.choice(gr)]; ms.append(sum(p)/len(p))
    ms.sort(); return len(flat), sum(flat)/len(flat), ms[100], ms[3899]
for name, g in (("wk2 on the 11-06 set (non-D1 games still in the solve)", [r for r in wk2 if r["set"] == "2026-11-06" and r["mkt"] is not None]),
                ("wk2 on 11-09 or later sets", [r for r in wk2 if r["set"] >= "2026-11-09" and r["mkt"] is not None]),
                ("all weeks on 11-06 or earlier sets", [r for r in rows if r["set"] <= "2026-11-06" and r["mkt"] is not None]),
                ("all weeks on 11-09+ sets, before Nov 16", [r for r in rows if r["set"] >= "2026-11-09" and r["day"] < "2026-11-16" and r["mkt"] is not None]),
                ("all weeks on 11-09+ sets, from Nov 16", [r for r in rows if r["set"] >= "2026-11-09" and r["day"] >= "2026-11-16" and r["mkt"] is not None])):
    if len(g) < 10: print(name, len(g)); continue
    n, m, lo, hi = boot(g); print(f"{name:58} n={n:4} Brier model-mkt {m:+.4f} ({lo:+.4f} to {hi:+.4f})")
json.dump(rows, open("set_rows.json", "w"))
