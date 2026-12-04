"""Quick probes: which unexplored statistics carry real, stable signal?
NCAAM 2025-26, full season from the game archive. Descriptive only."""
import csv, math, statistics as st, collections, datetime as dt, random, sys
class np:
    @staticmethod
    def mean(v): return sum(v)/len(v)
    @staticmethod
    def std(v): return st.pstdev(v)
    @staticmethod
    def corrcoef(a,b): return [[1,st.correlation(a,b)]]
ROOT = sys.argv[1]
rows = list(csv.DictReader(open(ROOT + "/archive/games/ncaam/2025-26.csv", encoding="utf-8")))
g = []
for r in rows:
    try: hs, as_ = int(r["home_score"]), int(r["away_score"])
    except: continue
    g.append(dict(d=dt.datetime.fromisoformat(r["date_utc"].replace("Z", "+00:00")), h=r["home_name"], a=r["away_name"],
                  hs=hs, as_=as_, v=r["venue"], stage=r["stage"]))
g.sort(key=lambda x: x["d"])
cnt = collections.Counter([x["h"] for x in g] + [x["a"] for x in g])
d1 = {t for t, c in cnt.items() if c >= 20}  # D-I teams play 28+
g = [x for x in g if x["h"] in d1 and x["a"] in d1]
print("games among D-I:", len(g), "teams:", len(d1))
# neutral: venue differs from the home team's most common home venue
homev = collections.defaultdict(collections.Counter)
for x in g: homev[x["h"]][x["v"]] += 1
modal = {t: c.most_common(1)[0][0] for t, c in homev.items()}
for x in g: x["neutral"] = x["v"] != modal.get(x["h"]) or x["stage"] not in ("Regular", "")
print("neutral share:", round(sum(x["neutral"] for x in g) / len(g), 3))
teams = sorted(d1); ix = {t: i for i, t in enumerate(teams)}

def srs(games):
    R = {t: 0.0 for t in teams}; h = 3.0
    for _ in range(300):
        acc = collections.defaultdict(list)
        for x in games:
            m = x["hs"] - x["as_"] - (0 if x["neutral"] else h)
            acc[x["h"]].append(m + R[x["a"]]); acc[x["a"]].append(-m + R[x["h"]])
        R = {t: (sum(v) / len(v) if (v := acc.get(t)) else 0.0) for t in teams}
        mu = sum(R.values()) / len(R); R = {t: r - mu for t, r in R.items()}
        nn = [x for x in games if not x["neutral"]]
        h = sum(x["hs"] - x["as_"] - (R[x["h"]] - R[x["a"]]) for x in nn) / len(nn)
    return [R[t] for t in teams], h
R, hca = srs(g); print("home court pts:", round(hca, 2))
for x in g:
    x["exp"] = R[ix[x["h"]]] - R[ix[x["a"]]] + (0 if x["neutral"] else hca)
    x["res"] = (x["hs"] - x["as_"]) - x["exp"]
sd = st.pstdev([x["res"] for x in g]); print("residual sd:", round(sd, 2))
P = lambda m: 0.5 * (1 + math.erf(m / (sd * math.sqrt(2))))

def corr(a, b): return st.correlation(a, b)
half = g[0]["d"] + (g[-1]["d"] - g[0]["d"]) / 2
mid = sorted(x["d"] for x in g)[len(g) // 2]
A_, B_ = [x for x in g if x["d"] < mid], [x for x in g if x["d"] >= mid]
def per_team(games, f):
    out = collections.defaultdict(list)
    for x in games:
        for side in ("h", "a"):
            v = f(x, side)
            if v is not None: out[x[side]].append(v)
    return out
sign = lambda side: 1 if side == "h" else -1

# 1. LUCK: wins minus expected wins (full-season ratings). Persist half to half?
def luck(games):
    return {t: sum(v) for t, v in per_team(games, lambda x, s: ((x["hs"] > x["as_"]) == (s == "h")) - P(sign(s) * x["exp"])).items()}
la, lb = luck(A_), luck(B_); common = [t for t in teams if t in la and t in lb]
print("1 luck half-to-half r:", round(corr([la[t] for t in common], [lb[t] for t in common]), 3))
# close games (<=5) record persistence
def close(games):
    o = per_team([x for x in games if abs(x["hs"] - x["as_"]) <= 5], lambda x, s: 1 if (x["hs"] > x["as_"]) == (s == "h") else 0)
    return {t: (sum(v) - len(v) / 2) for t, v in o.items()}
ca, cb = close(A_), close(B_); c2 = [t for t in teams if t in ca and t in cb]
print("1b close-game wins over .500 half-to-half r:", round(corr([ca[t] for t in c2], [cb[t] for t in c2]), 3), "n", len(c2))
# does first-half margin rating beat first-half win% at predicting 2nd-half win%?
RA, _ = srs(A_)
wa = per_team(A_, lambda x, s: 1 if (x["hs"] > x["as_"]) == (s == "h") else 0)
wb = per_team(B_, lambda x, s: 1 if (x["hs"] > x["as_"]) == (s == "h") else 0)
c3 = [t for t in teams if t in wa and t in wb]
print("1c 2nd-half win% vs 1st-half win% r:", round(corr([np.mean(wa[t]) for t in c3], [np.mean(wb[t]) for t in c3]), 3),
      " vs 1st-half rating r:", round(corr([RA[ix[t]] for t in c3], [np.mean(wb[t]) for t in c3]), 3))

# 2. CONSISTENCY: residual SD per team, reliable half to half?
ra = per_team(A_, lambda x, s: sign(s) * x["res"]); rb = per_team(B_, lambda x, s: sign(s) * x["res"])
c4 = [t for t in teams if len(ra.get(t, [])) >= 8 and len(rb.get(t, [])) >= 8]
print("2 consistency (resid sd) half-to-half r:", round(corr([st.pstdev(ra[t]) for t in c4], [st.pstdev(rb[t]) for t in c4]), 3), "n", len(c4))
# odd/even split instead of halves (removes trend)
ro = collections.defaultdict(list); re_ = collections.defaultdict(list)
for t, v in per_team(g, lambda x, s: sign(s) * x["res"]).items():
    ro[t] = v[0::2]; re_[t] = v[1::2]
c5 = [t for t in teams if len(ro[t]) >= 10]
print("2b consistency odd/even r:", round(corr([st.pstdev(ro[t]) for t in c5], [st.pstdev(re_[t]) for t in c5]), 3))

# 3. TEAM-SPECIFIC HOME COURT: home resid minus road resid, odd/even reliability
def hc(games):
    h = per_team([x for x in games if not x["neutral"]], lambda x, s: x["res"] if s == "h" else None)
    a = per_team([x for x in games if not x["neutral"]], lambda x, s: -x["res"] if s == "a" else None)
    return {t: np.mean(h[t]) - np.mean(a[t]) for t in teams if len(h.get(t, [])) >= 4 and len(a.get(t, [])) >= 4}
odd = [x for i, x in enumerate(g) if i % 2 == 0]; even = [x for i, x in enumerate(g) if i % 2 == 1]
ho, he = hc(odd), hc(even); c6 = [t for t in ho if t in he]
print("3 team home edge odd/even r:", round(corr([ho[t] for t in c6], [he[t] for t in c6]), 3), "n", len(c6))

# 4. REST: residual by rest-day difference
last = {}; rest = []
for x in g:
    rh = (x["d"] - last[x["h"]]).days if x["h"] in last else None
    ra_ = (x["d"] - last[x["a"]]).days if x["a"] in last else None
    last[x["h"]] = last[x["a"]] = x["d"]
    if rh is not None and ra_ is not None: rest.append((min(rh, 7), min(ra_, 7), x["res"]))
by = collections.defaultdict(list)
for rh, ra_, r in rest:
    key = "home on 0-1 days, away 2+" if rh <= 1 < ra_ else "away on 0-1 days, home 2+" if ra_ <= 1 < rh else "both 0-1" if rh <= 1 and ra_ <= 1 else "both 2+"
    by[key].append(r)
for k, v in by.items():
    print(f"4 rest {k}: n={len(v)} mean resid {np.mean(v):+.2f} se {np.std(v)/math.sqrt(len(v)):.2f}")
