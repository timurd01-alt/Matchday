"""licensed_sources.py: nothing from an unlicensed provider reaches a published payload."""
import json
import unittest

import licensed_sources as ls


def _payload():
    return {
        "news": [{"title": "Headline", "source": "LegacyNews"}],
        "news_scope": "college",
        "diagnostics": ["missing-fixture fallback: added 14 game(s) LegacyFeed lists", "CFBD: ok"],
        "matches": [
            {"id": "cbbd-1", "status": "FINISHED", "kickoff": "2026-12-12T22:00:00Z",
             "score": {"home": 75, "away": 72}, "data_source": "CollegeBasketballData",
             "score_source": "LegacyBoard scoreboard via legacy-board (final score only)",
             "watch": ["LegacyFeed2"], "watch_source": "LegacyFeed scoreboard (TV channel only)",
             "markets": {"1x2": {"source": "LegacyOdds consensus"}, "totals": {"source": "The Odds API"}},
             "pregame_provenance": [{"source": "LegacyOdds"}, {"source": "The Odds API"}],
             "home": {"name": "A"}, "away": {"name": "B"}},
            {"id": "legacyfeed-ncaa-6679716", "status": "UPCOMING", "kickoff": "2026-12-15T22:30:00Z",
             "data_source": "LegacyBoard scoreboard via legacy-board (schedule facts only)",
             "home": {"name": "Tulsa"}, "away": {"name": "Kennesaw State"}, "trdlab_pick": {"pick": "home"}},
            {"id": "legacyfeed-ncaa-1", "status": "UPCOMING", "kickoff": "2026-12-20T22:30:00Z",
             "data_source": "LegacyBoard scoreboard via legacy-board (schedule facts only)",
             "home": {"name": "Nobody"}, "away": {"name": "Else"}},
        ],
    }


class LicensedSourcesTests(unittest.TestCase):
    def test_sanitize_strips_feeds_and_reopens_unlicensed_scores(self):
        data = _payload()
        counts = ls.sanitize(data)
        self.assertEqual(data["news"], [])
        self.assertEqual(data["diagnostics"], ["CFBD: ok"])
        game = data["matches"][0]
        self.assertEqual((game["status"], game["score"]), ("UPCOMING", {"home": None, "away": None}))
        self.assertNotIn("watch", game)
        self.assertEqual(list(game["markets"]), ["totals"])
        self.assertEqual(game["pregame_provenance"], [{"source": "The Odds API"}])
        self.assertEqual(counts["scores_reopened"], 1)
        self.assertEqual(counts["fixtures_flagged"], 2)

    def test_relink_takes_the_licensed_id_in_either_orientation(self):
        data = _payload()
        ls.sanitize(data)
        rows = [{"id": 401, "homeTeam": "Kennesaw State", "awayTeam": "Tulsa",
                 "startDate": "2026-12-15T22:30:00.000Z"}]
        self.assertEqual(ls.relink(data["matches"], rows, "cfbd", "CollegeFootballData"), 1)
        bowl = data["matches"][1]
        self.assertEqual((bowl["id"], bowl["data_source"]), ("cfbd-401", "CollegeFootballData"))
        self.assertEqual((bowl["home"]["name"], bowl["away"]["name"]), ("Kennesaw State", "Tulsa"))
        self.assertEqual(bowl["trdlab_pick"], {"pick": "home"})
        self.assertEqual(ls.drop_unlicensed(data), 1)
        ls.assert_clean(data, "test")

    def test_relink_refuses_a_different_date(self):
        data = _payload()
        ls.sanitize(data)
        rows = [{"id": 9, "homeTeam": "Tulsa", "awayTeam": "Kennesaw State", "startDate": "2026-12-25T22:30:00Z"}]
        self.assertEqual(ls.relink(data["matches"], rows, "cfbd", "CollegeFootballData"), 0)

    def test_gate_fails_on_any_unlicensed_name(self):
        for value in ("LegacyFeed", "LegacyBoard", "legacy-board", "LegacyOdds", "LegacyNews", "LegacyNews"):
            with self.assertRaises(SystemExit):
                ls.assert_clean({"matches": [{"data_source": value}]}, "test")
        with self.assertRaises(SystemExit):
            ls.assert_clean({"matches": [{"id": "legacyfeed-ncaa-1"}]}, "test")
        ls.assert_clean({"source": "CollegeFootballData; The Odds API; Open-Meteo; Wikipedia"}, "test")

    def test_gate_ignores_prose_and_venue_names(self):
        ls.assert_clean({"story": "a flag flown at every ESPN College GameDay since 2003",
                         "matches": [{"venue": "ESPN Wide World of Sports Complex"}]}, "test")

    def test_clean_payload_is_unchanged_in_substance(self):
        data = {"news": [], "diagnostics": [], "matches": [
            {"id": "cfbd-2", "status": "FINISHED", "score": {"home": 1, "away": 0},
             "data_source": "CollegeFootballData", "kickoff": "2026-12-01T00:00:00Z"}]}
        before = json.dumps(data["matches"])
        ls.sanitize(data)
        self.assertEqual(json.dumps(data["matches"]), before)


if __name__ == "__main__":
    unittest.main()
