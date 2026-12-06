"""live_ids: which NCAA.com game each near-kickoff fixture is (live scores)."""

import datetime as dt
import unittest

import live_ids

NOW = dt.datetime(2026, 12, 6, 1, 0, tzinfo=dt.timezone.utc)


def board_game(gid, home, away, kickoff, seo_home="", seo_away=""):
    return {"game": {"gameID": gid, "startTimeEpoch": str(int(kickoff.timestamp())),
                     "home": {"names": {"short": home, "seo": seo_home}},
                     "away": {"names": {"short": away, "seo": seo_away}}}}


def fixture(home, away, kickoff, status="UPCOMING", home_group="X", away_group="Y"):
    return {"home": {"name": home, "group": home_group}, "away": {"name": away, "group": away_group},
            "kickoff": kickoff.strftime("%Y-%m-%dT%H:%M:%SZ"), "status": status}


class KeyTests(unittest.TestCase):
    def test_ncaa_abbreviations_fold_to_our_names(self):
        for ours, theirs in [("Oklahoma State", "Oklahoma St."), ("St. John's", "St. John's (NY)"),
                             ("North Carolina A&T", "N.C. A&T"), ("Florida Atlantic", "Fla. Atlantic"),
                             ("SE Louisiana", "Southeastern La."), ("San José State", "San Jose St.")]:
            ours_names = live_ids._our_names({"name": ours})
            theirs_names = live_ids._board_names({"names": {"short": theirs}})
            self.assertTrue(ours_names & theirs_names, (ours, theirs, ours_names, theirs_names))


class StampTests(unittest.TestCase):
    def run_stamp(self, matches, games, competition="NCAAM"):
        return live_ids.stamp(matches, competition, now=NOW, fetch=lambda path: {"games": games})

    def test_both_names_link_and_neutral_site_flips(self):
        k = NOW - dt.timedelta(hours=1)
        a = fixture("Oklahoma State", "Saint Mary's", k)
        b = fixture("BYU", "Northwestern", k)
        report = self.run_stamp([a, b], [board_game("1", "Oklahoma St.", "Saint Mary's (CA)", k),
                                         board_game("2", "Northwestern", "BYU", k)])
        self.assertEqual(report["linked"], 2)
        self.assertEqual((a["live_id"], a.get("live_flip")), ("1", None))
        self.assertEqual((b["live_id"], b.get("live_flip")), ("2", True))

    def test_acronym_links_through_the_certain_side(self):
        k = NOW - dt.timedelta(hours=1)
        m = fixture("Maryland Eastern Shore", "North Carolina A&T", k)
        self.run_stamp([m], [board_game("7", "UMES", "N.C. A&T", k)])
        self.assertEqual(m["live_id"], "7")

    def test_one_side_match_refused_when_opponent_plays_elsewhere_for_us(self):
        # Our schedule says Duke v Army, but the board's Duke game is against a
        # team we have on another fixture: that is not certain, so no link.
        k = NOW - dt.timedelta(hours=1)
        duke = fixture("Duke", "Army", k)
        other = fixture("Navy", "Kansas", k)
        self.run_stamp([duke, other], [board_game("9", "Duke", "Navy", k)])
        self.assertNotIn("live_id", duke)

    def test_miami_is_miami_florida_never_miami_ohio(self):
        k = NOW - dt.timedelta(hours=1)
        m = fixture("Miami", "Unknown School", k)
        self.run_stamp([m], [board_game("1", "Buffalo", "Miami (OH)", k),
                             board_game("2", "Miami (FL)", "Stetson", k)])
        self.assertEqual(m["live_id"], "2")
        ohio = fixture("Miami", "Unknown School", k)
        self.run_stamp([ohio], [board_game("1", "Buffalo", "Miami (OH)", k)])
        self.assertNotIn("live_id", ohio)

    def test_two_board_games_for_one_name_are_ambiguous(self):
        k = NOW - dt.timedelta(hours=1)
        m = fixture("Duke", "Unknown School", k)
        self.run_stamp([m], [board_game("1", "Duke", "Stetson", k),
                             board_game("2", "Buffalo", "Duke", k)])
        self.assertNotIn("live_id", m)

    def test_kickoff_must_agree(self):
        k = NOW - dt.timedelta(hours=1)
        m = fixture("Duke", "Army", k)
        self.run_stamp([m], [board_game("1", "Duke", "Army", k + dt.timedelta(hours=7))])
        self.assertNotIn("live_id", m)

    def test_only_near_kickoff_unfinished_fixtures_are_considered(self):
        k = NOW - dt.timedelta(hours=1)
        done = fixture("Duke", "Army", k, status="FINISHED")
        far = fixture("Duke", "Army", NOW + dt.timedelta(days=3))
        calls = []
        report = live_ids.stamp([done, far], "NCAAM", now=NOW, fetch=lambda p: calls.append(p) or {})
        self.assertEqual(report["candidates"], 0)
        self.assertEqual(calls, [])

    def test_a_failed_board_links_nothing_and_clears_stale_ids(self):
        k = NOW - dt.timedelta(hours=1)
        m = fixture("Duke", "Army", k)
        m["live_id"], m["live_flip"] = "old", True

        def boom(path):
            raise OSError("down")
        report = live_ids.stamp([m], "NCAAM", now=NOW, fetch=boom)
        self.assertEqual(report["linked"], 0)
        self.assertTrue(report["errors"])
        self.assertNotIn("live_id", m)
        self.assertNotIn("live_flip", m)

    def test_football_reads_one_weekly_board(self):
        paths = []
        k1, k2 = NOW - dt.timedelta(hours=2), NOW + dt.timedelta(hours=20)
        live_ids.stamp([fixture("Georgia", "Texas", k1), fixture("Indiana", "UCLA", k2)], "NCAAF",
                       now=NOW, fetch=lambda p: paths.append(p) or {"games": []})
        self.assertEqual(paths, ["/scoreboard/football/fbs"])



class RelayTests(unittest.TestCase):
    """api/live.js is a public endpoint: keep it a narrow relay, not a proxy."""

    def setUp(self):
        import pathlib
        self.src = (pathlib.Path(__file__).resolve().parents[1] / "api" / "live.js").read_text(encoding="utf-8")

    def test_game_ids_are_digits_only_before_they_reach_a_url(self):
        self.assertIn('if (!/^\d{4,12}$/.test(game))', self.src)
        self.assertIn("readBoard(`/game/${game}/boxscore`)", self.src)

    def test_team_totals_only_never_player_lines(self):
        self.assertNotIn("playerStats", self.src)
        self.assertIn("teamStats", self.src)

    def test_responses_are_edge_cached(self):
        self.assertIn("s-maxage=30", self.src)

if __name__ == "__main__":
    unittest.main()
