"""The owner's status board: its verdicts must match what actually happened."""
import importlib.util
import sys
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

_spec = importlib.util.spec_from_file_location(
    "status_board", Path(__file__).resolve().parents[1] / "automation" / "status_board.py")
sb = importlib.util.module_from_spec(_spec)
sys.modules["status_board"] = sb  # dataclasses resolve annotations through it
_spec.loader.exec_module(sb)

NOW = datetime(2026, 11, 30, 20, 0, tzinfo=timezone.utc)
LONG_AGO = NOW - timedelta(hours=3)


class ShipLogTest(unittest.TestCase):
    def test_shipped_run_is_ok(self):
        log = "20:01:00 == test suite\n  [warn] styles.css:1 noise\n20:01:02 shipped 2749c83; deploy.yml publishes the site\n"
        self.assertEqual(sb.parse_ship_log(log, LONG_AGO, NOW), ("ok", "Shipped 2749c83."))

    def test_no_change_run_is_ok(self):
        log = "12:00:00 == commit\n12:00:01 nothing changed; site already current\n"
        self.assertEqual(sb.parse_ship_log(log, LONG_AGO, NOW)[0], "ok")

    def test_run_that_stopped_names_the_step(self):
        # sunday_ship.ps1 throws without logging, so the last step is the evidence.
        log = "12:00:00 == refresh run\n12:04:00 == forecast slate ncaaf\n  progress...\n"
        level, text = sb.parse_ship_log(log, LONG_AGO, NOW)
        self.assertEqual(level, "bad")
        self.assertIn("forecast slate ncaaf", text)

    def test_unfinished_recent_log_is_still_running(self):
        log = "12:00:00 == refresh run\n"
        level, text = sb.parse_ship_log(log, NOW - timedelta(minutes=2), NOW)
        self.assertEqual(level, "info")
        self.assertIn("Running now", text)


class TaskTest(unittest.TestCase):
    def task(self, **kw):
        base = {"name": "Matchday Sunday Ship", "state": "Ready", "last": LONG_AGO.isoformat(), "result": 0}
        base.update(kw)
        return sb.task_check(base)

    def test_disabled_task_is_flagged(self):
        self.assertEqual(self.task(state="Disabled").level, "warn")

    def test_interrupted_run_is_explained(self):
        check = self.task(result=0xC000013A)
        self.assertEqual(check.level, "warn")
        self.assertIn("stopped early", check.text)

    def test_running_poller_is_ok(self):
        self.assertEqual(self.task(state="Running", result=0x41301).level, "ok")

    def test_unknown_code_shows_hex(self):
        self.assertIn("0x1", sb.describe_result(1))


class AgeTest(unittest.TestCase):
    def test_thresholds(self):
        self.assertEqual(sb.by_age(NOW - timedelta(hours=2), 3, 12, NOW), "ok")
        self.assertEqual(sb.by_age(NOW - timedelta(hours=5), 3, 12, NOW), "warn")
        self.assertEqual(sb.by_age(NOW - timedelta(hours=20), 3, 12, NOW), "bad")
        self.assertEqual(sb.by_age(None, 3, 12, NOW), "bad")

    def test_powershell_round_trip_time_parses(self):
        self.assertIsNotNone(sb.parse_time("2026-11-30T15:21:59.1234567-06:00"))


class RenderTest(unittest.TestCase):
    def test_quiet_board_says_so(self):
        page = sb.render([sb.Check("Live site", "x", "ok", "fine")], NOW)
        self.assertIn("Everything looks fine", page)
        self.assertNotIn("Needs a look", page)

    def test_problems_are_counted_and_escaped(self):
        checks = [sb.Check("This PC", "a", "bad", "<b>boom</b>"), sb.Check("Engine", "b", "warn", "meh")]
        page = sb.render(checks, NOW)
        self.assertIn("2 things need a look", page)
        self.assertIn("&lt;b&gt;boom", page)


class PublishChecksTest(unittest.TestCase):
    def _runs(self, runs):
        import json
        from unittest import mock
        calls = []
        def fake(cmd, timeout=40):
            calls.append(cmd)
            return json.dumps(runs)
        with mock.patch.object(sb, "run", fake):
            checks = sb.deploy_checks("owner/repo")
        return checks, calls

    def test_reads_the_live_publisher(self):
        recent = (datetime.now(timezone.utc) - timedelta(minutes=30)).isoformat()
        checks, calls = self._runs([
            {"status": "completed", "conclusion": "success", "createdAt": recent, "event": "workflow_dispatch"}])
        self.assertIn("publish-snapshot.yml", calls[0])
        self.assertEqual([c.level for c in checks], ["ok", "ok"])

    def test_failed_timed_refresh_is_bad(self):
        recent = (datetime.now(timezone.utc) - timedelta(minutes=30)).isoformat()
        checks, _ = self._runs([
            {"status": "completed", "conclusion": "failure", "createdAt": recent, "event": "schedule"}])
        self.assertEqual([c.level for c in checks], ["bad", "bad"])


if __name__ == "__main__":
    unittest.main()
