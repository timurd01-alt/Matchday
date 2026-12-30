"""When should the engine take another look at the upcoming games?

    python pipeline/engine_timer.py            # prints due=true or due=false

.github/workflows/engine-timer.yml asks this about every sixteen minutes. A pick locks an
hour before kickoff, so the look that matters most is the one just before each lock:

- a game locks 4 to 21 minutes from now: look now (one look serves every game in that window);
- the first locks after a quiet hour are under two hours away: look once an hour until then.

Nothing locking soon means nothing to do. The private repository has 2,000 free minutes a
month and a look costs two to three, so `tests/test_engine_timer.py` holds a full week to budget.
"""
import datetime as dt
import json
import pathlib

LOCK = dt.timedelta(minutes=60)
SOON = (dt.timedelta(minutes=4), dt.timedelta(minutes=21))
WARM = dt.timedelta(hours=2)
LOOP_MINUTES = 17  # the timer's longest usual gap, so once an hour means at least once


def due(kickoffs, now):
    left = [kickoff - LOCK - now for kickoff in kickoffs]
    if any(SOON[0] < wait <= SOON[1] for wait in left):
        return True
    if any(-LOCK < wait <= SOON[1] for wait in left):
        return False  # a look before those locks has just covered the next games too
    return now.minute < LOOP_MINUTES and any(wait <= WARM and wait > SOON[1] for wait in left)


def kickoffs(path="engine_picks.json"):
    picks = json.loads(pathlib.Path(path).read_text(encoding="utf-8"))["picks"]
    return [dt.datetime.fromisoformat(p["kickoff"].replace("Z", "+00:00")) for p in picks if p.get("kickoff")]


if __name__ == "__main__":
    print("due=" + str(due(kickoffs(), dt.datetime.now(dt.timezone.utc))).lower())
