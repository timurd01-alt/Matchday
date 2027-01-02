"""Stage 2: pre-game bowl QB terms built only from what the engine already knows.

Candidates (each fitted leave-one-season-out on the 2022-25 bowls and applied
to the held-out season):

  chg    gamma * (away_qb_change - home_qb_change), using the production flag
         "last game's main passer was not the regular starter". In production the
         flag is worth -1.2 points in every game; here the bowl gets its own weight.
  prob   beta * (P_away - P_home), where P(starter misses the bowl) comes from a
         logistic fit on pre-game facts: change flag, starter with 10+ starts,
         starter QBR under 50, game on Dec 31 or later, campus site.

Scored like the ceiling test (ceiling.py): model-only Brier (Phi(m/17)),
against the closing line, on all bowls and the 6+ point disagreements, with
season+date block bootstrap CIs. Also scored on regular-season games, to check
that a bowl-only weight is needed rather than a different weight everywhere.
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
SIGMA, MKT_SIGMA, B, SEED = 17.0, 13.75, 4000, 20261210
QB_CHANGE_PTS = -1.2


def Phi(z):
    return 0.5 * (1 + math.erf(z / math.sqrt(2)))


qb = {str(i["id"]): i for i in json.load(open(DATA / "bowl_qb.json"))}
rows, regular = [], []
for s in SEASONS:
    for r in json.load(open(DATA / f"replay_{s}.json")):
        r = dict(r)
        r["m0"] = r["rating_margin"] + r["tier"] + r["qb"]
        r["y"] = 1.0 if r["actual"] > 0 else 0.0 if r["actual"] < 0 else 0.5
        r["block"] = (r["season"], r["played_on"])
        r["hc"], r["ac"] = r.get("home_qb_change") or 0, r.get("away_qb_change") or 0
        r["dc"] = r["ac"] - r["hc"]
        if not r.get("postseason"):
            regular.append(r)
            continue
        i = qb.get(str(r["id"]))
        if not i or i["home_missing"] is None or i["away_missing"] is None:
            continue
        late = r["played_on"][5:] >= "12-31" or r["played_on"][5:7] == "01"
        for side, ch in (("home", r["hc"]), ("away", r["ac"])):
            q = r.get(side + "_qbr")
            r[side + "_x"] = [1.0, float(ch), float((i[side + "_starts"] or 0) >= 10),
                              float(q is not None and q < 50), float(late), float(not r["neutral"])]
            r[side + "_miss"] = i[side + "_missing"]
        rows.append(r)


def logistic(X, y, iters=200, l2=1.0):
    w = [0.0] * len(X[0])
    for _ in range(iters):  # Newton steps with a small ridge
        g = [0.0] * len(w)
        H = [[0.0] * len(w) for _ in w]
        for x, t in zip(X, y):
            p = 1 / (1 + math.exp(-sum(a * b for a, b in zip(w, x))))
            for j in range(len(w)):
                g[j] += (p - t) * x[j]
                for k in range(len(w)):
                    H[j][k] += p * (1 - p) * x[j] * x[k]
        for j in range(1, len(w)):
            g[j] += l2 * w[j]
            H[j][j] += l2
        step = solve(H, g)
        w = [a - b for a, b in zip(w, step)]
        if max(abs(v) for v in step) < 1e-8:
            break
    return w


def solve(A, b):
    n = len(b)
    M = [row[:] + [b[i]] for i, row in enumerate(A)]
    for c in range(n):
        p = max(range(c, n), key=lambda r: abs(M[r][c]))
        M[c], M[p] = M[p], M[c]
        for r in range(n):
            if r != c and M[c][c]:
                f = M[r][c] / M[c][c]
                M[r] = [a - f * bb for a, bb in zip(M[r], M[c])]
    return [M[i][n] / M[i][i] for i in range(n)]


def slope(pairs):
    num = sum(d * e for d, e in pairs)
    den = sum(d * d for d, _ in pairs)
    return num / den if den else 0.0


def prob(w, x):
    return 1 / (1 + math.exp(-sum(a * b for a, b in zip(w, x))))


fits = {}
for s in SEASONS:
    train = [r for r in rows if r["season"] != s]
    # chg: the bowl weight replaces production's -1.2 (m0 already contains it)
    g = slope([(r["dc"], r["actual"] - (r["m0"] - QB_CHANGE_PTS * (r["hc"] - r["ac"]))) for r in train])
    X = [r[sd + "_x"] for r in train for sd in ("home", "away")]
    Y = [r[sd + "_miss"] for r in train for sd in ("home", "away")]
    w = logistic(X, Y)
    for r in train:
        r["_dp"] = prob(w, r["away_x"]) - prob(w, r["home_x"])
    b = slope([(r["_dp"], r["actual"] - r["m0"]) for r in train])
    fits[s] = (g, w, b)
    for r in rows:
        if r["season"] == s:
            base = r["m0"] - QB_CHANGE_PTS * (r["hc"] - r["ac"])
            r["m_chg"] = base + g * r["dc"]
            r["dp"] = prob(w, r["away_x"]) - prob(w, r["home_x"])
            r["m_prob"] = r["m0"] + b * r["dp"]
for r in rows:
    r["pm"] = None if r["close_margin"] is None else Phi(r["close_margin"] / MKT_SIGMA)


def bri(m, y):
    return (Phi(m / SIGMA) - y) ** 2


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
L = [r for r in rows if r["close_margin"] is not None]
D = [r for r in L if abs(r["m0"] - r["close_margin"]) >= 6]
flag = [r for r in rows if r["dc"] != 0]
P(f"bowls {len(rows)}; games where exactly one side carries the change flag: {len(flag)}; "
  f"6+ pt disagreements {len(D)}")
P("LOSO bowl weight on (away flag - home flag), points of home margin (production is +1.2 in this sign): "
  + ", ".join(f"{s} {fits[s][0]:+.2f}" for s in SEASONS))
P("LOSO beta on P(missing) difference (points): " + ", ".join(f"{s} {fits[s][2]:+.2f}" for s in SEASONS))
full = logistic([r[sd + "_x"] for r in rows for sd in ("home", "away")],
                [r[sd + "_miss"] for r in rows for sd in ("home", "away")])
P("logistic weights on all bowls [intercept, change flag, 10+ starts, QBR<50, Dec31+, campus]: "
  + ", ".join(f"{v:+.2f}" for v in full))
P("")
for name, key in (("change flag, bowl weight", "m_chg"), ("P(missing) model", "m_prob")):
    P(f"{name}:")
    P("  vs current model, all bowls:          "
      + fmt(boot(rows, lambda g, k=key: mean(bri(r[k], r["y"]) - bri(r["m0"], r["y"]) for r in g))))
    P("  vs current model, 6+ pt disagreements: "
      + fmt(boot(D, lambda g, k=key: mean(bri(r[k], r["y"]) - bri(r["m0"], r["y"]) for r in g) if g else None)))
    P("  vs current model, flagged games:       "
      + fmt(boot(flag, lambda g, k=key: mean(bri(r[k], r["y"]) - bri(r["m0"], r["y"]) for r in g) if g else None)))
    P("  vs market (close), all bowls:          "
      + fmt(boot(L, lambda g, k=key: mean(bri(r[k], r["y"]) - (r["pm"] - r["y"]) ** 2 for r in g))))
    P("  |model - close| change (pts):          "
      + fmt(boot(L, lambda g, k=key: mean(abs(r[k] - r["close_margin"]) - abs(r["m0"] - r["close_margin"]) for r in g)), 2))
    P("  margin MAE change (pts):               "
      + fmt(boot(rows, lambda g, k=key: mean(abs(r["actual"] - r[k]) - abs(r["actual"] - r["m0"]) for r in g)), 2))
P("current model vs market (close), all bowls: "
  + fmt(boot(L, lambda g: mean(bri(r["m0"], r["y"]) - (r["pm"] - r["y"]) ** 2 for r in g))))
P("")
# Is the bowl different? Fit the flag weight on regular-season games the same way.
reg_flag = [r for r in regular if r["dc"] != 0]
g_reg = slope([(r["dc"], r["actual"] - (r["m0"] - QB_CHANGE_PTS * (r["hc"] - r["ac"]))) for r in regular])
P(f"regular season 2022-25: {len(reg_flag)} games with one side flagged; flag weight fitted there {g_reg:+.2f} "
  f"(production +1.2 in this sign); mean residual on flagged games: "
  f"{mean(-(r['actual'] - r['m0']) * r['dc'] * -1 for r in reg_flag):+.2f}")
text = "\n".join(out)
print(text)
(DATA / "bowl_pregame_out.md").write_text(text + "\n", encoding="utf-8")
