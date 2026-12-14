"""Refresh only confirmed finals for published fixtures through CFBD and CBBD."""
from datetime import datetime, timedelta, timezone
import json
import os
from pathlib import Path

from provider_adapters import CollegeBasketballDataAdapter, CollegeFootballDataAdapter, normalized_score
import provider_quota

UTC = timezone.utc


def start(game):
    try:
        return datetime.fromisoformat(game["kickoff"].replace("Z", "+00:00")).astimezone(UTC)
    except (KeyError, AttributeError, ValueError):
        return None


def pending(game, now):
    t = start(game)
    return (game.get("status") in ("UPCOMING", "LIVE") and t is not None
            and now - timedelta(days=10) <= t <= now - timedelta(hours=2))


def merge_finals(games, rows, sport, now):
    prefix = "cfbd" if sport == "ncaaf" else "cbbd"
    by_id = {f"{prefix}-{r['id']}": r for r in rows if isinstance(r, dict) and r.get("id")}
    count = 0
    for game in games:
        if not pending(game, now):
            continue
        row = by_id.get(game.get("id"))
        if not row:
            continue
        final = row.get("completed") is True if sport == "ncaaf" else str(row.get("status")).lower() == "final"
        if not final:
            continue
        # An exact fixture ID plus both team names prevents a recycled or
        # corrected ID from silently attaching another game's score.
        if any(not row.get(side + "Team") or row[side + "Team"] !=
               (game.get(side) or {}).get("name") for side in ("home", "away")):
            continue
        h, a = row.get("homePoints"), row.get("awayPoints")
        if any(type(v) is not int or v < 0 for v in (h, a)) or h == a:
            continue
        game.update(status="FINISHED", score=normalized_score(h, a, True))
        count += 1
    return count


def refresh(sport, data, now):
    due = [m for m in data["matches"] if pending(m, now)]
    if not due:
        return 0
    provider = "cfbd" if sport == "ncaaf" else "cbbd"
    key = os.getenv(provider.upper() + "_KEY")
    if not key:
        print(f"{sport}: no API key, keeping published results")
        return 0
    # These accounts share a monthly allowance. Respect both ledgers, even
    # when only one sport has a final due. Never bootstrap a missing balance.
    ledger = provider_quota._load_state()
    for name in ("cfbd", "cbbd"):
        if type(ledger.get(name, {}).get("remaining")) is not int:
            print(f"{sport}: missing quota receipt, keeping published results")
            return 0
        provider_quota.check(name)
    if sport == "ncaam":
        adapter = CollegeBasketballDataAdapter(key, today=now.date())
        params = {"season": adapter.season,
                  "startDateRange": (now - timedelta(days=11)).strftime("%Y-%m-%dT00:00:00Z"),
                  "endDateRange": now.strftime("%Y-%m-%dT%H:%M:%SZ")}
    else:
        adapter = CollegeFootballDataAdapter(key, today=now.date())
        year = now.year - int(now.month < 3)
        params = {"year": year, "seasonType": "both", "classification": "fbs"}
    rows = adapter._get("/games", params)
    if not isinstance(rows, list):
        raise ValueError("Unexpected games response")
    return merge_finals(due, rows, sport, now)


def main():
    now = datetime.now(UTC)
    for sport in ("ncaaf", "ncaam"):
        path = Path(f"data_{sport}.json")
        data = json.loads(path.read_text(encoding="utf-8"))
        try:
            changed = refresh(sport, data, now)
        except Exception as exc:
            print(f"::warning::{sport}: {type(exc).__name__}, keeping existing results")
            continue
        print(f"{sport}: {changed} confirmed finals added")
        if changed:
            data["results_updated"] = now.isoformat()
            path.write_text(json.dumps(data), encoding="utf-8")


if __name__ == "__main__":
    main()
