"""last_good.py -- rebuild a schedule bundle from Matchday's own last published payload.

When CFBD is unavailable and no bundle cache exists, the build reuses the
fixtures it last published (and the engine's graded results as history)
instead of raising, which once froze data_ncaaf.json for ten days in
September 2026. No provider is contacted.
"""

from __future__ import annotations

import datetime as dt
import json
import os
from typing import Any, Callable, Iterable

# The fields a raw CFBD fixture carries. Everything else on a published match
# is derived by the build and is recomputed from these.
_CORE_FIELDS = ("id", "provider_id", "stage", "venue", "kickoff", "status", "minute",
                "score", "data_source", "score_source")
_TEAM_FIELDS = ("name", "code", "group")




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
