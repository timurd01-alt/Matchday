"""Do tomorrow's games have picks? Reads the live site, the way a visitor does.

Picks ship once a week from the owner's PC. On 2026-12-20 the basketball picks
ran out and the next ship had not happened: the board showed no forecast on any
game for a day, and nothing said so, because every other check asks whether the
site is up or the scores are in. `.github/workflows/uptime.yml` runs this
beside the site check and opens a "Picks are out of date" issue (GitHub emails
the owner), closed again by the next passing run.

    python pipeline/picks_check.py            # exit 0 = fine, 1 = needs a ship

Silent when there is nothing to say: no games ahead, or the ordinary one or two
the engine does not cover (about 2% of games). It fetches only Matchday's own
published files, so it costs no provider quota. If the site cannot be read it
says nothing; that is the site check's job.
"""
from __future__ import annotations

import datetime as dt
import json
import re
import sys

import engine_handoff
import uptime_check

SPORTS = {"ncaaf": "Football", "ncaam": "Basketball"}
AHEAD_HOURS = 36
MISSING_SHARE = 0.25     # a normal day misses about 2%
MISSING_GAMES = 3        # and a quiet bowl day can miss one of two
MAX_AGE_DAYS = 8         # one weekly ship, plus a day's grace
TEAM_GAMES = 4           # finals against rated teams before a team is judged


def _const(source: str, name: str):
    """One `const NAME=<json>;` out of the published snapshot."""
    # The site may still serve the names used before Build 1234B (until its next
    # deploy), so either spelling answers.
    old = name.replace("MATCHDAY_ENGINE_", "MATCHDAY_PLATFORM26_")
    found = re.search(rf"const {name}=", source) or re.search(rf"const {old}=", source)
    return json.JSONDecoder().raw_decode(source, found.end())[0] if found else None


def _when(value) -> dt.datetime | None:
    try:
        moment = dt.datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    except ValueError:
        return None
    return moment if moment.tzinfo else moment.replace(tzinfo=dt.timezone.utc)


def problems(snapshot: str, schedules: dict[str, dict], now: dt.datetime) -> list[str]:
    picks = _const(snapshot, "MATCHDAY_ENGINE_PICKS")
    if picks is None:
        return ["The published data carries no picks list at all"]
    out, games_ahead = [], 0
    for sport, label in SPORTS.items():
        buckets = engine_handoff.index({"picks": [p for p in picks if p.get("sport") == sport]})
        due = []
        for game in (schedules.get(sport) or {}).get("matches") or []:
            kickoff = _when(game.get("kickoff"))
            if game.get("status") == "UPCOMING" and kickoff \
                    and now < kickoff <= now + dt.timedelta(hours=AHEAD_HOURS):
                due.append(game)
        games_ahead += len(due)
        names = [(g.get("away") or {}).get("name") for g in due], [(g.get("home") or {}).get("name") for g in due]
        missing = [f"{away} vs {home}" for g, away, home in zip(due, *names)
                   if engine_handoff.find(buckets, home, away, g.get("kickoff")) is None]
        if missing and (len(missing) == len(due)
                        or (len(missing) >= MISSING_GAMES and len(missing) / len(due) > MISSING_SHARE)):
            out.append(f"{label}: {len(missing)} of {len(due)} games in the next {AHEAD_HOURS} hours "
                       f"have no pick (first: {missing[0]})")
    for held in _const(snapshot, "MATCHDAY_ENGINE_HELD") or []:
        kickoff = _when(held.get("kickoff"))
        if kickoff and kickoff > now:
            out.append(f"{SPORTS.get(held.get('sport'), held.get('sport'))}: the pick for {held.get('away')} vs "
                       f"{held.get('home')} was held back: {held.get('reason')}")
    made = _when(_const(snapshot, "MATCHDAY_ENGINE_GENERATED_AT"))
    if games_ahead and made and now - made > dt.timedelta(days=MAX_AGE_DAYS):
        out.append(f"The picks and ratings were made {(now - made).days} days ago ({made:%b %d})")
    for sport, card in ((_const(snapshot, "MATCHDAY_ENGINE_SCORECARD") or {}).get("sports") or {}).items():
        blank = [r.get("event_name") for r in card.get("recent") or []
                 if r.get("score") == "0–0" and r.get("result") in ("win", "loss")]
        if blank:
            out.append(f"{SPORTS.get(sport, sport)}: {len(blank)} pick(s) graded on a blank 0-0 final "
                       f"(first: {blank[0]}); add them to scorecard_corrections.json")
        # Counted, not dropped: the engine could not tell what division a team is in.
        unplaced = (card.get("excluded") or {}).get("division_unknown_still_counted") or []
        if unplaced:
            out.append(f"{SPORTS.get(sport, sport)}: {len(unplaced)} game(s) count in the record although a team's "
                       f"division is unknown (first: {unplaced[0]})")
    return out


def percentages(snapshot: str, extras: dict[str, dict]) -> list[str]:
    """Teams whose pages lost the model's chance, and a graded record cut short.

    On 2026-12-23 seven football teams showed a dash on nearly every game (the
    record spelled them differently) and basketball had lost every pick before
    Nov 8 (the export stopped at 2,000 rows). Nothing said so.
    """
    out = []
    cards = (_const(snapshot, "MATCHDAY_ENGINE_SCORECARD") or {}).get("sports") or {}
    for sport, label in SPORTS.items():
        card = cards.get(sport) or {}
        graded = sum(r.get("result") in ("win", "loss") for r in card.get("recent") or [])
        total = int((card.get("record") or {}).get("picks") or 0)
        if graded < total * 0.98:
            out.append(f"{label}: the graded record lists {graded} of its {total} picks, so older games lose theirs")
        coverage = (extras.get(sport) or {}).get("coverage") or {}
        teams = sorted(t for t, (played, blank) in (coverage.get("teams") or {}).items()
                       if played >= TEAM_GAMES and blank / played > 0.5)
        recent = coverage.get("recent") or [0, 0]
        if teams:
            out.append(f"{label}: {len(teams)} team page(s) show no model chance on most games "
                       f"({', '.join(teams[:5])}); a spelling is probably missing from team_percentages.ALIASES")
        if recent[1] >= 10 and recent[1] / recent[0] > MISSING_SHARE:
            out.append(f"{label}: {recent[1]} of {recent[0]} games played in the last 14 days "
                       "have no model chance on the team pages")
    return out


def main() -> int:
    try:
        snapshot = uptime_check.fetch(f"{uptime_check.SITE}/matchday-cfb-snapshot.js")[1]
        schedules = {s: json.loads(uptime_check.fetch(f"{uptime_check.SITE}/data_{s}.json")[1]) for s in SPORTS}
        extras = {s: json.loads(uptime_check.fetch(f"{uptime_check.SITE}/team_extras_{s}.json")[1]) for s in SPORTS}
    except Exception as exc:  # the site check reports an outage
        print(f"Could not read the site ({type(exc).__name__}); picks not checked")
        return 0
    now = dt.datetime.now(dt.timezone.utc)
    found = problems(snapshot, schedules, now) + percentages(snapshot, extras)
    if not found:
        print("Picks are current")
        return 0
    print("Picks need attention:")
    for line in found:
        print(f"- {line}")
    print("\nIf picks are missing or old, run the weekly update on the PC. A held pick stays off the site "
          "until an update corrects it.")
    return 1


if __name__ == "__main__":
    sys.exit(main())
