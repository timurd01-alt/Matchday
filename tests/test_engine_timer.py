"""The engine's timer: every lock gets a look just before it, inside the free minutes."""
import datetime as dt
import pathlib
import sys
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "pipeline"))
import engine_timer  # noqa: E402

FLOW = (ROOT / ".github" / "workflows" / "engine-timer.yml").read_text(encoding="utf-8")
MINUTE = dt.timedelta(minutes=1)
SATURDAY = dt.datetime(2027, 1, 2, 14, tzinfo=dt.timezone.utc)
# A full college Saturday, then six ordinary nights.
SLATE = [SATURDAY + MINUTE * 30 * n for n in range(4, 27)] + [
    SATURDAY + dt.timedelta(days=day, hours=9) + MINUTE * 30 * n for day in range(1, 7) for n in range(9)]


def looks(loop, start):
    now, out = SATURDAY + MINUTE * start, []
    while now < SATURDAY + dt.timedelta(days=7):
        if engine_timer.due(SLATE, now):
            out.append(now)
        now += MINUTE * loop
    return out


class Timer(unittest.TestCase):
    def test_every_lock_has_a_look_in_its_last_minutes_and_the_month_fits(self):
        for loop in (16, 17):
            for start in range(0, loop, 5):
                found = looks(loop, start)
                for kickoff in SLATE:
                    lock = kickoff - engine_timer.LOCK
                    self.assertTrue(any(3 * MINUTE < lock - look <= 22 * MINUTE for look in found), (loop, start, kickoff))
                self.assertLessEqual(len(found) * 31 / 7 * 2, 1300)

    def test_a_quiet_day_costs_nothing(self):
        self.assertFalse(engine_timer.due([SATURDAY + dt.timedelta(hours=9)], SATURDAY))
        self.assertFalse(engine_timer.due([], SATURDAY))
        self.assertFalse(engine_timer.due([SATURDAY], SATURDAY + dt.timedelta(hours=1)))

    def test_the_key_is_only_open_to_the_main_branch_and_never_printed(self):
        self.assertIn("environment: engine-timer", FLOW)
        self.assertIn("github.ref == 'refs/heads/main'", FLOW)
        self.assertNotIn("pull_request", FLOW)
        self.assertNotIn("set -x", FLOW)
