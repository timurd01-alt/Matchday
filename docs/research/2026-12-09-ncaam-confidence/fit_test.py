"""Fit 'less confident' candidates on 2024-25 and 2025-26 walk-forward rows
(before Jan 15), score them on the 2026-27 locked picks. No market input."""
import json, sys, math, random, collections, datetime as dt
from statistics import NormalDist
N = NormalDist()
hist = json.load(open(sys.argv[1])); live = json.load(open(sys.argv[2]))
def early(day): return day[5:7] in ("11", "12") or (day[5:7] == "01" and day[8:10] < "15")
H = [{"m": r["raw"], "neutral": r["neutral"], "won": 1.0 if r["actual"] > 0 else 0.0, "actual": r["actual"],
      "day": r["played_on"], "gp": min(r["home_games"], r["away_games"])}
     for r in hist if r["season"] in (2025, 2026) and early(r["played_on"]) and r["actual"] != 0]
L = [{"m": r["production_margin"], "neutral": r["neutral"], "won": r["won"], "actual": r["actual"],
      "day": r["day"], "prod": r["production"], "mkt": r["market"]} for r in live]
print("history rows", len(H), "live rows", len(L))
cands = {
  "sigma only":        lambda r, s, h: N.cdf(r["m"] / s),
  "home pts + sigma":  lambda r, s, h: N.cdf((r["m"] + (0 if r["neutral"] else h)) / s),
}
def brier(rows, f, s, h): return sum((f(r, s, h) - r["won"]) ** 2 for r in rows) / len(rows)
fits = {}
for name, f in cands.items():
    best = None
    for s in [x / 4 for x in range(44, 81)]:
        for h in ([0.0] if name == "sigma only" else [x / 4 for x in range(0, 25)]):
            b = brier(H, f, s, h)
            if best is None or b < best[0]: best = (b, s, h)
    fits[name] = best
    print(f"fit {name:18} sigma={best[1]} home_pts={best[2]} hist brier {best[0]:.4f} (prod 11.5: {brier(H, cands['sigma only'], 11.5, 0):.4f})")
# history bias check
res = [r["actual"] - r["m"] for r in H if not r["neutral"]]
print("history early true-home mean residual", round(sum(res) / len(res), 2))
res = [r["actual"] - r["m"] for r in L if not r["neutral"]]
print("live true-home mean residual", round(sum(res) / len(res), 2), "n", len(res))
def boot(diffs_by_day, seed=20261209, draws=4000):
    groups = list(diffs_by_day.values()); flat = [x for g in groups for x in g]
    rng = random.Random(seed); means = []
    for _ in range(draws):
        pick = [x for _ in groups for x in rng.choice(groups)]; means.append(sum(pick) / len(pick))
    means.sort(); return sum(flat) / len(flat), means[int(.025 * draws)], means[int(.975 * draws) - 1]
def ll(p, y): p = min(max(p, 1e-6), 1 - 1e-6); return -(y * math.log(p) + (1 - y) * math.log(1 - p))
reg = lambda r: N.cdf((1.264 * r["m"] + (0 if r["neutral"] else 2.83)) / 14.25)
tests = {k: (lambda f, s, h: (lambda r: f(r, s, h)))(cands[k], fits[k][1], fits[k][2]) for k in cands}
tests["registered v1 (slope 1.264)"] = reg
prod = lambda r: N.cdf(r["m"] / 11.5)
print("\nLIVE 2026-27 holdout, candidate minus production (95% CI, game-date blocks)")
for name, f in tests.items():
    for label, rows in (("all", L), ("priced", [r for r in L if r["mkt"] is not None])):
        bd = collections.defaultdict(list); ld = collections.defaultdict(list)
        for r in rows:
            bd[r["day"]].append((f(r) - r["won"]) ** 2 - (prod(r) - r["won"]) ** 2)
            ld[r["day"]].append(ll(f(r), r["won"]) - ll(prod(r), r["won"]))
        m, lo, hi = boot(bd); m2, lo2, hi2 = boot(ld)
        print(f"  {name:28} {label:6} n={len(rows):4} Brier {m:+.4f} ({lo:+.4f} to {hi:+.4f})  logloss {m2:+.4f} ({lo2:+.4f} to {hi2:+.4f})")
# disagreement subset: does the candidate close the gap where model sits above market on its pick?
print("\nPriced games where production's pick sits 5+ pts above the market (side-of-pick):")
for name, f in [("production", prod)] + list(tests.items()):
    g = []
    for r in L:
        if r["mkt"] is None: continue
        ph = prod(r); pick_home = ph >= 0.5
        pm = ph if pick_home else 1 - ph; mk = r["mkt"] if pick_home else 1 - r["mkt"]
        if pm - mk >= 0.05: g.append((f(r), r))
    b = sum((p - r["won"]) ** 2 for p, r in g) / len(g); bm = sum((r["mkt"] - r["won"]) ** 2 for p, r in g) / len(g)
    print(f"  {name:28} n={len(g)} model Brier {b:.4f}  market {bm:.4f}")
