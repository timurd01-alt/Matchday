import json, sqlite3, statistics as st, sys
from collections import defaultdict
sys.path.insert(0, '.')
from wf import boot, ols
LEAGUE_TOTAL_PRIOR, MODEL_TOTAL_PRIOR, W, SLOPE = 54.0, 56.0, 100, 0.67

def cmp(name, rows, prod, cand, act):
    by = defaultdict(list)
    for r in rows: by[r['date']].append(abs(cand(r)-act(r))-abs(prod(r)-act(r)))
    lo, hi = boot(by); allv=[v for x in by.values() for v in x]
    print(f"  {name:52s} n={len(rows)} MAE {st.mean(abs(prod(r)-act(r)) for r in rows):.2f} -> {st.mean(abs(cand(r)-act(r)) for r in rows):.2f} diff {st.mean(allv):+.2f} CI {lo:+.2f}..{hi:+.2f} {'SIGNIFICANT' if hi<0 else 'worse' if lo>0 else 'noise'}")

# ---- Football totals: stored (engine-calibrated) vs display (calibrated twice)
f = sorted(json.load(open('rows_ncaaf.json')), key=lambda r: r['starts_at'])
act = lambda r: r['home_score'] + r['away_score']
for i, r in enumerate(f):
    prior = [p for p in f[:i] if p['date'] < r['date']][-400:]
    n = len(prior)
    league = (sum(act(p) for p in prior) + LEAGUE_TOTAL_PRIOR*W)/(n+W)
    model = (sum(p['pred_total'] for p in prior) + MODEL_TOTAL_PRIOR*W)/(n+W)
    r['display'] = league + SLOPE*(r['pred_total']-model)
cal = [r for r in f if r['pred_total_raw'] is not None]
print("football totals, games whose stored total was already engine-calibrated:", len(cal), min(r['date'] for r in cal), max(r['date'] for r in cal))
cmp("engine-calibrated total vs raw", cal, lambda r: r['pred_total_raw'], lambda r: r['pred_total'], act)
cmp("display (calibrated twice) vs engine-calibrated", cal, lambda r: r['pred_total'], lambda r: r['display'], act)
for r in cal: r['wf_level'] = None
print("  sd raw %.1f  engine %.1f  display %.1f  actual %.1f" % tuple(st.pstdev(x) for x in ([r['pred_total_raw'] for r in cal],[r['pred_total'] for r in cal],[r['display'] for r in cal],[act(r) for r in cal])))
print("  mean raw %.1f  engine %.1f  display %.1f  actual %.1f market %.1f" % tuple(st.mean(x) for x in ([r['pred_total_raw'] for r in cal],[r['pred_total'] for r in cal],[r['display'] for r in cal],[act(r) for r in cal],[r['mkt_total'] for r in cal if r['mkt_total']])))
early = [r for r in f if r['pred_total_raw'] is None and r['date'] >= '2026-09-20']
cmp("before engine calibration: display vs stored", early, lambda r: r['pred_total'], lambda r: r['display'], act)

# ---- Basketball: games against non-Division I opponents
c = sqlite3.connect('file:C:/MatchdayEngineData/matchday_engine.sqlite3?mode=ro', uri=True)
d1 = {t for (t,) in c.execute("SELECT team_id FROM hoops_team_conferences WHERE season=2027")}
ids = {g: (h, a) for g, h, a in c.execute("SELECT game_id, home_id, away_id FROM hoops_games WHERE season=2027")}
m = sorted(json.load(open('rows_ncaam.json')), key=lambda r: r['starts_at'])
for r in m:
    h, a = ids.get(r['legacyfeed'], (None, None))
    r['nd1'] = (h not in d1) or (a not in d1)
    r['d1_home'] = h in d1
    r['am'] = r['home_score'] - r['away_score']
nd = [r for r in m if r['nd1']]
print("\nbasketball games with a non-Division I side:", len(nd), "of", len(m), "| priced", sum(r['mkt_margin'] is not None for r in nd))
sign = lambda r: 1 if r['d1_home'] else -1   # orient toward the Division I side
print("  D1 side beat the projection by %.1f on average (MAE %.1f), mean projected D1 margin %.1f, actual %.1f" % (
    st.mean((r['am']-r['pred_margin'])*sign(r) for r in nd), st.mean(abs(r['am']-r['pred_margin']) for r in nd),
    st.mean(r['pred_margin']*sign(r) for r in nd), st.mean(r['am']*sign(r) for r in nd)))
print("  total: actual minus projected %.1f" % st.mean(r['home_score']+r['away_score']-r['pred_total'] for r in nd))
dd = [r for r in m if not r['nd1']]
print("  Division I vs Division I: margin bias %.2f MAE %.2f; total bias %.2f" % (st.mean(r['am']-r['pred_margin'] for r in dd), st.mean(abs(r['am']-r['pred_margin']) for r in dd), st.mean(r['home_score']+r['away_score']-r['pred_total'] for r in dd)))
# walk-forward: D1-oriented OLS on earlier non-D1 games only
sc = []
for i, r in enumerate(m):
    if not r['nd1']: continue
    prior = [p for p in m[:i] if p['nd1'] and p['date'] < r['date']]
    if len(prior) < 40: continue
    a, b = ols([p['pred_margin']*sign(p) for p in prior], [p['am']*sign(p) for p in prior])
    r['c_shift'] = r['pred_margin'] + sign(r)*st.mean((p['am']-p['pred_margin'])*sign(p) for p in prior)
    r['c_ols'] = sign(r)*(a + b*r['pred_margin']*sign(r))
    ta = st.mean(p['home_score']+p['away_score']-p['pred_total'] for p in prior)
    r['c_tot'] = r['pred_total'] + ta
    r['b'] = b
    sc.append(r)
print("  walk-forward cohort", len(sc), "first", sc[0]['date'], "last slope %.2f" % sc[-1]['b'])
cmp("non-D1 margin: shift by earlier mean miss", sc, lambda r: r['pred_margin'], lambda r: r['c_shift'], lambda r: r['am'])
cmp("non-D1 margin: OLS on earlier non-D1 games", sc, lambda r: r['pred_margin'], lambda r: r['c_ols'], lambda r: r['am'])
cmp("non-D1 total: shift by earlier mean miss", sc, lambda r: r['pred_total'], lambda r: r['c_tot'], lambda r: r['home_score']+r['away_score'])
# by week of season
byw = defaultdict(list)
for r in nd: byw[r['date'][:8] + ('1' if r['date'][8:] < '16' else '2')].append((r['am']-r['pred_margin'])*sign(r))
print("  D1-side miss by half-month:", {k: (len(v), round(st.mean(v), 1)) for k, v in sorted(byw.items())})
json.dump(m, open('rows_ncaam_nd1.json', 'w'))
