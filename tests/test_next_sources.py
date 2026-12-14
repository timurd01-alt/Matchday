"""The CFBD/CBBD ranking reads produce exactly what the poll parsers read."""
import datetime as dt
import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest import mock

import ap_poll
import cfp_poll
import next_sources as ns


class Polls(unittest.TestCase):
    def _cbbd(self, provider, path, params):
        if path == "/teams":
            return [{"school": "Houston", "displayName": "Houston Cougars"}, {"school": "Duke", "displayName": "Duke Blue Devils"}]
        rows = []
        for week, order in ((4, ["Duke", "Houston"]), (5, ["Houston", "Duke"])):
            rows += [{"season": 2027, "seasonType": "regular", "week": week, "pollDate": f"2026-11-{23 + 7 * (week - 4)}",
                      "team": t, "ranking": i + 1} for i, t in enumerate(order)]
        return rows

    def test_ap_basketball_shape_previous_and_period(self):
        payload = ns.rankings("ncaam", today=dt.date(2026, 12, 3), get=self._cbbd)
        poll = payload["rankings"][0]
        self.assertEqual(ap_poll.poll_period(payload)["period"], "Week 5")
        self.assertEqual(poll["ranks"][0], {"current": 1, "previous": 2, "team": {"displayName": "Houston Cougars"},
                                            "recordSummary": poll["ranks"][0]["recordSummary"]})

    def test_cfp_release_is_the_tuesday_after_the_week(self):
        get = lambda provider, path, params: [{"week": 14, "seasonType": "regular", "endDate": "2026-11-29T05:00:00.000Z"}]
        self.assertEqual(ns._cfp_release(get, 2026, {"week": 14, "seasonType": "regular"}), "2026-12-01")

    def test_cadence_rereads_only_in_the_release_window(self):
        with tempfile.TemporaryDirectory() as tmp:
            path, calls = Path(tmp) / "c.json", []
            load = lambda: (calls.append(1), {"rankings": [{"ranks": [{"current": 1}]}]})[1]
            monday = dt.datetime(2026, 11, 30, 20, tzinfo=dt.timezone.utc)      # AP basketball window
            ns.cached("ap-ncaam", load, monday, path)
            ns.cached("ap-ncaam", load, monday + dt.timedelta(hours=1), path)
            ns.cached("ap-ncaam", load, monday + dt.timedelta(hours=3), path)
            self.assertEqual(len(calls), 2)
            # Off the release day: never re-read once a poll is stored.
            thursday = dt.datetime(2026, 12, 3, 12, tzinfo=dt.timezone.utc)
            for hours in (0, 5, 30, 90):
                ns.cached("ap-ncaam", load, thursday + dt.timedelta(hours=hours), path)
            self.assertEqual(len(calls), 2)
            # An empty store is filled whenever it is found empty.
            ns.cached("cfp", load, thursday, path)
            self.assertEqual(len(calls), 3)

    def test_an_overdue_poll_is_retried_once_a_day_outside_the_window(self):
        # Basketball sat on Week 5 for two weeks (2026-12-11): the Monday read
        # missed Week 6 and nothing re-read it until the next Monday.
        with tempfile.TemporaryDirectory() as tmp:
            path, calls = Path(tmp) / "c.json", []
            week5 = {"rankings": [{"ranks": [{"current": 1}], "date": "2026-11-30",
                                   "season": {"type": {"type": 2}}}]}
            week6 = {"rankings": [{"ranks": [{"current": 2}], "date": "2026-12-07",
                                   "season": {"type": {"type": 2}}}]}
            path.write_text(json.dumps({"ap-ncaam": {"at": "2026-12-08T03:00:00+00:00", "data": week5}}))
            answers = [week5, week6]
            load = lambda: (calls.append(1), answers.pop(0))[1]
            friday = dt.datetime(2026, 12, 11, 12, tzinfo=dt.timezone.utc)
            self.assertEqual(ns.cached("ap-ncaam", load, friday, path), week5)   # provider still behind
            ns.cached("ap-ncaam", load, friday + dt.timedelta(hours=6), path)    # not again the same day
            self.assertEqual(len(calls), 1)
            self.assertEqual(ns.cached("ap-ncaam", load, friday + dt.timedelta(hours=25), path), week6)
            self.assertEqual(len(calls), 2)
            # Week 6 is current: nothing is read again before the window.
            ns.cached("ap-ncaam", load, friday + dt.timedelta(hours=50), path)
            self.assertEqual(len(calls), 2)

    def test_a_failed_read_does_not_use_up_the_daily_retry(self):
        # A push deploy has no provider keys; its failed read once blocked the
        # scheduled run behind it for a day (2026-12-12).
        with tempfile.TemporaryDirectory() as tmp:
            path, calls = Path(tmp) / "c.json", []
            week5 = {"rankings": [{"ranks": [{"current": 1}], "date": "2026-11-30",
                                   "season": {"type": {"type": 2}}}]}
            week6 = {"rankings": [{"ranks": [{"current": 2}], "date": "2026-12-07",
                                   "season": {"type": {"type": 2}}}]}
            path.write_text(json.dumps({"ap-ncaam": {"at": "2026-12-03T18:00:00+00:00", "data": week5}}))
            def unauthorised():
                calls.append(1)
                raise OSError("HTTP 401")
            friday = dt.datetime(2026, 12, 12, 5, tzinfo=dt.timezone.utc)
            self.assertEqual(ns.cached("ap-ncaam", unauthorised, friday, path), week5)
            later = friday + dt.timedelta(minutes=5)
            self.assertEqual(ns.cached("ap-ncaam", lambda: (calls.append(1), week6)[1], later, path), week6)
            self.assertEqual(len(calls), 2)

    def test_the_ap_poll_read_is_tier_2(self):
        # Owner, 2026-12-12: the weekly poll read outranks background data.
        seen = []
        with mock.patch("provider_adapters._get_json",
                        side_effect=lambda url, headers, provider=None, tier=None: seen.append((url, tier)) or []):
            ns._team_names.cache_clear()
            ns.rankings("ncaam", today=dt.date(2026, 12, 12))
        self.assertTrue(seen)
        self.assertTrue(all(tier == 2 for _, tier in seen), seen)
        import provider_adapters
        self.assertEqual(provider_adapters.endpoint_tier("https://api.collegebasketballdata.com/rankings"), 3)

    def test_a_final_poll_is_never_overdue(self):
        with tempfile.TemporaryDirectory() as tmp:
            path, calls = Path(tmp) / "c.json", []
            final = {"rankings": [{"ranks": [{"current": 1}], "date": "2026-04-07",
                                   "season": {"type": {"type": 3}}}]}
            path.write_text(json.dumps({"ap-ncaam": {"at": "2026-04-08T00:00:00+00:00", "data": final}}))
            ns.cached("ap-ncaam", lambda: (calls.append(1), final)[1],
                      dt.datetime(2026, 7, 2, 12, tzinfo=dt.timezone.utc), path)
            self.assertEqual(calls, [])

    def test_cfp_module_reads_cfbd(self):
        with tempfile.TemporaryDirectory() as tmp, \
                mock.patch.object(ns, "cached", return_value={"rankings": []}) as cached:
            cfp_poll.refresh(path=Path(tmp) / "cfp.json", today=dt.date(2026, 12, 3))
            self.assertTrue(cached.called)


class RefusedRead(unittest.TestCase):
    def test_a_quota_refusal_keeps_the_stored_poll(self):
        import provider_quota
        def refused():
            raise provider_quota.QuotaExceededError("cfbd: tier-3 call declined")
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "c.json"
            self.assertEqual(ns.cached("ap-ncaaf", refused, path=path), {})
            stored = {"rankings": [{"ranks": [{"current": 1}]}]}
            path.write_text(json.dumps({"ap-ncaaf": {"at": "2026-11-01T00:00:00+00:00", "data": stored}}))
            sunday = dt.datetime(2026, 12, 6, 18, tzinfo=dt.timezone.utc)   # inside the release window
            self.assertEqual(ns.cached("ap-ncaaf", refused, now=sunday, path=path), stored)


if __name__ == "__main__":
    unittest.main()
