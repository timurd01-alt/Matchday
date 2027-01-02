"""Season review of the 2026 college football scorecard. Reads rows.json from
extract.py (OUT) and the market snapshot ledger (repo root), prints every table
used in docs/research/2026-12-08-cfb-2026-season-review.md.

Conventions
- Everything is home-oriented: y = home won, p_* = home win probability.
- p_mod   model-only probability (the rating's margin through sigma 17)
- p_pub   the published probability (model blended with the market at 0.6)
- p_lock  no-vig market at the lock deadline, 60 min before kickoff
- p_close closing moneyline (CFBD: DraftKings/Bovada, median, no-vig)
- 95% intervals: 4,000 bootstrap draws of whole game dates, seed 20261208.
"""
import json
import math
import os
import random
import statistics
import sys
from collections import defaultdict
from datetime import datetime
from pathlib import Path

ENGINE = Path.home() / "Desktop" / "MatchdayEngine"
sys.path.insert(0, str(ENGINE))
from matchday_engine.scorecard import _names_agree  # noqa: E402

OUT = Path(os.environ.get("OUT", r"C:/MatchdayEngineData/research/2026-12-08-cfb-season-review"))
R = json.load(open(OUT / "rows.json"))
B = 4000
SEED = 20261208
SIGMA = 17.0


def Phi(z):
    return 0.5 * (1 + math.erf(z / math.sqrt(2)))


def Phinv(p):
    p = min(max(p, 1e-6), 1 - 1e-6)
    lo, hi = -10.0, 10.0
    for _ in range(80):
        mid = (lo + hi) / 2
        if Phi(mid) < p:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


def logit(p):
    p = min(max(p, 1e-4), 1 - 1e-4)
    return math.log(p / (1 - p))


for r in R:
    r["y"] = r["y_pick"] if r["pick_home"] else 1 - r["y_pick"]
    r["p_mod"] = r["model_home_p"] if r["model_home_p"] is not None else r["model_home_p_from_margin"]
    r["p_pub"] = r["pub_pick_p"] if r["pick_home"] else 1 - r["pub_pick_p"]
    lp = r["lock_mkt_pick_p"]
    r["p_lock"] = None if lp is None else (lp if r["pick_home"] else 1 - lp)
    r["p_close"] = r.get("close_mkt_home_p")
    r["margin"] = (r["home_score"] - r["away_score"]) if r.get("home_score") is not None else None
    r["resid"] = None if r["margin"] is None else r["margin"] - r["pred_margin"]
    r["lock_mkt_margin"] = None if r["p_lock"] is None else SIGMA * Phinv(r["p_lock"])
    r["neutral"] = bool(r.get("neutral"))

P = [r for r in R if r["p_lock"] is not None]


def boot(rows, stat, b=B):
    """Point estimate and 95% interval, resampling whole game dates."""
    by = defaultdict(list)
    for r in rows:
        by[r["date"]].append(r)
    days = list(by)
    est = stat(rows)
    rnd = random.Random(SEED)
    vals = []
    for _ in range(b):
        s = []
        for d in (rnd.choice(days) for _ in days):
            s.extend(by[d])
        try:
            v = stat(s)
        except ZeroDivisionError:
            continue
        if v is not None:
            vals.append(v)
    vals.sort()
    return est, vals[int(0.025 * len(vals))], vals[int(0.975 * len(vals)) - 1]


def brier(rows, key):
    return statistics.fmean((r[key] - r["y"]) ** 2 for r in rows)


def dbrier(a, b):
    return lambda rows: statistics.fmean((r[a] - r["y"]) ** 2 - (r[b] - r["y"]) ** 2 for r in rows)


def fmt(t, d=4):
    e, lo, hi = t
    return f"{e:+.{d}f} ({lo:+.{d}f} to {hi:+.{d}f})"


def hit(rows, key):
    return statistics.fmean(1.0 if (r[key] > 0.5) == (r["y"] == 1) else 0.0 for r in rows)


def section(title):
    print(f"\n## {title}\n")


# ---------------------------------------------------------------------------
section("1. Record and Brier against the market")
print(f"graded picks {len(R)}, with a lock-time market {len(P)}, with a closing line "
      f"{sum(1 for r in R if r['p_close'] is not None)}")
print(f"published hit rate {hit(R, 'p_pub'):.3f}  model-only hit rate {hit(R, 'p_mod'):.3f}  "
      f"lock-market hit rate (n={len(P)}) {hit(P, 'p_lock'):.3f}")
for k in ("p_pub", "p_mod", "p_lock"):
    print(f"Brier {k}: {brier(P, k):.4f}")
print("published - lock market:", fmt(boot(P, dbrier("p_pub", "p_lock"))))
print("model-only - lock market:", fmt(boot(P, dbrier("p_mod", "p_lock"))))
C = [r for r in P if r["p_close"] is not None]
print(f"lock market - closing (n={len(C)}):", fmt(boot(C, dbrier("p_lock", "p_close"))))


# ---------------------------------------------------------------------------
section("2. Agreement vs disagreement with the market (lock price)")


def side_table(rows, key, label):
    agree = [r for r in rows if (r[key] > 0.5) == (r["p_lock"] > 0.5)]
    dis = [r for r in rows if (r[key] > 0.5) != (r["p_lock"] > 0.5)]
    for name, g in (("agree", agree), ("disagree", dis)):
        if not g:
            continue
        exp = statistics.fmean(max(r[key], 1 - r[key]) for r in g)
        print(f"{label} {name}: n={len(g)} hit {hit(g, key):.3f} (expected {exp:.3f}); "
              f"Brier {label}-market {fmt(boot(g, dbrier(key, 'p_lock')))}")


side_table(P, "p_pub", "published")
side_table(P, "p_mod", "model-only")

# Information test: does the model add anything to the market price?
# y ~ a + b*logit(p_lock) + c*logit(p_mod) is fit by Newton steps; c is the
# weight the results would have given the model on top of the price.


def logistic(X, y, iters=8, ridge=1e-6):
    k = len(X[0])
    w = [0.0] * k
    for _ in range(iters):
        g = [0.0] * k
        H = [[0.0] * k for _ in range(k)]
        for xi, yi in zip(X, y):
            z = sum(a * b for a, b in zip(w, xi))
            p = 1 / (1 + math.exp(-max(min(z, 30), -30)))
            for i in range(k):
                g[i] += (yi - p) * xi[i]
                for j in range(k):
                    H[i][j] += p * (1 - p) * xi[i] * xi[j]
        for i in range(k):
            H[i][i] += ridge
        # solve H d = g
        n = k
        M = [H[i][:] + [g[i]] for i in range(n)]
        for i in range(n):
            piv = max(range(i, n), key=lambda r_: abs(M[r_][i]))
            M[i], M[piv] = M[piv], M[i]
            for r_ in range(n):
                if r_ != i:
                    f = M[r_][i] / M[i][i]
                    for cc in range(i, n + 1):
                        M[r_][cc] -= f * M[i][cc]
        d = [M[i][n] / M[i][i] for i in range(n)]
        w = [a + b for a, b in zip(w, d)]
    return w


def model_weight(rows):
    X = [[1.0, logit(r["p_lock"]), logit(r["p_mod"]) - logit(r["p_lock"])] for r in rows]
    return logistic(X, [r["y"] for r in rows])[2]


print("\nWeight the results give the model's difference from the price "
      "(logit(p_mod) - logit(p_lock), on top of the price; 0 = no information, the blend uses 0.6):")
for name, g in (("all", P), ("weeks 1-5", [r for r in P if r["week"] <= 5]),
                ("weeks 6-9", [r for r in P if 6 <= r["week"] <= 9]),
                ("weeks 10+", [r for r in P if r["week"] >= 10])):
    print(f"  {name}: n={len(g)}  {fmt(boot(g, model_weight, 1000), 2)}")

print("\nEdge realised by size of the disagreement (model margin minus lock-market margin, points):")
print("bucket | n | mean |gap| | model side won share of its lean: mean s*(y - p_lock) | model-market Brier")
for lo, hi in ((0, 3), (3, 6), (6, 10), (10, 99)):
    g = [r for r in P if lo <= abs(r["pred_margin"] - r["lock_mkt_margin"]) < hi]
    if len(g) < 10:
        continue
    edge = lambda rows: statistics.fmean((1 if r["p_mod"] > r["p_lock"] else -1) * (r["y"] - r["p_lock"]) for r in rows)
    print(f"{lo}-{hi} | {len(g)} | {statistics.fmean(abs(r['pred_margin'] - r['lock_mkt_margin']) for r in g):.1f} | "
          f"{fmt(boot(g, edge, 2000), 3)} | {fmt(boot(g, dbrier('p_mod', 'p_lock'), 2000))}")


# ---------------------------------------------------------------------------
section("3. Line movement toward the model")
# (a) last hour: lock (60 min out) to close, CFBD closing moneyline.
mv = [r for r in C]
toward = lambda rows: statistics.fmean((1 if r["p_mod"] > r["p_lock"] else -1) * (r["p_close"] - r["p_lock"]) for r in rows)
print(f"lock -> close, n={len(mv)}: mean move toward the model {fmt(boot(mv, toward), 4)} (probability)")

# (b) the whole week: earliest ledger snapshot to the last one before kickoff.
snaps = defaultdict(list)
for line in open("market_snapshot_ledger.jsonl", encoding="utf-8"):
    rec = json.loads(line)
    for s in rec["snapshots"]:
        if s["competition"] == "NCAAF" and s["market_type"] == "moneyline":
            snaps[s["fixture_id"]].append(s)
fx = []
for fid, ss in snaps.items():
    ss.sort(key=lambda s: s["observed_at"])
    k = ss[0]
    fx.append((fid, k["participants"]["home"]["name"], k["participants"]["away"]["name"],
               datetime.fromisoformat(k["kickoff"].replace("Z", "+00:00")), ss))
W = []
for r in R:
    ko = datetime.fromisoformat(r["starts_at"].replace("Z", "+00:00"))
    m = [f for f in fx if abs((f[3] - ko).total_seconds()) < 18 * 3600
         and _names_agree(f[1], r["home"]) and _names_agree(f[2], r["away"])]
    if len(m) != 1:
        continue
    ss = [s for s in m[0][4] if datetime.fromisoformat(s["observed_at"].replace("Z", "+00:00")) < ko]
    if len(ss) < 2:
        continue
    first, last = ss[0], ss[-1]
    lead_h = (ko - datetime.fromisoformat(first["observed_at"].replace("Z", "+00:00"))).total_seconds() / 3600
    if lead_h < 24:
        continue
    r["p_open"] = first["no_vig_probabilities"]["h"]
    r["p_last"] = last["no_vig_probabilities"]["h"]
    r["open_lead_h"] = lead_h
    W.append(r)
if W:
    tw = lambda rows: statistics.fmean((1 if r["p_mod"] > r["p_open"] else -1) * (r["p_last"] - r["p_open"]) for r in rows)
    big = [r for r in W if abs(r["p_mod"] - r["p_open"]) >= 0.05]
    print(f"first ledger read (24h+ out, median lead {statistics.median(r['open_lead_h'] for r in W):.0f}h) -> last before kickoff, "
          f"n={len(W)}: mean move toward the model {fmt(boot(W, tw), 4)}")
    print(f"  of those 5+ probability points apart at the first read, n={len(big)}: {fmt(boot(big, tw), 4)}")
    share = lambda rows: (sum((r["p_mod"] - r["p_open"]) * (r["p_last"] - r["p_open"]) for r in rows)
                          / sum((r["p_mod"] - r["p_open"]) ** 2 for r in rows))
    print(f"  share of the model's gap the market closed (regression slope): {fmt(boot(W, share), 3)}")
    print(f"  toward / away / no move: {sum(1 for r in W if (r['p_mod'] > r['p_open']) == (r['p_last'] > r['p_open']) and r['p_last'] != r['p_open'])}"
          f" / {sum(1 for r in W if (r['p_mod'] > r['p_open']) != (r['p_last'] > r['p_open']) and r['p_last'] != r['p_open'])}"
          f" / {sum(1 for r in W if r['p_last'] == r['p_open'])}")


# ---------------------------------------------------------------------------
section("4. Splits (lock-priced games): model-only minus market Brier, published hit rate")


def split(name, fn):
    groups = defaultdict(list)
    for r in P:
        k = fn(r)
        if k is not None:
            groups[k].append(r)
    print(f"\n### {name}\n\n| group | n | published hit | model-only - market Brier | published - market Brier | mean resid (home pts) |\n|---|---|---|---|---|---|")
    for k in sorted(groups, key=str):
        g = groups[k]
        if len(g) < 15:
            print(f"| {k} | {len(g)} | (too few) | | | |")
            continue
        rs = [r["resid"] for r in g if r["resid"] is not None]
        print(f"| {k} | {len(g)} | {hit(g, 'p_pub'):.3f} | {fmt(boot(g, dbrier('p_mod', 'p_lock'), 2000))} | "
              f"{fmt(boot(g, dbrier('p_pub', 'p_lock'), 2000))} | {statistics.fmean(rs):+.2f} |")


def wk_bucket(r):
    w = r["week"]
    return "wk01-03" if w <= 3 else "wk04-05" if w <= 5 else "wk06-09" if w <= 9 else "wk10-12" if w <= 12 else "wk13-15"


split("Week", wk_bucket)
split("Early vs late", lambda r: "1 early (wk<=5)" if r["week"] <= 5 else "2 late (wk6+)")


def tier(r):
    a, b = r["home_p4"], r["away_p4"]
    return "P4 v P4" if a and b else "G5 v G5" if not a and not b else "P4 v G5"


split("Tier", tier)
split("Conference game", lambda r: "conference" if r.get("conference_game") else "non-conference")


def conf_of_game(r):
    if r.get("conference_game") and r.get("home_conf") == r.get("away_conf"):
        return (r["home_conf"] or "?").replace(" Conference", "")
    return None


split("Conference (league games only)", conf_of_game)


def fav_size(r):
    f = max(r["p_lock"], 1 - r["p_lock"])
    return "a 50-60%" if f < 0.6 else "b 60-75%" if f < 0.75 else "c 75-90%" if f < 0.9 else "d 90%+"


split("Market favourite's chance at lock", fav_size)
split("Our pick is the market's", lambda r: "favourite" if (r["p_pub"] > 0.5) == (r["p_lock"] > 0.5) else "underdog")
split("Venue", lambda r: "neutral" if r["neutral"] else "home pick" if r["p_pub"] > 0.5 else "away pick")


def top25(v):
    return bool(v) and v <= 25


def ranked(r):
    h, a = top25(r.get("home_rank")), top25(r.get("away_rank"))
    if r["week"] <= 1:
        return None
    return "both ranked" if h and a else "one ranked" if h or a else "neither"


split("Our Top 25 (edition before the game)", ranked)


# ---------------------------------------------------------------------------
section("5. Calibration")
for key, label in (("p_mod", "model-only"), ("p_pub", "published"), ("p_lock", "lock market")):
    rows = P
    print(f"\n{label}: | band (pick side) | n | expected | actual |")
    for lo, hi in ((0.5, 0.6), (0.6, 0.7), (0.7, 0.8), (0.8, 0.9), (0.9, 1.01)):
        g = [r for r in rows if lo <= max(r[key], 1 - r[key]) < hi]
        if g:
            print(f"|{lo:.0%}-{min(hi, 1):.0%} | {len(g)} | {statistics.fmean(max(r[key], 1 - r[key]) for r in g):.3f} | "
                  f"{statistics.fmean(r['y'] if r[key] > 0.5 else 1 - r['y'] for r in g):.3f} |")


def slope(key):
    def f(rows):
        X = [[1.0, logit(r[key])] for r in rows]
        return logistic(X, [r["y"] for r in rows])[1]
    return f


for key in ("p_mod", "p_pub", "p_lock"):
    for name, g in (("all", P), ("weeks 1-5", [r for r in P if r["week"] <= 5]), ("weeks 6+", [r for r in P if r["week"] >= 6])):
        print(f"calibration slope {key} {name} (1 = right, <1 = too confident): {fmt(boot(g, slope(key), 1000), 3)}")

M = [r for r in R if r["resid"] is not None]
print(f"\nmargin: mean residual (actual - predicted, home) all {fmt(boot(M, lambda rows: statistics.fmean(r['resid'] for r in rows)), 2)}")
for name, g in (("non-neutral", [r for r in M if not r["neutral"]]), ("neutral", [r for r in M if r["neutral"]])):
    print(f"  {name} n={len(g)}: {fmt(boot(g, lambda rows: statistics.fmean(r['resid'] for r in rows)), 2)}")
ols = lambda xs, ys: (sum((x - statistics.fmean(xs)) * (y - statistics.fmean(ys)) for x, y in zip(xs, ys))
                      / sum((x - statistics.fmean(xs)) ** 2 for x in xs))
print("  actual margin on predicted margin, slope (1 = right scale):",
      fmt(boot(M, lambda rows: ols([r["pred_margin"] for r in rows], [r["margin"] for r in rows])), 3))
MC = [r for r in M if r.get("close_mkt_margin") is not None]
print(f"  MAE model {statistics.fmean(abs(r['resid']) for r in MC):.2f} vs closing spread "
      f"{statistics.fmean(abs(r['margin'] - r['close_mkt_margin']) for r in MC):.2f} (n={len(MC)})")


# ---------------------------------------------------------------------------
section("6. Factor tests (margin residual, walk-forward Brier)")
# Team histories for the in-season factors, from earlier locked games only.
hist = defaultdict(list)  # team -> [(date, resid_for_team, luck_for_team)]
EP = [r for r in M if r.get("home_epa_pp") is not None]
# Points per unit of EPA/play margin, fitted on the games themselves. It only
# scales the luck measure; refitting it walk-forward moves it by under 2%.
EPA_SCALE = ols([r["home_epa_pp"] - r["away_epa_pp"] for r in EP], [r["margin"] for r in EP])
for r in sorted(M, key=lambda r: r["starts_at"]):
    luck = None
    if r.get("home_epa_pp") is not None:
        luck = r["margin"] - EPA_SCALE * (r["home_epa_pp"] - r["away_epa_pp"])
    hist[r["home"]].append((r["starts_at"], r["resid"], luck))
    hist[r["away"]].append((r["starts_at"], -r["resid"], None if luck is None else -luck))


def recent(team, before, idx, n=3):
    v = [h[idx] for h in hist[team] if h[0] < before and h[idx] is not None][-n:]
    return statistics.fmean(v) if len(v) >= 2 else None


def tz(v):
    return None if v is None else v


ALL_TAL = [r[f"{s}_talent"] for r in R for s in ("home", "away") if r.get(f"{s}_talent")]
TAL_M, TAL_S = statistics.fmean(ALL_TAL), statistics.pstdev(ALL_TAL)


def diff(r, k, f=lambda v: v):
    a, b = r.get(f"home_{k}"), r.get(f"away_{k}")
    if a is None or b is None:
        return None
    return f(a) - f(b)


fav = lambda r: 1 if r["pred_margin"] > 0 else -1
FACTORS = {
    # already in the model: the residual says whether it is sized right
    "QB change (in model at -1.2)": lambda r: diff(r, "qb_change"),
    "QB QBR gap (in model)": lambda r: diff(r, "qbr") / 10 if diff(r, "qbr") is not None else None,
    "Home field (non-neutral = 1)": lambda r: 0 if r["neutral"] else 1,
    "Cross-tier (P4 minus G5)": lambda r: int(r["home_p4"]) - int(r["away_p4"]),
    "Predicted margin (scale)": lambda r: r["pred_margin"] / 10,
    # pre-season roster facts
    "Talent composite gap (z)": lambda r: diff(r, "talent", lambda v: (v - TAL_M) / TAL_S),
    "Returning production gap (PPA share)": lambda r: diff(r, "returning_ppa"),
    # schedule and venue
    "Rest-day gap (capped 7-14)": lambda r: diff(r, "rest_days", lambda v: min(max(v, 7), 14)),
    "Off a bye (13+ days) gap": lambda r: diff(r, "rest_days", lambda v: int(v >= 13)),
    "Short week (<=5 days) gap": lambda r: diff(r, "rest_days", lambda v: int(v <= 5)),
    "Travel gap (away minus home, 1,000 mi)": lambda r: (None if r.get("away_travel_mi") is None or r.get("home_travel_mi") is None
                                                       else (r["away_travel_mi"] - r["home_travel_mi"]) / 1000),
    "Visitor at altitude (venue 1,500m+)": lambda r: (None if r.get("venue_elev_m") is None
                                                     else int(r["venue_elev_m"] >= 1500 and not r["neutral"])),
    # spots
    "Rivalry week (last regular game), toward favourite": lambda r: (fav(r) * int(bool(r.get("home_is_last_regular")) and bool(r.get("away_is_last_regular")))
                                                                   if r["week"] >= 13 else 0),
    "Letdown (off a win over our Top 25, now vs unranked)": lambda r: (
        int(bool(r.get("home_prev_won") and top25(r.get("home_prev_opp_rank")) and not top25(r.get("away_rank"))))
        - int(bool(r.get("away_prev_won") and top25(r.get("away_prev_opp_rank")) and not top25(r.get("home_rank"))))),
    "Lookahead (our Top 25 opponent next, now vs unranked)": lambda r: (
        int(bool(top25(r.get("home_next_opp_rank")) and not top25(r.get("away_rank"))))
        - int(bool(top25(r.get("away_next_opp_rank")) and not top25(r.get("home_rank"))))),
    "Lost last week (gap)": lambda r: (None if r.get("home_prev_won") is None or r.get("away_prev_won") is None
                                              else int(not r["home_prev_won"]) - int(not r["away_prev_won"])),
    # in-season updating
    "Update speed: last-3 residual gap": lambda r: (None if recent(r["home"], r["starts_at"], 1) is None or recent(r["away"], r["starts_at"], 1) is None
                                                   else (recent(r["home"], r["starts_at"], 1) - recent(r["away"], r["starts_at"], 1)) / 10),
    "Scoreboard luck: last-3 points beyond EPA gap": lambda r: (None if recent(r["home"], r["starts_at"], 2) is None or recent(r["away"], r["starts_at"], 2) is None
                                                               else (recent(r["home"], r["starts_at"], 2) - recent(r["away"], r["starts_at"], 2)) / 10),
    # weather (thin)
    "Heat 85F+ outdoors, toward favourite": lambda r: (None if r.get("temp_f") is None else fav(r) * int(r["temp_f"] >= 85 and not r.get("indoor"))),
    "Cold under 40F outdoors, toward favourite": lambda r: (None if r.get("temp_f") is None else fav(r) * int(r["temp_f"] < 40 and not r.get("indoor"))),
}

MIN_TRAIN = 150
print(f"Residual = actual home margin - locked predicted margin. Walk-forward: each game is adjusted by the\n"
      f"slope fitted on games from earlier dates only (from the {MIN_TRAIN + 1}th game); Brier is the model-only\n"
      f"probability through sigma {SIGMA:.0f}. Negative Brier = better.\n")
print("| factor | n (x != 0) | slope, pts per unit (95%) | walk-forward Brier change (95%) | market already has it: closing-minus-model slope | market misses it: actual-minus-closing slope |")
print("|---|---|---|---|---|---|")


def slope_of(rows, xk, yk):
    xs = [r[xk] for r in rows]
    ys = [r[yk] for r in rows]
    # through the origin: these are differences, and a non-zero mean residual
    # is the home-field factor's job.
    den = sum(x * x for x in xs)
    return sum(x * y for x, y in zip(xs, ys)) / den if den else None


results = {}
for name, fn in FACTORS.items():
    rows = []
    for r in M:
        x = fn(r)
        if x is None:
            continue
        rr = dict(r)
        rr["x"] = float(x)
        rr["r_mkt"] = None if r.get("close_mkt_margin") is None else r["close_mkt_margin"] - r["pred_margin"]
        rr["r_vs_close"] = None if r.get("close_mkt_margin") is None else r["margin"] - r["close_mkt_margin"]
        rows.append(rr)
    nz = sum(1 for r in rows if r["x"] != 0)
    if nz < 20:
        print(f"| {name} | {nz} | too few | | | |")
        continue
    s = boot(rows, lambda g: slope_of(g, "x", "resid"), 2000)
    # walk-forward
    rows.sort(key=lambda r: r["starts_at"])
    wf = []
    for i, r in enumerate(rows):
        train = [t for t in rows[:i] if t["date"] < r["date"]]
        if len(train) < MIN_TRAIN:
            continue
        b = slope_of(train, "x", "resid") or 0.0
        p2 = Phi((r["pred_margin"] + b * r["x"]) / SIGMA)
        p1 = Phi(r["pred_margin"] / SIGMA)
        r2 = dict(r)
        r2["p_new"], r2["p_old"] = p2, p1
        wf.append(r2)
    w = boot(wf, dbrier("p_new", "p_old"), 2000) if wf else None
    mk = [r for r in rows if r["r_mkt"] is not None]
    sm = boot(mk, lambda g: slope_of(g, "x", "r_mkt"), 2000)
    sc = boot(mk, lambda g: slope_of(g, "x", "r_vs_close"), 2000)
    results[name] = {"n": len(rows), "nz": nz, "slope": s, "wf": w, "wf_n": len(wf), "mkt": sm, "vs_close": sc}
    print(f"| {name} | {nz} of {len(rows)} | {fmt(s, 2)} | {fmt(w, 4) if w else '-'} (n={len(wf)}) | {fmt(sm, 2)} | {fmt(sc, 2)} |")

json.dump(results, open(OUT / "factor_results.json", "w"), indent=1)

# Talent and returning production, early vs late: does the in-season update
# wash out roster information too fast?
print("\nTalent gap slope by part of season:")
for name, lo, hi in (("weeks 1-5", 0, 5), ("weeks 6-9", 6, 9), ("weeks 10+", 10, 99)):
    rows = []
    for r in M:
        x = FACTORS["Talent composite gap (z)"](r)
        if x is not None and lo <= r["week"] <= hi:
            rr = dict(r)
            rr["x"] = x
            rows.append(rr)
    print(f"  {name} n={len(rows)}: {fmt(boot(rows, lambda g: slope_of(g, 'x', 'resid'), 2000), 2)}")
