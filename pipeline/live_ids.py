"""Link each near-kickoff fixture to its NCAA.com game id, for live scores.

The site is a static build that refreshes at most hourly, so it cannot show a
game in progress by itself. The browser asks `api/live.js` (the Vercel project
beside the leaderboard) for NCAA.com's live board, and needs to know which
NCAA.com game is which Matchday fixture. Matching names in the browser would
mean shipping matching rules to JavaScript; instead the build writes the
answer onto each fixture:

    match["live_id"]   NCAA.com's gameID, e.g. "6650000"
    match["live_flip"] True when NCAA.com lists our home team as its away team
                       (neutral sites), so the browser swaps the two scores

Scope is the same public facts as the final-score fallback: which game is
which. Nothing from the board is stored except the id. The board is NCAA.com's
scoreboard via the free ncaa-api relay (no quota); see
docs/research/2026-12-05-live-scores.md.

NCAA.com abbreviates heavily ("Oklahoma St.", "St. John's (NY)", "N.C. A&T",
"UMES"), so a fixture links when either
  * both team names match one board game within the kickoff tolerance, or
  * one team's name matches exactly one board game in that window, and the
    board's opponent there is not a team on any other of our fixtures in it
    (a school plays at most one game a day; this catches acronyms such as
    "UMES" for "Maryland Eastern Shore").
Anything ambiguous gets no live id, and shows what it shows today.

Finished games keep their id, so their match window can show the final box
score: every link is remembered in `ncaa_ids_cache.json` (gitignored, kept
between CI runs by deploy.yml's fetch-state cache, ids only), and
`python live_ids.py season` links the rest of the season's archived finals
by reading each past NCAA.com board once.
"""

from __future__ import annotations

import csv
import datetime as dt
import json
import pathlib
import re
import sys
import time
import unicodedata

ROOT = pathlib.Path(__file__).resolve().parent.parent
CACHE = ROOT / "ncaa_ids_cache.json"

KICKOFF_TOLERANCE_HOURS = 6.0
# A fixture is linked from well before its kickoff until well after it: a
# build can be hours late, and a linked game keeps its id until it is final.
AHEAD_HOURS = 36.0
BEHIND_HOURS = 8.0

_WORDS = {"fla": "florida", "ga": "georgia", "ill": "illinois", "ky": "kentucky", "mich": "michigan",
          "ariz": "arizona", "ala": "alabama", "tenn": "tennessee", "miss": "mississippi",
          "colo": "colorado", "so": "southern", "caro": "carolina", "mo": "missouri", "ark": "arkansas",
          "la": "louisiana", "tex": "texas", "wash": "washington", "ind": "indiana",
          "conn": "connecticut", "va": "virginia", "nc": "north carolina", "n": "north",
          "s": "south", "se": "southeastern", "e": "east", "w": "west", "univ": "university", "mt": "mount",
          "intl": "international", "cal": "california"}
_DROP = {"the", "university", "of", "at"}


def key(name) -> str:
    """A spelling-insensitive school name: 'Oklahoma St.' == 'Oklahoma State'."""
    text = unicodedata.normalize("NFKD", str(name or "")).encode("ascii", "ignore").decode().lower()
    text = text.replace("&", " and ").replace("'", "").replace("’", "")
    text = re.sub(r"\bn\.\s*c\.", "nc", text)
    tokens = [t for t in re.sub(r"[^a-z0-9()]+", " ", text).split()]
    out = []
    for i, token in enumerate(tokens):
        if token == "st":
            token = "saint" if i == 0 else "state"
        token = _WORDS.get(token, token)
        if token not in _DROP:
            out.append(token)
    return " ".join(out).strip()


def _board_names(side: dict) -> set[str]:
    names = side.get("names") or {}
    import next_sources
    found = {key(names.get("short")), key(names.get("full")),
             key(next_sources.OUR_NAMES.get(names.get("short"))),
             key(str(names.get("seo") or "").replace("-", " "))}
    return found - {""}


def _our_names(team: dict) -> set[str]:
    return {key((team or {}).get("name"))} - {""}


def _parse(value):
    try:
        stamp = dt.datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    except (TypeError, ValueError):
        return None
    return stamp if stamp.tzinfo else stamp.replace(tzinfo=dt.timezone.utc)


def _eastern_day(when: dt.datetime) -> dt.date:
    try:
        from zoneinfo import ZoneInfo
        return when.astimezone(ZoneInfo("America/New_York")).date()
    except Exception:
        return (when - dt.timedelta(hours=5)).date()


def _board_path(competition: str, day: dt.date) -> str:
    if competition == "NCAAM":
        return f"/scoreboard/basketball-men/d1/{day:%Y/%m/%d}"
    # NCAA.com's football board is by week; its current week holds the games
    # of the next few days.
    return "/scoreboard/football/fbs"


def _games(payload) -> list[dict]:
    games = []
    for item in (payload or {}).get("games") or []:
        game = item.get("game") or {}
        try:
            kickoff = dt.datetime.fromtimestamp(int(game.get("startTimeEpoch")), dt.timezone.utc)
        except (TypeError, ValueError):
            continue
        if not game.get("gameID") or not game.get("home") or not game.get("away"):
            continue
        games.append({"id": str(game["gameID"]), "kickoff": kickoff,
                      "home": _board_names(game["home"]), "away": _board_names(game["away"])})
    return games


def _candidates(matches, now):
    for match in matches or []:
        if match.get("status") not in ("UPCOMING", "LIVE"):
            continue
        kickoff = _parse(match.get("kickoff"))
        if kickoff is None:
            continue
        hours = (kickoff - now).total_seconds() / 3600.0
        if -BEHIND_HOURS <= hours <= AHEAD_HOURS:
            yield match, kickoff


def _time_unknown(kickoff: dt.datetime) -> bool:
    """A placeholder kickoff: midnight or 11:59 pm Eastern means 'time TBA'."""
    try:
        from zoneinfo import ZoneInfo
        local = kickoff.astimezone(ZoneInfo("America/New_York"))
    except Exception:
        return False
    return (local.hour, local.minute) in {(0, 0), (23, 59)}


def _near(games, kickoff):
    if _time_unknown(kickoff):
        day = _eastern_day(kickoff)
        return [g for g in games if _eastern_day(g["kickoff"]) == day]
    return [g for g in games
            if abs((g["kickoff"] - kickoff).total_seconds()) <= KICKOFF_TOLERANCE_HOURS * 3600]


def link(match: dict, kickoff: dt.datetime, games: list[dict], others: set[str]):
    """(game id, flipped) for one fixture, or None when it is not certain.

    `others` holds the names of every team on our other fixtures in the window.
    """
    home, away = _our_names(match.get("home")), _our_names(match.get("away"))
    near = _near(games, kickoff)
    both = set()
    for game in near:
        if home & game["home"] and away & game["away"]:
            both.add((game["id"], False))
        elif home & game["away"] and away & game["home"]:
            both.add((game["id"], True))
    if len(both) == 1:
        return both.pop()
    if both:
        return None
    one = set()
    for ours, flip_if_home in ((home, False), (away, True)):
        hits = [(g, side) for g in near for side in ("home", "away") if ours & g[side]]
        if len(hits) != 1:
            continue
        game, side = hits[0]
        opponent = game["away" if side == "home" else "home"]
        if opponent & others:
            continue
        flipped = (side == "home") == flip_if_home
        one.add((game["id"], flipped))
    return one.pop() if len(one) == 1 else None


# -- the id cache -----------------------------------------------------------

def _num(game_id) -> str | None:
    """'cbbd-373057', 'ncaam-373057' and '373057' are one game."""
    found = re.search(r"(\d+)$", str(game_id or ""))
    return found.group(1) if found else None


def load_cache(path=CACHE) -> dict:
    try:
        cache = json.loads(pathlib.Path(path).read_text(encoding="utf-8"))
    except Exception:
        cache = {}
    for comp in ("ncaam", "ncaaf"):
        entry = cache.setdefault(comp, {})
        entry.setdefault("ids", {})
        entry.setdefault("boards", {})
    return cache


def save_cache(cache: dict, path=CACHE) -> None:
    pathlib.Path(path).write_text(json.dumps(cache, sort_keys=True, separators=(",", ":")),
                                  encoding="utf-8", newline="\n")


def remember(cache: dict, competition: str, match: dict) -> None:
    key = _num(match.get("id"))
    if key and match.get("live_id"):
        cache[competition.lower()]["ids"][key] = [str(match["live_id"]), bool(match.get("live_flip"))]


def apply_cached(matches, competition: str, cache: dict) -> int:
    """Put remembered ids on fixtures that have none. Returns how many."""
    ids = cache.get(competition.lower(), {}).get("ids", {})
    applied = 0
    for match in matches or []:
        if match.get("live_id"):
            continue
        hit = ids.get(_num(match.get("id")) or "")
        if hit:
            match["live_id"] = hit[0]
            if hit[1]:
                match["live_flip"] = True
            applied += 1
    return applied


def stamp(matches: list[dict], competition: str, now: dt.datetime | None = None,
          fetch=None, cache: dict | None = None) -> dict:
    """Write live_id / live_flip onto near-kickoff fixtures in place."""
    report = {"candidates": 0, "linked": 0, "boards": 0, "errors": []}
    if competition not in ("NCAAF", "NCAAM"):
        return report
    if fetch is None:
        import next_sources
        fetch = next_sources._ncaa_get
    now = now or dt.datetime.now(dt.timezone.utc)
    pending = list(_candidates(matches, now))
    report["candidates"] = len(pending)
    for match, _ in pending:
        match.pop("live_id", None)
        match.pop("live_flip", None)
    if not pending:
        if cache is not None:
            report["from_cache"] = apply_cached(matches, competition, cache)
        return report

    paths = sorted({_board_path(competition, _eastern_day(k)) for _, k in pending})
    games: list[dict] = []
    for path in paths:
        try:
            games.extend(_games(fetch(path)))
            report["boards"] += 1
        except Exception as exc:
            report["errors"].append(f"{path}: {exc}")

    for match, kickoff in pending:
        others = set()
        for other, other_kickoff in pending:
            if other is not match and abs((other_kickoff - kickoff).total_seconds()) <= 2 * KICKOFF_TOLERANCE_HOURS * 3600:
                others |= _our_names(other.get("home")) | _our_names(other.get("away"))
        others -= _our_names(match.get("home")) | _our_names(match.get("away"))
        found = link(match, kickoff, games, others)
        if not found:
            continue
        match["live_id"], flipped = found
        if flipped:
            match["live_flip"] = True
        report["linked"] += 1
        if cache is not None:
            remember(cache, competition, match)
    if cache is not None:
        report["from_cache"] = apply_cached(matches, competition, cache)
    return report


# -- the season's finals ------------------------------------------------------

def _board_done(payload) -> bool:
    games = [(item.get("game") or {}) for item in (payload or {}).get("games") or []]
    return bool(games) and all(str(g.get("gameState") or "").lower() == "final" for g in games)


def link_season(competition: str, rows: list[dict], cache: dict, fetch=None,
                now: dt.datetime | None = None, max_boards: int = 60, pause: float = 0.4) -> dict:
    """Link archived finals that have no id yet, reading each past board once.

    A board whose games are all final is marked done and never read again, so
    after the first run this costs a board or two a day. A final that still
    cannot be linked keeps no id: its match window shows no box score.
    """
    competition = competition.upper()
    store = cache[competition.lower()]
    report = {"unlinked": 0, "linked": 0, "boards": 0, "errors": []}
    if fetch is None:
        import next_sources
        fetch = next_sources._ncaa_get
    now = now or dt.datetime.now(dt.timezone.utc)
    rows = [(row, k) for row in rows
            if (k := _parse(row.get("kickoff"))) is not None and k < now - dt.timedelta(hours=3)]
    todo = [(row, k) for row, k in rows if _num(row.get("id")) not in store["ids"]]
    report["unlinked"] = len(todo)
    if not todo:
        return report
    if competition == "NCAAM":
        paths = sorted({_board_path("NCAAM", _eastern_day(k)) for _, k in todo})
    else:
        year = min(k for _, k in rows).year
        paths = [f"/scoreboard/football/fbs/{year}/{week:02d}/all-conf" for week in range(1, 17)]
        paths.append(f"/scoreboard/football/fbs/{year}/P/all-conf")
    paths = [p for p in paths if store["boards"].get(p) != "done"][:max_boards]
    games: list[dict] = []
    for i, path in enumerate(paths):
        if i and pause:
            time.sleep(pause)  # the public relay allows 3 requests a second
        try:
            payload = fetch(path)
        except Exception as exc:
            report["errors"].append(f"{path}: {exc}")
            continue
        report["boards"] += 1
        games.extend(_games(payload))
        if _board_done(payload):
            store["boards"][path] = "done"
    by_day: dict[dt.date, set[str]] = {}
    for row, k in rows:
        by_day.setdefault(_eastern_day(k), set()).update(
            _our_names(row.get("home")) | _our_names(row.get("away")))
    for row, k in todo:
        day = _eastern_day(k)
        others = set().union(*(by_day.get(day + dt.timedelta(days=d), set()) for d in (-1, 0, 1)))
        others -= _our_names(row.get("home")) | _our_names(row.get("away"))
        found = link(row, k, games, others)
        if found:
            store["ids"][_num(row["id"])] = [found[0], bool(found[1])]
            report["linked"] += 1
    return report


def archive_rows(competition: str, root=ROOT, today: dt.date | None = None) -> list[dict]:
    """This season's archived finals, in the fixture shape link() reads."""
    today = today or dt.date.today()
    year = today.year if today.month >= 7 else today.year - 1
    source = pathlib.Path(root) / "archive/games" / competition.lower() / f"{year}-{str(year + 1)[-2:]}.csv"
    if not source.exists():
        return []
    with source.open(encoding="utf-8", newline="") as handle:
        return [{"id": r["game_id"], "kickoff": r["date_utc"], "status": "FINISHED",
                 "home": {"name": r["home_name"]}, "away": {"name": r["away_name"]}}
                for r in csv.DictReader(handle) if r.get("status") == "FINISHED"]


if __name__ == "__main__":
    if sys.argv[1:2] != ["season"]:
        sys.exit("usage: python live_ids.py season")
    store = load_cache()
    for comp in ("NCAAM", "NCAAF"):
        try:
            print(comp, link_season(comp, archive_rows(comp), store))
        except Exception as exc:  # ids only; never fail a deploy over them
            print(comp, "skipped:", exc)
    save_cache(store)
