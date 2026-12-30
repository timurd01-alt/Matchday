"""Refuse to ship a handoff that quietly lost this week's picks.

2026-09-28: a feed re-keyed a week of games, their forecasts no longer
attached, and the site went from about 90 picks this week to 17 with nothing
failing. This compares the picks kicking off in the next seven days in the new
engine_picks.json against the copy already on main, and exits non-zero --
stopping the Sunday ship before the push -- if the new one lost a large share.
"""
from __future__ import annotations

import datetime as dt
import json
import pathlib
import subprocess
import sys

import engine_handoff

ROOT = pathlib.Path(__file__).resolve().parent.parent
MAX_DROP = 0.30          # lose more than 30% of this week's picks -> refuse
MIN_BASELINE = 20        # too few live picks to judge a drop (off-season)


def upcoming(document: dict, now: dt.datetime) -> int:
    end = now + dt.timedelta(days=7)
    count = 0
    for pick in document.get("picks") or []:
        try:
            kickoff = dt.datetime.fromisoformat(str(pick.get("kickoff")).replace("Z", "+00:00"))
        except ValueError:
            continue
        if now <= kickoff <= end:
            count += 1
    return count


def check(new: dict, live: dict | None, now: dt.datetime) -> tuple[bool, str]:
    fresh = upcoming(new, now)
    if not live:
        return True, f"{fresh} picks in the next 7 days (no live copy to compare)"
    before = upcoming(live, now)
    if before < MIN_BASELINE:
        return True, f"{fresh} picks in the next 7 days (live had {before}; too few to compare)"
    if fresh < before * (1 - MAX_DROP):
        return False, (f"REFUSING TO SHIP: picks in the next 7 days fell from {before} "
                       f"to {fresh}. A feed may have re-keyed games so their forecasts "
                       f"no longer attach. Re-run the forecast before shipping.")
    return True, f"{fresh} picks in the next 7 days (live had {before})"


def committed(name: str) -> bytes | None:
    done = subprocess.run(["git", "show", f"HEAD:{name}"], cwd=ROOT, capture_output=True)
    return None if done.returncode else done.stdout


def main() -> int:
    new = json.loads(engine_handoff.current_path(ROOT / "engine_picks.json").read_text(encoding="utf-8"))
    now_live, old_name = committed("engine_picks.json"), committed(engine_handoff.OLD_HANDOFF_PATH)
    try:
        live = json.loads((old_name if engine_handoff.old_is_newer(now_live, old_name) else now_live).decode("utf-8-sig"))
    except (AttributeError, ValueError):
        live = None
    ok, message = check(new, live, dt.datetime.now(dt.timezone.utc))
    print(message)
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
