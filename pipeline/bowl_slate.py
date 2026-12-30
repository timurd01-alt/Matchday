"""Bowl season: every FBS postseason game, for the CFP Playoff tab's Bowls section.

Source: CollegeFootballData's `/games` endpoint (seasonType=postseason rows),
which `confirmed_finals.py` already requests for final scores, so the slate
costs no extra provider call. Only facts are kept: the two teams, kickoff,
whether the time is set, the final score once the game is complete, the bowl's
name (CFBD's `notes`) and its stadium. CFBD's terms allow factual API data to
be displayed inside a larger product; the raw response is never published.

CFBD names schools ("Penn State"); each is mapped to the rated name Matchday
uses ("Penn State Nittany Lions") with the same matcher the game archive uses,
which refuses any short name two rated teams would both claim. A team it
cannot place keeps CFBD's name and the page shows no rating-based chance for it.

Writes `<out>/bowls_ncaaf.json` from a saved list of CFBD rows. A failure
never fails the deploy.

    python bowl_slate.py _site cfbd_postseason.json
"""
from __future__ import annotations

import datetime as dt
import json
import pathlib
import sys

SOURCE = "CollegeFootballData (public facts)"
# Army-Navy is a regular-season game played after the conference championships.
NOT_A_BOWL = {frozenset({"Army", "Navy"})}
PLAYOFF_WORDS = ("College Football Playoff", "CFP ")


def _kickoff(value) -> str | None:
    try:
        moment = dt.datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    except ValueError:
        return None
    return moment.astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%MZ")


def _playoff_round(notes: str) -> str | None:
    notes = str(notes or "")
    return notes if any(word in notes for word in PLAYOFF_WORDS) else None


def _bowl_name(notes: str) -> str | None:
    notes = str(notes or "").strip()
    return notes or None


def build(season: int, rated: list[str], rows: list[dict]) -> dict:
    import archive_backfill
    games = [r for r in rows if isinstance(r, dict) and r.get("seasonType") == "postseason"
             and r.get("homeClassification", "fbs") == "fbs" and r.get("awayClassification", "fbs") == "fbs"]
    shorts = sorted({str(r.get(side) or "") for r in games for side in ("homeTeam", "awayTeam")} - {""})
    mapped = archive_backfill.handoff_name_map(rated, shorts)
    full_for = {short: full for full, short in mapped.items() if short in shorts}
    out = []
    for r in games:
        home, away = str(r.get("homeTeam") or ""), str(r.get("awayTeam") or "")
        if not home or not away or frozenset({home, away}) in NOT_A_BOWL:
            continue
        done = r.get("completed") is True
        playoff = _playoff_round(r.get("notes"))
        game = {
            "id": f"cfbd-{r.get('id')}",
            "kickoff": _kickoff(r.get("startDate")),
            "time_tbd": bool(r.get("startTimeTBD")),
            "home": full_for.get(home, home), "away": full_for.get(away, away),
            "rated": [home in full_for, away in full_for],
            "playoff_round": playoff, "state": "final" if done else "pre",
            "home_score": r.get("homePoints") if done else None,
            "away_score": r.get("awayPoints") if done else None,
        }
        if not playoff:
            game["bowl"] = _bowl_name(r.get("notes"))
            game["stadium"] = str(r.get("venue") or "").strip() or None
        out.append(game)
    out.sort(key=lambda g: (g["kickoff"] or "9999", g["home"]))
    return {"season": season, "read_at": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%MZ"),
            "source": SOURCE, "games": out}


def _rated_names(snapshot: dict) -> list[str]:
    return [t["name"] for t in (snapshot.get("MATCHDAY_CFB_RANKINGS") or {}).get("rankings") or [] if t.get("name")]


def main(argv: list[str]) -> int:
    out = pathlib.Path(argv[1] if len(argv) > 1 else "_site")
    rows_file = pathlib.Path(argv[2] if len(argv) > 2 else "cfbd_postseason.json")
    try:
        saved = json.loads(rows_file.read_text(encoding="utf-8"))
        import build_static_pages
        snapshot = build_static_pages.load_snapshot()
        slate = build(int(saved["season"]), _rated_names(snapshot), saved["rows"])
    except Exception as error:  # the section is optional; the deploy is not
        print(f"bowl slate not built: {type(error).__name__}: {error}")
        return 0
    out.mkdir(parents=True, exist_ok=True)
    (out / "bowls_ncaaf.json").write_text(json.dumps(slate, ensure_ascii=False, separators=(",", ":")),
                                          encoding="utf-8", newline="\n")
    print(f"bowl slate: {len(slate['games'])} games, {sum(all(g['rated']) for g in slate['games'])} fully rated,"
          f" {sum(1 for g in slate['games'] if g.get('bowl'))} named")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
