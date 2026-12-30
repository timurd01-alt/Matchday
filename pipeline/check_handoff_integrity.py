"""Refuse to ship a handoff whose numbers are built on missing or distorted data.

Each check is a failure that reached the site without anything stopping it:

* unscored -- 2026-10-18: the data poller was not running on Saturday, 29 of
  62 FBS finals never reached the engine, and ratings, records and the poll
  were published without them. The engine's own staleness check said
  "current" because it compares the archive with the feed, and both were
  missing the same games. Here a game whose kickoff passed hours ago and that
  still has no result means the week is incomplete, whatever the feed says.
* records -- BYU was published 5-0 after beating Notre Dame (6-0). Every
  ranked team's record must equal the results the same handoff carries.
* projected scores -- 2026-10-18: projected scores for 60-70% favourites
  showed a 16.5-point margin against a 4.2-point reality, because the score
  was conditioned on the favourite winning while the model's own line said
  6.4. A shown score must stay close to the model line it is drawn from.
* duplicate games -- 2026-12-03: 64 games were graded twice on the public
  scorecard (a neutral-site game listed both ways round, a copy at a
  placeholder or TV-moved kickoff). The engine now refuses a second lock and
  counts one card per game, and this is the independent second check: no
  scorecard reaches the site with the same game graded twice.

Run with no arguments it checks engine_picks.json next to it and exits
non-zero on a failure, which stops the Sunday ship before the push.

A single-sport ship (`sunday_ship.ps1 -Sport ncaam`) names its sport and
copies the other sport's rows unchanged from what is already live, so the
football-only checks (unscored, records) are skipped when football is not
being shipped. 2026-11-14: midweek MAC finals missing from the live football
rows refused every basketball update, leaving the site with no basketball
forecasts for the weekend.
"""
from __future__ import annotations

import datetime as dt
import json
import os
import pathlib
import sys

import engine_handoff
import sealed_results

ROOT = pathlib.Path(__file__).resolve().parent.parent
UNSCORED_GRACE_HOURS = 6       # a game this long past kickoff should be final
MAX_UNSCORED = 2               # one postponement is not a missing week
MAX_RECORD_MISMATCHES = 2
MAX_MEAN_MARGIN_GAP = 4.0      # points between shown score and model line, on average


def _kickoff(value) -> dt.datetime | None:
    try:
        return dt.datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    except ValueError:
        return None


def unscored(doc: dict, now: dt.datetime) -> list[str]:
    finished = {str(r.get("event_id")) for r in doc.get("results") or []}
    out = []
    for fixture in doc.get("fixtures") or []:
        kickoff = _kickoff(fixture.get("kickoff"))
        if fixture.get("sport") != "ncaaf" or kickoff is None:
            continue
        if kickoff < now - dt.timedelta(hours=UNSCORED_GRACE_HOURS) and \
                str(fixture.get("event_id")) not in finished and fixture.get("status") != "post":
            out.append(f"{fixture.get('away')} at {fixture.get('home')} ({fixture.get('kickoff')})")
    return out


def record_mismatches(doc: dict) -> list[str]:
    season = max((int(r.get("season") or 0) for r in doc.get("results") or []), default=0)
    tally: dict[str, list[int]] = {}
    for r in doc.get("results") or []:
        if r.get("sport") != "ncaaf" or int(r.get("season") or 0) != season:
            continue
        hs, as_ = r.get("home_score"), r.get("away_score")
        if hs is None or as_ is None or hs == as_:
            continue
        winner, loser = (r["home"], r["away"]) if hs > as_ else (r["away"], r["home"])
        tally.setdefault(winner, [0, 0])[0] += 1
        tally.setdefault(loser, [0, 0])[1] += 1
    out = []
    rows = ((doc.get("rankings") or {}).get("ncaaf") or {}).get("rankings") or []
    for row in rows:
        if not row.get("rank") or int(row["rank"]) > 25:
            continue
        name = row.get("team_name")
        if name not in tally:
            continue
        w, l = tally[name]
        if (int(row.get("wins") or 0), int(row.get("losses") or 0)) != (w, l):
            out.append(f"{name}: published {row.get('wins')}-{row.get('losses')}, results say {w}-{l}")
    return out


def margin_gap(doc: dict) -> tuple[float, int]:
    gaps = []
    for pick in doc.get("picks") or []:
        score, line = pick.get("projected_score"), pick.get("model_line")
        if not score or not line or line.get("home_margin") is None:
            continue
        gaps.append(abs((score["home"] - score["away"]) - float(line["home_margin"])))
    return (sum(gaps) / len(gaps) if gaps else 0.0), len(gaps)


# Two teams never meet twice inside a day and a half (the engine's own rule).
DUPLICATE_WINDOW_HOURS = 36


def _sides(row: dict) -> tuple[str, str] | None:
    away, sep, home = str(row.get("event_name") or "").partition(" at ")
    return (away.strip(), home.strip()) if sep else None


def _final(row: dict) -> tuple[str, ...] | None:
    score = str(row.get("score") or "")
    parts = [p.strip() for p in score.replace("-", "–").split("–")]
    return tuple(sorted(parts)) if len(parts) == 2 and all(p.isdigit() for p in parts) else None


def duplicate_games(card: dict, sport: str) -> list[str]:
    """Graded rows that are one game counted twice.

    Two rows within 36 hours are one game when both teams match in either
    order, or when one team matches and the final is identical. Feeds spell
    the same school differently ("Oregon St" / "Oregon State", "LIU" / "Long
    Island University"), and the identical final is what catches those: a team
    does not finish two different games inside a day and a half with the same
    score.
    """
    import engine_handoff as th

    def norm(name: str) -> str:
        if sport == "ncaam":
            name = th._BASKETBALL_SCHOOLS.get(name, name)
        return th._normalize(name)

    rows = []
    for row in card.get("recent") or []:
        sides, kickoff = _sides(row), _kickoff(row.get("starts_at"))
        if row.get("result") not in ("win", "loss") or sides is None or kickoff is None:
            continue
        rows.append((kickoff, norm(sides[0]), norm(sides[1]), _final(row), row))
    rows.sort(key=lambda r: r[0])
    window = dt.timedelta(hours=DUPLICATE_WINDOW_HOURS)
    out = []
    for i, (ka, a1, a2, fa, ra) in enumerate(rows):
        for kb, b1, b2, fb, rb in rows[i + 1:]:
            if kb - ka > window:
                break
            same = th._compatible
            both = (same(a1, b1) and same(a2, b2)) or (same(a1, b2) and same(a2, b1))
            one = same(a1, b1) or same(a2, b2) or same(a1, b2) or same(a2, b1)
            if both or (one and fa is not None and fa == fb):
                out.append(f"{ra.get('event_name')} ({ra.get('starts_at')}) and "
                           f"{rb.get('event_name')} ({rb.get('starts_at')})")
    return out


def check(doc: dict, now: dt.datetime, sports: set[str] | None = None) -> tuple[bool, list[str]]:
    """`sports` is what this ship publishes; None means every sport."""
    problems, notes = [], []
    for sport, card in sorted(((doc.get("scorecard") or {}).get("sports") or {}).items()):
        if sports is not None and sport not in sports:
            continue
        twins = duplicate_games(card, sport)
        notes.append(f"{len(twins)} {sport} games graded twice on the scorecard")
        if twins:
            problems.append(f"{len(twins)} {sport} games are graded twice on the scorecard: "
                            + "; ".join(twins[:8]))
    if sports is not None and "ncaaf" not in sports:
        notes.append("football rows are carried over unchanged; football checks skipped")
        gap, n = margin_gap(doc)
        notes.append(f"projected-score margin is {gap:.1f} pts from the model line on average ({n} games)")
        if n and gap > MAX_MEAN_MARGIN_GAP:
            problems.append(f"projected scores sit {gap:.1f} pts from the model line on average "
                            f"(limit {MAX_MEAN_MARGIN_GAP}); the score is no longer drawn from the model")
        return not problems, problems or notes
    missing = unscored(doc, now)
    notes.append(f"{len(missing)} games past kickoff without a result")
    if len(missing) > MAX_UNSCORED:
        problems.append(f"{len(missing)} games kicked off over {UNSCORED_GRACE_HOURS}h ago with no result "
                        f"(is the data poller running?): " + "; ".join(missing[:8]))
    bad = record_mismatches(doc)
    notes.append(f"{len(bad)} top-25 records disagree with results")
    if len(bad) > MAX_RECORD_MISMATCHES:
        problems.append("published records disagree with results: " + "; ".join(bad[:8]))
    gap, n = margin_gap(doc)
    notes.append(f"projected-score margin is {gap:.1f} pts from the model line on average ({n} games)")
    if n and gap > MAX_MEAN_MARGIN_GAP:
        problems.append(f"projected scores sit {gap:.1f} pts from the model line on average "
                        f"(limit {MAX_MEAN_MARGIN_GAP}); the score is no longer drawn from the model")
    return not problems, problems or notes


def main() -> int:
    doc = sealed_results.unseal(json.loads(
        engine_handoff.current_path(ROOT / "engine_picks.json").read_text(encoding="utf-8")))
    # The PC's ship script still sets the old name.
    sports = os.environ.get("MATCHDAY_ENGINE_SPORTS") or os.environ.get("PLATFORM26_SPORTS") or ""
    shipped = {s.strip() for s in sports.split(",") if s.strip()}
    ok, lines = check(doc, dt.datetime.now(dt.timezone.utc), shipped or None)
    for line in lines:
        print(("REFUSING TO SHIP: " if not ok else "") + line)
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
