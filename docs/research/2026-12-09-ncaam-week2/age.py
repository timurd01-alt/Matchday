"""Forecast age at lock (days between the forecast being generated and tip) and the gap to the market."""
import json, math, random, collections, datetime as dt
d = json.load(open("gen.json")); S = json.load(open("live_rows.json"))
gen = {(x["home"], x["day"]): x["gen"] for x in d["locks"]}
stamps = sorted(d["R"])
def boot(byday, draws=4000):
    gr = list(byday.values()); flat = [x for q in gr for x in q]; rng = random.Random(11); ms = []
    for _ in range(draws):
        p = [x for _ in gr for x in rng.choice(gr)]; ms.append(sum(p)/len(p))
    ms.sort(); return sum(flat)/len(flat), ms[100], ms[3899]
def info(g):
    xs = [r["p_home"]-r["mkt_home"] for r in g]; ys = [r["home_won"]-r["mkt_home"] for r in g]
    mx, my = sum(xs)/len(xs), sum(ys)/len(ys); sxx = sum((a-mx)**2 for a in xs)
    b = sum((a-mx)*(c-my) for a, c in zip(xs, ys))/sxx
    se = math.sqrt(sum((c-my-b*(a-mx))**2 for a, c in zip(xs, ys))/(len(xs)-2)/sxx); return b, se
rows = []
for r in S:
    g = gen.get((r["home"], r["date"]))
    if g is None or r["mkt_home"] is None: continue
    age = (dt.datetime.fromisoformat(r["starts_at"].replace("Z", "+00:00")) - dt.datetime.fromisoformat(g)).total_seconds()/86400
    stamp = max([s for s in stamps if s <= g[:10]], default=None)
    rows.append({**r, "age": age, "stamp": stamp})
def show(name, g):
    if len(g) < 30: print(f"{name:34} n={len(g)}"); return
    by = collections.defaultdict(list)
    for r in g: by[r["date"]].append((r["p_home"]-r["home_won"])**2-(r["mkt_home"]-r["home_won"])**2)
    m, lo, hi = boot(by); b, se = info(g)
    print(f"{name:34} n={len(g):4} Brier model-mkt {m:+.4f} ({lo:+.4f} to {hi:+.4f})  info slope {b:+.2f}±{1.96*se:.2f}")
print(len(rows), "priced cards joined to their lock's forecast time")
for lo, hi in ((0, 1), (1, 3), (3, 99)): show(f"forecast age {lo}-{hi} days", [r for r in rows if lo <= r["age"] < hi])
wk2 = [r for r in rows if "2026-11-09" <= r["date"] < "2026-11-16"]
print("\nWeek 2 detail:")
print("  forecast days:", sorted(collections.Counter(r["stamp"] for r in wk2).items()))
for lo, hi in ((0, 1), (1, 3), (3, 99)): show(f"  wk2 forecast age {lo}-{hi} days", [r for r in wk2 if lo <= r["age"] < hi])
show("  wk2 model leans home", [r for r in wk2 if r["p_home"] > r["mkt_home"]])
show("  wk2 model leans away", [r for r in wk2 if r["p_home"] < r["mkt_home"]])
for day in sorted({r["date"] for r in wk2}): show(f"  wk2 {day}", [r for r in wk2 if r["date"] == day])
