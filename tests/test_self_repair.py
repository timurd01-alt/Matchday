"""The repair step: starts the right job, stops trying, asks once, and can say nothing."""
import datetime as dt
import pathlib
import sys
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "pipeline"))
import self_repair as sr  # noqa: E402

FLOW = (ROOT / ".github" / "workflows" / "engine-timer.yml").read_text(encoding="utf-8")


def run(hour, conclusion="success", event="workflow_dispatch", status="completed"):
    return {"createdAt": f"2027-01-01T{hour:02d}:00:00Z", "conclusion": conclusion, "event": event,
            "status": status, "url": "", "databaseId": hour}


def stale(_):
    return sr.STALE


def broken(_):
    return sr.BROKEN


class Repair(unittest.TestCase):
    def test_a_healthy_site_is_left_alone(self):
        self.assertEqual(sr.decide([run(9), run(8, "failure")], [run(7)], stale), ([], []))
        self.assertEqual(sr.decide([], [], stale), ([], []))

    def test_missing_scores_start_the_finals_job(self):
        self.assertEqual(sr.decide([run(9, "failure"), run(8)], [run(7)], stale), ([sr.FINALS], []))

    def test_it_waits_for_a_repair_under_way_or_not_yet_judged(self):
        bad = [run(9, "failure"), run(8)]
        self.assertEqual(sr.decide(bad, [run(9, "", status="in_progress")], stale), ([], []))
        self.assertEqual(sr.decide(bad, [run(10)], stale), ([], []))

    def test_it_asks_for_help_after_two_score_repairs(self):
        bad = [run(h, "failure") for h in (12, 11, 10)] + [run(9)]
        self.assertEqual(sr.decide(bad, [run(11)], stale), ([sr.FINALS], []))
        start, problems = sr.decide(bad, [run(11), run(10, event="schedule"), run(5)], stale)
        # The run at 10:00 is not later than the first failure, so it is not a repair.
        self.assertEqual((start, problems), ([sr.FINALS], []))
        later = [run(h, "failure") for h in (13, 12, 11, 10)] + [run(9)]
        start, problems = sr.decide(later, [run(12), run(11)], stale)
        self.assertEqual(start, [])
        self.assertEqual(len(problems), 1)

    def test_a_push_does_not_hide_missing_scores(self):
        runs = [run(10, event="push"), run(9, "failure"), run(8)]
        self.assertEqual(sr.decide(runs, [run(7)], stale), ([sr.FINALS], []))

    def test_a_broken_job_runs_again_once_then_asks(self):
        for name, args in ((sr.REFRESH, lambda r: (r, [])), (sr.FINALS, lambda r: ([], r))):
            once = [run(9, "failure"), run(8)]
            self.assertEqual(sr.decide(*args(once), broken), ([name], []))
            self.assertEqual(sr.decide(*args([run(10, "", status="queued")] + once), broken), ([], []))
            twice = [run(10, "failure")] + once
            self.assertEqual(sr.decide(*args(twice), broken), ([], []))
            start, problems = sr.decide(*args([run(11, "timed_out")] + twice), broken)
            self.assertEqual((start, len(problems)), ([], 1))

    def test_cancelled_runs_count_for_nothing(self):
        self.assertEqual(sr.decide([run(10, "cancelled"), run(9)], [run(9, "cancelled")], broken), ([], []))

    def test_a_lock_without_its_last_look_is_reported(self):
        now = dt.datetime(2027, 1, 1, 20, 10, tzinfo=dt.timezone.utc)
        minutes = lambda n: dt.timedelta(minutes=n)  # noqa: E731
        kickoff = [now + minutes(50)]                       # locked ten minutes ago
        self.assertEqual(sr.missed_look(kickoff, now - minutes(25), now), [])
        self.assertEqual(len(sr.missed_look(kickoff, now - minutes(120), now)), 1)
        self.assertEqual(sr.missed_look([now + minutes(300)], now - minutes(600), now), [])

    def test_it_leaves_the_database_asleep_when_nothing_just_locked(self):
        import io
        from contextlib import redirect_stdout
        from unittest.mock import patch
        now = dt.datetime.now(dt.timezone.utc)
        for lock_minutes_ago, asked in ((-90, 0), (10, 1), (45, 0)):
            games = [now + dt.timedelta(minutes=60 - lock_minutes_ago)]
            with patch.dict("os.environ", {"GITHUB_REPOSITORY": "x/y"}), patch.object(sr, "gh", return_value="[]"), \
                    patch.object(sr.engine_timer, "kickoffs", return_value=games), \
                    patch.object(sr.urllib.request, "urlopen", side_effect=OSError) as ask, redirect_stdout(io.StringIO()):
                sr.main(dry=True)
            self.assertEqual(ask.call_count, asked, lock_minutes_ago)

    def test_the_timer_runs_it_and_cannot_be_stopped_by_it(self):
        step = FLOW[FLOW.index("Repair what failed"):]
        self.assertIn("python3 pipeline/self_repair.py", step)
        self.assertIn("continue-on-error: true", step)
        self.assertIn("pipeline/self_repair.py\n            engine_picks.json", FLOW)
        self.assertNotIn("KEY", step)


if __name__ == "__main__":
    unittest.main()
