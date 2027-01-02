"""Replay today's football procedure over whole seasons, week by week, read-only.

For each season given, every Monday the production rating set is solved from
results before that Monday (`poll.ncaaf_rating_set`, as of the Sunday) and
projects that week's FBS-vs-FBS games: calibrated rating margin plus the
production tier and quarterback terms, exactly as the 2026-11-10 replay and the
2026-11-11 September rows do, but for every week rather than the first six.

Each row also carries what the diagnosis needs: the calibration slope and
intercept, the fit's home edge, both teams' ratings, games played this season,
preseason ratings, the QB term's parts, and the closing spread median over
stored books.

The engine database is opened read-only (`mode=ro`); the engine's own
`Database` class runs its schema script on construction, so it is replaced by
a subclass that never writes. Any code path that tried to write would raise.

    python docs/research/2026-12-09-cfb-weakness-followup/replay.py 2023 2024 2025 2026

Writes replay_<season>.json to OUT (outside the public repo; rows carry lines).
Caveats, as in the earlier replays: the tier lookup reads today's published
tiers, and the half-life/carry settings were chosen on 2023-26.
"""
from __future__ import annotations

import json
import os
import sqlite3
import statistics
import sys
import time
from contextlib import contextmanager
from datetime import date, timedelta
from pathlib import Path

ENGINE = Path.home() / "Desktop" / "MatchdayEngine"
sys.path.insert(0, str(ENGINE))

from matchday_engine import ncaaf_divisions, ncaaf_preseason, poll, returning_production  # noqa: E402
from matchday_engine.cli import settings  # noqa: E402
from matchday_engine.db import Database  # noqa: E402
from matchday_engine.hoops import ratings as R  # noqa: E402

OUT = Path(os.environ.get("OUT", r"C:/MatchdayEngineData/research/2026-12-08-cfb-season-review"))
OUT.mkdir(parents=True, exist_ok=True)


class ReadOnlyDatabase(Database):
    def __init__(self, path: Path):
        self.path = Path(path)
        self._logo_cache = {}

    @contextmanager
    def connect(self):
        connection = sqlite3.connect(f"file:{self.path.as_posix()}?mode=ro", uri=True, timeout=120)
        connection.row_factory = sqlite3.Row
        try:
            yield connection
        finally:
            connection.close()


# Preseason inputs depend only on the season; cache them (as the earlier replays do).
for module, name in ((returning_production, "production_by_team"),
                     (returning_production, "carry_by_team"),
                     (ncaaf_preseason, "features")):
    original = getattr(module, name)
    cache: dict = {}

    def cached(*args, _original=original, _cache=cache, **kwargs):
        key = (tuple(id(a) if isinstance(a, Database) else repr(a) for a in args),
               repr(sorted(kwargs.items())))
        if key not in _cache:
            _cache[key] = _original(*args, **kwargs)
        return _cache[key]
    setattr(module, name, cached)

from matchday_engine import forecasting, qb_adjust  # noqa: E402

PROJECTIONS = {"teamrankings", "numberfire", "accuscore"}


def closing_lines(db):
    out = {}
    with db.connect() as c:
        for r in c.execute("SELECT m.game_id, m.book, m.home_spread FROM hoops_market_lines m "
                           "JOIN hoops_games g ON g.game_id = m.game_id WHERE g.league='ncaaf'"):
            if r["home_spread"] is None or str(r["book"]).lower() in PROJECTIONS:
                continue
            out.setdefault(r["game_id"], []).append(-float(r["home_spread"]))
        for r in c.execute("SELECT game_id, book, home_spread FROM hoops_market_lines_cfbd"):
            if r["home_spread"] is not None:
                out.setdefault(r["game_id"], []).append(-float(r["home_spread"]))
        meta = {r["game_id"]: dict(r) for r in c.execute(
            "SELECT game_id, home_name, away_name, conference_game, postseason FROM hoops_games WHERE league='ncaaf'")}
    return {k: statistics.median(v) for k, v in out.items()}, meta


def season_rows(db, results, season, lines, meta):
    original = poll._all_results
    games = [g for g in results if g["season"] == season and g.get("home_score") is not None]
    fbs = ncaaf_divisions.fbs_teams(db, season)
    first = date.fromisoformat(min(str(g["played_on"]) for g in games)[:10])
    last = date.fromisoformat(max(str(g["played_on"]) for g in games)[:10])

    def solve(cut_day, as_of):
        seen = [g for g in results if str(g["played_on"]) < cut_day]
        poll._all_results = lambda _db, _sport, _seen=seen: _seen
        try:
            return poll.ncaaf_rating_set(db, season, as_of=as_of), seen
        finally:
            poll._all_results = original

    preseason, _ = solve(first.isoformat(), (first - timedelta(days=1)).isoformat())
    pre = {t.team_id: t.adj_em for t in preseason.teams.values()}
    monday = first - timedelta(days=first.weekday())
    out, week, started = [], 0, time.time()
    while monday <= last:
        week += 1
        cut, nxt = monday.isoformat(), (monday + timedelta(days=7)).isoformat()
        target = [g for g in games if cut <= str(g["played_on"]) < nxt]
        if target:
            as_of = (monday - timedelta(days=1)).isoformat()
            rated, seen = solve(cut, as_of)
            for g in target:
                home, away = g["home_name"], g["away_name"]
                if any(ncaaf_divisions.division_of(fbs, n) == "fcs" for n in (home, away)):
                    continue
                neutral = bool(g.get("neutral"))
                p = R.project(rated, g["home_key"], g["away_key"], neutral=neutral)
                if p is None:
                    continue
                tier = forecasting._ncaaf_tier_adjustment(db, home, away, season)
                try:
                    qb = qb_adjust.adjustment(db, home, away, as_of=as_of)
                except Exception as exc:  # noqa: BLE001
                    qb = {"adjustment": 0.0, "basis": type(exc).__name__}
                gid = str(g.get("id"))
                m = meta.get(gid) or {}
                line = lines.get(gid)
                if line is not None and m and m.get("home_name") and m["home_name"] != home \
                        and m.get("away_name") == home:
                    line = -line
                h, a = rated.get(g["home_key"]), rated.get(g["away_key"])
                out.append({
                    "season": season, "week": week, "played_on": str(g["played_on"])[:10], "id": gid,
                    "home": home, "away": away, "home_key": g["home_key"], "away_key": g["away_key"],
                    "neutral": neutral, "conference_game": bool(m.get("conference_game")),
                    "postseason": bool(m.get("postseason")),
                    "rating_margin": p.margin, "slope": rated.margin_slope, "intercept": rated.margin_intercept,
                    "home_edge": getattr(rated, "home_edge", None),
                    "tier": float(tier.get("adjustment") or 0.0), "tier_basis": tier.get("basis"),
                    "qb": float(qb.get("adjustment") or 0.0), "qb_basis": qb.get("basis"),
                    "home_qbr": qb.get("home_qbr"), "away_qbr": qb.get("away_qbr"),
                    "home_qb_change": qb.get("home_qb_change"), "away_qb_change": qb.get("away_qb_change"),
                    "home_em": getattr(h, "adj_em", None), "away_em": getattr(a, "adj_em", None),
                    "home_pre": pre.get(g["home_key"]), "away_pre": pre.get(g["away_key"]),
                    "close_margin": line,
                    "actual": float(g["home_score"]) - float(g["away_score"]),
                })
            print(f"{season} wk{week} {cut}: {len(target)} games ({time.time() - started:.0f}s)", flush=True)
        monday += timedelta(days=7)
    return out


def main():
    db = ReadOnlyDatabase(Path(os.environ.get("MATCHDAY_ENGINE_DB", r"C:/MatchdayEngineData/matchday_engine.sqlite3")))
    results = poll._all_results(db, "ncaaf")
    lines, meta = closing_lines(db)
    (OUT / "results_all.json").write_text(json.dumps(
        [{k: (str(v) if k == "played_on" else v) for k, v in r.items()
          if k in ("id", "season", "played_on", "home_key", "away_key", "home_name", "away_name",
                   "home_score", "away_score", "neutral")} for r in results]))
    for season in [int(a) for a in sys.argv[1:]]:
        rows = season_rows(db, results, season, lines, meta)
        (OUT / f"replay_{season}.json").write_text(json.dumps(rows))
        print(season, "rows", len(rows), "with line", sum(1 for r in rows if r["close_margin"] is not None), flush=True)


if __name__ == "__main__":
    main()
