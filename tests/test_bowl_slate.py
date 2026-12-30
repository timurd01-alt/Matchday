"""bowl_slate.py: CollegeFootballData's postseason rows turned into the CFP tab's Bowls list."""
import unittest

import bowl_slate

RATED = ["Penn State Nittany Lions", "Clemson Tigers", "Miami Hurricanes", "Ohio State Buckeyes",
         "Navy Midshipmen", "Army Black Knights", "USC Trojans", "TCU Horned Frogs"]


def _row(gid, home, away, notes="", completed=False, hp=None, ap=None, season_type="postseason"):
    return {"id": gid, "seasonType": season_type, "startDate": "2026-12-27T17:00:00.000Z",
            "startTimeTBD": False, "completed": completed, "homeTeam": home, "awayTeam": away,
            "homeClassification": "fbs", "awayClassification": "fbs", "homePoints": hp, "awayPoints": ap,
            "notes": notes, "venue": "Camping World Stadium"}


class BowlSlateTests(unittest.TestCase):
    def test_bowl_named_and_rated(self):
        slate = bowl_slate.build(2026, RATED, [_row(1, "Penn State", "Clemson", "Pop-Tarts Bowl")])
        game = slate["games"][0]
        self.assertEqual(game["id"], "cfbd-1")
        self.assertEqual((game["home"], game["away"]), ("Penn State Nittany Lions", "Clemson Tigers"))
        self.assertEqual(game["rated"], [True, True])
        self.assertEqual((game["bowl"], game["stadium"]), ("Pop-Tarts Bowl", "Camping World Stadium"))
        self.assertEqual(game["kickoff"], "2026-12-27T17:00Z")
        self.assertEqual(slate["source"], "CollegeFootballData (public facts)")

    def test_playoff_games_carry_their_round_not_a_bowl(self):
        game = bowl_slate.build(2026, RATED, [_row(2, "Ohio State", "TCU", "College Football Playoff First Round")])["games"][0]
        self.assertEqual(game["playoff_round"], "College Football Playoff First Round")
        self.assertNotIn("bowl", game)

    def test_scores_only_once_complete(self):
        pre, done = bowl_slate.build(2026, RATED, [_row(3, "USC", "Miami", hp=10, ap=7),
                                                   _row(4, "USC", "TCU", completed=True, hp=31, ap=24)])["games"]
        self.assertEqual((pre["home_score"], pre["state"]), (None, "pre"))
        self.assertEqual((done["home_score"], done["away_score"], done["state"]), (31, 24, "final"))

    def test_army_navy_and_regular_season_left_out(self):
        rows = [_row(5, "Army", "Navy"), _row(6, "USC", "TCU", season_type="regular")]
        self.assertEqual(bowl_slate.build(2026, RATED, rows)["games"], [])

    def test_unrated_team_keeps_its_name(self):
        game = bowl_slate.build(2026, RATED, [_row(7, "Kennesaw State", "Clemson", "Some Bowl")])["games"][0]
        self.assertEqual(game["home"], "Kennesaw State")
        self.assertEqual(game["rated"], [False, True])


if __name__ == "__main__":
    unittest.main()
