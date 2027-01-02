"""Ceiling test: if the model had known which QB would play each bowl, would it beat its own forecast?

Stage 1 of the bowl availability backtest. It uses the realised bowl passer, so the
term is NOT a pre-game forecast; it bounds what any pre-game availability signal
(portal entries, opt-outs) could add. Bowls 2022-25 from the read-only replay
(today's model, week by week) joined to bowl_qb.json.

Term: m1 = m0 + beta * (away_missing - home_missing). beta is fitted on three
seasons and applied to the fourth (leave-one-season-out). Scored by model-only
Brier (Phi(m/17)), against the closing line, with season+date block bootstrap CIs.
"""
from __future__ import annotations

import json
import math
import random
import statistics
from collections import defaultdict
from pathlib import Path

DATA = Path(r"C:/MatchdayEngineData/research/2026-12-08-cfb-season-review")
SEASONS = (2022, 2023, 2024, 2025)
SIGMA, MKT_SIGMA, B, SEED = 17.0, 13.75, 4000, 20261210  # market sigma as fitted in the 12-09 follow-up


def Phi(z):
    return 0.5 * (1 + math.erf(z / math.sqrt(2)))


qb = {str(i["id"]): i for i in json.load(open(DATA / "bowl_qb.json"))}
rows = []
for s in SEASONS:
    for r in json.load(open(DATA / f"replay_{s}.json")):
        i = qb.get(str(r["id"]))
        if not r.get("postseason") or not i or i["home_missing"] is None or i["away_missing"] is None:
            continue
        r = dict(r)
        r["d"] = i["away_missing"] - i["home_missing"]
        r["hm"], r["am"] = i["home_missing"], i["away_missing"]
        r["m0"] = r["rating_margin"] + r["tier"] + r["qb"]
        r["y"] = 1.0 if r["actual"] > 0 else 0.0 if r["actual"] < 0 else 0.5
        r["block"] = (r["season"], r["played_on"])
        rows.append(r)
L = [r for r in rows if r["close_margin"] is not None]


def fit_beta(rs):
    """Least squares slope of (actual - m0) on d, no intercept."""
    num = sum(r["d"] * (r["actual"] - r["m0"]) for r in rs)
    den = sum(r["d"] ** 2 for r in rs)
    return num / den if den else 0.0


for s in SEASONS:
    b = fit_beta([r for r in rows if r["season"] != s])
    for r in rows:
        if r["season"] == s:
            r["beta"] = b
            r["m1"] = r["m0"] + b * r["d"]
for r in rows:
    r["p0"], r["p1"] = Phi(r["m0"] / SIGMA), Phi(r["m1"] / SIGMA)
    r["pm"] = None if r["close_margin"] is None else Phi(r["close_margin"] / MKT_SIGMA)


def brier(p, y):
    return (p - y) ** 2


def boot(rs, stat):
    by = defaultdict(list)
    for r in rs:
        by[r["block"]].append(r)
    keys, rnd, vals = list(by), random.Random(SEED), []
    for _ in range(B):
        v = stat([x for k in (rnd.choice(keys) for _ in keys) for x in by[k]])
        if v is not None:
            vals.append(v)
    vals.sort()
    return stat(rs), vals[int(0.025 * len(vals))], vals[int(0.975 * len(vals)) - 1]


def fmt(t, d=4):
    return f"{t[0]:+.{d}f} ({t[1]:+.{d}f} to {t[2]:+.{d}f})"


def mean(xs):
    xs = list(xs)
    return statistics.fmean(xs) if xs else None


out = []
P = out.append
P(f"bowls with both QBs known: {len(rows)} (with closing line {len(L)}); seasons {SEASONS}")
P(f"starters missing: {sum(r['hm'] + r['am'] for r in rows)} of {2 * len(rows)} team-games; "
  f"games with exactly one side missing: {sum(1 for r in rows if r['d'] != 0)}")
P("by season: " + ", ".join(f"{s} {sum(r['hm'] + r['am'] for r in rows if r['season'] == s)}/"
                            f"{2 * sum(1 for r in rows if r['season'] == s)}" for s in SEASONS))
P(f"beta pooled (points per missing starter): {fit_beta(rows):+.2f}; LOSO betas: "
  + ", ".join(f"{s} {next(r['beta'] for r in rows if r['season'] == s):+.2f}" for s in SEASONS))
P("model residual (actual - m0), mean, by d: "
  + ", ".join(f"d={d:+d} n={sum(1 for r in rows if r['d'] == d)} "
              f"{mean(r['actual'] - r['m0'] for r in rows if r['d'] == d):+.2f}"
              for d in (-1, 0, 1) if any(r["d"] == d for r in rows)))
P("market residual (actual - close), mean, by d: "
  + ", ".join(f"d={d:+d} {mean(r['actual'] - r['close_margin'] for r in L if r['d'] == d):+.2f}"
              for d in (-1, 0, 1) if any(r["d"] == d for r in L)))
P("gap model - close, mean, by d: "
  + ", ".join(f"d={d:+d} {mean(r['m0'] - r['close_margin'] for r in L if r['d'] == d):+.2f}"
              for d in (-1, 0, 1) if any(r["d"] == d for r in L)))
P("")
P("Brier differences (negative = better), 95% CI from season+date blocks:")
P("  model with known QB vs model, all bowls:      "
  + fmt(boot(rows, lambda g: mean(brier(r["p1"], r["y"]) - brier(r["p0"], r["y"]) for r in g))))
P("  model vs market (close), lined bowls:         "
  + fmt(boot(L, lambda g: mean(brier(r["p0"], r["y"]) - brier(r["pm"], r["y"]) for r in g))))
P("  model with known QB vs market, lined bowls:   "
  + fmt(boot(L, lambda g: mean(brier(r["p1"], r["y"]) - brier(r["pm"], r["y"]) for r in g))))
D = [r for r in L if abs(r["m0"] - r["close_margin"]) >= 6]
P(f"  6+ pt disagreements (n={len(D)}), known QB vs model: "
  + fmt(boot(D, lambda g: mean(brier(r["p1"], r["y"]) - brier(r["p0"], r["y"]) for r in g) if g else None)))
P(f"  6+ pt disagreements, model vs market:              "
  + fmt(boot(D, lambda g: mean(brier(r["p0"], r["y"]) - brier(r["pm"], r["y"]) for r in g) if g else None)))
P("  |model - close| change (pts), lined bowls:    "
  + fmt(boot(L, lambda g: mean(abs(r["m1"] - r["close_margin"]) - abs(r["m0"] - r["close_margin"]) for r in g)), 2))
P("  margin MAE change (pts), all bowls:           "
  + fmt(boot(rows, lambda g: mean(abs(r["actual"] - r["m1"]) - abs(r["actual"] - r["m0"]) for r in g)), 2))
text = "\n".join(out)
print(text)
(DATA / "bowl_ceiling_out.md").write_text(text + "\n", encoding="utf-8")
