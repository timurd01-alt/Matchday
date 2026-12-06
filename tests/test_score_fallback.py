"""Final scores from the scoreboard: settle what is certain, leave the rest."""

import datetime as dt
import unittest

import score_fallback

NOW = dt.datetime(2026, 9, 12, 19, 0, tzinfo=dt.timezone.utc)


def fixture(home, away, kickoff="2026-09-11T23:30:00.000Z", status="UPCOMING"):
    return {"id": f"{home}-{away}", "kickoff": kickoff, "status": status,
            "score": {"home": None, "away": None},
            "home": {"name": home}, "away": {"name": away}}


def team(location, display, short=None):
    return {"location": location, "displayName": display, "shortDisplayName": short or location}


def event(home, away, home_score, away_score, date="2026-09-11T23:30Z", completed=True):
    return {"date": date, "competitions": [{
        "date": date,
        "status": {"type": {"completed": completed}},
        "competitors": [
            {"homeAway": "home", "score": str(home_score), "team": home},
            {"homeAway": "away", "score": str(away_score), "team": away},
        ]}]}


class ScoreFallbackTests(unittest.TestCase):
    def run_with(self, matches, events):
        asked = []

        def fetch(url):
            asked.append(url)
            return {"events": events}
        return score_fallback.settle(matches, "NCAAF", now=NOW, fetch=fetch), asked

    def test_a_played_fixture_takes_the_final_score_and_nothing_else(self):
        match = fixture("Boston College", "Rutgers")
        report, asked = self.run_with([match], [event(
            team("Boston College", "Boston College Eagles"),
            team("Rutgers", "Rutgers Scarlet Knights"), 28, 21)])
        self.assertEqual(report["settled"], 1)
        self.assertEqual(match["status"], "FINISHED")
        self.assertEqual((match["score"]["home"], match["score"]["away"]), (28, 21))
        self.assertEqual(match["score"]["winner"], "h")
        self.assertIn("ESPN", match["score_source"])
        # Friday 23:30Z is Friday evening in the East, which is the day ESPN
        # files it under.
        self.assertIn("dates=20260911", asked[0])

    def test_names_are_matched_across_accents_and_ampersands(self):
        match = fixture("Miami", "Florida A&M", kickoff="2026-09-11T00:00:00.000Z")
        report, asked = self.run_with([match], [event(
            team("Miami", "Miami Hurricanes"), team("Florida A&M", "Florida A&M Rattlers"),
            52, 3, date="2026-09-11T00:00Z")])
        self.assertEqual(report["settled"], 1)
        self.assertIn("dates=20260910", asked[0])

    def test_a_neutral_site_game_listed_the_other_way_round_keeps_our_sides(self):
        match = fixture("Home U", "Away U")
        self.run_with([match], [event(team("Away U", "Away U Owls"),
                                      team("Home U", "Home U Hawks"), 30, 10)])
        self.assertEqual((match["score"]["home"], match["score"]["away"]), (10, 30))

    def test_a_game_not_yet_final_is_left_alone(self):
        match = fixture("Boston College", "Rutgers")
        report, _ = self.run_with([match], [event(
            team("Boston College", "Boston College Eagles"),
            team("Rutgers", "Rutgers Scarlet Knights"), 14, 7, completed=False)])
        self.assertEqual(report["settled"], 0)
        self.assertEqual(match["status"], "UPCOMING")

    def test_one_matching_team_is_not_a_match(self):
        match = fixture("Miami", "Florida A&M")
        report, _ = self.run_with([match], [event(
            team("Miami (OH)", "Miami (OH) RedHawks"), team("Florida A&M", "Florida A&M Rattlers"),
            20, 17)])
        self.assertEqual(report["settled"], 0)

    def test_a_scoreboard_game_on_another_kickoff_is_not_this_one(self):
        match = fixture("Boston College", "Rutgers", kickoff="2026-09-11T12:00:00.000Z")
        report, _ = self.run_with([match], [event(
            team("Boston College", "Boston College Eagles"),
            team("Rutgers", "Rutgers Scarlet Knights"), 28, 21, date="2026-09-11T23:30Z")])
        self.assertEqual(report["settled"], 0)

    def test_nothing_is_requested_for_games_still_being_played_or_already_final(self):
        playing = fixture("A", "B", kickoff="2026-09-12T17:00:00.000Z")
        finished = fixture("C", "D", status="FINISHED")
        report, asked = self.run_with([playing, finished], [])
        self.assertEqual((report["candidates"], asked), (0, []))

    def test_a_failed_request_leaves_fixtures_unsettled_and_says_so(self):
        match = fixture("Boston College", "Rutgers")

        def broken(url):
            raise OSError("timed out")
        report = score_fallback.settle([match], "NCAAF", now=NOW, fetch=broken)
        self.assertEqual(report["settled"], 0)
        self.assertEqual(len(report["errors"]), 1)
        self.assertEqual(match["status"], "UPCOMING")

    def test_competitions_without_a_scoreboard_are_untouched(self):
        match = fixture("A", "B")
        report = score_fallback.settle([match], "OTHER", now=NOW, fetch=lambda url: 1 / 0)
        self.assertEqual(report["candidates"], 0)

    def test_basketball_settles_from_the_division_one_scoreboard(self):
        # Houston's 86-76 win at Florida was final on the scoreboard while the feed
        # still had it LIVE with no score (2026-11-18).
        match = fixture("Florida", "Houston", kickoff="2026-11-18T21:48:00Z", status="LIVE")
        asked = []

        def fetch(url):
            asked.append(url)
            return {"events": [event(team("Florida", "Florida Gators"), team("Houston", "Houston Cougars"),
                                     76, 86, date="2026-11-18T21:48Z")]}
        now = dt.datetime(2026, 11, 19, 0, 30, tzinfo=dt.timezone.utc)
        report = score_fallback.settle([match], "NCAAM", now=now, fetch=fetch)
        self.assertEqual(report["settled"], 1)
        self.assertEqual((match["status"], match["score"]["home"], match["score"]["away"]),
                         ("FINISHED", 76, 86))
        self.assertEqual(len(asked), 1)
        self.assertIn("mens-college-basketball", asked[0])
        self.assertIn("dates=20261118", asked[0])
        self.assertIn("groups=50", asked[0])

    def test_basketball_waits_for_a_game_to_be_long_enough_past_tip(self):
        match = fixture("Florida", "Houston", kickoff="2026-11-18T21:48:00Z")
        now = dt.datetime(2026, 11, 18, 23, 30, tzinfo=dt.timezone.utc)
        report = score_fallback.settle([match], "NCAAM", now=now, fetch=lambda url: 1 / 0)
        self.assertEqual(report["candidates"], 0)

    def test_a_date_only_kickoff_settles_from_that_days_board(self):
        """04:00Z in September is midnight Eastern: a date, not a time.

        CFBD and CBBD stamp an unannounced kickoff that way, and requiring it
        to agree with the real tip within the tolerance meant no such game was
        ever settled -- Alabama-Auburn sat at 05:00Z on 2026-11-28 and tipped at
        00:30Z the next day.
        """
        match = fixture("Boston College", "Rutgers", kickoff="2026-09-11T04:00:00Z")
        report, asked = self.run_with([match], [event(
            team("Boston College", "Boston College Eagles"),
            team("Rutgers", "Rutgers Scarlet Knights"), 28, 21, date="2026-09-11T23:30Z")])
        self.assertEqual(report["settled"], 1)
        self.assertEqual((match["score"]["home"], match["score"]["away"]), (28, 21))
        self.assertIn("dates=20260911", asked[0])

    def test_a_date_only_kickoff_still_needs_both_names(self):
        match = fixture("Miami", "Florida A&M", kickoff="2026-09-11T04:00:00Z")
        report, _ = self.run_with([match], [event(
            team("Miami (OH)", "Miami (OH) RedHawks"), team("Florida A&M", "Florida A&M Rattlers"),
            20, 17, date="2026-09-11T23:30Z")])
        self.assertEqual(report["settled"], 0)

    def test_a_timed_kickoff_far_from_the_board_is_still_refused(self):
        """Only the midnight-Eastern stamp is exempt from the tolerance."""
        match = fixture("Boston College", "Rutgers", kickoff="2026-09-11T05:00:00Z")
        report, _ = self.run_with([match], [event(
            team("Boston College", "Boston College Eagles"),
            team("Rutgers", "Rutgers Scarlet Knights"), 28, 21, date="2026-09-11T23:30Z")])
        self.assertEqual(report["settled"], 0)

    def test_a_campus_name_the_feeds_disagree_on_matches_through_the_alias_table(self):
        match = fixture("St. Thomas-Minnesota", "Liberty", kickoff="2026-09-11T23:30:00Z")
        report, _ = self.run_with([match], [event(
            team("Liberty", "Liberty Flames"),
            team("St. Thomas", "St. Thomas Tommies", "St Thomas"), 76, 67)])
        self.assertEqual(report["settled"], 1)
        self.assertEqual((match["score"]["home"], match["score"]["away"]), (67, 76))

    def small_school(self, home_group="Big South", away_group=None, away="Clinton College"):
        match = fixture("Winthrop", away, kickoff="2026-09-11T23:30:00Z")
        match["home"]["group"], match["away"]["group"] = home_group, away_group
        return match

    def test_a_small_school_opponent_named_differently_still_settles(self):
        """ESPN's "Clinton" is the schedule's "Clinton College" (2026-11-28)."""
        match = self.small_school()
        report, _ = self.run_with([match], [event(
            team("Winthrop", "Winthrop Eagles"), team("Clinton", "Clinton Golden Bears"), 107, 68)])
        self.assertEqual(report["settled"], 1)
        self.assertEqual((match["score"]["home"], match["score"]["away"]), (107, 68))

    def test_a_small_school_listed_at_home_keeps_our_sides(self):
        match = fixture("Humboldt State", "Nevada", kickoff="2026-09-11T23:30:00Z")
        match["away"]["group"] = "Mountain West"
        self.run_with([match], [event(
            team("Nevada", "Nevada Wolf Pack"),
            team("Cal Poly Humboldt", "Cal Poly Humboldt Lumberjacks"), 87, 51)])
        self.assertEqual((match["score"]["home"], match["score"]["away"]), (51, 87))

    def test_no_shared_word_is_no_match(self):
        match = self.small_school()
        report, _ = self.run_with([match], [event(
            team("Winthrop", "Winthrop Eagles"), team("Allen", "Allen Yellow Jackets"), 90, 60)])
        self.assertEqual(report["settled"], 0)

    def test_only_generic_words_in_common_is_no_match(self):
        match = self.small_school(away="Paine College")
        report, _ = self.run_with([match], [event(
            team("Winthrop", "Winthrop Eagles"), team("Benedict College", "Benedict College Tigers"), 90, 60)])
        self.assertEqual(report["settled"], 0)

    def test_two_conference_teams_get_no_loose_match(self):
        """Both sides on the schedule: an exact name pair is the only way in."""
        match = self.small_school(away_group="SoCon", away="Clinton College")
        report, _ = self.run_with([match], [event(
            team("Winthrop", "Winthrop Eagles"), team("Clinton", "Clinton Golden Bears"), 107, 68)])
        self.assertEqual(report["settled"], 0)

    def test_a_team_with_two_games_on_the_board_gets_no_loose_match(self):
        match = self.small_school()
        report, _ = self.run_with([match], [
            event(team("Winthrop", "Winthrop Eagles"), team("Clinton", "Clinton Golden Bears"), 107, 68),
            event(team("Winthrop", "Winthrop Eagles"), team("Furman", "Furman Paladins"), 70, 72,
                  date="2026-09-12T01:00Z", completed=False)])
        self.assertEqual(report["settled"], 0)


    def test_ncaa_relay_parenthetical_name_settles_through_the_name_table(self):
        """NCAA.com's "Miami (FL)" is our "Miami" (Miami v Wake Forest, 2026-12-05)."""
        import next_sources
        game = {"gameID": "6679555", "gameState": "final", "startTimeEpoch": str(int(dt.datetime(
                    2026, 9, 11, 23, 30, tzinfo=dt.timezone.utc).timestamp())), "startTime": "7:30 PM ET",
                "home": {"score": "31", "names": {"short": "Miami (FL)"}},
                "away": {"score": "34", "names": {"short": "Wake Forest"}}}
        match = fixture("Miami", "Wake Forest")
        report, _ = self.run_with([match], [next_sources._espn_event(game)])
        self.assertEqual(report["settled"], 1)
        self.assertEqual((match["score"]["home"], match["score"]["away"]), (31, 34))

    def test_ncaa_relay_miami_ohio_is_still_not_miami(self):
        import next_sources
        game = {"gameID": "1", "gameState": "final", "startTimeEpoch": str(int(dt.datetime(
                    2026, 9, 11, 23, 30, tzinfo=dt.timezone.utc).timestamp())), "startTime": "7:30 PM ET",
                "home": {"score": "20", "names": {"short": "Miami (OH)"}},
                "away": {"score": "17", "names": {"short": "Wake Forest"}}}
        match = fixture("Miami", "Wake Forest")
        report, _ = self.run_with([match], [next_sources._espn_event(game)])
        self.assertEqual(report["settled"], 0)

if __name__ == "__main__":
    unittest.main()
