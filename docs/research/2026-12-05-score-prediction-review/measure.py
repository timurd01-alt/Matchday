import json, random, statistics as st, sys
from pathlib import Path
from collections import defaultdict

HERE = Path(__file__).parent


def load(sport):
    rows = json.loads((HERE / f"rows_{sport}.json").read_text())
    for r in rows:
        r["act_margin"] = r["home_score"] - r["away_score"]
        r["act_total"] = r["home_score"] + r["away_score"]
    return rows


def boot(rows, fn, n=2000, seed=7):
    """95% CI of fn(rows) resampling whole game dates."""
    by = defaultdict(list)
    for r in rows:
        by[r["date"]].append(r)
    days = list(by)
    rnd = random.Random(seed)
    vals = []
    for _ in range(n):
        sample = [r for d in (rnd.choice(days) for _ in days) for r in by[d]]
        vals.append(fn(sample))
    vals.sort()
    return vals[int(.025 * n)], vals[int(.975 * n)]


def mae(rows, p, a):
    return st.mean(abs(r[p] - r[a]) for r in rows)


def rmse(rows, p, a):
    return st.mean((r[p] - r[a]) ** 2 for r in rows) ** .5


def bias(rows, p, a):
    return st.mean(r[a] - r[p] for r in rows)  # + = actual above prediction


def winner(rows, p):
    ok = [r for r in rows if r["act_margin"] != 0 and r[p] != 0]
    return sum((r[p] > 0) == (r["act_margin"] > 0) for r in ok) / len(ok)


def table(rows, label):
    m = [r for r in rows if r["mkt_margin"] is not None]
    t = [r for r in rows if r["mkt_total"] is not None]
    print(f"  {label}: n={len(rows)} (market margin {len(m)}, total {len(t)})")
    print(f"    margin  model MAE {mae(rows,'pred_margin','act_margin'):.2f} RMSE {rmse(rows,'pred_margin','act_margin'):.2f} bias {bias(rows,'pred_margin','act_margin'):+.2f} winner {winner(rows,'pred_margin'):.3f}")
    if m:
        print(f"    margin  same games: model MAE {mae(m,'pred_margin','act_margin'):.2f} market MAE {mae(m,'mkt_margin','act_margin'):.2f} | RMSE {rmse(m,'pred_margin','act_margin'):.2f} vs {rmse(m,'mkt_margin','act_margin'):.2f} | bias {bias(m,'pred_margin','act_margin'):+.2f} vs {bias(m,'mkt_margin','act_margin'):+.2f} | winner {winner(m,'pred_margin'):.3f} vs {winner(m,'mkt_margin'):.3f}")
        d = lambda s: mae(s, 'pred_margin', 'act_margin') - mae(s, 'mkt_margin', 'act_margin')
        print(f"    margin  model-market MAE gap {d(m):+.2f} CI {boot(m,d)[0]:+.2f}..{boot(m,d)[1]:+.2f}  closer-to-final share {st.mean(abs(r['pred_margin']-r['act_margin'])<abs(r['mkt_margin']-r['act_margin']) for r in m):.3f}")
    print(f"    total   model MAE {mae(rows,'pred_total','act_total'):.2f} RMSE {rmse(rows,'pred_total','act_total'):.2f} bias {bias(rows,'pred_total','act_total'):+.2f}")
    if t:
        print(f"    total   same games: model MAE {mae(t,'pred_total','act_total'):.2f} market MAE {mae(t,'mkt_total','act_total'):.2f} | bias {bias(t,'pred_total','act_total'):+.2f} vs {bias(t,'mkt_total','act_total'):+.2f}")
        d = lambda s: mae(s, 'pred_total', 'act_total') - mae(s, 'mkt_total', 'act_total')
        print(f"    total   model-market MAE gap {d(t):+.2f} CI {boot(t,d)[0]:+.2f}..{boot(t,d)[1]:+.2f}")


if __name__ == "__main__":
    for sport in ("ncaaf", "ncaam"):
        rows = load(sport)
        print("==", sport)
        table(rows, "all")
        if sport == "ncaaf":
            table([r for r in rows if r["league"] == "ncaaf"], "FBS schedule")
            table([r for r in rows if r["league"] != "ncaaf"], "FCS schedule")
        bym = defaultdict(list)
        for r in rows:
            bym[r["date"][:7]].append(r)
        for k in sorted(bym):
            table(bym[k], k)
        table([r for r in rows if r["neutral"]], "neutral")
        table([r for r in rows if not r["neutral"]], "home/away")
        m = [r for r in rows if r["mkt_margin"] is not None]
        for lo, hi in ((0, 3.5), (3.5, 7.5), (7.5, 14.5), (14.5, 99)):
            table([r for r in m if lo <= abs(r["mkt_margin"]) < hi], f"market spread {lo}-{hi}")
        ages = sorted(r["forecast_age_h"] for r in rows)
        print("  forecast age at lock (h): median", ages[len(ages)//2], "p90", ages[int(.9*len(ages))], "max", ages[-1],
              ">24h", sum(a > 24 for a in ages), ">72h", sum(a > 72 for a in ages))
        table([r for r in rows if r["forecast_age_h"] > 24], "forecast older than 24h")
        table([r for r in rows if r["forecast_age_h"] <= 24], "forecast within 24h")
