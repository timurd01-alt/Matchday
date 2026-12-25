"""The season's biggest comebacks for Research > Just for fun.

`refresh` runs once a day in season. Football reads CFBD's /games and /drives
(four calls) to find the winners that trailed by most; basketball reads only the
days since the last run from CBBD's /games/teams, which already states each
team's largest lead. Every new candidate is then checked play by play, one call
each, and kept only if the plays agree with the provider's own box: football at
the end of every quarter, basketball on the largest lead, both on the final.
Football drive scores alone are wrong in about 2% of games, so an unchecked
comeback is never shown.

What is kept lives in the private `archive/` cache and holds computed rows, not
plays. `build <out>` publishes six games a sport as a smoothed line, with no
player names, to `<out>/research_comebacks.json`. Neither step can fail a publish.
"""
from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
import json
import os
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))

UTC = timezone.utc
STORE = Path("archive/comebacks")
SHOWN = 6
CHECKED = 12        # candidates checked play by play, so a rejected one is replaced
SMALLEST = 10       # points: early in a season a smaller deficit is not a comeback story
MONTHS = {"ncaaf": (8, 9, 10, 11, 12, 1), "ncaam": (11, 12, 1, 2, 3, 4)}
REGULATION = {"ncaaf": 3600, "ncaam": 2400}
PERIOD = {"ncaaf": 900, "ncaam": 1200}


def season_year(today: date) -> int:
    return today.year if today.month >= 7 else today.year - 1


def when(text) -> datetime:
    return datetime.fromisoformat(str(text).replace("Z", "+00:00")).astimezone(UTC)


def played_on(text) -> str:
    """The day it was played in the United States: a late kickoff is the next day in UTC."""
    return (when(text) - timedelta(hours=6)).date().isoformat()


def clean(rows: list[tuple], home: int, away: int) -> list[tuple]:
    """(second, home, away, period) rows without the scores that cannot be right:
    above the final, or above what the following plays show."""
    out: list[tuple] = []
    rows = [r for r in rows if r[1] <= home and r[2] <= away]
    for i, row in enumerate(rows):
        if out and (row[1] < out[-1][1] or row[2] < out[-1][2]):
            later = rows[i:i + 6]
            if sum(r[1] >= out[-1][1] and r[2] >= out[-1][2] for r in later) > len(later) // 2:
                continue
            while out and (out[-1][1] > row[1] or out[-1][2] > row[2]):
                out.pop()
        out.append(row)
    return out


def line(sport: str, path: list, down: int, low_at: int, final: int, end: int) -> list[list]:
    """The few points the page draws a curve through. The lowest point and the
    final margin are exact; scores close together are folded into one."""
    if sport == "ncaaf":
        pts = [[t, m] for t, m in path if 0 < t < end]
    else:
        def at(second):
            margin = 0
            for t, m in path:
                if t > second:
                    break
                margin = m
            return margin
        pts = [[t, sum(at(t + i) for i in range(-45, 45, 5)) / 18] for t in range(90, end - 60, 90)]
    clear = 0 if sport == "ncaaf" else 80
    pts = [p for p in pts if abs(p[0] - low_at) > clear]
    pts = sorted([[0, 0], *pts, [low_at, -down], [end, final]], key=lambda p: p[0])
    gap = 150 if sport == "ncaaf" else 30
    for i in range(len(pts) - 2, 0, -1):
        if pts[i][0] != low_at and pts[i + 1][0] - pts[i][0] < gap:
            del pts[i]
    if sport == "ncaaf":
        for i in range(1, len(pts) - 1):
            before, after = pts[i - 1][0], pts[i + 1][0]
            if pts[i][0] != low_at and pts[i][0] - before < 200:
                pts[i][0] = min(before + 200, (before + after) / 2)
    return [[round(t), round(m, 1)] for t, m in pts]


def record(sport: str, game: dict, rows: list[tuple]) -> dict | None:
    """One comeback from its (second, home, away, period) rows."""
    home, away = game["home_score"], game["away_score"]
    rows = clean(rows, home, away)
    if not rows or home == away:
        return None
    side = 1 if home > away else -1
    low = min(rows, key=lambda r: side * (r[1] - r[2]))
    down = -side * (low[1] - low[2])
    if down <= 0 or low[3] > REGULATION[sport] // PERIOD[sport]:
        return None
    path = [[0, 0]]
    for r in rows:
        margin = side * (r[1] - r[2])
        if margin != path[-1][1]:
            path.append([max(r[0], path[-1][0]), margin])
    end = REGULATION[sport] + (100 if game["overtime"] else 0)
    names = (game["home"], game["away"]) if side > 0 else (game["away"], game["home"])
    return {"id": game["id"], "win": names[0], "lose": names[1], "ws": max(home, away), "ls": min(home, away),
            "date": game["date"], "down": down, "at": sorted(low[1:3]), "left": low[3] * PERIOD[sport] - low[0],
            "sec": low[0], "period": low[3], "ot": game["overtime"],
            "path": line(sport, path, down, low[0], abs(home - away), end)}


# --- football -------------------------------------------------------------

def football_candidates(games: list[dict], drives: list[dict]) -> list[tuple[int, dict]]:
    by_game: dict = {}
    for d in drives:
        by_game.setdefault(d["gameId"], []).append(d)
    out = []
    for g in games:
        h, a = g.get("homePoints"), g.get("awayPoints")
        if (g.get("completed") is not True or type(h) is not int or type(a) is not int or h == a
                or "fbs" not in (g.get("homeClassification"), g.get("awayClassification"))
                or not g.get("homeLineScores") or not g.get("awayLineScores")):
            continue
        rows = []
        for d in sorted(by_game.get(g["id"], []), key=lambda d: d.get("driveNumber") or 0):
            o, x = d.get("startOffenseScore") or 0, d.get("startDefenseScore") or 0
            rows.append((0, o, x, 1) if d.get("isHomeOffense") else (0, x, o, 1))
        rows = clean(rows, h, a)
        if rows:
            side = 1 if h > a else -1
            out.append((max(-side * (r[1] - r[2]) for r in rows), {
                "id": g["id"], "home": g["homeTeam"], "away": g["awayTeam"], "home_score": h, "away_score": a,
                "date": played_on(g["startDate"]), "overtime": len(g["homeLineScores"]) > 4,
                "lines": [g["homeLineScores"], g["awayLineScores"]], "week": g["week"], "kind": g["seasonType"]}))
    return sorted(out, key=lambda c: (-c[0], c[1]["date"], str(c[1]["id"])))


def football_record(game: dict, plays: list[dict]) -> dict | None:
    rows = []
    for p in sorted((p for p in plays if str(p.get("gameId")) == str(game["id"])),
                    key=lambda p: (p.get("driveNumber") or 0, p.get("playNumber") or 0)):
        o, x, q, c = p.get("offenseScore") or 0, p.get("defenseScore") or 0, p.get("period") or 1, p.get("clock") or {}
        second = 3600 if q > 4 else q * 900 - (c.get("minutes") or 0) * 60 - (c.get("seconds") or 0)
        rows.append((second, o, x, q) if p.get("offense") == game["home"] else (second, x, o, q))
    home, away = game["lines"]
    if sum(home) != game["home_score"] or sum(away) != game["away_score"]:
        return None
    kept = clean(rows, game["home_score"], game["away_score"])
    for q in (1, 2, 3):
        quarter = [r for r in kept if r[3] == q]
        if not quarter or tuple(quarter[-1][1:3]) != (sum(home[:q]), sum(away[:q])):
            return None
    return record("ncaaf", game, rows)


# --- basketball -----------------------------------------------------------

def basketball_candidates(rows: list[dict], now: datetime) -> list[tuple[int, dict]]:
    out = {}
    for r in rows:
        # These rows carry no status, and a game in progress would look like a final.
        if now - when(r["startDate"]) < timedelta(hours=5):
            continue
        mine, theirs = (r.get("teamStats") or {}).get("points") or {}, (r.get("opponentStats") or {}).get("points") or {}
        a, b, lead = mine.get("total"), theirs.get("total"), mine.get("largestLead")
        # A conference on both sides keeps this to Division I.
        if not (r.get("conference") and r.get("opponentConference") and a and b and lead) or a >= b:
            continue
        host = bool(r.get("isHome"))
        out[r["gameId"]] = (int(lead), {
            "id": r["gameId"], "home": r["team"] if host else r["opponent"], "away": r["opponent"] if host else r["team"],
            "home_score": a if host else b, "away_score": b if host else a, "date": played_on(r["startDate"]),
            "overtime": len(theirs.get("byPeriod") or []) > 2})
    return sorted(out.values(), key=lambda c: (-c[0], c[1]["date"], str(c[1]["id"])))


def basketball_record(game: dict, lead: int, plays: list[dict]) -> dict | None:
    rows = []
    for p in plays:
        q = p.get("period") or 1
        second = 2400 if q > 2 else q * 1200 - (p.get("secondsRemaining") or 0)
        rows.append((second, p.get("homeScore") or 0, p.get("awayScore") or 0, q))
    if not rows or rows[-1][1:3] != (game["home_score"], game["away_score"]):
        return None
    found = record("ncaam", game, rows)
    return found if found and found["down"] == lead else None


# --- the two steps --------------------------------------------------------

def load(sport: str, year: int) -> dict:
    try:
        saved = json.loads((STORE / f"{sport}-{year}.json").read_text(encoding="utf-8"))
        return saved if isinstance(saved.get("checked"), dict) else {}
    except (OSError, ValueError, AttributeError):
        return {}


def due(sport: str, saved: dict, now: datetime) -> bool:
    if now.month not in MONTHS[sport]:
        return False
    try:
        return now - datetime.fromisoformat(saved["read_at"]) > timedelta(hours=20)
    except (KeyError, TypeError, ValueError):
        return True


def rows_of(answer) -> list:
    if not isinstance(answer, list):
        raise ValueError("Unexpected comeback response")
    return answer


def refresh(sport: str, now: datetime | None = None, adapter=None) -> int:
    """Read what is new and check it. Returns the comebacks on file."""
    now = now or datetime.now(UTC)
    year = season_year(now.date())
    saved = load(sport, year)
    if not due(sport, saved, now):
        return len(shown(saved))
    if adapter is None:
        import private_archive
        adapter = private_archive.adapter_for(sport, now.date())
        if adapter is None:
            print(f"comebacks: {sport}: no API key, keeping the saved rows")
            return len(shown(saved))
    if sport == "ncaaf":
        games, drives = [], []
        for kind in ("regular", "postseason"):
            games += rows_of(adapter._get("/games", {"year": year, "seasonType": kind, "classification": "fbs"}))
            drives += rows_of(adapter._get("/drives", {"year": year, "seasonType": kind, "classification": "fbs"}))
        candidates = football_candidates(games, drives)
    else:
        first, last = date(year, 11, 1), now.date() + timedelta(days=1)
        # Three days again each time: a late box score lands after the game does.
        start = max(first, date.fromisoformat(saved["read_at"][:10]) - timedelta(days=3)) if saved.get("read_at") else first
        rows = []
        while start < last:
            end = min(start + timedelta(days=10), last)
            rows += rows_of(adapter._get("/games/teams", {"season": year + 1, "startDateRange": start.isoformat(),
                                                          "endDateRange": end.isoformat()}))
            start = end
        pool = {str(g["id"]): (lead, g) for lead, g in saved.get("pool", [])}
        pool.update({str(g["id"]): (lead, g) for lead, g in basketball_candidates(rows, now)})
        candidates = sorted(pool.values(), key=lambda c: (-c[0], c[1]["date"], str(c[1]["id"])))[:40]
    checked, old = {}, saved.get("checked", {})
    for lead, game in candidates[:CHECKED]:
        if lead < SMALLEST:
            break
        key, seen = str(game["id"]), [lead, game["home_score"], game["away_score"]]
        if old.get(key, {}).get("seen") == seen:
            checked[key] = old[key]
            continue
        if sport == "ncaaf":
            row = football_record(game, rows_of(adapter._get("/plays", {
                "year": year, "week": game["week"], "seasonType": game["kind"], "team": game["home"]})))
        else:
            row = basketball_record(game, lead, rows_of(adapter._get(f"/plays/game/{key}")))
        if row is None:
            print(f"comebacks: {sport} game {key}: the plays do not match the box, left out")
        checked[key] = {"seen": seen, "row": row}
    saved = {"season": year, "read_at": now.isoformat(), "checked": checked}
    if sport == "ncaam":
        saved["pool"] = candidates
    STORE.mkdir(parents=True, exist_ok=True)
    (STORE / f"{sport}-{year}.json").write_text(json.dumps(saved), encoding="utf-8")
    return len(shown(saved))


def shown(saved: dict) -> list[dict]:
    rows = [c["row"] for c in saved.get("checked", {}).values() if c.get("row") and c["row"]["down"] >= SMALLEST]
    return sorted(rows, key=lambda r: (-r["down"], r["date"], r["win"]))[:SHOWN]


def build(out: Path, today: date | None = None) -> bool:
    year = season_year(today or datetime.now(UTC).date())
    data = {"season": year, "source": "CollegeFootballData, CollegeBasketballData"}
    for sport in MONTHS:
        rows = shown(load(sport, year))
        if len(rows) == SHOWN:
            data[sport] = [{k: v for k, v in r.items() if k != "id"} for r in rows]
    if not any(sport in data for sport in MONTHS):
        print("comebacks: nothing on file yet, nothing written")
        return False
    out.mkdir(parents=True, exist_ok=True)
    (out / "research_comebacks.json").write_text(
        json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8", newline="\n")
    print("comebacks: " + ", ".join(f"{s} {data[s][0]['win']} from {data[s][0]['down']} down" for s in MONTHS if s in data))
    return True


def main(argv: list[str]) -> int:
    for step in MONTHS if argv[1:2] == ["refresh"] else [None]:
        try:
            if step:
                print(f"comebacks: {step}: {refresh(step)} on file")
            else:
                build(Path(argv[1] if len(argv) > 1 else "_site"))
        except Exception as error:  # noqa: BLE001 - the panel is optional; the publish is not
            print(f"::warning::comebacks: {type(error).__name__}: {error}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
