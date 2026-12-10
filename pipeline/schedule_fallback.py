"""Keep the NCAAF schedule moving while CollegeFootballData is dark.

CFBD's monthly allowance runs out, and when the college bundle cache is gone as
well, `fetch_college_bundle()` had nothing to fall back to: the build raised,
multi_fetch reported "exited 0 but never rewrote data_ncaaf.json", and the
payload froze -- 243 hours on 2026-09-23, with 41 of that week's games still
carrying the midnight-Eastern placeholder CFBD uses before a kickoff time is
announced.

Two pieces, both public facts only (owner decision 2026-09-23 in
PROVIDER_COMPLIANCE.md: ESPN's public schedule and score facts are allowed):

* `last_good_bundle()` rebuilds the bundle from the last published payload,
  which CI always keeps, so the build runs instead of raising. The engine
  handoff's settled 2026 results supply the training history the payload's
  short display window lacks.
* `refresh_kickoffs()` asks ESPN's public scoreboard for the kickoff time of
  fixtures already on Matchday's schedule. It never adds a fixture, and it only
  writes a time ESPN marks as valid (`timeValid`), so a placeholder is never
  swapped for another placeholder.
* `add_missing_fixtures()` (owner decision 2026-11-29, PROVIDER_COMPLIANCE.md)
  adds a game ESPN's public scoreboard lists for the coming days that the
  frozen schedule never learned of -- the conference championships, whose
  pairings are only set once the regular season ends, so a schedule frozen
  earlier never contains them. It takes team names, kickoff time, venue name
  and the game's published title (e.g. "SEC Championship") and nothing else.
  It adds a game only when both teams resolve to a team already on Matchday's
  schedule and the kickoff time is announced.
"""

from __future__ import annotations

import datetime as dt
import json
import os
from typing import Any, Callable, Iterable

import score_fallback

# Upcoming fixtures further out than this are left alone: their times are
# mostly unannounced anyway, and each distinct game day costs one request.
LOOKAHEAD_DAYS = 9
SOURCE_LABEL = "ESPN scoreboard (kickoff time only)"

# The fields a raw CFBD fixture carries. Everything else on a published match
# is derived by the build and is recomputed from these.
_CORE_FIELDS = ("id", "provider_id", "stage", "venue", "kickoff", "status", "minute",
                "score", "data_source", "score_source")
_TEAM_FIELDS = ("name", "code", "group")


def _label(espn: str) -> str:
    import next_sources
    if not next_sources.enabled():
        return espn
    return "NCAA.com scoreboard via ncaa-api (kickoff time only)" if "kickoff" in espn else next_sources.SCHEDULE_LABEL


def _core(match: dict[str, Any]) -> dict[str, Any]:
    out = {key: match.get(key) for key in _CORE_FIELDS if key in match}
    for side in ("home", "away"):
        team = match.get(side) or {}
        out[side] = {key: team.get(key) for key in _TEAM_FIELDS}
        out[side].update({"pts": None, "gd": None, "form": "", "pos": None})
    out.update({"markets": {}, "lineups": None, "h2h": [],
                "injuries": {"home": [], "away": []}})
    return out


def _known_names(matches: Iterable[dict[str, Any]]) -> dict[str, str]:
    from trdlab_handoff import _normalize
    names = {}
    for match in matches:
        for side in ("home", "away"):
            name = (match.get(side) or {}).get("name")
            if name:
                names[_normalize(name)] = name
    return names


def _schedule_name(engine_name: str, known: dict[str, str]) -> str | None:
    """The schedule's own spelling of an engine team name, when exactly one fits."""
    from trdlab_handoff import _compatible, _normalize
    key = _normalize(engine_name)
    if key in known:
        return known[key]
    hits = {name for norm, name in known.items() if _compatible(norm, key)}
    return hits.pop() if len(hits) == 1 else None


def history_from_handoff(document: dict[str, Any] | None, comp: str,
                         known: dict[str, str]) -> list[dict[str, Any]]:
    """The engine's settled results as finished fixtures under schedule names.

    A result whose teams do not both resolve to one schedule name is dropped:
    a rating fed a misattributed game is worse than one fed one game fewer.
    """
    from provider_adapters import normalized_score
    rows = []
    for result in (document or {}).get("results") or []:
        if str(result.get("sport") or "").lower() != comp.lower():
            continue
        home = _schedule_name(str(result.get("home") or ""), known)
        away = _schedule_name(str(result.get("away") or ""), known)
        try:
            home_score, away_score = int(result["home_score"]), int(result["away_score"])
        except (KeyError, TypeError, ValueError):
            continue
        if not home or not away or home == away:
            continue
        rows.append({
            "id": f"bb-{result.get('event_id')}", "kickoff": result.get("kickoff") or result.get("played_on"),
            "status": "FINISHED", "minute": None,
            "score": normalized_score(home_score, away_score, True),
            "home": {"name": home}, "away": {"name": away},
            "neutral": bool(result.get("neutral")), "data_source": "TRDLab results",
        })
    return rows


def last_good_bundle(comp: str, data_path: str | None = None,
                     handoff_path: str = "trdlab_picks.json") -> dict[str, Any] | None:
    """A college bundle rebuilt from the last published payload, or None."""
    data_path = data_path or f"data_{comp.lower()}.json"
    try:
        with open(data_path, encoding="utf-8") as handle:
            payload = json.load(handle)
    except (OSError, ValueError):
        return None
    matches = [_core(match) for match in payload.get("matches") or []
               if isinstance(match, dict) and match.get("home") and match.get("away")]
    if not matches:
        return None
    document = None
    if os.path.exists(handoff_path):
        try:
            import trdlab_handoff
            document = trdlab_handoff.load(handoff_path)
        except Exception:
            document = None
    history = history_from_handoff(document, comp, _known_names(matches))
    seen = {(m["home"]["name"], m["away"]["name"], str(m.get("kickoff") or "")[:10])
            for m in matches}
    history = [row for row in history
               if (row["home"]["name"], row["away"]["name"], str(row["kickoff"] or "")[:10]) not in seen]
    return {"matches": matches, "history": history, "standings_model": {},
            "tables": payload.get("standings") or [], "rankings": [], "projection": None,
            "fallback": "last_good_payload"}


def _kickoffs(payload) -> list[dict[str, Any]]:
    """Scheduled games from one scoreboard: announced kickoff and names only."""
    games = []
    for event in (payload or {}).get("events") or []:
        for competition in event.get("competitions") or []:
            if competition.get("timeValid") is False:
                continue
            sides = {c.get("homeAway"): c for c in competition.get("competitors") or []}
            home, away = sides.get("home"), sides.get("away")
            kickoff = score_fallback._parse(competition.get("date") or event.get("date"))
            if not home or not away or kickoff is None:
                continue

            def names(side):
                team = side.get("team") or {}
                return {score_fallback._fold(team.get(key)) for key in
                        ("location", "displayName", "shortDisplayName")} - {""}

            games.append({"kickoff": kickoff, "home": names(home), "away": names(away)})
    return games


def refresh_kickoffs(matches: list[dict[str, Any]], comp: str,
                     now: dt.datetime | None = None,
                     fetch: Callable[[str], Any] = score_fallback._fetch) -> dict[str, Any]:
    """Write announced kickoff times onto upcoming fixtures in place."""
    template = score_fallback.SCOREBOARD.get(comp)
    report = {"candidates": 0, "updated": 0, "days": 0, "errors": []}
    if not template:
        return report
    now = now or dt.datetime.now(dt.timezone.utc)
    horizon = now + dt.timedelta(days=LOOKAHEAD_DAYS)
    pending = []
    for match in matches or []:
        if match.get("status") != "UPCOMING":
            continue
        kickoff = score_fallback._parse(match.get("kickoff"))
        if kickoff is not None and now < kickoff <= horizon:
            pending.append((match, kickoff))
    report["candidates"] = len(pending)
    by_day: dict[str, list[dict[str, Any]]] = {}
    for day in sorted({score_fallback._eastern_day(k) for _, k in pending}):
        try:
            by_day[day] = _kickoffs(fetch(template.format(day=day)))
            report["days"] += 1
        except Exception as exc:
            report["errors"].append(f"{day}: {exc}")
    for match, kickoff in pending:
        home = score_fallback._fold((match.get("home") or {}).get("name"))
        away = score_fallback._fold((match.get("away") or {}).get("name"))
        hits = [game["kickoff"] for game in by_day.get(score_fallback._eastern_day(kickoff), [])
                if (home in game["home"] and away in game["away"])
                or (home in game["away"] and away in game["home"])]
        if len(hits) != 1:
            continue
        announced = hits[0].astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        if announced != match.get("kickoff"):
            match["kickoff"] = announced
            match["kickoff_source"] = _label(SOURCE_LABEL)
            report["updated"] += 1
    return report


ADDED_SOURCE_LABEL = "ESPN scoreboard (schedule facts only)"


def _events(payload) -> list[dict[str, Any]]:
    """Not-yet-started games on one scoreboard: ids, names, announced time."""
    games = []
    for event in (payload or {}).get("events") or []:
        for competition in event.get("competitions") or []:
            if competition.get("timeValid") is False:
                continue
            state = ((competition.get("status") or event.get("status") or {})
                     .get("type") or {}).get("state")
            if state in ("in", "post"):
                continue
            sides = {c.get("homeAway"): c for c in competition.get("competitors") or []}
            home, away = sides.get("home"), sides.get("away")
            kickoff = score_fallback._parse(competition.get("date") or event.get("date"))
            if not home or not away or kickoff is None or not event.get("id"):
                continue
            notes = [n.get("headline") for n in competition.get("notes") or [] if n.get("headline")]
            games.append({
                "id": str(event["id"]), "kickoff": kickoff,
                "home": _espn_names(home), "away": _espn_names(away),
                "venue": ((competition.get("venue") or {}).get("fullName") or ""),
                "title": notes[0] if notes else ""})
    return games


def _espn_names(side: dict[str, Any]) -> list[str]:
    team = side.get("team") or {}
    names = [team.get(key) for key in ("location", "shortDisplayName", "displayName")]
    return [name for name in names if name]


def _resolve(names: list[str], known: dict[str, str]) -> str | None:
    """The schedule's spelling for an ESPN team, only when every spelling agrees."""
    found = {_schedule_name(name, known) for name in names} - {None}
    return found.pop() if len(found) == 1 else None


def _team_row(name: str, matches: Iterable[dict[str, Any]]) -> dict[str, Any]:
    for match in matches:
        for side in ("home", "away"):
            team = match.get(side) or {}
            if team.get("name") == name:
                return {key: team.get(key) for key in _TEAM_FIELDS}
    return {"name": name, "code": name[:3].upper(), "group": None}


def add_missing_fixtures(matches: list[dict[str, Any]], comp: str,
                         extra: Iterable[dict[str, Any]] = (),
                         now: dt.datetime | None = None,
                         fetch: Callable[[str], Any] = score_fallback._fetch) -> dict[str, Any]:
    """Append games the frozen schedule lacks, in place. Never edits an existing one."""
    template = score_fallback.SCOREBOARD.get(comp)
    report = {"candidates": 0, "added": 0, "days": 0, "skipped": 0, "errors": []}
    if not template:
        return report
    now = now or dt.datetime.now(dt.timezone.utc)
    pool = list(matches or []) + list(extra or [])
    known = _known_names(pool)
    on_schedule = set()
    for match in matches or []:
        kickoff = score_fallback._parse(match.get("kickoff"))
        if kickoff is None:
            continue
        day = dt.date.fromisoformat(score_fallback._eastern_day(kickoff))
        pair = frozenset(score_fallback._fold((match.get(side) or {}).get("name"))
                         for side in ("home", "away"))
        for shift in (-1, 0, 1):
            on_schedule.add((pair, day + dt.timedelta(days=shift)))
    start = dt.date.fromisoformat(score_fallback._eastern_day(now))
    for offset in range(LOOKAHEAD_DAYS + 1):
        day = start + dt.timedelta(days=offset)
        try:
            board = _events(fetch(template.format(day=day.strftime("%Y%m%d"))))
            report["days"] += 1
        except Exception as exc:
            report["errors"].append(f"{day}: {exc}")
            continue
        for game in board:
            if game["kickoff"] <= now:
                continue
            gday = dt.date.fromisoformat(score_fallback._eastern_day(game["kickoff"]))
            home, away = _resolve(game["home"], known), _resolve(game["away"], known)
            if not home or not away or home == away:
                report["skipped"] += 1
                continue
            pair = frozenset((score_fallback._fold(home), score_fallback._fold(away)))
            if (pair, gday) in on_schedule:
                continue
            report["candidates"] += 1
            title = game["title"]
            fixture = _core({
                "id": f"espn-{game['id']}", "provider_id": game["id"],
                "stage": title if "championship" in title.lower() else "Upcoming",
                "venue": game["venue"] or None,
                "kickoff": game["kickoff"].astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
                "status": "UPCOMING", "minute": None, "score": {"home": None, "away": None},
                "data_source": _label(ADDED_SOURCE_LABEL),
                "home": _team_row(home, pool), "away": _team_row(away, pool)})
            matches.append(fixture)
            for shift in (-1, 0, 1):
                on_schedule.add((pair, gday + dt.timedelta(days=shift)))
            report["added"] += 1
    return report


# ---- Where to watch ---------------------------------------------------------
# The channel or service carrying a game (owner decision 2026-12-10,
# PROVIDER_COMPLIANCE.md): a public schedule fact, like a kickoff time. Only the
# outlet names are kept -- no logos, links, or anything else from the payload.
# NCAA.com's scoreboard has a `network` field but left it empty on all 275
# games checked on 2026-12-10, so this always reads ESPN's public scoreboard,
# whatever MATCHDAY_SOURCES says.
WATCH_LOOKAHEAD_DAYS = 7
WATCH_SOURCE_LABEL = "ESPN scoreboard (TV channel only)"
_MAX_OUTLETS = 3


def _espn_get(url: str):
    # Same request score_fallback makes when ESPN is the source: urllib's own
    # agent, nothing dressed up as a browser.
    import urllib.request
    with urllib.request.urlopen(url, timeout=20) as response:
        return json.load(response)


def _outlets(competition: dict[str, Any]) -> list[str]:
    """Channel names, national listings first, de-duplicated, short strings only."""
    rows = competition.get("broadcasts") or []
    rows = sorted(rows, key=lambda b: 0 if str(b.get("market") or "").lower() == "national" else 1)
    out: list[str] = []
    for row in rows:
        for name in row.get("names") or []:
            name = str(name or "").strip()
            if name and len(name) <= 32 and name not in out:
                out.append(name)
    return out[:_MAX_OUTLETS]


def _broadcast_games(payload) -> list[dict[str, Any]]:
    games = []
    for event in (payload or {}).get("events") or []:
        for competition in event.get("competitions") or []:
            sides = {c.get("homeAway"): c for c in competition.get("competitors") or []}
            kickoff = score_fallback._parse(competition.get("date") or event.get("date"))
            outlets = _outlets(competition)
            if not sides.get("home") or not sides.get("away") or kickoff is None or not outlets:
                continue
            games.append({"kickoff": kickoff, "outlets": outlets,
                          "home": score_fallback._team_names(sides["home"]),
                          "away": score_fallback._team_names(sides["away"])})
    return games


def refresh_broadcasts(matches: list[dict[str, Any]], comp: str,
                       now: dt.datetime | None = None,
                       fetch: Callable[[str], Any] = _espn_get) -> dict[str, Any]:
    """Stamp `watch` (channel names) on fixtures not yet finished, in place.

    A game is stamped only when exactly one scoreboard game matches both team
    names (either way round) within the kickoff tolerance. Anything ambiguous
    is left without a channel: a missing one is harmless, a wrong one is not.
    """
    template = score_fallback.SCOREBOARD.get(comp)
    report = {"candidates": 0, "stamped": 0, "days": 0, "errors": []}
    if not template:
        return report
    now = now or dt.datetime.now(dt.timezone.utc)
    horizon = now + dt.timedelta(days=WATCH_LOOKAHEAD_DAYS)
    # A game in progress still needs its channel; one that started more than
    # five hours ago is over whatever its status says.
    earliest = now - dt.timedelta(hours=5)
    pending = []
    for match in matches or []:
        if match.get("status") == "FINISHED":
            continue
        kickoff = score_fallback._parse(match.get("kickoff"))
        if kickoff is not None and earliest < kickoff <= horizon:
            pending.append((match, kickoff))
    report["candidates"] = len(pending)
    by_day: dict[str, list[dict[str, Any]]] = {}
    for day in sorted({score_fallback._eastern_day(k) for _, k in pending}):
        try:
            by_day[day] = _broadcast_games(fetch(template.format(day=day)))
            report["days"] += 1
        except Exception as exc:
            report["errors"].append(f"{day}: {exc}")
    tolerance = dt.timedelta(hours=score_fallback.KICKOFF_TOLERANCE_HOURS)
    for match, kickoff in pending:
        home = score_fallback._fold((match.get("home") or {}).get("name"))
        away = score_fallback._fold((match.get("away") or {}).get("name"))
        hits = [game for game in by_day.get(score_fallback._eastern_day(kickoff), [])
                if abs(game["kickoff"] - kickoff) <= tolerance
                and ((home in game["home"] and away in game["away"])
                     or (home in game["away"] and away in game["home"]))]
        if len(hits) != 1:
            continue
        match["watch"] = hits[0]["outlets"]
        match["watch_source"] = WATCH_SOURCE_LABEL
        report["stamped"] += 1
    return report
