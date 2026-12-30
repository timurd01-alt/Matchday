"""Does tempo improve football winner forecasts? Read-only; no API calls.

usage: python tempo_test.py <engine db> <platform26_picks.json>
Fixed before running: two terms, one split each, no tuning.
  diff    home tempo minus away tempo (does a fast team beat its forecast?)
  stretch combined tempo x forecast strength (more snaps should help favourites)
"""
import json, math, random, sqlite3, sys
from collections import defaultdict

db = sqlite3.connect(f"file:{sys.argv[1]}?mode=ro", uri=True, timeout=30)
rows = db.execute("""SELECT e.provider_event_id, e.starts_at, e.home_name, e.away_name, e.home_score, e.away_score,
                            h.plays, a.plays
                     FROM football_game_epa h JOIN football_game_epa a ON a.game_id=h.game_id AND a.team_name<>h.team_name
                     JOIN events e ON e.provider='espn' AND e.provider_event_id=h.game_id AND e.sport='ncaaf'
                     WHERE h.team_name=e.home_name AND a.team_name=e.away_name AND e.home_score IS NOT NULL
                       AND h.plays>=25 AND a.plays>=25 ORDER BY e.starts_at""").fetchall()
season = lambda d: int(d[:4]) - (d[5:7] < "07")
games = defaultdict(list)
for r in rows: games[season(r[1])].append(r)
print("games by season", {k: len(v) for k, v in games.items()})
mean = lambda v: sum(v) / len(v)
random.seed(1221)

def boot(pairs, n=4000):
    """95% interval of the mean difference, resampling whole weeks."""
    by = defaultdict(list)
    for week, d in pairs: by[week].append(d)
    g = [(sum(v), len(v)) for v in by.values()]
    out = []
    for _ in range(n):
        s = random.choices(g, k=len(g)); out.append(sum(a for a, _ in s) / sum(b for _, b in s))
    out.sort(); return out[int(.025 * n)], out[int(.975 * n)]

# --- 1. This season's locked picks -------------------------------------------
doc = json.load(open(sys.argv[2], encoding="utf8"))
tempo = defaultdict(list)
for r in games[2026]:
    tempo[r[2]].append((r[1][:10], r[6])); tempo[r[3]].append((r[1][:10], r[7]))
names = list(tempo)
def before(team, day):
    v = [p for d, p in tempo.get(team, []) if d < day]
    return mean(v) if len(v) >= 3 else None
data = []
for p in doc["scorecard"]["sports"]["ncaaf"]["recent"]:
    if p.get("result") not in ("win", "loss") or " at " not in p.get("event_name", ""): continue
    away, home = p["event_name"].split(" at ")
    day = p["starts_at"][:10]; h, a = before(home, day), before(away, day)
    if h is None or a is None: continue
    sel_home = p["selection"] == home
    q = min(.99, max(.01, p["probability_pct"] / 100))
    data.append(dict(day=day, y=p["result"] == "win", z=math.log(q / (1 - q)), diff=(h - a if sel_home else a - h) / 10, comb=(h + a) / 20))
print("graded picks usable", len(data))
sig = lambda z: 1 / (1 + math.exp(-z))
import datetime
wk = lambda d: datetime.date.fromisoformat(d).isocalendar()[:2]
cut = "2026-10-20"; tr = [d for d in data if d["day"] < cut]; te = [d for d in data if d["day"] >= cut]
mc = mean([d["comb"] for d in tr])
for name, f in (("diff", lambda d: d["diff"]), ("stretch", lambda d: d["z"] * (d["comb"] - mc))):
    b = 0.0
    for _ in range(100):  # one-parameter Newton logistic fit on the forecast's own log-odds
        g = sum((d["y"] - sig(d["z"] + b * f(d))) * f(d) for d in tr)
        h = sum(sig(d["z"] + b * f(d)) * (1 - sig(d["z"] + b * f(d))) * f(d) ** 2 for d in tr)
        b += g / h
    ch = [(wk(d["day"]), (sig(d["z"] + b * f(d)) - d["y"]) ** 2 - (sig(d["z"]) - d["y"]) ** 2) for d in te]
    print(f"picks {name}: slope {b:+.3f}, train {len(tr)}, test {len(te)}, Brier change {mean([c for _, c in ch]):+.5f}, 95%% [%+.5f, %+.5f]" % boot(ch))

# --- 2. Past seasons: rate on the first half, score the second ---------------
sets = {}
for y, g in games.items():
    if len(g) < 400: continue
    mid = len(g) // 2; first, second = g[:mid], g[mid:]
    r, hfa = defaultdict(float), 2.5
    opp = defaultdict(list)
    for x in first:
        m = x[4] - x[5]; opp[x[2]].append((x[3], m, 1)); opp[x[3]].append((x[2], -m, -1))
    for _ in range(200):
        r = defaultdict(float, {t: sum(m - s * hfa + r[o] for o, m, s in v) / (len(v) + 2) for t, v in opp.items()})
        hfa = mean([x[4] - x[5] - r[x[2]] + r[x[3]] for x in first])
    t = defaultdict(list)
    for x in first: t[x[2]].append(x[6]); t[x[3]].append(x[7])
    t = {k: mean(v) for k, v in t.items() if len(v) >= 3}; lg = mean(list(t.values()))
    out = []
    for x in second:
        if x[2] in t and x[3] in t:
            pred = r[x[2]] - r[x[3]] + hfa
            out.append((pred, x[4] - x[5], (t[x[2]] - t[x[3]]) / 10, pred * (t[x[2]] + t[x[3]] - 2 * lg) / 20, (y, wk(x[1][:10]))))
    sets[y] = out
print("second-half games", {k: len(v) for k, v in sets.items()})
ys = sorted(sets)
for name, i in (("diff", 2), ("stretch", 3)):
    ch, slopes = [], []
    for y in ys[2:]:  # walk forward: fit on earlier seasons only
        A = [v for k in ys if k < y for v in sets[k]]
        # the base refits the rating's own scale, so tempo is not credited for it
        def fit(cols):
            n = len(cols); M = [[sum(v[a] * v[b] for v in A) for b in cols] + [sum(v[a] * v[1] for v in A)] for a in cols]
            for c in range(n):
                p = M[c][c]; M[c] = [q / p for q in M[c]]
                for k in range(n):
                    if k != c: M[k] = [u - M[k][c] * w for u, w in zip(M[k], M[c])]
            return [m[-1] for m in M]
        b0, = fit([0]); c0, c1 = fit([0, i]); slopes.append(round(c1, 2))
        ch += [(v[4], (v[1] - c0 * v[0] - c1 * v[i]) ** 2 - (v[1] - b0 * v[0]) ** 2) for v in sets[y]]
    base = mean([v[1] ** 2 for y in ys[2:] for v in sets[y]])
    print(f"seasons {name}: slopes {slopes} for {ys[2:]}, test {len(ch)}, squared-error change {mean([c for _, c in ch]):+.3f} pts^2, 95%% [%+.3f, %+.3f]" % boot(ch))
