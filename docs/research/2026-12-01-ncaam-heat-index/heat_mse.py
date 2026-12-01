"""Intercept, leave-one-season-out squared error and decile figures for heat (last 5)."""
import json, random, statistics as st
from collections import defaultdict

rows = [r for r in json.load(open("heat_rows.json")) if r["dh5"] is not None]
random.seed(9)
print("mean resid", round(st.mean(r["resid"] for r in rows), 2))
seasons = sorted({r["season"] for r in rows})


def fit(rs):
    mx = st.mean(r["dh5"] for r in rs); my = st.mean(r["resid"] for r in rs)
    b = sum((r["dh5"] - mx) * (r["resid"] - my) for r in rs) / sum((r["dh5"] - mx) ** 2 for r in rs)
    return my - b * mx, b


a, b = fit(rows); print("intercept", round(a, 2), "slope", round(b, 3))
byday = defaultdict(float); n = 0; base = new = 0
for s in seasons:
    a, b = fit([r for r in rows if r["season"] != s]); a0 = st.mean(r["resid"] for r in rows if r["season"] != s)
    for r in rows:
        if r["season"] != s:
            continue
        e0 = (r["resid"] - a0) ** 2; e1 = (r["resid"] - a - b * r["dh5"]) ** 2
        base += e0; new += e1; byday[r["day"]] += e1 - e0; n += 1
d = list(byday.values()); boot = sorted(sum(random.choices(d, k=len(d))) / n for _ in range(2000))
print(f"LOSO MSE base {base/n:.2f} heat {new/n:.2f} diff {(new-base)/n:+.3f} CI {boot[50]:+.3f}..{boot[1949]:+.3f}")
q = sorted(r["dh5"] for r in rows); lo, hi = q[len(q) // 10], q[9 * len(q) // 10]; m = st.mean(r["resid"] for r in rows)
for nm, sel in (("top", [r for r in rows if r["dh5"] >= hi]), ("bottom", [r for r in rows if r["dh5"] <= lo])):
    print(nm, round(st.mean(r["dh5"] for r in sel), 1), "->", round(st.mean(r["resid"] for r in sel) - m, 2))
