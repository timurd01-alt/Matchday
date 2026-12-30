"""Keep Matchday's game archive private: rebuilt from CFBD/CBBD, never committed.

CFBD's and CBBD's terms allow showing reasonable portions of their data on a
site but forbid a standalone dataset, bulk download or mirror, and this
repository is public. So `archive/` is gitignored. The publisher keeps it in
its private Actions cache and calls this before building the pages that read
it (team form, last season on the team pages):

* a season partition the cache lacks (first run, or an evicted cache) is
  rebuilt from the provider's own `/games` rows, a handful of quota-checked
  calls for the current and previous season of both sports;
* every run then archives the finished games already in `data_<comp>.json`,
  which costs no call at all.

A failure here never stops the publish: the pages just show less history.
"""
from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
import json
import os
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))

import game_archive  # noqa: E402

UTC = timezone.utc
PREFIX = {"ncaaf": "cfbd", "ncaam": "cbbd"}
SOURCE = {"ncaaf": "CollegeFootballData", "ncaam": "CollegeBasketballData"}


def season_labels(comp: str, today: date) -> list[str]:
    """This season and the one before, as the archive labels them ("2026-27")."""
    current = game_archive.season_for(comp, today.isoformat())
    start = int(current[:4])
    return [current, f"{start - 1}-{str(start)[-2:]}"]


def to_match(comp: str, row: dict) -> dict | None:
    """One provider `/games` row as the build-payload shape normalize_match reads."""
    if not isinstance(row, dict) or not row.get("id"):
        return None
    final = row.get("completed") is True if comp == "ncaaf" else str(row.get("status")).lower() == "final"
    home, away = row.get("homeTeam"), row.get("awayTeam")
    h, a = row.get("homePoints"), row.get("awayPoints")
    if not final or not home or not away or type(h) is not int or type(a) is not int:
        return None
    try:
        kick = datetime.fromisoformat(str(row.get("startDate")).replace("Z", "+00:00")).astimezone(UTC)
    except ValueError:
        return None
    return {
        "id": f"{PREFIX[comp]}-{row['id']}", "provider_id": row["id"],
        "kickoff": kick.strftime("%Y-%m-%dT%H:%M:%SZ"), "status": "FINISHED",
        "stage": "Postseason" if row.get("seasonType") == "postseason" else "Regular",
        "venue": row.get("venue") or "", "home": {"name": home}, "away": {"name": away},
        "score": {"home": h, "away": a}, "data_source": SOURCE[comp],
    }


def windows(comp: str, label: str, today: date) -> list[dict]:
    """The `/games` queries that cover one season, each under CBBD's 3,000-row cap."""
    start = int(label[:4])
    if comp == "ncaaf":
        return [{"year": start, "seasonType": "both", "classification": "fbs"}]
    edges = [date(start, 10, 1), date(start, 12, 20), date(start + 1, 2, 10), date(start + 1, 5, 1)]
    out = []
    for lo, hi in zip(edges, edges[1:]):
        if lo > today:
            break
        out.append({"season": start + 1,
                    "startDateRange": f"{lo.isoformat()}T00:00:00Z",
                    "endDateRange": f"{min(hi, today + timedelta(days=1)).isoformat()}T00:00:00Z"})
    return out


def adapter_for(comp: str, today: date):
    from provider_adapters import CollegeBasketballDataAdapter, CollegeFootballDataAdapter
    key = os.getenv(PREFIX[comp].upper() + "_KEY")
    if not key:
        return None
    cls = CollegeFootballDataAdapter if comp == "ncaaf" else CollegeBasketballDataAdapter
    return cls(key, today=today)


def rebuild_season(comp: str, label: str, today: date, adapter=None) -> int:
    """Fill a missing season partition from the provider. Returns rows added."""
    adapter = adapter or adapter_for(comp, today)
    if adapter is None:
        print(f"{comp} {label}: no API key, season left empty")
        return 0
    matches = []
    for params in windows(comp, label, today):
        rows = adapter._get("/games", params)
        matches += [m for m in (to_match(comp, r) for r in rows or []) if m]
    result = game_archive.record_build(comp, matches, SOURCE[comp])
    return int(result.get("added", 0))


def main(today: date | None = None) -> int:
    today = today or datetime.now(UTC).date()
    for comp in ("ncaaf", "ncaam"):
        for label in season_labels(comp, today):
            if game_archive.partition_path("games", comp, label).exists():
                continue
            try:
                print(f"{comp} {label}: rebuilt {rebuild_season(comp, label, today)} game(s) from {SOURCE[comp]}")
            except Exception as exc:  # noqa: BLE001 - the publish must go on
                print(f"::warning::{comp} {label}: not rebuilt ({type(exc).__name__}: {exc})")
        path = Path(f"data_{comp}.json")
        if path.exists():
            matches = json.loads(path.read_text(encoding="utf-8")).get("matches") or []
            result = game_archive.record_build(comp, matches)
            print(f"{comp}: {result.get('added', 0)} new final(s) archived from the published data")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
