"""Diagnose the 2026 weaknesses over 2023-26 and test candidate fixes leave-one-season-out.

Input: replay_<season>.json and results_all.json from replay.py (OUT), plus a
read-only look at the engine DB for per-game EPA and each season's conference
membership (CFBD returning-production snapshots carry the team's conference
that season).

Production margin m0 = calibrated rating margin + tier term + QB term, read
through sigma 17 (what the published model-only probability is). The market
is the stored closing spread (median over books), turned into a probability
with one sigma fitted to all games (the market's own calibration; only a
benchmark).

Every fix has at most two parameters. Each season 2023-26 is scored with
parameters fitted on the other three (for 2026 that is 2023-25, i.e. strictly
earlier). Reported per fix, pooled over the four held-out seasons:
  dBrier    all games, fix minus production (negative = better)
  dBrier-D  games where production sat 6+ points from the closing line
  dClose    change in mean |margin - closing spread| (negative = nearer the close)
95% intervals: 2,000 bootstrap draws of whole (season, game date) blocks.
"""
import json
import math
import os
import random
import sqlite3
import statistics
import sys
from collections import defaultdict
from pathlib import Path

ENGINE = Path.home() / "Desktop" / "MatchdayEngine"
sys.path.insert(0, str(ENGINE))
from matchday_engine.ncaaf_preseason import _matcher  # noqa: E402

OUT = Path(os.environ.get("OUT", r"C:/MatchdayEngineData/research/2026-12-08-cfb-season-review"))
SEASONS = (2023, 2024, 2025, 2026)
SIGMA = 17.0
B = 2000
SEED = 20261209
QBR_PTS = 0.126
QB_CHANGE_PTS = -1.2


def Phi(z):
    return 0.5 * (1 + math.erf(z / math.sqrt(2)))


rows = []
for s in SEASONS:
    rows += json.load(open(OUT / f"replay_{s}.json"))
results = json.load(open(OUT / "results_all.json"))
for r in rows:
    r["y"] = 1.0 if r["actual"] > 0 else 0.0 if r["actual"] < 0 else 0.5
    r["m0"] = r["rating_margin"] + r["tier"] + r["qb"]
    r["block"] = (r["season"], r["played_on"])
    hq, aq = r.get("home_qbr"), r.get("away_qbr")
    r["qbr_part"] = QBR_PTS * (hq - aq) if (hq is not None and aq is not None and r.get("qb_basis") == "qb_quality") else 0.0
    r["chg_part"] = QB_CHANGE_PTS * ((r.get("home_qb_change") or 0) - (r.get("away_qb_change") or 0))
L = [r for r in rows if r["close_margin"] is not None]

# market sigma: one number, maximum likelihood over all lined games
best = None
for s in [x / 4 for x in range(48, 80)]:
    ll = -sum(math.log(max(1e-9, Phi(r["close_margin"] / s) if r["y"] == 1 else 1 - Phi(r["close_margin"] / s)))
              for r in L if r["y"] != 0.5)
    if best is None or ll < best[0]:
        best = (ll, s)
MKT_SIGMA = best[1]
for r in rows:
    r["p0"] = Phi(r["m0"] / SIGMA)
    r["pm"] = None if r["close_margin"] is None else Phi(r["close_margin"] / MKT_SIGMA)
    r["gap"] = None if r["close_margin"] is None else r["m0"] - r["close_margin"]


def boot(rs, stat, b=B):
    by = defaultdict(list)
    for r in rs:
        by[r["block"]].append(r)
    keys = list(by)
    rnd = random.Random(SEED)
    vals = []
    for _ in range(b):
        smp = [x for k in (rnd.choice(keys) for _ in keys) for x in by[k]]
        v = stat(smp)
        if v is not None:
            vals.append(v)
    vals.sort()
    return stat(rs), vals[int(0.025 * len(vals))], vals[int(0.975 * len(vals)) - 1]


def fmt(t, d=4):
    return f"{t[0]:+.{d}f} ({t[1]:+.{d}f} to {t[2]:+.{d}f})"


def mean(xs):
    xs = list(xs)
    return statistics.fmean(xs) if xs else None


def wb(r):
    w = r["week"]
    return "wk01-03" if w <= 3 else "wk04-05" if w <= 5 else "wk06-09" if w <= 9 else "wk10-12" if w <= 12 else "wk13+"


print(f"rows {len(rows)}; with closing line {len(L)}; market sigma fitted {MKT_SIGMA}")
for s in SEASONS:
    g = [r for r in rows if r["season"] == s]
    print(f"  {s}: {len(g)} games, {sum(1 for r in g if r['close_margin'] is not None)} lined")

# ============================================================================
print("\n# A. Diagnosis (production replay vs closing line)\n")
dB = lambda a, b: (lambda g: mean((r[a] - r["y"]) ** 2 - (r[b] - r["y"]) ** 2 for r in g))
print("## A1. Model minus market Brier by week bucket and season (lined games)\n")
print("| bucket | " + " | ".join(str(s) for s in SEASONS) + " | pooled |\n|---|" + "---|" * (len(SEASONS) + 1))
for bucket in ("wk01-03", "wk04-05", "wk06-09", "wk10-12", "wk13+"):
    cells = []
    for s in SEASONS:
        g = [r for r in L if r["season"] == s and wb(r) == bucket]
        cells.append(f"{dB('p0', 'pm')(g):+.4f} (n={len(g)})" if len(g) >= 20 else "-")
    g = [r for r in L if wb(r) == bucket]
    cells.append(fmt(boot(g, dB("p0", "pm"), 1000)))
    print(f"| {bucket} | " + " | ".join(cells) + " |")

print("\n## A2. Mean residual (actual - model margin), home perspective\n")
print("| group | n | vs model | vs closing line |\n|---|---|---|---|")
for name, g in (("non-neutral, wk1-9", [r for r in L if not r["neutral"] and r["week"] <= 9]),
                ("non-neutral, wk10+", [r for r in L if not r["neutral"] and r["week"] >= 10]),
                ("neutral", [r for r in L if r["neutral"]])):
    print(f"| {name} | {len(g)} | {fmt(boot(g, lambda q: mean(r['actual'] - r['m0'] for r in q), 1000), 2)} | "
          f"{fmt(boot(g, lambda q: mean(r['actual'] - r['close_margin'] for r in q), 1000), 2)} |")
for s in SEASONS:
    g = [r for r in L if r["season"] == s and not r["neutral"] and r["week"] >= 10]
    print(f"  {s} non-neutral wk10+: model resid {mean(r['actual'] - r['m0'] for r in g):+.2f}, "
          f"market resid {mean(r['actual'] - r['close_margin'] for r in g):+.2f}, "
          f"model minus market home lean {mean(r['m0'] - r['close_margin'] for r in g):+.2f} (n={len(g)})")
print("intercept fitted by the solver, mean by season:",
      {s: round(mean(r["intercept"] for r in rows if r["season"] == s), 2) for s in SEASONS},
      "slope:", {s: round(mean(r["slope"] for r in rows if r["season"] == s), 3) for s in SEASONS})

print("\n## A3. Large disagreements (|model - close| >= 6): what drives the gap\n")
big = [r for r in L if abs(r["gap"]) >= 6]
print(f"n={len(big)} of {len(L)}; by season " + str({s: sum(1 for r in big if r['season'] == s) for s in SEASONS}))
print("result moved toward the market, share of the gap (1 = market right):",
      fmt(boot(big, lambda q: mean(-(1 if r['gap'] > 0 else -1) * (r['actual'] - r['m0']) / abs(r['gap']) for r in q), 1000), 2))
for part in ("tier", "qb", "qbr_part"):
    al = mean((1 if r["gap"] > 0 else -1) * r[part] for r in big)
    print(f"  mean {part} term in the gap's direction: {al:+.2f} pts (all games, same measure: "
          f"{mean((1 if r['gap'] > 0 else -1) * r[part] for r in L):+.2f})")
print(f"  mean |gap| {mean(abs(r['gap']) for r in big):.1f}; mean rating-part gap "
      f"{mean((1 if r['gap'] > 0 else -1) * (r['rating_margin'] - r['close_margin']) for r in big):+.2f}")
for key, label in (("wk", "week bucket"), ("tb", "tier basis")):
    c = defaultdict(int)
    for r in big:
        c[wb(r) if key == "wk" else r["tier_basis"]] += 1
    t = defaultdict(int)
    for r in L:
        t[wb(r) if key == "wk" else r["tier_basis"]] += 1
    print(f"  by {label}: " + ", ".join(f"{k} {c[k]}/{t[k]}" for k in sorted(t)))

# FCS exposure: this season's games against FCS before the game, per team.
fcs_by = defaultdict(list)  # (season, team_key) -> [(date, margin)]
fbs_keys = defaultdict(set)
for r in rows:
    fbs_keys[r["season"]].update((r["home_key"], r["away_key"]))
for g in results:
    if g.get("home_score") is None:
        continue
    s = g["season"]
    h, a = g["home_key"], g["away_key"]
    if (h in fbs_keys[s]) != (a in fbs_keys[s]):
        fbs_side = h if h in fbs_keys[s] else a
        m = (g["home_score"] - g["away_score"]) * (1 if fbs_side == h else -1)
        fcs_by[(s, fbs_side)].append((str(g["played_on"])[:10], m))
for r in rows:
    for side in ("home", "away"):
        prev = [m for d, m in fcs_by[(r["season"], r[f"{side}_key"])] if d < r["played_on"]]
        r[f"{side}_fcs_n"] = len(prev)
        r[f"{side}_fcs_pts"] = sum(prev)
print("\nFCS exposure in big gaps: model favours the side with more FCS games in "
      f"{mean(1.0 if (r['home_fcs_n'] - r['away_fcs_n']) * r['gap'] > 0 else 0.0 for r in big if r['home_fcs_n'] != r['away_fcs_n']):.2f}"
      f" of big gaps where the counts differ (all lined games: "
      f"{mean(1.0 if (r['home_fcs_n'] - r['away_fcs_n']) * r['gap'] > 0 else 0.0 for r in L if r['home_fcs_n'] != r['away_fcs_n']):.2f})")

print("\n## A4. Calibration at the extremes (pooled replay)\n")
print("| model-only band | n | expected | actual |\n|---|---|---|---|")
for lo, hi in ((0.5, 0.7), (0.7, 0.8), (0.8, 0.9), (0.9, 0.95), (0.95, 1.01)):
    g = [r for r in rows if lo <= max(r["p0"], 1 - r["p0"]) < hi and r["y"] != 0.5]
    print(f"| {lo:.0%}-{min(hi, 1):.0%} | {len(g)} | {mean(max(r['p0'], 1 - r['p0']) for r in g):.3f} | "
          f"{mean(r['y'] if r['p0'] > 0.5 else 1 - r['y'] for r in g):.3f} |")
print("\nabs residual by |model margin|:")
for lo, hi in ((0, 7), (7, 14), (14, 21), (21, 28), (28, 99)):
    g = [r for r in rows if lo <= abs(r["m0"]) < hi]
    print(f"  |m| {lo}-{hi}: n={len(g)} resid sd {statistics.pstdev([r['actual'] - r['m0'] for r in g]):.2f}, "
          f"mean resid toward favourite {mean((1 if r['m0'] > 0 else -1) * (r['actual'] - r['m0']) for r in g):+.2f}")

print("\n## A5. P4 vs G5 and conferences\n")
conf_of = {}
db = sqlite3.connect("file:C:/MatchdayEngineData/matchday_engine.sqlite3?mode=ro", uri=True)
for s in SEASONS:
    row = db.execute("SELECT payload_json FROM raw_snapshots WHERE endpoint_key=? AND length(payload_json)>10 "
                     "ORDER BY fetched_at DESC LIMIT 1", (f"returning:production:{s}",)).fetchone()
    teams = {t["team"]: t.get("conference") for t in json.loads(row[0])} if row else {}
    mt = _matcher(list(teams))
    conf_of[s] = (teams, mt)
for r in rows:
    teams, mt = conf_of[r["season"]]
    for side in ("home", "away"):
        n = mt(r[side])
        r[f"{side}_conf"] = teams.get(n) if n else None
tg = [r for r in L if r["tier_basis"] == "power_four_vs_group_of_five"]
for s in SEASONS:
    g = [r for r in tg if r["season"] == s]
    if g:
        sg = lambda r: 1 if r["tier"] > 0 else -1  # +1 when the home side is P4
        print(f"  {s} P4 v G5 n={len(g)}: P4-side residual vs model {mean(sg(r) * (r['actual'] - r['m0']) for r in g):+.2f}, "
              f"vs close {mean(sg(r) * (r['actual'] - r['close_margin']) for r in g):+.2f}, "
              f"model minus close (P4 side) {mean(sg(r) * r['gap'] for r in g):+.2f}; dBrier vs market {dB('p0', 'pm')(g):+.4f}")
cross = [r for r in L if r["home_conf"] and r["away_conf"] and r["home_conf"] != r["away_conf"]]
print(f"\n  cross-conference lined games: {len(cross)}")
cres = defaultdict(list)
for r in cross:
    cres[(r["season"], r["home_conf"])].append(r["actual"] - r["m0"])
    cres[(r["season"], r["away_conf"])].append(-(r["actual"] - r["m0"]))
for s in SEASONS:
    items = sorted(((k[1], mean(v), len(v)) for k, v in cres.items() if k[0] == s and len(v) >= 8), key=lambda x: x[1])
    print(f"  {s} conference mean residual in cross-conference games (low to high): " +
          ", ".join(f"{c} {m:+.1f} ({n})" for c, m, n in items))
# persistence: does a conference's residual in one season predict the next?
pairs = []
for (s, c), v in cres.items():
    nxt = cres.get((s + 1, c))
    if nxt and len(v) >= 8 and len(nxt) >= 8:
        pairs.append((mean(v), mean(nxt)))
if len(pairs) > 3:
    xs, ys = zip(*pairs)
    print(f"  season-to-season correlation of conference residuals: r={statistics.correlation(xs, ys):+.2f} over {len(pairs)} pairs")

# ============================================================================
print("\n# B. Candidate fixes, leave-one-season-out\n")
EP = {}
for gid, team, plays, epa in db.execute("SELECT game_id, team_name, plays, epa_total FROM football_game_epa"):
    if plays:
        EP[(gid, team)] = epa / plays


def epa_margin(r):
    a = EP.get((r["id"], r["home"]))
    b = EP.get((r["id"], r["away"]))
    return None if a is None or b is None else a - b


hist = defaultdict(list)
for r in sorted(rows, key=lambda r: r["played_on"]):
    em = epa_margin(r)
    hist[(r["season"], r["home"])].append((r["played_on"], r["actual"] - r["m0"], em, r["actual"]))
    hist[(r["season"], r["away"])].append((r["played_on"], -(r["actual"] - r["m0"]), None if em is None else -em, -r["actual"]))


def last3(season, team, before, idx):
    v = [h for h in hist[(season, team)] if h[0] < before][-3:]
    v = [h for h in v if h[idx] is not None]
    return v if len(v) >= 2 else None


# EPA scale per season from the other seasons is near-constant; one pooled fit is used
ep_rows = [(epa_margin(r), r["actual"]) for r in rows if epa_margin(r) is not None]
EPA_SCALE = sum(a * b for a, b in ep_rows) / sum(a * a for a, _ in ep_rows)
for r in rows:
    vals = []
    for side, sgn in (("home", 1), ("away", -1)):
        v = last3(r["season"], r[side], r["played_on"], 2)
        vals.append(None if v is None else mean(h[3] - EPA_SCALE * h[2] for h in v))
    r["luck_gap"] = None if None in vals else (vals[0] - vals[1]) / 10
    vals = []
    for side in ("home", "away"):
        v = last3(r["season"], r[side], r["played_on"], 1)
        vals.append(None if v is None else mean(h[1] for h in v))
    r["mom_gap"] = None if None in vals else (vals[0] - vals[1]) / 10
    r["fcs_gap"] = (r["home_fcs_pts"] - r["away_fcs_pts"]) / 10
print(f"EPA scale {EPA_SCALE:.1f} points per unit of EPA/play margin; games with EPA {len(ep_rows)}")

# conference walk-forward offset: shrunk mean residual of each conference in
# earlier cross-conference games of the same season.
for s in SEASONS:
    acc = defaultdict(list)
    for r in sorted([r for r in rows if r["season"] == s], key=lambda r: r["played_on"]):
        r["conf_sum"] = {}
        for side in ("home", "away"):
            c = r[f"{side}_conf"]
            prev = [v for d, v in acc[c] if d < r["played_on"]] if c else []
            r["conf_sum"][side] = (sum(prev), len(prev))
        if r["home_conf"] and r["away_conf"] and r["home_conf"] != r["away_conf"]:
            res = r["actual"] - r["m0"]
            acc[r["home_conf"]].append((r["played_on"], res))
            acc[r["away_conf"]].append((r["played_on"], -res))


def m_conf(r, K):
    if not (r["home_conf"] and r["away_conf"]) or r["home_conf"] == r["away_conf"]:
        return r["m0"]
    (sh, nh), (sa, na) = r["conf_sum"]["home"], r["conf_sum"]["away"]
    return r["m0"] + sh / (nh + K) - sa / (na + K)


def sig_hetero(r, k):
    return SIGMA + k * max(0.0, abs(r["m0"]) - 14.0)


FIXES = {
    "QBR term scaled": ([0.0, 0.25, 0.5, 0.75, 1.0, 1.25],
                        lambda r, f: (r["m0"] + (f - 1) * r["qbr_part"], SIGMA)),
    "QB-change term scaled": ([0.0, 0.5, 1.0, 1.5, 2.0, 3.0],
                              lambda r, f: (r["m0"] + (f - 1) * r["chg_part"], SIGMA)),
    "Sigma widens past 14 pts": ([0.0, 0.1, 0.2, 0.3, 0.4, 0.6],
                                 lambda r, k: (r["m0"], sig_hetero(r, k))),
    "Sigma flat": ([15.0, 16.0, 17.0, 18.0, 19.0],
                   lambda r, s: (r["m0"], s)),
    "Late-season home term (wk10+, non-neutral)": ([-3.0, -2.0, -1.0, 0.0, 1.0],
                                                   lambda r, d: (r["m0"] + (d if (r["week"] >= 10 and not r["neutral"]) else 0.0), SIGMA)),
    "All-season home term (non-neutral)": ([-2.0, -1.0, -0.5, 0.0, 0.5, 1.0],
                                           lambda r, d: (r["m0"] + (0.0 if r["neutral"] else d), SIGMA)),
    "P4-vs-G5 tier term scaled": ([0.5, 0.75, 1.0, 1.25, 1.5],
                                  lambda r, f: (r["m0"] + (f - 1) * (r["tier"] if r["tier_basis"] == "power_four_vs_group_of_five" else 0.0), SIGMA)),
    "Conference offset (cross-conf, shrink K)": ([1e9, 40.0, 20.0, 10.0, 5.0],
                                                 lambda r, K: (m_conf(r, K), SIGMA)),
    "FCS points this season (per 10)": ([-1.0, -0.5, -0.25, 0.0, 0.25],
                                        lambda r, b: (r["m0"] + b * r["fcs_gap"], SIGMA)),
    "Scoreboard luck last 3 (per 10)": ([-3.0, -2.0, -1.0, 0.0, 1.0],
                                        lambda r, b: (r["m0"] + b * (r["luck_gap"] or 0.0), SIGMA)),
    "Recent residual momentum last 3 (per 10)": ([-1.0, 0.0, 1.0, 2.0],
                                                 lambda r, b: (r["m0"] + b * (r["mom_gap"] or 0.0), SIGMA)),
}


def brier_of(g, fn, par):
    tot = 0.0
    for r in g:
        m, s = fn(r, par)
        tot += (Phi(m / s) - r["y"]) ** 2
    return tot / len(g)


print("| fix | parameter by held-out season | dBrier all (n) | dBrier, 6+ pt disagreements | dClose (pts) |")
print("|---|---|---|---|---|")
summary = {}
for name, (grid, fn) in FIXES.items():
    scored = []
    chosen = {}
    for s in SEASONS:
        train = [r for r in rows if r["season"] != s]
        par = min(grid, key=lambda p: brier_of(train, fn, p))
        chosen[s] = par
        for r in rows:
            if r["season"] != s:
                continue
            m, sg = fn(r, par)
            q = dict(r)
            q["p1"] = Phi(m / sg)
            q["m1"] = m
            scored.append(q)
    all_ = boot(scored, dB("p1", "p0"))
    big_ = [q for q in scored if q["gap"] is not None and abs(q["gap"]) >= 6]
    d_ = boot(big_, dB("p1", "p0"))
    lined = [q for q in scored if q["close_margin"] is not None]
    c_ = boot(lined, lambda g: mean(abs(q["m1"] - q["close_margin"]) - abs(q["m0"] - q["close_margin"]) for q in g))
    summary[name] = {"chosen": chosen, "all": all_, "big": d_, "close": c_, "n": len(scored), "n_big": len(big_)}
    print(f"| {name} | {chosen} | {fmt(all_)} ({len(scored)}) | {fmt(d_)} ({len(big_)}) | {fmt(c_, 3)} |")
json.dump(summary, open(OUT / "followup_fixes.json", "w"), indent=1, default=str)
