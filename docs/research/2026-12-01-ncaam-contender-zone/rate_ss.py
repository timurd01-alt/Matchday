"""Matchday's own NCAAM efficiency ratings as of each Selection Sunday, 2022-2026.

Uses the engine's own solver (matchday_engine.hoops.ratings.rate_efficiency) on the
read-only extract, D1-vs-D1 box scores played before Selection Sunday only, so
nothing from the tournament (or conference tournaments after the bracket) leaks.
No preseason prior: by mid-March teams have ~32 games and the prior has faded.
"""
import json, sys, statistics as st
from collections import defaultdict
from pathlib import Path

sys.path.insert(0, str(Path.home() / "Desktop" / "MatchdayEngine"))
from matchday_engine.hoops import ratings as R  # noqa: E402

HERE = Path(__file__).parent
X = json.loads((HERE / "extract.json").read_text())

field = defaultdict(dict)
for f in X["field"]:
    field[f["season"]][str(f["team_id"])] = f
members = defaultdict(set)
for c in X["conf"]:
    members[c["season"]].add(str(c["team_id"]))
names = {}
for g in X["games"]:
    names[str(g["home_id"])] = g["home_name"]; names[str(g["away_id"])] = g["away_name"]

import os
# Validation hook: MASK_2026=1 drops every 2026 box before Jan 1 and refills it,
# mimicking the 2022-24 gap, so the filled fit can be compared to the real one.
MASK = {2026: "2026-01-01"} if os.environ.get("MASK_2026") else {}


def fill_missing(box, games, mask_before=None):
    """Score-only games get a synthetic box: possessions estimated from both
    teams' own possessions per 40 minutes in games that do have a box."""
    if mask_before:
        box = [b for b in box if b["played_on"] >= mask_before]
    have = {b["game_id"] for b in box}
    pace = defaultdict(list)
    for b in box:
        pace[str(b["team_id"])].append(b["possessions"])
    mean_all = st.mean(b["possessions"] for b in box)
    rate_of = lambda t: st.mean(pace[t]) if len(pace[t]) >= 3 else mean_all
    out = list(box)
    for g in games:
        if g["game_id"] in have or g["home_score"] is None:
            continue
        h, a = str(g["home_id"]), str(g["away_id"])
        poss = (rate_of(h) + rate_of(a)) / 2
        for me, opp, pts, home in ((h, a, g["home_score"], 1), (a, h, g["away_score"], 0)):
            out.append(dict(game_id=g["game_id"], team_id=me, opponent_id=opp, season=g["season"],
                            played_on=g["played_on"], is_home=home, neutral=g["neutral"], points=pts,
                            possessions=poss, synthetic=True, fgm=None, fga=None, fg3m=None, fg3a=None,
                            ftm=None, fta=None, orb=None, drb=None, tov=None))
    return out


out = {}
for season in sorted(field):
    ss = next(iter(field[season].values()))["selection_sunday"]
    box = [b for b in X["box"] if b["season"] == season and b["played_on"] < ss
           and str(b["team_id"]) in members[season] and str(b["opponent_id"]) in members[season]]
    games = [g for g in X["games"] if g["season"] == season and g["played_on"] < ss and g["status"] == "post"
             and str(g["home_id"]) in members[season] and str(g["away_id"]) in members[season]]
    cover = len({b["game_id"] for b in box}) / max(1, len(games))
    box = fill_missing(box, games, mask_before=MASK.get(season))
    rated = R.rate_efficiency(box, as_of=ss, names=names, half_life_days=R.half_life_for("ncaam"))
    mean_eff, mean_t = rated.mean_efficiency, rated.mean_tempo
    teams = {}
    for tid, t in rated.teams.items():
        if tid not in members[season]:
            continue
        teams[tid] = dict(name=t.team_name or names.get(tid, tid), games=t.games, adj_o=t.adj_o, adj_d=t.adj_d,
                          adj_t=t.adj_t, adj_em=t.adj_em, sos=t.sos)
    # Single-game adjusted margin per 100: own offence vs opponent's defence and
    # own defence vs opponent's offence, each relative to the league mean.
    per = defaultdict(list)
    by_game = defaultdict(list)
    for b in box:
        by_game[b["game_id"]].append(b)
    for gid, sides in by_game.items():
        if len(sides) != 2:
            continue
        for me, opp in (sides, sides[::-1]):
            a, o = teams.get(str(me["team_id"])), teams.get(str(opp["team_id"]))
            if not a or not o:
                continue
            poss = (me["possessions"] + opp["possessions"]) / 2
            off = 100 * me["points"] / poss - (o["adj_d"] - mean_eff)
            dfn = 100 * opp["points"] / poss - (o["adj_o"] - mean_eff)
            site = 0 if me["neutral"] else (1 if me["is_home"] else -1)
            per[str(me["team_id"])].append(dict(d=me["played_on"], em=off - dfn - 2 * rated.home_edge * site, site=site, opp=str(opp["team_id"]),
                                                 b=me, o=opp, poss=poss))
    for tid, rows in per.items():
        if tid not in teams:
            continue
        rows.sort(key=lambda r: r["d"])
        ems = [r["em"] for r in rows]
        t = teams[tid]
        t["log"] = [[r["d"], round(r["em"], 2), r["opp"], r["site"]] for r in rows]
        t["sd"] = st.pstdev(ems) if len(ems) > 2 else None
        t["last10"] = st.mean(ems[-10:]) - st.mean(ems) if len(ems) >= 15 else None
        real = [r for r in rows if not r["b"].get("synthetic")]
        tot = lambda k, side="b": sum(r[side][k] or 0 for r in real)
        fga, fg3a, fta = tot("fga"), tot("fg3a"), tot("fta")
        t["three_rate"] = fg3a / fga if fga else None
        t["ft_rate"] = fta / fga if fga else None
        t["tov_rate"] = tot("tov") / max(1, sum(r["poss"] for r in real))
        t["dtov_rate"] = tot("tov", "o") / max(1, sum(r["poss"] for r in real))
        t["orb_rate"] = tot("orb") / max(1, tot("orb") + tot("drb", "o"))
        t["efg"] = (tot("fgm") + .5 * tot("fg3m")) / fga if fga else None
        t["defg"] = (tot("fgm", "o") + .5 * tot("fg3m", "o")) / max(1, tot("fga", "o"))
    for tid, t in teams.items():
        f = field[season].get(tid)
        t["seed"] = f["seed"] if f else None
        t["reached"] = f["reached"] if f else None
    out[season] = dict(selection_sunday=ss, coverage=round(cover, 3), mean_eff=mean_eff, mean_tempo=mean_t,
                       teams=teams)
    print(season, ss, "box coverage", round(cover, 3), "teams", len(teams), "field rated",
          sum(1 for t in teams.values() if t["seed"]))
(HERE / ("ratings_ss_masked.json" if MASK else "ratings_ss.json")).write_text(json.dumps(out))
