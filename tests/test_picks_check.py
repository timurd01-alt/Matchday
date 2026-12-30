import datetime as dt
import json
import unittest

import picks_check as pc

NOW = dt.datetime(2026, 12, 22, 3, tzinfo=dt.timezone.utc)


def snapshot(picks=(), made="2026-12-21T22:00:00+00:00", recent=(), held=()):
    card = {"sports": {"ncaam": {"recent": list(recent)}}}
    return (f"  const MATCHDAY_ENGINE_GENERATED_AT={json.dumps(made)};\n"
            f"  const MATCHDAY_ENGINE_PICKS={json.dumps(list(picks))};\n"
            f"  const MATCHDAY_ENGINE_HELD={json.dumps(list(held))};\n"
            f"  const MATCHDAY_ENGINE_SCORECARD={json.dumps(card, ensure_ascii=False)};\n")


SCHOOLS = ["Duke Blue Devils", "Kansas Jayhawks", "Gonzaga Bulldogs", "Purdue Boilermakers", "Houston Cougars",
           "Baylor Bears", "Villanova Wildcats", "Creighton Bluejays", "Arizona Wildcats", "Auburn Tigers"]


def games(count, kickoff="2026-12-23T00:00:00Z", status="UPCOMING"):
    return {"ncaam": {"matches": [{"kickoff": kickoff, "status": status, "home": {"name": SCHOOLS[2 * i]},
                                   "away": {"name": SCHOOLS[2 * i + 1]}} for i in range(count)]}}


def picks(count):
    return [{"sport": "ncaam", "kickoff": "2026-12-23T00:00:00Z", "home": SCHOOLS[2 * i],
             "away": SCHOOLS[2 * i + 1]} for i in range(count)]


class PicksCheck(unittest.TestCase):
    def test_silent_when_every_game_has_a_pick(self):
        self.assertEqual(pc.problems(snapshot(picks(5)), games(5), NOW), [])

    def test_silent_when_one_game_is_not_covered(self):
        self.assertEqual(pc.problems(snapshot(picks(4)), games(5), NOW), [])

    def test_a_team_of_unknown_division_is_named_and_an_empty_list_is_silent(self):
        for names, said in ((["Nobody Knows at Duke Blue Devils"], 1), ([], 0)):
            card = {"sports": {"ncaam": {"recent": [], "excluded": {"division_unknown_still_counted": names}}}}
            found = pc.problems("  const MATCHDAY_ENGINE_PICKS=[];\n  const MATCHDAY_ENGINE_SCORECARD="
                                + json.dumps(card) + ";\n", {}, NOW)
            self.assertEqual(len(found), said)
            self.assertTrue(all("Nobody Knows" in line for line in found))

    def test_silent_out_of_season_however_old_the_picks(self):
        self.assertEqual(pc.problems(snapshot(made="2026-04-10T00:00:00+00:00"), {}, NOW), [])

    def test_silent_about_games_played_or_further_ahead(self):
        for change in ({"status": "FINISHED"}, {"kickoff": "2026-12-25T00:00:00Z"}):
            self.assertEqual(pc.problems(snapshot(), games(5, **change), NOW), [])

    def test_picks_that_ran_out_are_reported(self):
        found = pc.problems(snapshot(), games(5), NOW)
        self.assertEqual(len(found), 1)
        self.assertIn("5 of 5 games", found[0])

    def test_a_large_share_missing_is_reported(self):
        self.assertIn("3 of 5", pc.problems(snapshot(picks(2)), games(5), NOW)[0])

    def test_a_missed_weekly_ship_is_reported(self):
        self.assertIn("11 days ago", pc.problems(snapshot(picks(5), made="2026-12-10T22:00:00+00:00"), games(5), NOW)[0])

    def test_a_held_pick_is_reported_until_kickoff(self):
        row = {"sport": "ncaaf", "home": "Wake Forest Demon Deacons", "away": "Texas Longhorns",
               "kickoff": "2027-01-02T01:00:00Z", "reason": "it lists 3 teams"}
        found = pc.problems(snapshot(held=[row]), {}, NOW)
        self.assertEqual(len(found), 1)
        self.assertIn("Texas Longhorns vs Wake Forest Demon Deacons was held back", found[0])
        self.assertEqual(pc.problems(snapshot(held=[{**row, "kickoff": "2026-12-20T01:00:00Z"}]), {}, NOW), [])

    def test_a_blank_final_is_reported(self):
        row = {"event_name": "A at B", "score": "0–0", "result": "loss"}
        self.assertIn("blank 0-0", pc.problems(snapshot(recent=[row]), {}, NOW)[0])


if __name__ == "__main__":
    unittest.main()
