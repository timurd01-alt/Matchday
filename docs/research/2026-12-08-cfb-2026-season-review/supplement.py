"""Follow-ups to analyze.py.

1. Line movement without the reversion artifact. If the first price read
   carries noise that later washes out, a model that knows nothing still sees
   the market "move toward" it, because its gap to that read is partly the
   read's own noise. So the direction is taken from the first read and the
   movement is measured from a *later* read (the second, and one 12+ hours
   after the first) to the last read before kickoff.
2. Placebo for the same artifact: the published lock-market price is replaced
   by a coin-flip direction; and a "model" that is the first read plus pure
   noise is scored the naive way.
3. Anatomy of the large disagreements (6+ points off the lock price).
4. What the residual says about the QBR term's size.
"""
import json
import math
import os
import random
import statistics
import sys
from collections import Counter, defaultdict
from datetime import datetime, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
os.environ.setdefault("OUT", r"C:/MatchdayEngineData/research/2026-12-08-cfb-season-review")
ENGINE = Path.home() / "Desktop" / "MatchdayEngine"
sys.path.insert(0, str(ENGINE))
from matchday_engine.scorecard import _names_agree  # noqa: E402

OUT = Path(os.environ["OUT"])
R = json.load(open(OUT / "rows.json"))
SEED = 20261208


def Phi(z):
    return 0.5 * (1 + math.erf(z / math.sqrt(2)))


def Phinv(p):
    lo, hi = -10.0, 10.0
    for _ in range(80):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if Phi(mid) < p else (lo, mid)
    return (lo + hi) / 2


def boot(rows, stat, b=4000):
    by = defaultdict(list)
    for r in rows:
        by[r["date"]].append(r)
    days = list(by)
    rnd = random.Random(SEED)
    vals = []
    for _ in range(b):
        s = [x for d in (rnd.choice(days) for _ in days) for x in by[d]]
        vals.append(stat(s))
    vals.sort()
    return stat(rows), vals[int(0.025 * b)], vals[int(0.975 * b) - 1]


def fmt(t, d=4):
    return f"{t[0]:+.{d}f} ({t[1]:+.{d}f} to {t[2]:+.{d}f})"


for r in R:
    r["y"] = r["y_pick"] if r["pick_home"] else 1 - r["y_pick"]
    r["p_mod"] = r["model_home_p"] if r["model_home_p"] is not None else r["model_home_p_from_margin"]
    lp = r["lock_mkt_pick_p"]
    r["p_lock"] = None if lp is None else (lp if r["pick_home"] else 1 - lp)

# ---- 1-2. line movement ---------------------------------------------------
snaps = defaultdict(list)
for line in open("market_snapshot_ledger.jsonl", encoding="utf-8"):
    rec = json.loads(line)
    for s in rec["snapshots"]:
        if s["competition"] == "NCAAF" and s["market_type"] == "moneyline":
            s["_src"] = rec.get("source")
            snaps[s["fixture_id"]].append(s)
fx = []
for fid, ss in snaps.items():
    ss.sort(key=lambda s: s["observed_at"])
    k = ss[0]
    fx.append((k["participants"]["home"]["name"], k["participants"]["away"]["name"],
               datetime.fromisoformat(k["kickoff"].replace("Z", "+00:00")), ss))
T = lambda s: datetime.fromisoformat(s["observed_at"].replace("Z", "+00:00"))
W = []
for r in R:
    ko = datetime.fromisoformat(r["starts_at"].replace("Z", "+00:00"))
    m = [f for f in fx if abs((f[2] - ko).total_seconds()) < 18 * 3600
         and _names_agree(f[0], r["home"]) and _names_agree(f[1], r["away"])]
    if len(m) != 1:
        continue
    ss = [s for s in m[0][3] if T(s) < ko]
    if len(ss) < 3 or (ko - T(ss[0])).total_seconds() < 24 * 3600:
        continue
    later = [s for s in ss[1:-1] if (T(s) - T(ss[0])).total_seconds() >= 12 * 3600]
    r["o1"] = ss[0]["no_vig_probabilities"]["h"]
    r["o2"] = ss[1]["no_vig_probabilities"]["h"]
    r["o12"] = later[0]["no_vig_probabilities"]["h"] if later else None
    r["last"] = ss[-1]["no_vig_probabilities"]["h"]
    W.append(r)

sgn = lambda a, b: 1 if a > b else -1 if a < b else 0
print(f"games with 3+ reads, first 24h+ out: {len(W)}")
print("naive (direction and start both the first read):",
      fmt(boot(W, lambda g: statistics.fmean(sgn(r['p_mod'], r['o1']) * (r['last'] - r['o1']) for r in g))))
print("direction from read 1, movement read 2 -> last:",
      fmt(boot(W, lambda g: statistics.fmean(sgn(r['p_mod'], r['o1']) * (r['last'] - r['o2']) for r in g))))
W12 = [r for r in W if r["o12"] is not None]
print(f"direction from read 1, movement from a read 12h+ later -> last (n={len(W12)}):",
      fmt(boot(W12, lambda g: statistics.fmean(sgn(r['p_mod'], r['o1']) * (r['last'] - r['o12']) for r in g))))
print("how much the first read itself reverts: corr(read2 - read1, read1 - last)...")
d1 = [r["o2"] - r["o1"] for r in W]
print(f"  mean |read2 - read1| {statistics.fmean(abs(x) for x in d1):.4f}; share of games where read 2 differs: "
      f"{sum(1 for x in d1 if x != 0) / len(d1):.2f}")
# placebo: a know-nothing "model" = first read + noise of the model's own spread
gap_sd = statistics.pstdev([r["p_mod"] - r["o1"] for r in W])
rnd = random.Random(SEED)
pl = []
for _ in range(200):
    pl.append(statistics.fmean(sgn(r["o1"] + rnd.gauss(0, gap_sd), r["o1"]) * (r["last"] - r["o1"]) for r in W))
print(f"placebo (first read + noise, sd {gap_sd:.3f}), naive measure, mean over 200 draws: {statistics.fmean(pl):+.4f}")

# ---- 3. large disagreements ------------------------------------------------
print("\nLarge disagreements: |model margin - lock-market margin| >= 6 points")
big = []
for r in R:
    if r["p_lock"] is None:
        continue
    gap = r["pred_margin"] - 17 * Phinv(min(max(r["p_lock"], 1e-6), 1 - 1e-6))
    r["gap"] = gap
    if abs(gap) >= 6:
        big.append(r)
print(f"n={len(big)}; model on the home side of the price in {sum(1 for r in big if r['gap'] > 0)}")
print("by week bucket:", Counter("wk1-5" if r["week"] <= 5 else "wk6-9" if r["week"] <= 9 else "wk10+" for r in big))
tier = lambda r: "P4vP4" if r["home_p4"] and r["away_p4"] else "G5vG5" if not (r["home_p4"] or r["away_p4"]) else "P4vG5"
print("by tier:", Counter(tier(r) for r in big))
# whose side was the model on, and did results agree?
res = [(r["home_score"] - r["away_score"]) - r["pred_margin"] for r in big if r.get("home_score") is not None]
toward_mkt = [-(1 if r["gap"] > 0 else -1) * ((r["home_score"] - r["away_score"]) - r["pred_margin"]) / abs(r["gap"])
              for r in big if r.get("home_score") is not None]
print(f"share of the gap the result moved toward the market (1 = market exactly right, 0 = model right): "
      f"{statistics.fmean(toward_mkt):.2f}")
teams = Counter()
for r in big:
    teams[r["home"] if r["gap"] > 0 else r["away"]] += 1
print("teams the model rated above the market most often (6+ pt gaps):", teams.most_common(12))
teams = Counter()
for r in big:
    teams[r["away"] if r["gap"] > 0 else r["home"]] += 1
print("teams the model rated below the market most often:", teams.most_common(12))
qb = [r for r in big if r.get("home_qbr") is not None]
print(f"large gaps with a QB term recorded: {len(qb)}; mean |QB term| {statistics.fmean(abs(r['qb_adj'] or 0) for r in qb):.2f} "
      f"vs all games {statistics.fmean(abs(r['qb_adj'] or 0) for r in R if r.get('home_qbr') is not None):.2f}")
print(f"share of large gaps where the QB term points the same way as the gap: "
      f"{sum(1 for r in qb if (r['qb_adj'] or 0) * r['gap'] > 0) / max(1, len(qb)):.2f}")

# ---- 4. QBR term -------------------------------------------------------------
Q = [r for r in R if r.get("home_qbr") is not None and r.get("away_qbr") is not None and r.get("home_score") is not None]
for r in Q:
    r["x"] = (r["home_qbr"] - r["away_qbr"]) / 10
    r["resid"] = (r["home_score"] - r["away_score"]) - r["pred_margin"]
print(f"\nQBR: n={len(Q)} games ({min(r['date'] for r in Q)} to {max(r['date'] for r in Q)}); "
      f"production term is 1.26 pts per 10 QBR points")
s = boot(Q, lambda g: sum(r["x"] * r["resid"] for r in g) / sum(r["x"] ** 2 for r in g))
print(f"residual slope per 10 QBR: {fmt(s, 2)} -> implied total coefficient {1.26 + s[0]:.2f} ({1.26 + s[1]:.2f} to {1.26 + s[2]:.2f})")
# Brier with the QB term halved / removed, same games (in-sample on 2026: descriptive only)
for f in (0.5, 0.0):
    def dB(g, f=f):
        out = []
        for r in g:
            m2 = r["pred_margin"] - (1 - f) * 0.126 * (r["home_qbr"] - r["away_qbr"])
            out.append((Phi(m2 / 17) - r["y"]) ** 2 - (Phi(r["pred_margin"] / 17) - r["y"]) ** 2)
        return statistics.fmean(out)
    print(f"Brier change with the QBR term x{f} (descriptive, not walk-forward): {fmt(boot(Q, dB))}")

# ---- 5. First-year head coaches (2026 only) ----------------------------------
# The engine's 2026-11-11 lead was blocked on a dated coach history. CFBD's
# coach rows carry each current coach's hire date, which is enough to say who
# was in his first season in 2026 (hired 2025-11-01 or later).
import sqlite3  # noqa: E402
from matchday_engine.ncaaf_preseason import _matcher  # noqa: E402
c = sqlite3.connect("file:C:/MatchdayEngineData/matchday_engine.sqlite3?mode=ro", uri=True)
first = {}
for (p,) in c.execute("SELECT payload_json FROM football_coaches_cfbd WHERE season=2026"):
    d = json.loads(p)
    for s in d.get("seasons") or []:
        if s.get("year") == 2026:
            first[s["school"]] = (d.get("hireDate") or "") >= "2025-11-01"
m = _matcher(list(first))
print(f"\nFirst-year head coaches in 2026: {sum(first.values())} of {len(first)} FBS programmes")
F = []
for r in R:
    if r.get("home_score") is None:
        continue
    h, a = m(r["home"]), m(r["away"])
    if h is None or a is None:
        continue
    r["x"] = int(first[h]) - int(first[a])
    r["resid"] = (r["home_score"] - r["away_score"]) - r["pred_margin"]
    r["r_close"] = None if r.get("close_mkt_margin") is None else (r["home_score"] - r["away_score"]) - r["close_mkt_margin"]
    F.append(r)
sl = lambda g, k: sum(r["x"] * r[k] for r in g) / sum(r["x"] ** 2 for r in g)
for name, g in (("all weeks", F), ("weeks 1-5", [r for r in F if r["week"] <= 5]), ("weeks 6+", [r for r in F if r["week"] >= 6])):
    g = [r for r in g if r["x"] != 0 or True]
    nz = sum(1 for r in g if r["x"] != 0)
    gc = [r for r in g if r["r_close"] is not None]
    print(f"  {name}: games with a first-year side {nz} of {len(g)}; residual pts per first-year side "
          f"{fmt(boot(g, lambda q: sl(q, 'resid')), 2)}; vs closing line {fmt(boot(gc, lambda q: sl(q, 'r_close')), 2)}")
