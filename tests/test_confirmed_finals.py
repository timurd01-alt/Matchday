import unittest
from datetime import datetime, timezone
from unittest.mock import patch
from pipeline import confirmed_finals as finals


class FinalTests(unittest.TestCase):
    def setUp(self):
        self.now = datetime(2026, 12, 13, 22, tzinfo=timezone.utc)
        self.game = dict(id="cbbd-12", status="UPCOMING", kickoff="2026-12-13T16:00Z",
                         home={"name": "A"}, away={"name": "B"})
        self.row = dict(id=12, status="final", homeTeam="A", awayTeam="B", homePoints=82, awayPoints=76)

    def merge(self, **kwargs):
        return finals.merge_finals([self.game], [dict(self.row, **kwargs)], "ncaam", self.now)

    def test_ignore_partial_tied_mismatched_and_missing_results(self):
        for changes in (dict(status="live"), dict(awayTeam="C"), dict(id=13),
                        dict(homePoints=76), dict(homePoints=None), dict(awayPoints=-1)):
            self.assertEqual(self.merge(**changes), 0)
        self.assertNotIn("score", self.game)

    def test_final_is_settled_once(self):
        self.assertEqual(self.merge(), 1)
        self.assertEqual(self.merge(homePoints=91), 0)
        self.assertEqual(self.game["score"]["home"], 82)

    def test_football_shutout(self):
        self.game["id"] = "cfbd-12"
        row = dict(self.row, completed=True, homePoints=0)
        self.assertEqual(finals.merge_finals([self.game], [row], "ncaaf", self.now), 1)
        self.assertEqual(self.game["score"]["home"], 0)

    def test_no_network_on_missing_quota_or_before_start(self):
        with patch.dict("os.environ", {"CBBD_KEY": "fake"}), patch.object(
                finals.provider_quota, "_load_state", return_value={}), patch.object(
                finals.CollegeBasketballDataAdapter, "_get") as get:
            self.assertEqual(finals.refresh("ncaam", {"matches":[self.game]}, self.now), 0)
            self.game["kickoff"] = "2026-12-14T22:00Z"
            self.assertFalse(finals.pending(self.game, self.now))
            get.assert_not_called()
