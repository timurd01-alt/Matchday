"""Build the browser copy of a competition payload without private redundancy.

The checked-in/runtime payload remains untouched.  The Pages artifact does not
need the scorecard's reproducibility snapshots (the UI reads the compact Bet
Better scorecard in matchday-cfb-snapshot.js), and NCAAF's per-match
``engine_pick`` is the same handoff already published in that snapshot.
Removing those duplicate copies and writing compact JSON materially reduces
mobile download and parse time.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import engine_handoff


def add_pick_chances(payload: dict, buckets: dict) -> int:
    """Give each upcoming game the model's chance for each side, as ``pick_pct``.

    The community API saves this with a fan's pick at the moment it is made. It
    read ``engine_pick``, which football's public copy does not carry and which
    a basketball game added after the fetch's own attach step never had, so
    those picks were saved without a chance (2026-12-23).
    """
    added = 0
    for match in payload.get("matches") or []:
        if not isinstance(match, dict) or match.get("status") != "UPCOMING":
            continue
        pick = engine_handoff.find(buckets, match.get("home"), match.get("away"), match.get("kickoff"))
        if not pick:
            continue
        chance = {bool(side.get("is_home")): side.get("model_pct")
                  for side in pick.get("sides") or [] if isinstance(side, dict)}
        home, away = chance.get(True), chance.get(False)
        if home is None or away is None:
            continue
        # A neutral-site feed can list the teams the other way round.
        if not engine_handoff._compatible(engine_handoff._pick_team(pick, "home"),
                                          engine_handoff._normalize(match.get("home"))):
            home, away = away, home
        match["pick_pct"] = {"h": home, "a": away}
        added += 1
    return added


def public_payload(payload: dict, competition: str) -> dict:
    scorecard = payload.get("scorecard")
    if isinstance(scorecard, dict):
        scorecard.pop("picks", None)

    # Season player leaders: no page shows them, so they are not published.
    payload.pop("leaders", None)

    # A payload cached or published before Build 1234B uses the old key.
    payload.pop("platform26_handoff", None)
    for match in payload.get("matches") or []:
        if isinstance(match, dict) and "platform26_pick" in match:
            old = match.pop("platform26_pick")
            if isinstance(old, dict) and "engine" in old:
                old["engine"] = "matchday"
            match.setdefault("engine_pick", old)

    # The shared snapshot currently carries the engine's NCAAF picks. NCAAM must
    # retain any attached picks until its handoff is added to that snapshot.
    if competition.lower() == "ncaaf":
        for match in payload.get("matches") or []:
            if isinstance(match, dict):
                match.pop("engine_pick", None)
    return payload


def build(source: Path, destination: Path, competition: str) -> None:
    payload = json.loads(source.read_text(encoding="utf-8"))
    public_payload(payload, competition)
    try:
        document = engine_handoff.load()
        if document:
            add_pick_chances(payload, engine_handoff.index(document))
    except Exception as error:  # a bad handoff must not stop the fixtures going out
        print(f"::warning::pick chances were not added: {error}")
    destination.write_text(
        json.dumps(payload, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path)
    parser.add_argument("competition")
    args = parser.parse_args()
    build(args.source, args.destination, args.competition)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
