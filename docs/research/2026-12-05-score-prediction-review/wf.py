"""Walk-forward tests of score corrections. Every correction for a game is fitted
only on games from strictly earlier dates. Differences are candidate minus
production on the same games; 95% CI from a bootstrap over game dates."""
import json, math, random, statistics as st, sys
from collections import defaultdict
from pathlib import Path

HERE = Path(__file__).parent
WINDOW = 400          # most recent prior games used to fit a correction
BURN = 150            # no correction scored until this many prior games exist
LEAGUE_TOTAL_PRIOR, MODEL_TOTAL_PRIOR, LEVEL_PRIOR_GAMES, TOTAL_SLOPE = 54.0, 56.0, 100, 0.67


def phi(x):
    return .5 * (1 + math.erf(x / 2 ** .5))


def ols(xs, ys):
    mx, my = st.mean(xs), st.mean(ys)
    sxx = sum((x - mx) ** 2 for x in xs)
    b = sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / sxx if sxx else 1.0
    return my - b * mx, b


def ols2(X, y):
    """Least squares for two regressors plus intercept, by normal equations."""
    import itertools
    n = len(y)
    cols = [[1.0] * n] + [list(c) for c in zip(*X)]
    k = len(cols)
    A = [[sum(cols[i][r] * cols[j][r] for r in range(n)) for j in range(k)] for i in range(k)]
    b = [sum(cols[i][r] * y[r] for r in range(n)) for i in range(k)]
    # Gaussian elimination
    for i in range(k):
        p = max(range(i, k), key=lambda r: abs(A[r][i]))
        A[i], A[p], b[i], b[p] = A[p], A[i], b[p], b[i]
        for r in range(i + 1, k):
            f = A[r][i] / A[i][i]
            for c_ in range(i, k):
                A[r][c_] -= f * A[i][c_]
            b[r] -= f * b[i]
    x = [0.0] * k
    for i in reversed(range(k)):
        x[i] = (b[i] - sum(A[i][j] * x[j] for j in range(i + 1, k))) / A[i][i]
    return x


def boot(diffs_by_date, n=4000, seed=20261205):
    days = list(diffs_by_date)
    tot = {d: (sum(v), len(v)) for d, v in diffs_by_date.items()}
    rnd = random.Random(seed)
    out = []
    for _ in range(n):
        s = c = 0
        for _ in days:
            a, b = tot[rnd.choice(days)]
            s += a; c += b
        out.append(s / c)
    out.sort()
    return out[int(.025 * n)], out[int(.975 * n)]


def report(name, rows, prod, cand, actual):
    by = defaultdict(list)
    for r in rows:
        by[r["date"]].append(abs(cand(r) - r[actual]) - abs(prod(r) - r[actual]))
    allv = [v for vs in by.values() for v in vs]
    lo, hi = boot(by)
    pm = st.mean(abs(prod(r) - r[actual]) for r in rows)
    cm = st.mean(abs(cand(r) - r[actual]) for r in rows)
    sig = "SIGNIFICANT" if hi < 0 else ("worse" if lo > 0 else "inside noise")
    print(f"    {name:44s} n={len(rows):4d} MAE {pm:6.2f} -> {cm:6.2f}  diff {st.mean(allv):+.2f} CI {lo:+.2f}..{hi:+.2f}  {sig}")
    return st.mean(allv), lo, hi


def brier_report(name, rows, prod_p, cand_p):
    by = defaultdict(list)
    for r in rows:
        o = 1.0 if r["act_margin"] > 0 else 0.0
        by[r["date"]].append((cand_p(r) - o) ** 2 - (prod_p(r) - o) ** 2)
    allv = [v for vs in by.values() for v in vs]
    lo, hi = boot(by)
    sig = "SIGNIFICANT" if hi < 0 else ("worse" if lo > 0 else "inside noise")
    print(f"    {name:44s} Brier diff {st.mean(allv):+.4f} CI {lo:+.4f}..{hi:+.4f}  {sig}")


def run(sport):
    rows = json.loads((HERE / f"rows_{sport}.json").read_text())
    rows = [r for r in rows if r["home_score"] + r["away_score"] > 0]
    for r in rows:
        r["act_margin"] = r["home_score"] - r["away_score"]
        r["act_total"] = r["home_score"] + r["away_score"]
    rows.sort(key=lambda r: r["starts_at"])
    scored = []
    for i, r in enumerate(rows):
        prior = [p for p in rows[:i] if p["date"] < r["date"]][-WINDOW:]
        if len(prior) < BURN:
            continue
        # Totals
        r["c_level"] = r["pred_total"] + st.mean(p["act_total"] - p["pred_total"] for p in prior)
        a, b = ols([p["pred_total"] for p in prior], [p["act_total"] for p in prior])
        r["c_total_ols"] = a + b * r["pred_total"]
        r["tot_b"] = b
        n, w = len(prior), LEVEL_PRIOR_GAMES
        league = (sum(p["act_total"] for p in prior) + LEAGUE_TOTAL_PRIOR * w) / (n + w)
        model = (sum(p["pred_total"] for p in prior) + MODEL_TOTAL_PRIOR * w) / (n + w)
        r["c_display_total"] = league + TOTAL_SLOPE * (r["pred_total"] - model)
        # Margins
        a, b = ols([p["pred_margin"] for p in prior], [p["act_margin"] for p in prior])
        r["c_margin_ols"] = a + b * r["pred_margin"]
        r["mar_b"] = b
        if sport == "ncaam":
            X = [(p["pred_margin"], 0.0 if p["neutral"] else 1.0) for p in prior]
            c0, c1, c2 = ols2(X, [p["act_margin"] for p in prior])
            r["c_margin_home"] = c0 + c1 * r["pred_margin"] + c2 * (0.0 if r["neutral"] else 1.0)
            r["home_coef"] = c2
            # home bump only, keep slope 1
            hres = [p["act_margin"] - p["pred_margin"] for p in prior if not p["neutral"]]
            nres = [p["act_margin"] - p["pred_margin"] for p in prior if p["neutral"]] or [0.0]
            r["c_home_shift"] = r["pred_margin"] + (st.mean(hres) if not r["neutral"] else st.mean(nres))
        res = [p["act_margin"] - p["pred_margin"] for p in prior]
        r["sigma_prod"] = (st.mean(x * x for x in res)) ** .5
        scored.append(r)
    print(f"== {sport}: {len(scored)} games scored walk-forward (of {len(rows)})")
    print(f"   last fitted total slope {scored[-1]['tot_b']:.2f}, margin slope {scored[-1]['mar_b']:.2f}"
          + (f", home coef {scored[-1]['home_coef']:+.2f}" if sport == 'ncaam' else ""))
    print("  totals")
    report("level shift (rolling mean miss)", scored, lambda r: r["pred_total"], lambda r: r["c_level"], "act_total")
    report("linear recalibration (rolling OLS)", scored, lambda r: r["pred_total"], lambda r: r["c_display_total"] if False else r["c_total_ols"], "act_total")
    if sport == "ncaaf":
        report("shipped display calibration (slope .67)", scored, lambda r: r["pred_total"], lambda r: r["c_display_total"], "act_total")
        report("OLS vs shipped display calibration", scored, lambda r: r["c_display_total"], lambda r: r["c_total_ols"], "act_total")
    pt = [r for r in scored if r["mkt_total"] is not None]
    report("market total (reference)", pt, lambda r: r["pred_total"], lambda r: r["mkt_total"], "act_total")
    report("OLS-corrected vs market (reference)", pt, lambda r: r["mkt_total"], lambda r: r["c_total_ols"], "act_total")
    print("  margins")
    report("linear recalibration (rolling OLS)", scored, lambda r: r["pred_margin"], lambda r: r["c_margin_ols"], "act_margin")
    if sport == "ncaam":
        report("OLS with home-court term", scored, lambda r: r["pred_margin"], lambda r: r["c_margin_home"], "act_margin")
        report("home/neutral mean shift only", scored, lambda r: r["pred_margin"], lambda r: r["c_home_shift"], "act_margin")
        priced = [r for r in scored if r["mkt_margin"] is not None]
        report("  priced games: OLS with home-court term", priced, lambda r: r["pred_margin"], lambda r: r["c_margin_home"], "act_margin")
        unp = [r for r in scored if r["mkt_margin"] is None]
        report("  unpriced games: OLS with home-court term", unp, lambda r: r["pred_margin"], lambda r: r["c_margin_home"], "act_margin")
    pm = [r for r in scored if r["mkt_margin"] is not None]
    report("market margin (reference)", pm, lambda r: r["pred_margin"], lambda r: r["mkt_margin"], "act_margin")
    # Probability view of the margin candidates: model-only probability vs
    # Phi(candidate / rolling sigma of that candidate's misses).
    pr = [r for r in scored if r.get("model_home_p") is not None and r["act_margin"] != 0]
    brier_report("margin OLS -> win probability", pr, lambda r: r["model_home_p"], lambda r: phi(r["c_margin_ols"] / r["sigma_prod"]))
    if sport == "ncaam":
        brier_report("margin OLS+home -> win probability", pr, lambda r: r["model_home_p"], lambda r: phi(r["c_margin_home"] / r["sigma_prod"]))
    return scored


if __name__ == "__main__":
    for s in sys.argv[1:] or ("ncaaf", "ncaam"):
        run(s)
