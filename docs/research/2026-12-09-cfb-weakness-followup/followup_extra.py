"""Extra cuts after followup.py: away picks, today's procedure vs the live
September locks, log loss for the shadow candidates, and the three together
(exploratory only: the bundle was chosen after seeing the single results)."""
import math, runpy, sys
from pathlib import Path
ns = runpy.run_path(str(Path(__file__).with_name("followup.py")), run_name="followup_lib")
rows, L, Phi, boot, fmt, mean, dB, SIGMA, SEASONS = (ns[k] for k in ("rows", "L", "Phi", "boot", "fmt", "mean", "dB", "SIGMA", "SEASONS"))
print("\n# C. Extra cuts\n")
for side in ("home", "away"):
    g = [r for r in L if not r["neutral"] and ((r["m0"] > 0) == (side == "home"))]
    print(f"model picks the {side} side (non-neutral): n={len(g)}, model-market Brier {fmt(boot(g, dB('p0','pm'), 1000))}, "
          f"mean home residual vs model {mean(r['actual']-r['m0'] for r in g):+.2f}, model minus close (home) {mean(r['gap'] for r in g):+.2f}")
    g2 = [r for r in g if (r["close_margin"] > 0) != (r["m0"] > 0)]
    print(f"   of which the market favours the other side: n={len(g2)}, model side won {mean(1.0 if (r['actual']>0)==(r['m0']>0) else 0.0 for r in g2):.3f}")
def ll(p, y):
    p = min(max(p, 1e-6), 1 - 1e-6)
    return -(y*math.log(p) + (1-y)*math.log(1-p))
def combo(r, f_qbr=0.5, home=-0.5, fcs=-0.25):
    return r["m0"] + (f_qbr - 1)*r["qbr_part"] + (0.0 if r["neutral"] else home) + fcs*r["fcs_gap"]
fixes = {
  "QBR term x0.5": lambda r: r["m0"] - 0.5*r["qbr_part"],
  "home -0.5 (non-neutral)": lambda r: r["m0"] + (0.0 if r["neutral"] else -0.5),
  "FCS points -0.25 per 10": lambda r: r["m0"] - 0.25*r["fcs_gap"],
  "all three (exploratory)": combo,
}
print("\nFixed-parameter versions (the values LOSO chose in most seasons), every season 2023-26:")
for name, fn in fixes.items():
    g = []
    for r in rows:
        if r["y"] == 0.5: continue
        q = dict(r); q["m1"] = fn(r); q["p1"] = Phi(q["m1"]/SIGMA); g.append(q)
    b = boot(g, dB("p1","p0"), 1000)
    l = boot(g, lambda s: mean(ll(q["p1"], q["y"]) - ll(q["p0"], q["y"]) for q in s), 1000)
    big = [q for q in g if q["gap"] is not None and abs(q["gap"]) >= 6]
    per = {s: round(mean((q['p1']-q['y'])**2-(q['p0']-q['y'])**2 for q in g if q['season']==s), 5) for s in SEASONS}
    print(f"  {name}: dBrier {fmt(b)}; dLogLoss {fmt(l)}; dBrier 6+ gaps {fmt(boot(big, dB('p1','p0'), 1000))}; by season {per}")
