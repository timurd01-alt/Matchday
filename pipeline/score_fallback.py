"""Final scores for college fixtures the primary feed has stopped settling.

CollegeFootballData is the NCAAF schedule. When its monthly quota is spent the
college bundle is served from cache indefinitely, and every game already
played stays ``UPCOMING`` with no score -- 460 of 460 fixtures on 2026-09-12,
which is what kept failing the freshness alarm.

This fills exactly one gap: a fixture already on Matchday's own schedule, past
kickoff, with no final. It asks ESPN's public scoreboard for the final score of
that game and nothing else. Scope is set by the owner's 2026-09-12 amendment in
PROVIDER_COMPLIANCE.md: home score, away score and "finished" only; no odds,
statistics, team data or raw payload is taken or stored, and the scoreboard
never adds a fixture. (Kickoff times, which the owner cleared as public facts
on 2026-09-23, are handled separately in schedule_fallback.py.)

A game is settled only when the scoreboard reports it completed, both team
names match, and the kickoffs agree. Anything ambiguous is left unsettled: a
missing score is visible and the alarm says so, a wrong one is silent.
"""

from __future__ import annotations

import datetime as dt
import json
import re
import unicodedata
import urllib.request

SCOREBOARD = {
    "NCAAF": ("https://site.api.espn.com/apis/site/v2/sports/football/"
              "college-football/scoreboard?dates={day}&groups=80&limit=300"),
    # Division I (group 50). CollegeBasketballData settles a night's games
    # hours after they end, and the hourly refresh often runs only every few
    # hours, so a finished game sat on the site as "live" or 0-0 well into the
    # next day (Houston 86-76 at Florida, 2026-11-18).
    "NCAAM": ("https://site.api.espn.com/apis/site/v2/sports/basketball/"
              "mens-college-basketball/scoreboard?dates={day}&groups=50&limit=500"),
}

# A game is not expected to be final until well after kickoff; asking sooner
# spends a request on a game that is still being played.
SETTLE_AFTER_HOURS = 4.0
# A basketball game runs about two hours; the scoreboard must still call it
# completed, so asking at 2.5 hours never settles a game in progress.
SETTLE_AFTER_HOURS_BY_COMP = {"NCAAM": 2.5}
# Nothing older than this is looked up. A final that has been missing for
# longer is a real problem to investigate, not something to paper over.
LOOKBACK_DAYS = 10
# Kickoff times move (TV slots, weather) but not by more than this between the
# schedule and the scoreboard for the same game.
KICKOFF_TOLERANCE_HOURS = 6.0
SOURCE_LABEL = "ESPN scoreboard (final score only)"

try:
    from trdlab_handoff import _BASKETBALL_SCHOOLS as _SCHOOL_ALIASES
except Exception:  # the fallback must never fail a build over a name table
    _SCHOOL_ALIASES = {}


def _label() -> str:
    import next_sources
    return next_sources.SCORE_LABEL if next_sources.enabled() else SOURCE_LABEL


def _fold(name) -> str:
    text = unicodedata.normalize("NFKD", str(name or "")).encode("ascii", "ignore").decode()
    text = text.lower().replace("&", " and ")
    return re.sub(r"[^a-z0-9()]+", " ", text).strip()


def _parse(value):
    try:
        stamp = dt.datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    except (TypeError, ValueError):
        return None
    return stamp if stamp.tzinfo else stamp.replace(tzinfo=dt.timezone.utc)


def _eastern_day(kickoff: dt.datetime) -> str:
    """The date ESPN files a game under, which is its US Eastern date."""
    try:
        from zoneinfo import ZoneInfo
        local = kickoff.astimezone(ZoneInfo("America/New_York"))
    except Exception:
        local = kickoff - dt.timedelta(hours=4)
    return local.strftime("%Y%m%d")


def time_unknown(kickoff: dt.datetime | None) -> bool:
    """True for the midnight-Eastern stamp a schedule carries before a time is set.

    CFBD and CBBD both file a game whose kickoff is unannounced at 00:00
    US Eastern on its date (05:00Z in winter, 04:00Z in summer). That is a
    date, not a time: Alabama-Auburn on 2026-11-28 sat at 05:00Z while it was
    played at 00:30Z the next day. Read as a time it put every such game more
    than KICKOFF_TOLERANCE_HOURS from the scoreboard's real tip, so not one of
    them was ever settled here, and the freshness alarm flagged each of them
    eight hours after "kickoff" -- that morning, before it had started.
    """
    if kickoff is None:
        return False
    try:
        from zoneinfo import ZoneInfo
        local = kickoff.astimezone(ZoneInfo("America/New_York"))
    except Exception:
        return False
    return (local.hour, local.minute, local.second) == (0, 0, 0)


def _fetch(url: str):
    import next_sources
    if next_sources.enabled():
        return next_sources.scoreboard(url)
    # urllib's own User-Agent. The scoreboard answers 403 to the "Matchday/1.0"
    # agent the other adapters send (checked 2026-09-12) and 200 to the default;
    # nothing here dresses the request up as a browser.
    with urllib.request.urlopen(url, timeout=20) as response:
        return json.load(response)


def _team_names(side) -> set[str]:
    team = (side or {}).get("team") or {}
    found = {_fold(team.get(key)) for key in
             ("location", "displayName", "shortDisplayName")}
    # The schedule's own name where the two feeds disagree on the campus
    # ("St. Thomas" vs "St. Thomas-Minnesota"): the same table the handoff
    # join already uses.
    found.add(_fold(_SCHOOL_ALIASES.get(team.get("displayName"))))
    return found - {""}


def _appearances(payload) -> dict[str, int]:
    """How many games on the whole board, finished or not, each team name is in."""
    seen: dict[str, int] = {}
    for event in (payload or {}).get("events") or []:
        for competition in event.get("competitions") or []:
            for side in competition.get("competitors") or []:
                for name in _team_names(side):
                    seen[name] = seen.get(name, 0) + 1
    return seen


# Words two schools' names commonly share without being the same school.
_GENERIC_WORDS = {"state", "college", "university", "univ", "u", "of", "the",
                  "and", "at", "st", "saint", "community"}


def _words(name: str) -> set[str]:
    return {w for w in (re.sub(r"[^a-z0-9]", "", t) for t in name.split())
            if len(w) >= 3 and w not in _GENERIC_WORDS}


def _shares_word(name: str, names: set[str]) -> bool:
    return bool(_words(name) & set().union(*(_words(n) for n in names)))


def _finals(payload) -> list[dict]:
    """Completed games from one scoreboard: kickoff, names, scores. Nothing else."""
    finals = []
    for event in (payload or {}).get("events") or []:
        for competition in event.get("competitions") or []:
            status = ((competition.get("status") or {}).get("type") or {})
            if not status.get("completed"):
                continue
            sides = {c.get("homeAway"): c for c in competition.get("competitors") or []}
            home, away = sides.get("home"), sides.get("away")
            kickoff = _parse(competition.get("date") or event.get("date"))
            if not home or not away or kickoff is None:
                continue
            try:
                home_score, away_score = int(home.get("score")), int(away.get("score"))
            except (TypeError, ValueError):
                continue

            finals.append({"kickoff": kickoff, "home": _team_names(home), "away": _team_names(away),
                           "home_score": home_score, "away_score": away_score})
    return finals


def _unsettled(match: dict, now: dt.datetime,
               settle_after: float = SETTLE_AFTER_HOURS) -> dt.datetime | None:
    if match.get("status") == "FINISHED":
        return None
    kickoff = _parse(match.get("kickoff"))
    if kickoff is None:
        return None
    age = (now - kickoff).total_seconds() / 3600.0
    return kickoff if settle_after <= age <= LOOKBACK_DAYS * 24 else None


def _small_school_hits(match: dict, home: str, away: str, finals: list[dict],
                       seen: dict[str, int]) -> list[tuple[int, int]]:
    """Scores for a Division I team's game against a school outside Division I.

    Exhibition opponents are named differently by every feed -- "Clinton
    College" is ESPN's "Clinton", "Humboldt State" is "Cal Poly Humboldt",
    "Trinity Baptist" is "Trinity College of Jacksonville" -- and each one left
    a played game showing as upcoming and failed the freshness alarm. A table
    entry per opponent never catches up, so the match is made from the side
    that is certain instead:

    * exactly one side has a conference on Matchday's schedule (the other has
      none, which is how a non-Division I opponent arrives);
    * that side's name matches exactly and it is in exactly one game on the
      whole board that day, finished or not;
    * the opponent there shares a distinctive word with ours.
    """
    home_d1 = bool((match.get("home") or {}).get("group"))
    away_d1 = bool((match.get("away") or {}).get("group"))
    if home_d1 == away_d1:
        return []
    known, other = (home, away) if home_d1 else (away, home)
    if seen.get(known, 0) != 1:
        return []
    hits = []
    for final in finals:
        for known_side, other_side in (("home", "away"), ("away", "home")):
            if known in final[known_side] and _shares_word(other, final[other_side]):
                ours = known_side if home_d1 else other_side
                theirs = "away" if ours == "home" else "home"
                hits.append((final[f"{ours}_score"], final[f"{theirs}_score"]))
    return hits


def settle(matches: list[dict], competition: str, now: dt.datetime | None = None,
           fetch=_fetch) -> dict:
    """Write final scores onto past-kickoff fixtures in place. Returns a report."""
    from provider_adapters import normalized_score

    template = SCOREBOARD.get(competition)
    report = {"candidates": 0, "settled": 0, "days": 0, "errors": []}
    if not template:
        return report
    now = now or dt.datetime.now(dt.timezone.utc)
    settle_after = SETTLE_AFTER_HOURS_BY_COMP.get(competition, SETTLE_AFTER_HOURS)
    pending = [(match, kickoff) for match in matches or []
               if (kickoff := _unsettled(match, now, settle_after)) is not None]
    report["candidates"] = len(pending)
    if not pending:
        return report

    by_day: dict[str, list[dict]] = {}
    seen_by_day: dict[str, dict[str, int]] = {}
    for day in sorted({_eastern_day(kickoff) for _, kickoff in pending}):
        try:
            payload = fetch(template.format(day=day))
            by_day[day] = _finals(payload)
            seen_by_day[day] = _appearances(payload)
            report["days"] += 1
        except Exception as exc:
            report["errors"].append(f"{day}: {exc}")

    for match, kickoff in pending:
        home = _fold((match.get("home") or {}).get("name"))
        away = _fold((match.get("away") or {}).get("name"))
        # A date-only kickoff has no time to agree with; the board is already
        # that date's, and both names plus a single hit still have to hold.
        dated_only = time_unknown(kickoff)
        day = _eastern_day(kickoff)
        finals = [final for final in by_day.get(day, []) if dated_only or (
            abs((final["kickoff"] - kickoff).total_seconds()) <= KICKOFF_TOLERANCE_HOURS * 3600)]
        hits = []
        for final in finals:
            if home in final["home"] and away in final["away"]:
                hits.append((final["home_score"], final["away_score"]))
            elif home in final["away"] and away in final["home"]:
                # A neutral-site game listed the other way round.
                hits.append((final["away_score"], final["home_score"]))
        if not hits:
            hits = _small_school_hits(match, home, away, finals, seen_by_day.get(day, {}))
        if len(hits) != 1:
            continue
        home_score, away_score = hits[0]
        match["status"] = "FINISHED"
        match["minute"] = None
        match["score"] = normalized_score(home_score, away_score, True)
        match["score_source"] = _label()
        report["settled"] += 1
    return report
