"""Bowl QB availability, 2021-25: regular starter going in vs who actually played.

Read-only. Same definitions as the production QB term (matchday_engine/qb_adjust.py):
the regular starter is the season's most frequent main passer (most attempts,
>= 10) over games before the bowl; the bowl's main passer is found the same way
from that game's box score. Writes bowl_qb.json next to the replay rows.

    python bowl_qb.py            (MATCHDAY_ENGINE_DB overrides the database path)
"""
from __future__ import annotations

import collections
import json
import os
import sys
from pathlib import Path

ENGINE = Path.home() / "Desktop" / "MatchdayEngine"
sys.path.insert(0, str(ENGINE))
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "2026-12-09-cfb-weakness-followup"))

from replay import ReadOnlyDatabase  # noqa: E402
from matchday_engine import qb_adjust  # noqa: E402

DATA = Path(r"C:/MatchdayEngineData/research/2026-12-08-cfb-season-review")
DB = Path(os.environ.get("MATCHDAY_ENGINE_DB", r"C:/MatchdayEngineData/matchday_engine.sqlite3"))
SEASONS = (2021, 2022, 2023, 2024, 2025)


def bowl_rows(season: int) -> list[dict]:
    path = DATA / f"replay_{season}.json"
    if not path.exists():
        return []
    data = json.loads(path.read_text(encoding="utf-8"))
    rows = data if isinstance(data, list) else data["rows"]
    return [r for r in rows if r.get("postseason")]


def main_passers(db, game_ids: list[str]) -> dict[tuple[str, str], tuple[str, str, float]]:
    """(game id, folded team) -> (athlete id, name, attempts) of the main passer."""
    stats: dict[tuple[str, str, str], dict[str, float]] = collections.defaultdict(dict)
    names: dict[str, str] = {}
    with db.connect() as conn:
        marks = ",".join("?" * len(game_ids))
        for gid, team, athlete, name, metric, value in conn.execute(
                f"""SELECT provider_event_id, team, athlete_id, athlete_name, metric, value
                    FROM player_event_metrics WHERE provider_event_id IN ({marks})
                    AND metric IN ('player.passing.passingYards','player.passing.yardsPerPassAttempt')
                    ORDER BY observed_at""", game_ids):
            stats[(str(gid), qb_adjust._fold(team), str(athlete))][metric.rsplit(".", 1)[-1]] = value
            names[str(athlete)] = name
    out: dict[tuple[str, str], tuple[str, str, float]] = {}
    for (gid, team, athlete), m in stats.items():
        yards, ypa = m.get("passingYards"), m.get("yardsPerPassAttempt")
        if not yards or not ypa:
            continue
        att = yards / ypa
        if att >= qb_adjust.MIN_ATTEMPTS and att > out.get((gid, team), ("", "", 0.0))[2]:
            out[(gid, team)] = (athlete, names.get(athlete, ""), att)
    return out


def athlete_names(db, ids: set[str]) -> dict[str, str]:
    if not ids:
        return {}
    with db.connect() as conn:
        marks = ",".join("?" * len(ids))
        return {str(a): n for a, n in conn.execute(
            f"SELECT DISTINCT athlete_id, athlete_name FROM player_event_metrics WHERE athlete_id IN ({marks})",
            sorted(ids))}


def main() -> None:
    db = ReadOnlyDatabase(DB)
    out = []
    for season in SEASONS:
        rows = bowl_rows(season)
        if not rows:
            print(season, "no replay rows yet")
            continue
        played = main_passers(db, sorted({str(r["id"]) for r in rows}))
        for r in rows:
            prof = qb_adjust._season_profiles(db, str(r["played_on"]))
            item = {k: r[k] for k in ("season", "played_on", "id", "home", "away")}
            for side in ("home", "away"):
                team = qb_adjust._fold(r[side])
                p = prof.get(team) or {}
                bowl = played.get((str(r["id"]), team))
                item[side + "_starter"] = p.get("starter")
                item[side + "_starts"] = p.get("starts")
                item[side + "_bowl_qb"] = bowl[0] if bowl else None
                item[side + "_bowl_qb_name"] = bowl[1] if bowl else None
                item[side + "_missing"] = (None if not p.get("starter") or not bowl
                                           else int(bowl[0] != p["starter"]))
            out.append(item)
        qb_adjust._CACHE.clear()
        known = [i for i in out if i["season"] == season and i["home_missing"] is not None
                 and i["away_missing"] is not None]
        print(season, len(rows), "bowls;", len(known), "with both QBs known;",
              sum(i["home_missing"] + i["away_missing"] for i in known), "starters missing")
    names = athlete_names(db, {i[s + "_starter"] for i in out for s in ("home", "away") if i.get(s + "_starter")})
    for i in out:
        for s in ("home", "away"):
            i[s + "_starter_name"] = names.get(str(i.get(s + "_starter")), None)
    (DATA / "bowl_qb.json").write_text(json.dumps(out, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
