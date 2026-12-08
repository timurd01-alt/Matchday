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
        self.assertIn("python pipeline/bowl_slate.py _site ||", workflow)


WIKI_HTML = """<table class="wikitable"><caption>Non-College Football Playoff games</caption>
<tr><th rowspan="2">Date</th><th rowspan="2">Time<br/>(EST)</th><th rowspan="2">Game</th><th rowspan="2">Site</th>
<th rowspan="2">Teams</th><th rowspan="2">Results</th></tr><tr></tr>
<tr><td rowspan="2">Dec 27</td><td>Noon</td><td><a title="2025 Pinstripe Bowl">Pinstripe Bowl</a></td>
<td><a title="Yankee Stadium">Yankee Stadium</a><br/><a title="Bronx, New York">Bronx, New York</a></td>
<td><a title="2025 Penn State Nittany Lions football team">Penn State Nittany Lions</a><sup><a title="note">[a]</a></sup> (5-6)<br/>
<a title="2025 Clemson Tigers football team">Clemson Tigers</a> (7-5)</td><td></td></tr>
<tr><td>3:30 pm</td><td>Mystery Bowl</td><td>Somewhere<br/>Town, State</td><td></td><td></td></tr>
<tr><td>Jan 2</td><td>8:00 pm</td><td>TBD</td><td></td><td></td><td></td></tr>
</table>"""


class BowlNames(unittest.TestCase):
    def rows(self):
        return bowl_slate.wiki_bowls(2025, WIKI_HTML)

    def test_the_schedule_table_is_read_with_spans_and_without_footnotes(self):
        rows = self.rows()
        self.assertEqual([r["bowl"] for r in rows], ["Pinstripe Bowl", "Mystery Bowl"])
        first, second = rows
        self.assertEqual((first["date"], first["stadium"], first["city"]), ("2025-12-27", "Yankee Stadium", "Bronx, New York"))
        self.assertEqual(first["teams"], ["Penn State Nittany Lions", "Clemson Tigers"])
        self.assertEqual(first["kickoff_est"].hour, 12)
        self.assertEqual((second["date"], second["kickoff_est"].hour, second["kickoff_est"].minute), ("2025-12-27", 15, 30))

    def test_games_match_by_teams_then_by_kickoff(self):
        # 17:00Z is noon EST; 20:30Z is 3:30 pm EST.
        slate = bowl_slate.build(2025, RATED, _board(_game(1, "Clemson", "Penn St.", epoch=1766854800),
                                                     _game(2, "TCU", "Navy", epoch=1766867400)),
                                 wiki=lambda season: WIKI_HTML)
        by_id = {g["id"]: g for g in slate["games"]}
        self.assertEqual((by_id["ncaa-1"]["bowl"], by_id["ncaa-1"]["city"]), ("Pinstripe Bowl", "Bronx, New York"))
        self.assertEqual(by_id["ncaa-2"]["bowl"], "Mystery Bowl")
        self.assertIn("Wikipedia", slate["source"])

    def test_a_failed_name_read_keeps_the_slate(self):
        def down(season):
            raise OSError("wikipedia down")
        slate = bowl_slate.build(2025, RATED, _board(_game(1, "Clemson", "Penn St.")), wiki=down)
        self.assertEqual(len(slate["games"]), 1)
        self.assertNotIn("bowl", slate["games"][0])

    def test_no_bowls_listed_means_no_wikipedia_read(self):
        calls = []
        bowl_slate.build(2026, RATED, _board(), wiki=lambda season: calls.append(season) or "")
        self.assertEqual(calls, [])


if __name__ == "__main__":
    unittest.main()
