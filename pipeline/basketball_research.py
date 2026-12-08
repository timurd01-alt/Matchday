"""Build current-season basketball pace and efficiency from completed ESPN box scores."""
import datetime as dt
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.request import urlopen

BASE = "https://site.api.espn.com/apis/site/v2/sports/basketball/mens-college-basketball/"
CACHE = Path("basketball_box_totals.json")


def get(path):
    with urlopen(BASE + path, timeout=25) as response:
        return json.load(response)


def totals(event):
    game = event["competitions"][0]
    minutes = 40 + 5 * max(0, game["status"].get("period", 2) - 2)
    scores = {c["team"]["id"]: int(c["score"]) for c in game["competitors"]}
    try:
        sides = []
        for side in get("summary?event=" + event["id"])["boxscore"]["teams"]:
            stats = {s["name"]: s["displayValue"] for s in side["statistics"]}
            attempts = lambda key: int(stats[key].split("-")[1])
            possessions = (attempts("fieldGoalsMade-fieldGoalsAttempted") - int(stats["offensiveRebounds"])
                           + int(stats["totalTurnovers"]) + .475 * attempts("freeThrowsMade-freeThrowsAttempted"))
            if possessions <= 0:
                return None
            shooting = [int(v) for v in stats["fieldGoalsMade-fieldGoalsAttempted"].split("-")]
            threes = int(stats["threePointFieldGoalsMade-threePointFieldGoalsAttempted"].split("-")[0])
            factors = dict(fgm=shooting[0], fga=shooting[1], threes=threes,
                           orb=int(stats["offensiveRebounds"]), drb=int(stats["defensiveRebounds"]),
                           turnovers=int(stats["totalTurnovers"]))
            sides.append([side["team"]["displayName"], scores[side["team"]["id"]], possessions, factors])
        if len(sides) == 2:
            return event["id"], [minutes, sides]
    except (OSError, KeyError, ValueError, IndexError):
        return None


def refresh():
    today = dt.datetime.now(dt.timezone.utc).date()
    start = dt.date(today.year if today.month >= 8 else today.year - 1, 11, 1)
    cache = json.loads(CACHE.read_text()) if CACHE.exists() else {}
    if cache.get("season_start") != start.isoformat() or cache.get("source") == "cbbd":
        # A file written by the CBBD path keys its games by CBBD id; keeping
        # them would count every game twice once ESPN's ids were added.
        cache = {"season_start": start.isoformat(), "games": {}}
    # Revisit recent finals to collect late box scores. Existing finals need no summary call.
    day = max(start, dt.date.fromisoformat(cache.get("through", start.isoformat())) - dt.timedelta(days=3))
    if "box_averages" not in cache or any(len(side) < 4 for _, sides in cache["games"].values() for side in sides):
        day = start
        cache.setdefault("box_averages", {})
    while day <= today:
        events = get("scoreboard?groups=50&limit=500&dates=" + day.strftime("%Y%m%d"))["events"]
        for event in events:
            if not event["status"]["type"]["completed"]:
                continue
            sides = []
            for side in event["competitions"][0]["competitors"]:
                stats = {s["name"]: s["displayValue"] for s in side.get("statistics", [])}
                team = side["team"]
                sides.append({"name": team["displayName"], "school": team.get("location"),
                              "short": team.get("shortDisplayName"), "points": int(side["score"]),
                              "rebounds": stats.get("rebounds"), "assists": stats.get("assists")})
            cache["box_averages"][event["id"]] = sides
        pending = [e for e in events if e["status"]["type"]["completed"] and (e["id"] not in cache["games"] or any(len(s) < 4 for s in cache["games"][e["id"]][1]))]
        with ThreadPoolExecutor(max_workers=5) as workers:
            cache["games"].update(row for row in workers.map(totals, pending) if row)
        cache["through"] = day.isoformat()
        CACHE.write_text(json.dumps(cache, separators=(",", ":")))
        day += dt.timedelta(days=1)


# One read a day, on the first refresh after 10:00 UTC (5 AM ET): the last
# tip-offs (10:30 PM ET, West Coast) are over by about 12:30 AM ET and CBBD's
# box stats have settled by then. Each read re-reads three days, so a late
# correction is still caught. About one call a day from the shared pool.
DAILY_READ_UTC_HOUR = 10
# Bumped when the file gains something only a whole-season read can supply
# (ncaa-1: NCAA.com boxes for games CBBD never filled). The first run after a
# bump re-reads the season once, about four calls.
FILE_VERSION = "ncaa-1"


def _box_day(when: dt.datetime) -> str:
    return (when - dt.timedelta(hours=DAILY_READ_UTC_HOUR)).date().isoformat()


def _norm(name) -> str:
    import re
    return re.sub(r"[^a-z0-9]", "", str(name or "").lower())


def _fill_from_ncaa(cache: dict, gaps: list[dict], fetch=None) -> int:
    """Box scores for games CBBD lists as final but never filled, from
    NCAA.com's (via ncaa-api, no quota).

    CBBD carries every game's score but, for a few, no box: Penn State 68,
    Mississippi State 63 (Nassau, 2026-11-27) still had none six days later,
    and the Research charts counted one game fewer for both teams. NCAA.com's
    box for that game is ESPN's to the shot. CBBD's schedule decides which
    games exist (NCAA.com also lists exhibitions); NCAA.com only supplies the
    box. The entry is stored under CBBD's own key, so if CBBD fills the game
    later its copy simply overwrites this one.
    """
    import re
    import next_sources
    fetch = fetch or next_sources._ncaa_get
    boards: dict[str, list] = {}
    added = 0
    for gap in gaps:
        points = {gap["home_points"], gap["away_points"]}
        found = None
        for day in gap["days"]:
            if day not in boards:
                try:
                    boards[day] = (fetch(f"/scoreboard/basketball-men/d1/{day.replace('-', '/')}") or {}).get("games") or []
                except Exception:  # noqa: BLE001 -- a gap filler never fails the refresh
                    boards[day] = []
            for item in boards[day]:
                game = item.get("game") or {}
                try:
                    pair = {int(game["home"]["score"]), int(game["away"]["score"])}
                except (KeyError, TypeError, ValueError):
                    continue
                if str(game.get("gameState") or "").lower() == "final" and pair == points:
                    names = {_norm(next_sources.expand((game[s].get("names") or {}).get("short"))) for s in ("home", "away")}
                    if names & {_norm(gap["home_school"]), _norm(gap["away_school"])}:
                        found = game
                        break
            if found:
                break
        if not found:
            continue
        try:
            box = fetch(f"/game/{found.get('gameID')}/boxscore")
        except Exception:  # noqa: BLE001
            continue
        by_points = {}
        for team in box.get("teamBoxscore") or []:
            try:
                by_points[int((team.get("teamStats") or {}).get("points"))] = team.get("teamStats") or {}
            except (TypeError, ValueError):
                pass
        ot = re.search(r"(\d*)OT", str(found.get("finalMessage") or "").upper())
        minutes = 40 + 5 * (int(ot.group(1) or 1) if ot else 0)
        out, averages = [], []
        for side in ("home", "away"):
            own = by_points.get(gap[f"{side}_points"])
            try:
                fga, fta = int(own["fieldGoalsAttempted"]), int(own["freeThrowsAttempted"])
                orb, tov, total = int(own["offensiveRebounds"]), int(own["turnovers"]), int(own["totalRebounds"])
            except (KeyError, TypeError, ValueError):
                out = []
                break
            out.append([gap[f"{side}_name"], gap[f"{side}_points"], fga - orb + tov + .475 * fta,
                        dict(fgm=int(own.get("fieldGoalsMade") or 0), fga=fga,
                             threes=int(own.get("threePointsMade") or 0), orb=orb, drb=total - orb, turnovers=tov)])
            averages.append({"name": gap[f"{side}_name"], "school": gap[f"{side}_school"],
                             "short": gap[f"{side}_short"], "points": gap[f"{side}_points"],
                             "rebounds": str(total), "assists": own.get("assists")})
        if len(out) == 2:
            cache["games"][gap["key"]] = [minutes, out]
            cache["box_averages"][gap["key"]] = averages
            added += 1
    return added


def refresh_cbbd(get=None, today=None, ncaa_fetch=None):
    """The same file from CollegeBasketballData's team box scores.

    `/games/teams` gives both teams' box for up to 3,000 games a call, where
    ESPN needed one summary per game. Rows keep the ESPN script's exact shape
    -- [minutes, [[name, points, possessions, factors], ...]] and the
    box_averages list -- so every chart reads them unchanged. A finished
    season is read once; after that only the last three days are re-read.
    """
    import next_sources
    if ncaa_fetch is None:
        # Live runs fill box gaps from NCAA.com; an injected CBBD getter (tests)
        # never reaches the network through the back door.
        ncaa_fetch = next_sources._ncaa_get if get is None else (lambda path: {})
    get = get or next_sources._provider_get
    today = today or dt.datetime.now(dt.timezone.utc).date()
    start = dt.date(today.year if today.month >= 8 else today.year - 1, 11, 1)
    season = start.year + 1
    cache = json.loads(CACHE.read_text()) if CACHE.exists() else {}
    if cache.get("season_start") != start.isoformat() or cache.get("source") != "cbbd":
        cache = {"season_start": start.isoformat(), "source": "cbbd", "games": {}, "box_averages": {}}
    now = dt.datetime.now(dt.timezone.utc)
    read_at = cache.get("read_at")
    whole_season = cache.get("version") != FILE_VERSION
    if read_at and not whole_season and _box_day(dt.datetime.fromisoformat(read_at)) == _box_day(now) and cache.get("games"):
        # The shared CBBD/CFBD pool allows ~25 calls a day for everything; a
        # re-read every refresh would spend half of it here.
        return cache
    # The team list lives in its own CI-cached file: the box file is embedded
    # in the site's JavaScript, and the list changes once a season.
    teams_file = CACHE.with_name("cbbd_teams_cache.json")
    try:
        stored = json.loads(teams_file.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        stored = {}
    teams = {int(k): v for k, v in (stored.get("teams") or {}).items()} if stored.get("season") == season else {}
    if not teams:
        teams = {t["id"]: {"displayName": t.get("displayName"), "school": t.get("school"),
                           "shortDisplayName": t.get("shortDisplayName")}
                 for t in get("cbbd", "/teams", {"season": season})}
        teams_file.write_text(json.dumps({"season": season, "teams": {str(k): v for k, v in teams.items()}}),
                              encoding="utf-8")
    first = start if whole_season else         max(start, dt.date.fromisoformat(cache.get("through", start.isoformat())) - dt.timedelta(days=3))
    lo = first
    finals = []
    while lo <= today:
        hi = min(today, lo + dt.timedelta(days=20))
        window = {"season": season, "startDateRange": f"{lo}T00:00:00Z",
                  "endDateRange": f"{hi + dt.timedelta(days=1)}T06:00:00Z"}
        rows = get("cbbd", "/games/teams", window)
        try:
            finals += [g for g in get("cbbd", "/games", window) if str(g.get("status") or "").lower() == "final"]
        except Exception:  # noqa: BLE001 -- without the schedule there is just no gap filling
            pass
        by_game = {}
        for row in rows:
            by_game.setdefault(row["gameId"], []).append(row)
        settled_before = dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=3)
        for game_id, sides in by_game.items():
            if len(sides) != 2:
                continue
            # ESPN's script took completed games only. CBBD shows a game in
            # progress with partial stats, so a game is taken three hours
            # after tip; the three-day re-read picks up anything later.
            tip = dt.datetime.fromisoformat(str(sides[0].get("startDate")).replace("Z", "+00:00").replace(".000", ""))
            if tip > settled_before:
                continue
            out, averages = [], []
            for side in sides:
                own, team = side.get("teamStats") or {}, teams.get(side.get("teamId")) or {}
                name = team.get("displayName") or side.get("team")
                fga = (own.get("fieldGoals") or {}).get("attempted")
                fta = (own.get("freeThrows") or {}).get("attempted")
                orb = (own.get("rebounds") or {}).get("offensive")
                tov = (own.get("turnovers") or {}).get("total")
                points = (own.get("points") or {}).get("total")
                if None in (fga, fta, orb, tov, points):
                    out = []
                    break
                possessions = fga - orb + tov + .475 * fta
                if possessions <= 0:
                    out = []
                    break
                out.append([name, int(points), possessions, dict(
                    fgm=(own.get("fieldGoals") or {}).get("made"), fga=fga,
                    threes=(own.get("threePointFieldGoals") or {}).get("made"), orb=orb,
                    drb=(own.get("rebounds") or {}).get("defensive"), turnovers=tov)])
                averages.append({"name": name, "school": team.get("school") or side.get("team"),
                                 "short": team.get("shortDisplayName") or team.get("school"),
                                 "points": int(points),
                                 "rebounds": None if (own.get("rebounds") or {}).get("total") is None
                                 else str((own.get("rebounds") or {}).get("total")),
                                 "assists": None if own.get("assists") is None else str(own.get("assists"))})
            key = f"cbbd-{game_id}"
            if len(out) == 2:
                cache["games"][key] = [int(sides[0].get("gameMinutes") or 40), out]
            if len(averages) == 2:
                cache["box_averages"][key] = averages
        cache["through"] = hi.isoformat()
        lo = hi + dt.timedelta(days=1)
    gaps = []
    # Windows overlap by six hours (late tips), so a game can come back twice.
    for game in {g.get("id"): g for g in finals}.values():
        key = f"cbbd-{game.get('id')}"
        try:
            tip = dt.datetime.fromisoformat(str(game.get("startDate")).replace("Z", "+00:00").replace(".000", ""))
            home_points, away_points = int(game["homePoints"]), int(game["awayPoints"])
        except (KeyError, TypeError, ValueError):
            continue
        if key in cache["games"] or tip > now - dt.timedelta(hours=3):
            continue
        gap = {"key": key, "home_points": home_points, "away_points": away_points,
               # NCAA.com files a game under its Eastern date.
               "days": sorted({(tip - dt.timedelta(hours=h)).date().isoformat() for h in (5, 4)})}
        for side in ("home", "away"):
            team = teams.get(game.get(f"{side}TeamId")) or {}
            gap[f"{side}_name"] = team.get("displayName") or game.get(f"{side}Team")
            gap[f"{side}_school"] = team.get("school") or game.get(f"{side}Team")
            gap[f"{side}_short"] = team.get("shortDisplayName") or gap[f"{side}_school"]
        gaps.append(gap)
    _fill_from_ncaa(cache, gaps, fetch=ncaa_fetch)
    cache["read_at"], cache["version"] = now.isoformat(), FILE_VERSION
    CACHE.write_text(json.dumps(cache, separators=(",", ":")))
    return cache


if __name__ == "__main__":
    import next_sources
    refresh_cbbd() if next_sources.enabled() else refresh()
