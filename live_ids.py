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
"""

from __future__ import annotations

import datetime as dt
import re
import unicodedata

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


def _plain(name) -> str:
    """The key without a parenthetical: 'Miami (FL)' -> 'miami'."""
    return key(re.sub(r"\([^)]*\)", " ", str(name or "")))


def _board_names(side: dict) -> set[str]:
    names = side.get("names") or {}
    found = {key(names.get("short")), key(names.get("full")), _plain(names.get("short")),
             key(str(names.get("seo") or "").replace("-", " "))}
    return found - {""}


def _our_names(team: dict) -> set[str]:
    return {key((team or {}).get("name")), _plain((team or {}).get("name"))} - {""}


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


def _near(games, kickoff):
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


def stamp(matches: list[dict], competition: str, now: dt.datetime | None = None,
          fetch=None) -> dict:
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
    return report
