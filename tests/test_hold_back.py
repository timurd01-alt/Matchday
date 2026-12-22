"""Picks that cannot be right never reach a page (trdlab_handoff.hold_back)."""
import contextlib
import copy
import io
import unittest

import trdlab_handoff as handoff

TEXAS = {   # as published on 2026-12-21
    "sport": "ncaaf", "event_id": "5baeead6", "home": "Wake Forest Demon Deacons", "away": "Texas Longhorns",
    "kickoff": "2027-01-02T01:00:00Z", "pick": "h", "pick_name": "Wake Forest Demon Deacons",
    "model_pct": 88.8, "model_line": {"home_margin": 2.8, "total": 60.6},
    "sides": [{"is_home": True, "model_pct": 88.8, "selection": "Wake Forest Demon Deacons"},
              {"is_home": False, "model_pct": None, "selection": "Texas Longhorns"},
              {"is_home": False, "model_pct": 11.2, "selection": "Texas Longhorns"}]}


def pick(home="Utah Utes", away="Texas Tech Red Raiders", side="h", pct=56.2, margin=2.5, **over):
    other = round(100 - pct, 1)
    return {"sport": "ncaaf", "event_id": home + away, "home": home, "away": away,
            "kickoff": "2026-12-31T00:30:00Z", "pick": side, "pick_name": home if side == "h" else away,
            "model_pct": pct, "model_line": {"home_margin": margin, "total": 55.0},
            "sides": [{"is_home": True, "model_pct": pct if side == "h" else other, "selection": home},
                      {"is_home": False, "model_pct": other if side == "h" else pct, "selection": away}], **over}


def fixture(home, away, kickoff="2026-12-31T00:30:00Z", status="UPCOMING"):
    return {"status": status, "kickoff": kickoff, "home": {"name": home}, "away": {"name": away}}


NAMES = ["Utah Utes", "Utah State Aggies", "Miami Hurricanes", "Miami (OH) RedHawks", "Texas Longhorns",
         "Texas Tech Red Raiders", "Louisiana Tech Bulldogs", "Louisiana Ragin' Cajuns", "Memphis Tigers",
         "Wake Forest Demon Deacons"]


def run(*picks, football=None, **extra):
    document = {"picks": [copy.deepcopy(p) for p in picks],
                "rankings": {"ncaaf": {"rankings": [{"name": n} for n in NAMES]}}, **extra}
    with contextlib.redirect_stdout(io.StringIO()) as out:
        handoff.hold_back(document, football)
    return document, out.getvalue()


class HoldBack(unittest.TestCase):
    def test_the_wake_forest_pick_is_held_and_named(self):
        document, log = run(TEXAS, pick())
        self.assertEqual([p["home"] for p in document["picks"]], ["Utah Utes"])
        self.assertEqual(document["held"][0]["event_id"], "5baeead6")
        self.assertIn("::warning::pick held back: Texas Longhorns vs Wake Forest", log)

    def test_the_margin_alone_catches_it(self):
        two = {**TEXAS, "sides": [TEXAS["sides"][0], TEXAS["sides"][2]]}
        self.assertIn("does not fit its projected margin of +2.8", run(two)[0]["held"][0]["reason"])

    def test_ordinary_picks_stay(self):
        # The widest honest gap on record: 12 points, on an away pick.
        memphis = pick("Louisiana Tech Bulldogs", "Memphis Tigers", "a", 56.9, 2.1)
        hoops = pick("James Madison Dukes", "Coppin State Eagles", "h", 95.6, 19.8, sport="ncaam")
        document, log = run(pick(), memphis, hoops)
        self.assertEqual((len(document["picks"]), document["held"], log), (3, [], ""))

    def test_spelling_differences_do_not_hold_a_pick(self):
        hawaii = pick("Hawai'i Rainbow Warriors", "Sacramento State Hornets", "h", 86.8, 21.3,
                      pick_name="Hawaii Rainbow Warriors")
        self.assertEqual(run(hawaii)[0]["held"], [])

    def test_a_pick_without_the_optional_fields_stays(self):
        bare = {k: v for k, v in pick().items() if k not in ("sides", "model_line")}
        self.assertEqual(run(bare, {**bare, "sides": []})[0]["held"], [])

    def test_wrong_opponent_is_held_against_the_schedule(self):
        document, _ = run(pick(), football=[fixture("Utah", "Miami")])
        self.assertEqual(document["held"][0]["reason"], "the schedule has Utah Utes playing Miami Hurricanes")

    def test_right_opponent_stays_whichever_side_is_home(self):
        right = pick(away="Miami Hurricanes")
        for game in (fixture("Utah", "Miami"), fixture("Miami", "Utah")):
            self.assertEqual(run(right, football=[game])[0]["held"], [])

    def test_a_similar_name_or_another_week_is_not_a_conflict(self):
        for game in (fixture("Utah State", "Miami (OH)"), fixture("Texas", "Memphis"),
                     fixture("Louisiana", "Utah State"),
                     fixture("Utah", "Miami", kickoff="2026-12-20T00:30:00Z"),
                     fixture("Utah", "Miami", status="FINISHED")):
            self.assertEqual(run(pick(), football=[game])[0]["held"], [], game)

    def test_basketball_opponents_are_not_compared(self):
        hoops = pick(sport="ncaam", margin=1.5)
        self.assertEqual(run(hoops, football=[fixture("Utah", "Miami")])[0]["held"], [])

    def test_a_held_game_of_the_week_goes_too(self):
        document, _ = run(TEXAS, game_of_the_week={"available": True, "game": {"event_id": "5baeead6"}})
        self.assertFalse(document["game_of_the_week"]["available"])


if __name__ == "__main__":
    unittest.main()
