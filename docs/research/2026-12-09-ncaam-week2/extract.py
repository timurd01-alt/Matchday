"""Inputs for the week-2 scripts, read-only from the engine DB. Run from Desktop\\MatchdayEngine.

    python extract.py gen.json ratings.json

gen.json     every 2026-27 NCAAM home-side scorecard lock (forecast time, stored margin)
             plus every efficiency rating set stored for season 2027 (adj_em, adj_t).
ratings.json last season's final set and selected 2027 sets, by team id.
"""
import json
import sqlite3
import sys

c = sqlite3.connect("file:C:/MatchdayEngineData/matchday_engine.sqlite3?mode=ro", uri=True, timeout=30)
locks = [{"home": r[0], "away": r[1], "day": r[2], "gen": r[3], "locked": r[4], "mkt": r[5],
          "m": (json.loads(r[6] or "{}").get("forecast") or {}).get("predicted_margin")}
         for r in c.execute("""SELECT home_name, away_name, substr(starts_at,1,10), forecast_generated_at,
                                      locked_at, market_probability, payload_json
                               FROM scorecard_locks WHERE sport='ncaam' AND selection=home_name
                               AND starts_at BETWEEN '2026-11-02' AND '2026-12-08'""")]
stamps = [s for (s,) in c.execute("""SELECT DISTINCT as_of FROM hoops_ratings WHERE league='ncaam'
                                      AND season=2027 AND tier='efficiency' ORDER BY 1""")]
R = {s: {n: (em, t) for n, em, t in c.execute(
        """SELECT team_name, adj_em, adj_t FROM hoops_ratings WHERE league='ncaam' AND season=2027
           AND tier='efficiency' AND as_of=?""", (s,))} for s in stamps}
json.dump({"locks": locks, "R": R}, open(sys.argv[1], "w"))

last = c.execute("""SELECT max(as_of) FROM hoops_ratings WHERE league='ncaam' AND season=2026
                    AND tier='efficiency'""").fetchone()[0]
out = {}
for season, stamp in ((2026, last), (2027, "2026-11-01"), (2027, "2026-11-06"), (2027, "2026-11-10"),
                      (2027, "2026-11-14"), (2027, "2026-11-23"), (2027, "2026-12-07")):
    out[f"{season}:{stamp}"] = {r[0]: {"name": r[1], "em": r[2], "g": r[3], "edge": r[4]} for r in c.execute(
        """SELECT team_id, team_name, adj_em, games, home_edge FROM hoops_ratings WHERE league='ncaam'
           AND season=? AND as_of=? AND tier='efficiency'""", (season, stamp))}
json.dump(out, open(sys.argv[2], "w"))
print(len(locks), "locks;", len(stamps), "2027 rating sets")
