"""The market's chance for basketball games whose pick was locked without one.

The Odds API does not list every college basketball game, and bought none on
some November days, so those games had a dash under Market on a team's page.
CollegeBasketballData's `/lines` (a licensed source) carries a pregame
moneyline for most of them.

One number per game is kept, the home side's chance with the bookmaker's
margin removed, in the private archive (`archive/lines/`, never committed).
The team page shows it only where the lock holds no market number. Locks, the
scorecard and every model-against-market comparison are untouched.

Neutral-site games are left out: checked 2026-12-22 against 508 prices frozen
at the lock, 15 of the 16 lines that were clearly wrong had the two teams
swapped at a neutral site. A dash beats a number for the wrong team.
"""
from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
import json
from pathlib import Path
import re

import game_archive

ROOT = Path("archive/lines")
BOOKS = ("draftkings", "draft kings", "bovada")
BACK_DAYS, AHEAD_DAYS = 4, 3


def lines_path(label: str, root: Path = ROOT) -> Path:
    return Path(root) / "ncaam" / f"{label}.json"


def load(label: str, root: Path = ROOT) -> dict[str, float]:
    """{provider game id: home side's chance in percent}. Empty when unreadable."""
    try:
        rows = json.loads(lines_path(label, root).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}
    return rows if isinstance(rows, dict) else {}


def provider_id(game_id: object) -> str:
    """The provider's own number in an archive id: "cbbd-377909" -> "377909"."""
    match = re.fullmatch(r"(?:cbbd|ncaam)-(\d+)", str(game_id or ""))
    return match.group(1) if match else ""


def _implied(american: object) -> float | None:
    try:
        value = float(american)
    except (TypeError, ValueError):
        return None
    if value >= 100:
        return 100 / (value + 100)
    return -value / (100 - value) if value <= -100 else None


def home_chance(row: dict) -> float | None:
    """One `/lines` row as the home side's chance, or None if it cannot be trusted."""
    books = {str(line.get("provider") or "").lower(): line for line in row.get("lines") or []}
    for book in BOOKS:
        line = books.get(book)
        if not line:
            continue
        home, away = _implied(line.get("homeMoneyline")), _implied(line.get("awayMoneyline"))
        # Two real prices add up to a little over one; anything else is a broken line.
        if home is None or away is None or not 1 < home + away < 1.15:
            continue
        chance, spread = 100 * home / (home + away), line.get("spread")
        # The favourite on the spread must be the favourite on the moneyline.
        if isinstance(spread, (int, float)) and abs(spread) >= 2 and (spread < 0) != (chance > 50):
            continue
        return round(chance, 1)
    return None


def refresh(adapter, label: str, today: date, root: Path = ROOT) -> int:
    """Read the lines around today (the whole season when nothing is stored yet)."""
    import private_archive
    stored = load(label, root)
    if stored:
        windows = [{"season": int(label[:4]) + 1,
                    "startDateRange": f"{(today - timedelta(days=BACK_DAYS)).isoformat()}T00:00:00Z",
                    "endDateRange": f"{(today + timedelta(days=AHEAD_DAYS)).isoformat()}T00:00:00Z"}]
    else:
        windows = private_archive.windows("ncaam", label, today + timedelta(days=AHEAD_DAYS - 1))
    before = dict(stored)
    for params in windows:
        # Only a game the schedule says is not at a neutral site is used.
        hosted = {str(g.get("id")) for g in adapter._get("/games", params) or [] if g.get("neutralSite") is False}
        for row in adapter._get("/lines", params) or []:
            key = str(row.get("gameId"))
            chance = home_chance(row) if key in hosted else None
            if chance is not None:
                stored[key] = chance
    if stored != before:
        path = lines_path(label, root)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(stored, sort_keys=True, separators=(",", ":")), encoding="utf-8")
    return len(stored) - len(before)


def main(today: date | None = None) -> int:
    import private_archive
    today = today or datetime.now(timezone.utc).date()
    label = game_archive.season_for("ncaam", today.isoformat())
    try:
        adapter = private_archive.adapter_for("ncaam", today)
        if adapter is None:
            print("market lines: no API key, nothing read")
        else:
            print(f"market lines: {refresh(adapter, label, today)} new game(s), {len(load(label))} held")
    except Exception as exc:  # noqa: BLE001 - the publish must go on
        print(f"::warning::market lines not updated ({type(exc).__name__}: {exc})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
