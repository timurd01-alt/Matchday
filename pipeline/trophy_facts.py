"""What the Pick 'Em server needs to know about a finished game to award a trophy.

`refresh` runs once a day in season. It reads the season's /games and the AP poll
for each sport (about seven calls) and keeps, per game id, a few marks: overtime,
a neutral floor, a conference game, opening weekend, a bowl, a title game, an
unranked win over No. 1, a tournament game, the two conferences as numbers and the
two seeds. A buzzer-beater is read from the plays of close basketball games, one
call each, at most HORN_CALLS a run.

`build <out>` writes trophy-facts.js, which only the server reads (api/_trophies.js).
It names no team and holds no score or date, so it is not a list of games. Neither
step can fail a publish: without a fact the trophy waits.
"""
from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
import json
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))

from comebacks import MONTHS, due, played_on, rows_of, season_year  # noqa: E402

UTC = timezone.utc
STORE = Path("archive/trophies")
NAME = "trophy-facts.js"
HORN_CALLS = 60
# Keep in step with FLAGS in api/_trophies.js.
OVERTIME, NEUTRAL, CONFERENCE, OPENING, BOWL, TITLE, TOPPLED, TOURNAMENT, HORN = (1 << i for i in range(9))


def toppled(home: str, away: str, home_won: bool, ranks: dict[str, int] | None) -> bool:
    """An unranked team beat No. 1. `ranks` is the AP poll the game was played under."""
    if not ranks:
        return False
    winner, loser = (home, away) if home_won else (away, home)
    return ranks.get(loser) == 1 and winner not in ranks


def football_polls(weeks: list[dict]) -> dict[int, dict[str, int]]:
    """Regular-season week -> the AP poll that week was played under."""
    return {w["week"]: {r["school"]: r["rank"] for r in p["ranks"]}
            for w in weeks if w.get("seasonType") == "regular"
            for p in w.get("polls") or [] if p.get("poll") == "AP Top 25" and p.get("ranks")}


def football_facts(games: list[dict], weeks: list[dict]) -> dict[str, list]:
    polls, out = football_polls(weeks), {}
    for g in games:
        h, a = g.get("homePoints"), g.get("awayPoints")
        if g.get("completed") is not True or type(h) is not int or type(a) is not int or h == a:
            continue
        post = g.get("seasonType") == "postseason"
        stage = str((g.get("playoff") or {}).get("round") or "")
        title = post and "National Championship" in str(g.get("notes") or "")
        # Every postseason game but the title game and the campus first round is a bowl.
        bowl = post and not title and stage != "first_round" and "First Round" not in str(g.get("notes") or "")
        poll = polls.get(max(polls, default=0) if post else g.get("week"))
        bits = (OVERTIME * (len(g.get("homeLineScores") or []) > 4) | NEUTRAL * bool(g.get("neutralSite"))
                | CONFERENCE * bool(g.get("conferenceGame")) | OPENING * (not post and g.get("week") == 1)
                | BOWL * bowl | TITLE * title | TOPPLED * toppled(g["homeTeam"], g["awayTeam"], h > a, poll))
        out[str(g["id"])] = [bits, g.get("homeConference") or "", g.get("awayConference") or "", 0, 0]
    return out


def basketball_polls(rows: list[dict]) -> list[tuple[str, dict[str, int]]]:
    """(published, the AP poll) oldest first."""
    polls: dict[str, dict] = {}
    for r in rows:
        if r.get("ranking") and r.get("pollDate"):
            polls.setdefault(str(r["pollDate"])[:10], {})[r["team"]] = int(r["ranking"])
    return sorted(polls.items())


def basketball_facts(games: list[dict], rankings: list[dict]) -> dict[str, list]:
    polls, out = basketball_polls(rankings), {}
    for g in games:
        h, a = g.get("homePoints"), g.get("awayPoints")
        if str(g.get("status")).lower() != "final" or type(h) is not int or type(a) is not int or h == a:
            continue
        hc, ac, day = g.get("homeConference") or "", g.get("awayConference") or "", played_on(g["startDate"])
        poll = next((ranks for when, ranks in reversed(polls) if when <= day), None)
        ncaa = g.get("tournament") == "NCAA"
        bits = (OVERTIME * (len(g.get("homePeriodPoints") or []) > 2) | NEUTRAL * bool(g.get("neutralSite"))
                # CBBD sometimes leaves the flag off a meeting of two members.
                | CONFERENCE * (not ncaa and bool(g.get("conferenceGame") or (hc and hc == ac)))
                | TOPPLED * toppled(g["homeTeam"], g["awayTeam"], h > a, poll) | TOURNAMENT * ncaa)
        out[str(g["id"])] = [bits, hc, ac, (g.get("homeSeed") or 0) if ncaa else 0, (g.get("awaySeed") or 0) if ncaa else 0]
    return out


def at_the_horn(plays: list[dict], home: int, away: int) -> bool | None:
    """The winning basket went in with no time on the clock. None: the plays do
    not end on the final score, so they cannot say."""
    rows = [(p.get("period") or 1, p.get("secondsRemaining"), p.get("homeScore") or 0, p.get("awayScore") or 0) for p in plays]
    if not rows or rows[-1][2:] != (home, away):
        return None
    side, before = (1 if home > away else -1), 0
    for i, (_, left, h, a) in enumerate(rows):
        margin = side * (h - a)
        if margin > 0 and before <= 0 and all(side * (r[2] - r[3]) > 0 for r in rows[i:]):
            # Two points or more in one play: a basket, not a free throw.
            return left == 0 and rows[i][0] == rows[-1][0] and margin - before >= 2
        before = margin
    return False


def load(sport: str, year: int) -> dict:
    try:
        saved = json.loads((STORE / f"{sport}-{year}.json").read_text(encoding="utf-8"))
        return saved if isinstance(saved.get("facts"), dict) else {}
    except (OSError, ValueError, AttributeError):
        return {}


def refresh(sport: str, now: datetime | None = None, adapter=None) -> int:
    now = now or datetime.now(UTC)
    year = season_year(now.date())
    saved = load(sport, year)
    if not due(sport, saved, now):
        return len(saved.get("facts", {}))
    import private_archive
    adapter = adapter or private_archive.adapter_for(sport, now.date())
    if adapter is None:
        print(f"trophy facts: {sport}: no API key, keeping the saved rows")
        return len(saved.get("facts", {}))
    games = []
    for params in private_archive.windows(sport, f"{year}-{str(year + 1)[-2:]}", now.date()):
        games += rows_of(adapter._get("/games", params))
    horn = saved.get("horn", {})
    if sport == "ncaaf":
        facts = football_facts(games, rows_of(adapter._get("/rankings", {"year": year})))
    else:
        facts = basketball_facts(games, rows_of(adapter._get("/rankings", {"season": year + 1, "pollType": "ap"})))
        close = [g for g in games if str(g["id"]) in facts and str(g["id"]) not in horn
                 and g.get("homeConference") and g.get("awayConference") and abs(g["homePoints"] - g["awayPoints"]) <= 3]
        for g in sorted(close, key=lambda g: g["startDate"], reverse=True)[:HORN_CALLS]:
            try:
                found = at_the_horn(rows_of(adapter._get(f"/plays/game/{g['id']}")), g["homePoints"], g["awayPoints"])
            except Exception as error:  # noqa: BLE001 - the season's facts are still worth keeping
                print(f"trophy facts: plays stopped early ({type(error).__name__}: {error})")
                break
            # Plays can land after the final does: ask again for three days.
            if found is not None or now - datetime.fromisoformat(g["startDate"].replace("Z", "+00:00")) > timedelta(days=3):
                horn[str(g["id"])] = int(bool(found))
    if len(facts) < len(saved.get("facts", {})) * 0.9:
        raise ValueError(f"only {len(facts)} games against {len(saved['facts'])} on file; keeping those")
    STORE.mkdir(parents=True, exist_ok=True)
    (STORE / f"{sport}-{year}.json").write_text(
        json.dumps({"season": year, "read_at": now.isoformat(), "facts": facts, "horn": horn}), encoding="utf-8")
    return len(facts)


def pack(saved: dict) -> dict[str, list]:
    """Conferences become numbers, and trailing zeros are left off."""
    facts, horn = saved.get("facts", {}), saved.get("horn", {})
    number = {name: i for i, name in enumerate(sorted({c for row in facts.values() for c in row[1:3] if c}), 1)}
    out = {}
    for gid, (bits, hc, ac, hs, as_) in facts.items():
        row = [bits | HORN * horn.get(gid, 0), number.get(hc, 0), number.get(ac, 0), hs, as_]
        while len(row) > 1 and not row[-1]:
            row.pop()
        out[gid] = row
    return out


def build(out: Path, today: date | None = None) -> bool:
    year = season_year(today or datetime.now(UTC).date())
    data = {sport: pack(load(sport, year)) for sport in MONTHS}
    if not any(data.values()):
        print("trophy facts: nothing on file yet, nothing written")
        return False
    out.mkdir(parents=True, exist_ok=True)
    (out / NAME).write_text("/* Marks the Pick 'Em server awards trophies on. Data provided by CollegeFootballData.com and CollegeBasketballData.com. */\n"
                            "window.MATCHDAY_TROPHY_FACTS=" + json.dumps(data, separators=(",", ":")) + ";\n", encoding="utf-8", newline="\n")
    print("trophy facts: " + ", ".join(f"{sport} {len(rows)}" for sport, rows in data.items()))
    return True


def main(argv: list[str]) -> int:
    for step in MONTHS if argv[1:2] == ["refresh"] else [None]:
        try:
            if step:
                print(f"trophy facts: {step}: {refresh(step)} games on file")
            else:
                build(Path(argv[1] if len(argv) > 1 else "_site"))
        except Exception as error:  # noqa: BLE001 - trophies wait a day; the publish does not
            print(f"::warning::trophy facts: {type(error).__name__}: {error}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
