"""Coldest, windiest and wettest football games for the Research tab.

`refresh` reads CFBD's /games/weather once a day in season (two calls, budget
tier 4) and keeps the rows in the private `archive/` cache: CFBD's terms allow
showing portions of the data, not mirroring it, so the full rows are never
published. `build <out>` joins them to the archived finals and writes only a
few games a list and scoring by wind to `<out>/research_weather_ncaaf.json`.
Neither step can fail a publish.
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
STORE = Path("archive/weather/ncaaf")
SHOWN = 8
BANDS = ("0–4", "5–9", "10–14", "15–19", "20+")
# Outdoor games with an FBS team, 2021-2025, as [games, total points] per band.
# Totals only, from docs/research/2026-12-21-tier2-metrics.md's data; this
# season's games are added at build time.
PAST = ((1403, 76634), (1766, 96565), (832, 43535), (217, 11419), (71, 3639))
PAST_FROM = 2021


def season_year(today: date) -> int:
    return today.year if today.month >= 7 else today.year - 1


def due(path: Path, now: datetime) -> bool:
    """In season only, and once a day."""
    if now.month in (2, 3, 4, 5, 6, 7):
        return False
    try:
        read = datetime.fromisoformat(json.loads(path.read_text(encoding="utf-8"))["read_at"])
    except (OSError, ValueError, KeyError, TypeError):
        return True
    return now - read > timedelta(hours=20)


def refresh(now: datetime | None = None, adapter=None) -> int:
    now = now or datetime.now(UTC)
    year = season_year(now.date())
    path = STORE / f"{year}.json"
    if not due(path, now):
        return 0
    if adapter is None:
        from provider_adapters import CollegeFootballDataAdapter
        key = os.getenv("CFBD_KEY")
        if not key:
            print("weather: no API key, keeping the saved rows")
            return 0
        adapter = CollegeFootballDataAdapter(key, today=now.date())
    rows = []
    for kind in ("regular", "postseason"):
        got = adapter._get("/games/weather", {"year": year, "seasonType": kind})
        if not isinstance(got, list):
            raise ValueError("Unexpected weather response")
        rows += got
    if not rows:
        return 0
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps({"season": year, "read_at": now.isoformat(), "rows": rows}), encoding="utf-8")
    return len(rows)


def band(wind: float) -> int:
    return min(int(wind // 5), len(BANDS) - 1)


def number(value) -> float | None:
    return float(value) if isinstance(value, (int, float)) and not isinstance(value, bool) else None


def payload(season: int, rows: list[dict], finals: list[dict]) -> dict:
    by_id = {str(r["game_id"]).rsplit("-", 1)[-1]: r for r in finals if r.get("status") == "FINISHED"}
    games, totals = [], [list(p) for p in PAST]
    for w in rows:
        final = by_id.get(str(w.get("id")))
        if final is None or w.get("gameIndoors"):
            continue
        temp, wind = number(w.get("temperature")), number(w.get("windSpeed"))
        try:
            hs, as_ = int(final["home_score"]), int(final["away_score"])
        except (TypeError, ValueError):
            continue
        if wind is not None:
            totals[band(wind)][0] += 1
            totals[band(wind)][1] += hs + as_
        games.append({"date": final["date_utc"][:10], "home": final["home_name"], "away": final["away_name"],
                      "hs": hs, "as": as_, "temp": temp, "wind": wind,
                      "wet": number(w.get("precipitation")), "snow": bool(number(w.get("snowfall")))})

    def top(key, sign):
        have = [g for g in games if g[key] is not None and (key != "wet" or g[key] > 0)]
        return sorted(have, key=lambda g: (sign * g[key], g["date"], g["home"]))[:SHOWN]

    return {"season": season, "source": "CollegeFootballData", "games": len(games), "since": PAST_FROM,
            "coldest": top("temp", 1), "windiest": top("wind", -1), "wettest": top("wet", -1),
            "bands": [{"label": label, "games": n, "points": round(pts / n, 1) if n else None}
                      for label, (n, pts) in zip(BANDS, totals)]}


def build(out: Path, today: date | None = None) -> bool:
    today = today or datetime.now(UTC).date()
    year = season_year(today)
    saved = json.loads((STORE / f"{year}.json").read_text(encoding="utf-8"))
    label = f"{year}-{str(year + 1)[-2:]}"
    data = payload(year, saved["rows"], game_archive.read_partition(game_archive.partition_path("games", "ncaaf", label)))
    if len(data["coldest"]) < SHOWN:
        print("weather: too few finished games, nothing written")
        return False
    out.mkdir(parents=True, exist_ok=True)
    (out / "research_weather_ncaaf.json").write_text(
        json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8", newline="\n")
    print(f"weather: {data['games']} games joined")
    return True


def main(argv: list[str]) -> int:
    try:
        if argv[1:2] == ["refresh"]:
            print(f"weather: {refresh()} row(s) read")
        else:
            build(Path(argv[1] if len(argv) > 1 else "_site"))
    except Exception as error:  # noqa: BLE001 - the panel is optional; the publish is not
        print(f"::warning::weather games: {type(error).__name__}: {error}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
