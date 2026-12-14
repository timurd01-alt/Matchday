"""Keep only material Matchday has a licence to publish.

Owner rule (2026-12-14): the site publishes data only from providers whose
terms grant display rights -- CollegeFootballData and CollegeBasketballData
(schedules, results, rankings), The Odds API (market prices, shown as the
market's chance), Open-Meteo (weather, CC BY 4.0) and Wikipedia (program
history facts, CC BY-SA 4.0). No scraping, no unofficial relays, no RSS
headlines, no provider whose terms forbid derived works.

Earlier editions read LegacyFeed's public endpoints, LegacyBoard through the legacy-board
relay, publisher RSS feeds and LegacyOdds. `sanitize()` removes everything
that came from them from a published payload:

- news headlines, broadcast listings, live ids and box scores are dropped;
- market prices and provenance rows from an unlicensed provider are dropped;
- a final score that only an unlicensed source supplied is returned to
  "awaiting results" so `confirmed_finals.py` can confirm it through CFBD/CBBD;
- a fixture that only an unlicensed source listed is flagged `_unlicensed` so
  `relink()` can match it to the licensed provider's game, and anything still
  unmatched is removed by `drop_unlicensed()`.

`assert_clean()` is the publish gate: it fails if any unlicensed name survives.
"""
from __future__ import annotations

import datetime as dt
import json
import re

UNLICENSED = re.compile(r"legacyfeed|ncaa\.com|legacy-board|legacyodds|cbs ?sports|legacynews|LegacyNews|legacy",
                        re.IGNORECASE)
GAME_FIELDS_DROPPED = ("live_id", "live_flip", "minute", "watch", "watch_source", "boxscore", "playerStats")


def _bad(value) -> bool:
    return bool(UNLICENSED.search(json.dumps(value, ensure_ascii=False))) if value is not None else False


def sanitize(data: dict) -> dict:
    counts = {"news": len(data.get("news") or []), "scores_reopened": 0, "fixtures_flagged": 0,
              "markets_dropped": 0}
    data["news"] = []
    data.pop("news_scope", None)
    data["diagnostics"] = [d for d in data.get("diagnostics") or [] if not _bad(d)]
    for game in data.get("matches") or []:
        for field in GAME_FIELDS_DROPPED:
            game.pop(field, None)
        markets = game.get("markets") or {}
        for name in [k for k, v in markets.items() if _bad(v)]:
            markets.pop(name)
            counts["markets_dropped"] += 1
        if isinstance(game.get("pregame_provenance"), list):
            game["pregame_provenance"] = [p for p in game["pregame_provenance"] if not _bad(p)]
        if _bad(game.get("score_source")):
            game.pop("score_source")
            if game.get("status") == "FINISHED":
                game["status"] = "UPCOMING"
                game["score"] = {"home": None, "away": None}
                counts["scores_reopened"] += 1
        if _bad(game.get("data_source")) or str(game.get("id", "")).startswith(("legacyfeed-", "ncaa-")):
            game["_unlicensed"] = True
            counts["fixtures_flagged"] += 1
    return counts


def _day(value) -> dt.date | None:
    try:
        return dt.datetime.fromisoformat(str(value).replace("Z", "+00:00")).astimezone(dt.timezone.utc).date()
    except ValueError:
        return None


def _key(name) -> str:
    return re.sub(r"[^a-z0-9]", "", str(name or "").lower())


def relink(games: list[dict], rows: list[dict], prefix: str, source: str) -> int:
    """Re-identify each flagged fixture as the licensed provider's game.

    A row matches on both team names (either orientation) and a start date
    within a day. The fixture takes the provider's id, kickoff and source, so
    the final-score check can later confirm it by id."""
    linked = 0
    for game in games:
        if not game.get("_unlicensed"):
            continue
        day = _day(game.get("kickoff"))
        mine = {_key((game.get("home") or {}).get("name")), _key((game.get("away") or {}).get("name"))}
        for row in rows:
            if not isinstance(row, dict) or not row.get("id"):
                continue
            theirs = {_key(row.get("homeTeam")), _key(row.get("awayTeam"))}
            when = _day(row.get("startDate"))
            if theirs != mine or day is None or when is None or abs((when - day).days) > 1:
                continue
            if _key(row.get("homeTeam")) != _key((game.get("home") or {}).get("name")):
                game["home"], game["away"] = game.get("away"), game.get("home")
            game.update(id=f"{prefix}-{row['id']}", provider_id=row["id"], data_source=source,
                        kickoff=str(row.get("startDate")).replace(".000Z", "Z"))
            game.pop("_unlicensed", None)
            linked += 1
            break
    return linked


def drop_unlicensed(data: dict) -> int:
    before = len(data.get("matches") or [])
    data["matches"] = [g for g in data.get("matches") or [] if not g.get("_unlicensed")]
    return before - len(data["matches"])


PROVENANCE_KEYS = {"source", "data_source", "score_source", "watch_source", "feed", "source_reference",
                   "source_url", "link", "url", "provider", "diagnostics"}


def _provenance_hits(value, key="", found=None):
    """Unlicensed names in provenance fields and ids only. Prose (a team history
    mentioning a TV show) and venue names are facts, not sources."""
    found = set() if found is None else found
    if isinstance(value, dict):
        for k, v in value.items():
            _provenance_hits(v, k, found)
    elif isinstance(value, list):
        for v in value:
            _provenance_hits(v, key, found)
    elif isinstance(value, str):
        if key in PROVENANCE_KEYS:
            found.update(m.group(0).lower() for m in UNLICENSED.finditer(value))
        if key == "id" and value.startswith(("legacyfeed-", "ncaa-")):
            found.add(value.split("-")[0] + "- id")
    return found


def assert_clean(payload, label: str) -> None:
    found = sorted(_provenance_hits(payload))
    if found:
        raise SystemExit(f"{label}: unlicensed source still named in the payload: {', '.join(found)}")
