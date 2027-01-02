"""Does a hot streak carry forward beyond Matchday's rating?

Walk-forward inside each season 2022-2026: at every snapshot date d, rate all
D1 teams on games before d (engine solver, filled boxes as in rate_ss.py),
compute each team's heat (mean opponent-adjusted game score over its last N
games minus its rating), then score the games in [d, next snapshot) against the
rating's prediction. Heat is computed exactly as the browser can: final scores,
listed home/away, ratings and tempo -- no neutral flag.
"""
import json, sys, random, statistics as st
from collections import defaultdict
from datetime import date, timedelta
from pathlib import Path

sys.path.insert(0, str(Path.home() / "Desktop" / "MatchdayEngine"))
from matchday_engine.hoops import ratings as R  # noqa: E402

HERE = Path(__file__).parent
X = json.loads((HERE / "extract.json").read_text())
H = 1.75
members = defaultdict(set)
for c in X["conf"]:
    members[c["season"]].add(str(c["team_id"]))
ss_by = {f["season"]: f["selection_sunday"] for f in X["field"]}
games_by = defaultdict(list)
for g in X["games"]:
    if g["status"] == "post" and g["home_score"] is not None and str(g["home_id"]) in members[g["season"]] \
            and str(g["away_id"]) in members[g["season"]]:
        games_by[g["season"]].append(g)
box_by = defaultdict(list)
for b in X["box"]:
    if str(b["team_id"]) in members[b["season"]] and str(b["opponent_id"]) in members[b["season"]]:
        box_by[b["season"]].append(b)


def fill(box, games):
    have = {b["game_id"] for b in box}
    pace = defaultdict(list)
    for b in box:
        pace[str(b["team_id"])].append(b["possessions"])
    mean_all = st.mean(b["possessions"] for b in box) if box else 68.0
    rate_of = lambda t: st.mean(pace[t]) if len(pace[t]) >= 3 else mean_all
    out = list(box)
    for g in games:
        if g["game_id"] in have:
            continue
        h, a = str(g["home_id"]), str(g["away_id"])
        poss = (rate_of(h) + rate_of(a)) / 2
        for me, opp, pts, home in ((h, a, g["home_score"], 1), (a, h, g["away_score"], 0)):
            out.append(dict(game_id=g["game_id"], team_id=me, opponent_id=opp, season=g["season"],
                            played_on=g["played_on"], is_home=home, neutral=g["neutral"], points=pts, possessions=poss))
    return out


def snapshots(season):
    end = date.fromisoformat(ss_by[season])
    d = date(season - 1, 12, 15)
    out = []
    while d < end:
        out.append(d.isoformat()); d += timedelta(days=14)
    return out + [end.isoformat()]


rows = []  # one per scored game
for season in sorted(ss_by):
    snaps = snapshots(season)
    for d, nxt in zip(snaps, snaps[1:]):
        past = [g for g in games_by[season] if g["played_on"] < d]
        box = fill([b for b in box_by[season] if b["played_on"] < d], past)
        rated = R.rate_efficiency(box, as_of=d, half_life_days=R.half_life_for("ncaam"))
        T = {tid: t for tid, t in rated.teams.items()}
        if len(T) < 300:
            continue
        mt = st.mean(t.adj_t for t in T.values())
        net = {k: t.adj_em for k, t in T.items()}
        tempo = {k: t.adj_t for k, t in T.items()}
        log = defaultdict(list)
        for g in sorted(past, key=lambda g: g["played_on"]):
            h, a = str(g["home_id"]), str(g["away_id"])
            if h not in net or a not in net:
                continue
            poss = tempo[h] + tempo[a] - mt
            m = 100 * (g["home_score"] - g["away_score"]) / poss
            log[h].append(m + net[a] - 2 * H)
            log[a].append(-m + net[h] + 2 * H)
        heat = {n: {k: (st.mean(v[-n:]) - net[k]) if len(v) >= n else None for k, v in log.items()} for n in (3, 5, 10)}
        for g in games_by[season]:
            if not (d <= g["played_on"] < nxt):
                continue
            h, a = str(g["home_id"]), str(g["away_id"])
            if h not in net or a not in net:
                continue
            poss = tempo[h] + tempo[a] - mt
            actual = 100 * (g["home_score"] - g["away_score"]) / poss
            pred = net[h] - net[a] + 2 * H
            r = dict(season=season, snap=d, day=g["played_on"], resid=actual - pred, actual=actual, pred=pred,
                     post=g["postseason"])
            for n in (3, 5, 10):
                hh, ha = heat[n].get(h), heat[n].get(a)
                r[f"dh{n}"] = None if hh is None or ha is None else hh - ha
            rows.append(r)
    print(season, "scored games so far", len(rows), flush=True)

(HERE / "heat_rows.json").write_text(json.dumps(rows))
