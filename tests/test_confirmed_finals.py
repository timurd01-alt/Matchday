import unittest
import json
import tempfile
from datetime import datetime, timezone
from pathlib import Path
from unittest.mock import patch
from pipeline import confirmed_finals as finals


class FinalTests(unittest.TestCase):
    def setUp(self):
        # The repository's real picks must not move these tests' dates.
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.picks = Path(folder.name) / "picks.json"
        swap = patch.object(finals, "PICKS", self.picks)
        swap.start()
        self.addCleanup(swap.stop)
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

    def test_a_listed_game_follows_its_new_start_time(self):
        game = dict(self.game, id="cfbd-12", kickoff="2026-12-13T21:00:00Z")
        row = dict(id=12, completed=False, homeTeam="A", awayTeam="B", startDate="2026-12-14T21:00:00.000Z")
        move = lambda **changes: finals.move_kickoffs({"matches": [game]}, [dict(row, **changes)], "ncaaf", self.now)
        for changes in (dict(awayTeam="C"), dict(id=13), dict(completed=True), dict(startTimeTBD=True),
                        dict(startDate=None), dict(startDate="2026-12-13T20:00:00Z")):
            self.assertEqual(move(**changes), 0, changes)
        self.assertEqual(move(), 1)
        self.assertEqual(game["kickoff"], "2026-12-14T21:00:00Z")
        self.assertEqual(move(), 0)
        game["status"] = "FINISHED"
        self.assertEqual(move(startDate="2026-12-15T21:00:00Z"), 0)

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

    def test_finals_are_checked_at_the_priority_of_the_games_read(self):
        ledger = {"cfbd": {"remaining": 132}, "cbbd": {"remaining": 132}}
        with patch.dict("os.environ", {"CBBD_KEY": "fake"}), patch.object(
                finals.provider_quota, "_load_state", return_value=ledger), patch.object(
                finals.provider_quota, "check") as check, patch.object(
                finals.CollegeBasketballDataAdapter, "_get", return_value=[]):
            finals.refresh("ncaam", {"matches": [self.game]}, self.now)
        self.assertEqual([(c.args, c.kwargs) for c in check.call_args_list],
                         [(("cfbd",), {"tier": 1}), (("cbbd",), {"tier": 1})])

    def test_upcoming_games_are_added_once_from_the_same_read(self):
        data = {"matches": [dict(self.game, home={"name": "A", "record": "5-2"})]}
        rows = [dict(id=20, status="scheduled", homeTeam="A", awayTeam="C", startDate="2026-12-16T00:00:00.000Z",
                     neutralSite=False, venue="Arena"),
                dict(id=21, status="scheduled", homeTeam="D", awayTeam="E", startDate="2026-12-30T00:00:00Z"),
                dict(id=12, status="final", homeTeam="A", awayTeam="B", startDate="2026-12-13T16:00Z")]
        monday = datetime(2026, 12, 14, 9, tzinfo=timezone.utc)
        self.assertEqual(finals.add_upcoming(data, rows, "ncaam", monday), 1)
        new = data["matches"][-1]
        self.assertEqual((new["id"], new["status"], new["kickoff"]), ("cbbd-20", "UPCOMING", "2026-12-16T00:00:00Z"))
        self.assertEqual(new["home"]["record"], "5-2")
        self.assertEqual(new["data_source"], "CollegeBasketballData")
        self.assertEqual(finals.add_upcoming(data, rows, "ncaam", monday), 0)

    def test_short_schedule_is_detected(self):
        monday = datetime(2026, 12, 14, 9, tzinfo=timezone.utc)
        self.assertTrue(finals.schedule_short({"matches": [self.game]}, monday))
        later = dict(self.game, kickoff="2026-12-20T20:00Z")
        self.assertFalse(finals.schedule_short({"matches": [later]}, monday))
        # Sunday night: the week is nearly over, nothing more to list yet.
        self.assertFalse(finals.schedule_short({"matches": [self.game]}, self.now))

    def test_basketball_stops_at_the_end_of_the_pick_week(self):
        sunday = datetime(2026, 12, 13, 22, tzinfo=timezone.utc)
        self.assertEqual(finals.horizon("ncaam", sunday), datetime(2026, 12, 14, 8, tzinfo=timezone.utc))
        monday = datetime(2026, 12, 14, 9, tzinfo=timezone.utc)
        self.assertEqual(finals.horizon("ncaam", monday), datetime(2026, 12, 21, 8, tzinfo=timezone.utc))
        data = {"matches": [dict(self.game, kickoff="2026-12-15T00:00Z"), dict(self.game, id="x", status="FINISHED", kickoff="2026-12-30T00:00Z")]}
        self.assertEqual(finals.trim_to_horizon(data, "ncaam", sunday), 1)
        self.assertEqual(len(data["matches"]), 1)
        self.assertEqual(finals.trim_to_horizon(data, "ncaaf", sunday), 0)

    def test_schedule_reaches_as_far_as_the_picks(self):
        monday = datetime(2026, 12, 14, 9, tzinfo=timezone.utc)
        usual = datetime(2026, 12, 21, 8, tzinfo=timezone.utc)
        save = lambda *kicks: self.picks.write_text(json.dumps(
            {"picks": [{"sport": "ncaam", "kickoff": k} for k in kicks]}), encoding="utf-8")
        save("2026-12-15T00:00:00Z", "2026-12-28T01:00:00Z")
        self.assertEqual(finals.horizon("ncaam", monday), datetime(2026, 12, 28, 1, tzinfo=timezone.utc))
        # Another sport's picks change nothing.
        self.assertEqual(finals.horizon("ncaaf", monday), monday + finals.AHEAD)
        save("2027-02-01T00:00:00Z")
        self.assertEqual(finals.horizon("ncaam", monday), monday + finals.FURTHEST)
        # Old, missing or broken picks leave the usual week.
        for write in (lambda: save("2026-12-01T00:00:00Z"), lambda: save(),
                      lambda: self.picks.write_text("{", encoding="utf-8")):
            write()
            self.assertEqual(finals.horizon("ncaam", monday), usual)

    def test_a_played_bowl_missing_from_the_file_is_added_once(self):
        row = dict(id=7, completed=True, seasonType="postseason", homeTeam="Texas", awayTeam="Boise State",
                   homePoints=44, awayPoints=18, startDate="2026-12-12T20:30:00Z", neutralSite=False,
                   homeClassification="fbs", awayClassification="fbs")
        data = {"matches": []}
        self.assertEqual(finals.add_bowl_finals(data, [row], self.now), 1)
        self.assertEqual(finals.add_bowl_finals(data, [row], self.now), 0)
        self.assertEqual((data["matches"][0]["status"], data["matches"][0]["score"]["home"]), ("FINISHED", 44))

    def test_unplayed_regular_and_lower_division_games_are_not_added(self):
        base = dict(id=7, completed=True, seasonType="postseason", homeTeam="A", awayTeam="B",
                    homePoints=4, awayPoints=1, startDate="2026-12-12T20:30:00Z")
        for change in (dict(completed=False), dict(seasonType="regular"), dict(homeClassification="fcs"),
                       dict(homePoints=None), dict(startDate="2026-12-20T20:30:00Z")):
            self.assertEqual(finals.add_bowl_finals({"matches": []}, [dict(base, **change)], self.now), 0)
