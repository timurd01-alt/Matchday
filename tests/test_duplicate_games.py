"""No scorecard reaches the site with one game graded twice (2026-12-03/04)."""
from datetime import datetime, timezone
import unittest

from check_handoff_integrity import check, duplicate_games
from refresh_engine_scorecard import merge_scorecard


def row(event, starts, score, result="win", selection=None):
    return {"event_name": event, "starts_at": starts, "score": score, "result": result,
            "selection": selection or event.split(" at ")[1]}


class DuplicateGamesTest(unittest.TestCase):
    def test_real_copies_are_found(self):
        cases = [
            # Neutral site listed both ways round, one name spelled apart.
            ("ncaam", row("San Francisco Dons at Oregon State Beavers", "2026-11-24T19:00Z", "87–73"),
             row("Oregon St Beavers at San Francisco Dons", "2026-11-24T19:00:00Z", "73–87")),
            # A 05:00Z placeholder copy, and a short name ("LIU") no prefix reaches.
            ("ncaam", row("Long Island University Sharks at Florida Atlantic Owls", "2026-11-02T05:00Z", "74–60"),
             row("LIU Sharks at Florida Atlantic Owls", "2026-11-03T00:02:40Z", "74–60")),
            ("ncaaf", row("UNLV Rebels at Hawaii Rainbow Warriors", "2026-09-06T02:00:00Z", "21–6"),
             row("UNLV at Hawai'i", "2026-09-06T02:00:00.000Z", "21–6")),
        ]
        for sport, a, b in cases:
            with self.subTest(a=a["event_name"]):
                self.assertEqual(len(duplicate_games({"recent": [a, b]}, sport)), 1)

    def test_different_games_are_not_copies(self):
        cases = [
            # A rematch six days later.
            row("Kansas Jayhawks at Missouri Tigers", "2026-12-01T01:00Z", "70–65"),
            row("Missouri Tigers at Kansas Jayhawks", "2026-12-07T01:00Z", "70–65"),
            # A shared first word at the same hour, different finals.
            row("Kentucky Wildcats at Florida Gators", "2026-11-28T17:00Z", "24–17"),
            row("Rice Owls at Florida Atlantic Owls", "2026-11-28T17:00Z", "31–10"),
        ]
        self.assertEqual(duplicate_games({"recent": cases}, "ncaaf"), [])

    def test_pending_cards_are_not_checked(self):
        a = row("UNLV at Hawai'i", "2026-09-06T02:00Z", None, result="pending")
        self.assertEqual(duplicate_games({"recent": [a, dict(a)]}, "ncaaf"), [])

    def test_the_ship_refuses_a_handoff_with_a_game_graded_twice(self):
        a = row("UNLV at Hawai'i", "2026-09-06T02:00Z", "21–6")
        doc = {"scorecard": {"sports": {"ncaaf": {"recent": [a, dict(a, event_name="UNLV Rebels at Hawaii Rainbow Warriors")]}}}}
        ok, lines = check(doc, datetime(2026, 12, 4, tzinfo=timezone.utc), {"ncaaf"})
        self.assertFalse(ok)
        self.assertIn("graded twice", lines[0])

    def test_the_daily_refresh_keeps_the_last_good_record(self):
        a = row("UNLV at Hawai'i", "2026-09-06T02:00Z", "21–6")
        fresh = {"caveat": "c", "scope": {}, "sports": {"ncaaf": {
            "available": True, "record": {"picks": 2},
            "recent": [a, dict(a, event_name="UNLV Rebels at Hawaii Rainbow Warriors")],
            "versus_market": {"agreed_with_market": {"picks": 1}, "disagreed_with_market": {"picks": 0}},
            "conviction": {"outright_disagreements": {"picks": 0}}}}}
        old = {"scorecard": {"caveat": "c", "scope": {}, "sports": {"ncaaf": {"record": {"picks": 1}}}}}
        with self.assertRaisesRegex(ValueError, "graded twice"):
            merge_scorecard(old, fresh, "ncaaf", datetime(2026, 12, 4, tzinfo=timezone.utc))


if __name__ == "__main__":
    unittest.main()
