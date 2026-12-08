"""Did the market come around? Price movement after Matchday's forecast, on graded games.

A grading check on the model, read only from finished games. For each graded
pick it compares the market's no-vig win chance for the picked side at two
moments, both from the same source in `market_snapshot_ledger.jsonl`:

* the first price recorded at or after the locked forecast was made
  (`forecast_generated_at` on the engine's scorecard row), and
* the last price recorded before kickoff.

If the model's number sat above the first price and the market then rose (or
sat below and the market fell), the market moved toward Matchday. Markets
absorb information quickly, so a forecaster whose numbers the market keeps
moving toward knew something early -- evidence about the model that does not
need thousands of results to read.

Two rules keep it honest:

* Only movement *after* the forecast existed counts. A move before it was
  public information the forecast could have absorbed; crediting it would
  reward copying. Rows without `forecast_generated_at` are left out.
* One source per game. The ledger holds two consensus feeds, and switching
  between them mid-game would read as movement that never happened.

It is never shown for an upcoming game, and it is not a betting record: no
odds formats, stakes or returns, and the page links the Legal page's
not-gambling-advice section beside it.
"""
from __future__ import annotations

import json
import pathlib
import random
import statistics
from datetime import datetime, timedelta
from typing import Any, Iterable

import trdlab_handoff

LEDGER = pathlib.Path(__file__).resolve().parent.parent / "market_snapshot_ledger.jsonl"
COMPETITIONS = {"ncaaf": "NCAAF", "ncaam": "NCAAM"}
# A game is read only if both prices fall inside one window around kickoff;
# ledger kickoffs differ from the engine's by minutes to hours (date-only
# basketball schedules sit at 05:00Z).
KICKOFF_TOLERANCE = timedelta(hours=18)
MIN_GAMES = 30            # fewer and the block is not shown at all
BIG_GAP = 0.05            # "far apart": the model 5+ points from the first price
BOOTSTRAP_DRAWS = 2000
BOOTSTRAP_SEED = 20261204


def _time(value: Any) -> datetime | None:
    if not value:
        return None
    try:
        parsed = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    except ValueError:
        return None
    return parsed if parsed.tzinfo else None


def _side_names(event_name: str) -> tuple[str, str] | None:
    away, sep, home = str(event_name or "").partition(" at ")
    return (away.strip(), home.strip()) if sep and away.strip() and home.strip() else None


def _norm(name: str, sport: str) -> str:
    if sport == "ncaam":
        name = trdlab_handoff._BASKETBALL_SCHOOLS.get(name, name)
    return trdlab_handoff._normalize(name)


def load_ledger(path: pathlib.Path = LEDGER) -> dict[str, list[dict[str, Any]]]:
    """Moneyline snapshots per ledger fixture, each tagged with its source."""
    fixtures: dict[str, list[dict[str, Any]]] = {}
    if not path.exists():
        return fixtures
    with path.open(encoding="utf-8") as handle:
        for line in handle:
            line = line.strip()
            if not line:
                continue
            try:
                record = json.loads(line)
            except ValueError:
                continue
            source = str(record.get("source") or "")
            for snap in record.get("snapshots") or []:
                if snap.get("market_type") != "moneyline":
                    continue
                probs = snap.get("no_vig_probabilities") or {}
                observed = _time(snap.get("observed_at"))
                if observed is None or not isinstance(probs.get("h"), (int, float)) \
                        or not isinstance(probs.get("a"), (int, float)):
                    continue
                key = f"{snap.get('competition')}|{snap.get('fixture_id')}"
                fixtures.setdefault(key, []).append({
                    "competition": snap.get("competition"), "source": source, "observed": observed,
                    "kickoff": _time(snap.get("kickoff")),
                    "home": ((snap.get("participants") or {}).get("home") or {}).get("name") or "",
                    "away": ((snap.get("participants") or {}).get("away") or {}).get("name") or "",
                    "h": float(probs["h"]), "a": float(probs["a"]),
                })
    return fixtures


def _index(fixtures: dict[str, list[dict[str, Any]]]) -> dict[str, list[tuple[datetime, str, str, list]]]:
    by_comp: dict[str, list[tuple[datetime, str, str, list]]] = {}
    for snaps in fixtures.values():
        first = snaps[0]
        if first["kickoff"] is None:
            continue
        by_comp.setdefault(first["competition"], []).append(
            (first["kickoff"], trdlab_handoff._normalize(first["home"]),
             trdlab_handoff._normalize(first["away"]), snaps))
    return by_comp


def _find(index, competition: str, kickoff: datetime, home: str, away: str):
    """The one ledger fixture for this game and whether its sides are reversed."""
    found = []
    for ko, h, a, snaps in index.get(competition, []):
        if abs(ko - kickoff) > KICKOFF_TOLERANCE:
            continue
        if trdlab_handoff._compatible(h, home) and trdlab_handoff._compatible(a, away):
            found.append((snaps, False))
        elif trdlab_handoff._compatible(h, away) and trdlab_handoff._compatible(a, home):
            found.append((snaps, True))
    return found[0] if len(found) == 1 else None


def movement(row: dict[str, Any], sport: str, index) -> dict[str, Any] | None:
    """One graded pick's price movement toward the model, or None if unreadable."""
    if str(row.get("result")) not in ("win", "loss"):
        return None
    made, kickoff = _time(row.get("forecast_generated_at")), _time(row.get("starts_at"))
    sides = _side_names(row.get("event_name"))
    model = row.get("probability_pct")
    if made is None or kickoff is None or sides is None or not isinstance(model, (int, float)):
        return None
    if made >= kickoff:
        return None
    away, home = sides
    selection = str(row.get("selection") or "")
    if selection == home:
        picked_home = True
    elif selection == away:
        picked_home = False
    else:
        return None
    match = _find(index, COMPETITIONS[sport], kickoff, _norm(home, sport), _norm(away, sport))
    if match is None:
        return None
    snaps, reversed_sides = match
    side = "h" if picked_home != reversed_sides else "a"
    window = [s for s in snaps if made <= s["observed"] < kickoff]
    by_source: dict[str, list[dict[str, Any]]] = {}
    for snap in window:
        by_source.setdefault(snap["source"], []).append(snap)
    if not by_source:
        return None
    # The source that priced the game most often in the window; ties go to the
    # name, so the choice never depends on file order.
    chosen = max(sorted(by_source), key=lambda s: len(by_source[s]))
    prices = sorted(by_source[chosen], key=lambda s: s["observed"])
    if len(prices) < 2 or prices[-1]["observed"] <= prices[0]["observed"]:
        return None
    first, last = prices[0][side], prices[-1][side]
    model_p = float(model) / 100.0
    if model_p == first:
        return None   # the model sat on the price: no direction to move toward
    direction = 1.0 if model_p > first else -1.0
    return {"day": kickoff.date().isoformat(), "toward": (last - first) * direction,
            "gap": abs(model_p - first),
            "hours": (prices[-1]["observed"] - prices[0]["observed"]).total_seconds() / 3600.0}


def _interval(rows: list[dict[str, Any]]) -> list[float] | None:
    """95% range of the mean move, resampling whole game days.

    Games on one day share news and market moods, so they are resampled
    together rather than as independent draws.
    """
    days: dict[str, list[float]] = {}
    for r in rows:
        days.setdefault(r["day"], []).append(r["toward"])
    blocks = list(days.values())
    if len(blocks) < 5:
        return None
    rng = random.Random(BOOTSTRAP_SEED)
    means = []
    for _ in range(BOOTSTRAP_DRAWS):
        total = count = 0
        for _ in blocks:
            block = blocks[rng.randrange(len(blocks))]
            total += sum(block)
            count += len(block)
        means.append(total / count)
    means.sort()
    lo, hi = means[int(0.025 * len(means))], means[int(0.975 * len(means)) - 1]
    return [round(lo * 100, 1), round(hi * 100, 1)]


def _group(rows: list[dict[str, Any]]) -> dict[str, Any] | None:
    if not rows:
        return None
    n = len(rows)
    toward = sum(1 for r in rows if r["toward"] > 1e-9)
    away = sum(1 for r in rows if r["toward"] < -1e-9)
    return {"games": n, "toward": toward, "away": away, "unchanged": n - toward - away,
            "toward_pct": round(toward / n * 100, 1), "away_pct": round(away / n * 100, 1),
            "mean_points": round(statistics.fmean(r["toward"] for r in rows) * 100, 2),
            "confidence_interval_points": _interval(rows)}


def summarise(rows: Iterable[dict[str, Any]], sport: str, index) -> dict[str, Any]:
    read = [m for m in (movement(r, sport, index) for r in rows) if m is not None]
    overall = _group(read)
    big = _group([r for r in read if r["gap"] >= BIG_GAP])
    return {
        "available": bool(overall) and overall["games"] >= MIN_GAMES,
        "minimum_games": MIN_GAMES,
        "all": overall,
        "far_apart": big,
        "far_apart_points": round(BIG_GAP * 100),
        "median_hours_tracked": (round(statistics.median(r["hours"] for r in read), 1) if read else None),
        "basis": "No-vig win chance for the picked side, from one consensus source per game: "
                 "the first price recorded after the forecast was made against the last before kickoff.",
    }


def build(document: dict[str, Any] | None, ledger_path: pathlib.Path = LEDGER) -> dict[str, Any]:
    """Per sport, for the browser. Never raises: a broken input shows no block."""
    try:
        index = _index(load_ledger(ledger_path))
        sports = ((document or {}).get("scorecard") or {}).get("sports") or {}
        return {sport: summarise((sports.get(sport) or {}).get("recent") or [], sport, index)
                for sport in COMPETITIONS}
    except Exception as error:  # noqa: BLE001 -- the deploy must not fail on a grading extra
        print(f"line movement skipped: {error}")
        return {}


if __name__ == "__main__":
    print(json.dumps(build(trdlab_handoff.load()), indent=2))
