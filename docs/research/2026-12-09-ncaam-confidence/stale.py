"""Does the gap to the market grow with games the rating had not yet seen?
Rating stamps (efficiency tier, season 2027) read from hoops_ratings; a game is read by the newest stamp before its tip."""
import json, csv, re, math, random, collections, datetime as dt
STAMPS = ["2026-11-06","2026-11-09","2026-11-10","2026-11-14","2026-11-15","2026-11-16","2026-11-23","2026-11-30","2026-12-05","2026-12-07"]
S = json.load(open("live_rows.json"))
games = sorted(csv.DictReader(open("../ncaam2627.csv", encoding="utf-8")), key=lambda g: g["date_utc"])
def norm(s): return re.sub(r"[^a-z0-9 ]", "", s.lower().replace("state", "st")).strip()
names = {norm(g[k]) for g in games for k in ("home_name", "away_name")}
def to_arch(full):
    w = norm(full).split()
    for k in range(len(w), 0, -1):
        if " ".join(w[:k]) in names: return " ".join(w[:k])
played = collections.defaultdict(list)
for g in games:
    if g["status"] == "FINISHED":
        for k in ("home_name", "away_name"): played[norm(g[k])].append(g["date_utc"])
def gp(t, when): return sum(1 for x in played.get(t, []) if x < when)
rows = []
for r in S:
    if r["mkt_home"] is None: continue
    stamp = max([s for s in STAMPS if s < r["date"]], default=None)
    if stamp is None: continue
    h, a = to_arch(r["home"]), to_arch(r["away"])
    if not h or not a: continue
    unseen = (gp(h, r["starts_at"]) - gp(h, stamp + "T23:59")) + (gp(a, r["starts_at"]) - gp(a, stamp + "T23:59"))
    age = (dt.date.fromisoformat(r["date"]) - dt.date.fromisoformat(stamp)).days
    rows.append({**r, "unseen": unseen, "age": age})
def show(name, g):
    xs = [r["p_home"]-r["mkt_home"] for r in g]; ys = [r["home_won"]-r["mkt_home"] for r in g]
    mx, my = sum(xs)/len(xs), sum(ys)/len(ys); sxx = sum((a-mx)**2 for a in xs)
    b = sum((a-mx)*(c-my) for a, c in zip(xs, ys))/sxx
    se = math.sqrt(sum((c-my-b*(a-mx))**2 for a, c in zip(xs, ys))/(len(xs)-2)/sxx)
    d = collections.defaultdict(list)
    for r in g: d[r["date"]].append((r["p_home"]-r["home_won"])**2-(r["mkt_home"]-r["home_won"])**2)
    gr = list(d.values()); flat = [x for q in gr for x in q]; rng = random.Random(7); ms = []
    for _ in range(4000):
        p = [x for _ in gr for x in rng.choice(gr)]; ms.append(sum(p)/len(p))
    ms.sort()
    ad = sum(abs(x) for x in xs)/len(xs)*100
    print(f"{name:32} n={len(g):4} |model-mkt| {ad:4.1f}  info slope {b:+.2f}±{1.96*se:.2f}  Brier model-mkt {sum(flat)/len(flat):+.4f} ({ms[100]:+.4f} to {ms[3899]:+.4f})")
print(len(rows), "priced games with a stamp and both teams matched")
for lo, hi in ((0, 1), (1, 3), (3, 99)): show(f"games unseen by rating {lo}-{hi-1}", [r for r in rows if lo <= r["unseen"] < hi])
for lo, hi in ((0, 2), (2, 4), (4, 99)): show(f"rating age {lo}-{hi-1} days", [r for r in rows if lo <= r["age"] < hi])
