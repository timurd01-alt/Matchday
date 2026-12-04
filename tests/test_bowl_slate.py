"""bowl_slate.py: LegacyBoard's postseason board turned into the CFP tab's Bowls list."""
import unittest

import bowl_slate

RATED = ["Penn State Nittany Lions", "Clemson Tigers", "Miami Hurricanes", "Ohio State Buckeyes",
         "Navy Midshipmen", "Army Black Knights", "USC Trojans", "TCU Horned Frogs"]


def _game(gid, home, away, state="pre", playoff=None, epoch=1766854800, hs="", as_=""):
    return {"game": {"gameID": gid, "startTimeEpoch": str(epoch), "startTime": "12:00", "gameState": state,
                     "championshipGame": {"round": {"title": playoff}} if playoff else None,
                     "home": {"names": {"short": home}, "score": hs}, "away": {"names": {"short": away}, "score": as_}}}


def _board(*games):
    return lambda path: {"games": list(games)}


class BowlSlate(unittest.TestCase):
    def test_names_map_to_rated_teams_including_the_aliases(self):
        slate = bowl_slate.build(2025, RATED, _board(
            _game(1, "Clemson", "Penn St."), _game(2, "Southern California", "TCU"),
            _game(3, "Ohio St.", "Miami (FL)", playoff="CFP Quarterfinals")))
        by_id = {g["id"]: g for g in slate["games"]}
        self.assertEqual((by_id["ncaa-1"]["home"], by_id["ncaa-1"]["away"]), ("Clemson Tigers", "Penn State Nittany Lions"))
        self.assertEqual(by_id["ncaa-2"]["home"], "USC Trojans")
        self.assertEqual(by_id["ncaa-3"]["away"], "Miami Hurricanes")
        self.assertEqual(by_id["ncaa-3"]["playoff_round"], "CFP Quarterfinals")

    def test_army_navy_is_not_a_bowl(self):
        slate = bowl_slate.build(2025, RATED, _board(_game(1, "Navy", "Army West Point"), _game(2, "Clemson", "Penn St.")))
        self.assertEqual([g["id"] for g in slate["games"]], ["ncaa-2"])

    def test_an_unrated_team_keeps_its_name_and_is_flagged(self):
        slate = bowl_slate.build(2025, RATED, _board(_game(1, "Clemson", "Delaware")))
        self.assertEqual(slate["games"][0]["away"], "Delaware")
        self.assertEqual(slate["games"][0]["rated"], [True, False])

    def test_a_score_is_only_kept_once_the_game_has_started(self):
        slate = bowl_slate.build(2025, RATED, _board(_game(1, "Clemson", "Penn St.", state="pre", hs="0", as_="0"),
                                                     _game(2, "TCU", "Southern California", state="final", hs="10", as_="22")))
        pre, final = slate["games"]
        self.assertIsNone(pre["home_score"])
        self.assertEqual((final["state"], final["home_score"], final["away_score"]), ("final", "10", "22"))

    def test_before_the_pairings_the_slate_is_empty_not_an_error(self):
        self.assertEqual(bowl_slate.build(2026, RATED, _board())["games"], [])

    def test_a_failed_read_never_fails_the_deploy(self):
        import tempfile, unittest.mock as mock
        with mock.patch("bowl_slate.build", side_effect=OSError("relay down")):
            with tempfile.TemporaryDirectory() as out:
                self.assertEqual(bowl_slate.main(["bowl_slate.py", out]), 0)

    def test_the_deploy_builds_it(self):
        import pathlib
        workflow = (pathlib.Path(__file__).resolve().parent.parent / ".github/workflows/deploy.yml").read_text(encoding="utf-8")
        self.assertIn("python bowl_slate.py _site ||", workflow)


if __name__ == "__main__":
    unittest.main()
