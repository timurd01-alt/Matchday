"""The marks the trophy rules read, from provider rows (Build 1231A)."""
import datetime as dt
import json
import pathlib
import re
import sys
import tempfile
import unittest
from unittest import mock

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "pipeline"))
import trophy_facts as tf  # noqa: E402

UTC = dt.timezone.utc


def foot(**x):
    return {"id": 1, "week": 6, "seasonType": "regular", "completed": True, "neutralSite": False, "conferenceGame": False, "homeTeam": "A",
            "awayTeam": "B", "homePoints": 20, "awayPoints": 10, "homeLineScores": [5, 5, 5, 5], "homeConference": "SEC", "awayConference": "ACC", "notes": None, "playoff": None, **x}


def hoop(**x):
    return {"id": 2, "status": "final", "startDate": "2026-12-05T01:00:00.000Z", "neutralSite": False, "conferenceGame": False, "tournament": None, "homeTeam": "A",
            "awayTeam": "B", "homePoints": 70, "awayPoints": 68, "homePeriodPoints": [30, 40], "homeConference": "SEC", "awayConference": "ACC", "homeSeed": None, "awaySeed": None, **x}


def play(left, home, away, period=2):
    return {"period": period, "secondsRemaining": left, "homeScore": home, "awayScore": away}


class FactTests(unittest.TestCase):
    def bits(self, game, weeks=()):
        return tf.football_facts([game], list(weeks))["1"][0]

    def test_football_marks(self):
        self.assertEqual(tf.football_facts([foot()], [])["1"], [0, "SEC", "ACC", 0, 0])
        self.assertEqual(tf.football_facts([foot(completed=False), foot(homePoints=None)], []), {})
        self.assertEqual(self.bits(foot(homeLineScores=[5, 5, 5, 5, 0], neutralSite=True, conferenceGame=True, week=1)),
                         tf.OVERTIME | tf.NEUTRAL | tf.CONFERENCE | tf.OPENING)
        post = lambda **x: self.bits(foot(seasonType="postseason", week=1, **x))
        self.assertEqual(post(notes="Pop-Tarts Bowl"), tf.BOWL)
        self.assertEqual(post(notes="College Football Playoff Quarterfinal at the Rose Bowl", playoff={"round": "quarterfinal"}), tf.BOWL)
        self.assertEqual(post(notes="College Football Playoff First Round Game", playoff={"round": "first_round"}), 0)
        self.assertEqual(post(notes="College Football Playoff National Championship Presented by AT&T"), tf.TITLE)

    def test_number_one_falls_only_to_an_unranked_team(self):
        week = lambda n, ranks: {"seasonType": "regular", "week": n, "polls": [{"poll": "Coaches Poll", "ranks": [{"school": "A", "rank": 1}]},
                                 {"poll": "AP Top 25", "ranks": [{"school": s, "rank": r} for s, r in ranks]}]}
        weeks = [week(5, [("A", 1)]), week(6, [("B", 1), ("C", 2)])]
        self.assertEqual(self.bits(foot(), weeks), tf.TOPPLED)
        self.assertEqual(self.bits(foot(homeTeam="C"), weeks), 0)
        self.assertEqual(self.bits(foot(week=5), weeks), 0)
        polls = [{"team": "B", "ranking": 1, "pollDate": "2026-11-30T00:00:00Z"}, {"team": "Z", "ranking": 1, "pollDate": "2026-12-07T00:00:00Z"}]
        self.assertEqual(tf.basketball_facts([hoop()], polls)["2"][0], tf.TOPPLED)
        self.assertEqual(tf.basketball_facts([hoop(startDate="2026-12-08T01:00:00.000Z")], polls)["2"][0], 0)

    def test_basketball_marks(self):
        self.assertEqual(tf.basketball_facts([hoop(status="in_progress")], []), {})
        self.assertEqual(tf.basketball_facts([hoop(homePeriodPoints=[30, 30, 10], awayConference="SEC")], [])["2"], [tf.OVERTIME | tf.CONFERENCE, "SEC", "SEC", 0, 0])
        ncaa = hoop(tournament="NCAA", neutralSite=True, homeSeed=5, awaySeed=12)
        self.assertEqual(tf.basketball_facts([ncaa], [])["2"], [tf.NEUTRAL | tf.TOURNAMENT, "SEC", "ACC", 5, 12])
        self.assertEqual(tf.basketball_facts([{**ncaa, "tournament": "NIT"}], [])["2"][3:], [0, 0])

    def test_a_buzzer_beater_is_a_basket_with_no_time_left(self):
        self.assertTrue(tf.at_the_horn([play(20, 68, 68), play(0, 70, 68)], 70, 68))
        self.assertTrue(tf.at_the_horn([play(20, 67, 68), play(0, 70, 68), play(0, 70, 68)], 70, 68))
        self.assertFalse(tf.at_the_horn([play(20, 68, 68), play(2, 70, 68), play(0, 70, 68)], 70, 68))
        self.assertFalse(tf.at_the_horn([play(20, 68, 68), play(0, 69, 68)], 69, 68))   # a free throw
        self.assertFalse(tf.at_the_horn([play(9, 68, 66), play(0, 70, 66)], 70, 66))    # already ahead
        self.assertFalse(tf.at_the_horn([play(0, 68, 66, 1), play(0, 70, 68)], 70, 68))
        self.assertIsNone(tf.at_the_horn([play(20, 68, 68)], 70, 68))
        self.assertIsNone(tf.at_the_horn([], 70, 68))


class FileTests(unittest.TestCase):
    def test_refresh_then_build_names_no_team_and_keeps_a_fuller_file(self):
        now = dt.datetime(2026, 12, 26, 15, tzinfo=UTC)
        games = [hoop(id=i, homeTeam="Duke", awayTeam="Kansas") for i in range(1, 21)]

        class Adapter:
            calls = []

            def _get(self, path, params=None):
                self.calls.append(path)
                if path == "/games":
                    return games if params["startDateRange"].startswith("2026-10") else []
                return [play(9, 68, 68), play(0, 70, 68)] if path.startswith("/plays") else []

        with tempfile.TemporaryDirectory() as folder, mock.patch.object(tf, "STORE", pathlib.Path(folder) / "s"), mock.patch.object(tf, "HORN_CALLS", 5):
            self.assertEqual(tf.refresh("ncaam", now, Adapter()), 20)
            self.assertEqual(sum(c.startswith("/plays") for c in Adapter.calls), 5)
            count = len(Adapter.calls)
            tf.refresh("ncaam", now + dt.timedelta(hours=2), Adapter())  # once a day
            self.assertEqual(len(Adapter.calls), count)
            out = pathlib.Path(folder) / "site"
            self.assertTrue(tf.build(out, now.date()))
            text = (out / tf.NAME).read_text(encoding="utf-8")
            self.assertNotIn("Duke", text)
            rows = json.loads(re.search(r"FACTS=(.*);", text)[1])["ncaam"]
            self.assertEqual(len(rows), 20)
            self.assertEqual(sum(row[0] & tf.HORN > 0 for row in rows.values()), 5)
            del games[5:]
            with self.assertRaises(ValueError):
                tf.refresh("ncaam", now + dt.timedelta(days=1), Adapter())

    def test_marks_match_the_server(self):
        server = (ROOT / "api" / "_trophies.js").read_text(encoding="utf-8")
        for name, bit in re.findall(r"(\w+): (\d+)", re.search(r"FLAGS = \{(.*?)\}", server)[1]):
            self.assertEqual(getattr(tf, name.upper()), int(bit), name)

    def test_nothing_on_file_writes_nothing(self):
        with tempfile.TemporaryDirectory() as folder, mock.patch.object(tf, "STORE", pathlib.Path(folder) / "none"):
            self.assertFalse(tf.build(pathlib.Path(folder) / "site"))
            self.assertFalse((pathlib.Path(folder) / "site").exists())


if __name__ == "__main__":
    unittest.main()
