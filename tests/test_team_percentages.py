"""Every game on a team page finds its stored chance, whatever the sources call the teams."""
import datetime as dt
import json
from pathlib import Path
import tempfile
import unittest

import picks_check
import team_percentages as tp

ROOT = Path(__file__).resolve().parents[1]
UTC = dt.timezone.utc
RATED = ["Sam Houston Bearkats", "Troy Trojans", "San José State Spartans", "Michigan State Spartans", "Miami (OH) RedHawks"]


def card(event, selection, chance, starts="2026-09-05T23:00:00Z"):
    return {"event_name": event, "selection": selection, "probability_pct": chance, "starts_at": starts}


def pick(event="e1", made="2026-12-20T00:00:00Z", chance=60.0, kickoff="2026-12-22T00:00:00Z"):
    return {"sport": "ncaaf", "event_id": event, "home": "Troy Trojans", "away": "Sam Houston State Bearkats",
            "kickoff": kickoff, "generated_at": made, "market_pct": 55,
            "sides": [{"is_home": True, "model_pct": chance}, {"is_home": False, "model_pct": 100 - chance}]}


class NamesTest(unittest.TestCase):
    names = tp.Names("ncaaf", RATED)

    def test_other_spellings_join(self):
        for other, rated in (("Sam Houston State Bearkats", RATED[0]), ("San Jose State Spartans", RATED[2]),
                             ("San José St Spartans", RATED[2]), ("Michigan St Spartans", RATED[3])):
            self.assertEqual(self.names(other), rated)

    def test_a_likeness_is_not_a_match(self):
        for other in ("Miami (OH) Hamilton Harriers", "Miami Hurricanes", "Michigan Wolverines", "Troy", "", None):
            self.assertIsNone(self.names(other))


class FillTest(unittest.TestCase):
    names = tp.Names("ncaaf", RATED)
    game = ["2026-09-05T23:00:00Z", "Troy Trojans", "Sam Houston Bearkats", 20, 17]

    def fill(self, cards=(), pregame=(), game=None):
        return tp.fill([game or self.game], self.names, list(cards), list(pregame))[0]

    def test_the_chance_is_the_home_sides(self):
        event = "Sam Houston State Bearkats at Troy Trojans"
        self.assertEqual(self.fill([card(event, "Troy Trojans", 70)]), 70)
        self.assertEqual(self.fill([card(event, "Sam Houston State Bearkats", 70)]), 30)

    def test_a_row_can_shorten_the_teams_and_name_the_pick_in_full(self):
        names = tp.Names("ncaaf", RATED, {"Troy": RATED[1], "Sam Houston": RATED[0]})
        row = card("Sam Houston at Troy", "Sam Houston Bearkats", 70)
        self.assertEqual(tp.fill([self.game], names, [row], []), [30])
        self.assertEqual(tp.fill([self.game], names, [{**row, "selection": "Duke Blue Devils"}], []), [None])

    def test_sides_reversed_at_a_neutral_site(self):
        self.assertEqual(self.fill([card("Troy Trojans at Sam Houston State Bearkats", "Troy Trojans", 70)]), 70)

    def test_the_lock_outranks_the_published_forecast_which_fills_a_missed_lock(self):
        published = [{"home": "Troy Trojans", "away": "Sam Houston Bearkats", "when": tp.moment(self.game[0]), "model": 61}]
        self.assertEqual(self.fill([card("Sam Houston State Bearkats at Troy Trojans", "Troy Trojans", 70)], published), 70)
        self.assertEqual(self.fill([], published), 61)

    def test_another_opponent_or_another_day_is_not_this_game(self):
        self.assertIsNone(self.fill([card("Michigan St Spartans at Troy Trojans", "Troy Trojans", 70)]))
        self.assertIsNone(self.fill([card("Sam Houston State Bearkats at Troy Trojans", "Troy Trojans", 70, "2026-09-12T23:00:00Z")]))

    def test_an_unrated_opponent_is_settled_by_the_start_time(self):
        game = [self.game[0], "Troy Trojans", "Regis (CO)", 20, 17]
        event = "Regis University REGIS UNIVERSITY at Troy Trojans"
        self.assertEqual(self.fill([card(event, "Troy Trojans", 99)], game=game), 99)
        self.assertIsNone(self.fill([card(event, "Troy Trojans", 99, "2026-09-05T12:00:00Z")], game=game))


class LedgerTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = Path(tmp.name) / "ledger.json"
        self.now = dt.datetime(2026, 12, 21, tzinfo=UTC)

    def test_the_last_forecast_before_kickoff_stands(self):
        self.assertEqual(tp.remember([pick()], self.now, self.path), 1)
        self.assertEqual(tp.remember([pick(chance=64)], self.now, self.path), 1)
        self.assertEqual(tp.remember([pick(chance=90)], self.now + dt.timedelta(days=2), self.path), 0)
        self.assertEqual([g["model"] for g in tp.from_ledger(tp.load_ledger(self.path), "ncaaf")], [64])

    def test_a_forecast_made_after_kickoff_is_never_kept(self):
        self.assertIsNone(tp.from_pick(pick(made="2026-12-22T01:00:00Z")))

    def test_an_unreadable_record_is_not_overwritten(self):
        self.path.write_text("<<<<", encoding="utf-8")
        with self.assertRaises(ValueError):
            tp.remember([pick()], self.now, self.path)

    def test_the_kept_file_holds_no_price_and_every_ship_commits_it(self):
        ledger = tp.load_ledger(ROOT / "pregame_picks.json")
        self.assertGreater(len(ledger["ncaam"]), 3000)
        self.assertEqual({len(row) for rows in ledger.values() for row in rows.values()}, {4})
        self.assertRegex((ROOT / "automation/sunday_ship.ps1").read_text(encoding="utf-8"), r"git add -- [^\n]*pregame_picks\.json")


class PublishedRecordTest(unittest.TestCase):
    def test_every_rated_team_is_found_in_the_record(self):
        snapshot = (ROOT / "matchday-cfb-snapshot.js").read_text(encoding="utf-8")
        cards = picks_check._const(snapshot, "MATCHDAY_TRDLAB_SCORECARD")["sports"]
        for sport, const in (("ncaaf", "MATCHDAY_CFB_RANKINGS"), ("ncaam", "MATCHDAY_NCAAM_RANKINGS")):
            rated = [r["name"] for r in picks_check._const(snapshot, const)["rankings"]]
            names, rows = tp.Names(sport, rated), cards[sport]["recent"]
            if len(rows) < 1500 * (sport == "ncaam") + 500:
                continue  # early season: not every team has played
            found = {names(n) for r in rows for n in r["event_name"].split(" at ")}
            self.assertEqual(set(rated) - found, set(), sport)


class UnlockedTest(unittest.TestCase):
    now = dt.datetime(2026, 9, 8, tzinfo=UTC)

    def test_only_games_without_a_lock_are_listed_by_number(self):
        def row(number, opponent, day, home=True):
            return {"id": f"cfbd-{number}", "date": day, "kickoff": day + "T23:00:00Z", "home": home, "opponent": opponent}
        season = {"Troy Trojans": [row(1, RATED[0], "2026-09-05"), row(2, RATED[3], "2026-09-06"), row(3, RATED[4], "2026-09-07")],
                  RATED[0]: [row(1, "Troy Trojans", "2026-09-05", home=False)]}
        locked = [card("Sam Houston State Bearkats at Troy Trojans", "Troy Trojans", 70)]
        published = [{"home": "Troy Trojans", "away": "Michigan St Spartans", "when": tp.moment("2026-09-06T23:00:00Z"), "model": 12.5}]
        chances, coverage = tp.unlocked(season, tp.Names("ncaaf", RATED), locked, published, self.now)
        self.assertEqual(chances, {"2": 12.5})
        self.assertEqual(coverage, {"recent": [3, 1], "teams": {RATED[4]: [1, 1], "Troy Trojans": [3, 1]}})


class OpponentLinkTest(unittest.TestCase):
    def test_a_schedule_opponent_links_only_under_its_full_rated_name(self):
        app = (Path(__file__).resolve().parents[1] / "app-teams.js").read_text(encoding="utf-8")
        self.assertIn("return r&&r.name===name?r:null", app)
        for start in ("const up=upcoming.map(", "function teamFormHTML("):
            self.assertIn("teamsOpponent", app[app.index(start):][:900])
        # The upcoming rows, the finished rows and the next-game box.
        self.assertEqual(app.count(",teamsOpponent)}"), 3)


class CoverageCheckTest(unittest.TestCase):
    def snapshot(self, graded=10, total=10):
        cards = json.dumps({"sports": {"ncaaf": {"recent": [{"result": "win"}] * graded, "record": {"picks": total}}}})
        return f"const MATCHDAY_TRDLAB_SCORECARD={cards};\n"

    def extras(self, blank, recent=(40, 2)):
        return {"ncaaf": {"coverage": {"recent": list(recent), "teams": {RATED[0]: [6, blank]}}}}

    def test_silent_when_the_pages_are_full(self):
        self.assertEqual(picks_check.percentages(self.snapshot(), self.extras(1)), [])
        self.assertEqual(picks_check.percentages("", {}), [])

    def test_a_team_that_lost_its_chances_is_named(self):
        found = picks_check.percentages(self.snapshot(), self.extras(5))
        self.assertEqual(len(found), 1)
        self.assertIn(RATED[0], found[0])

    def test_a_blank_fortnight_and_a_record_cut_short_are_reported(self):
        self.assertIn("20 of 40 games", picks_check.percentages(self.snapshot(), self.extras(1, (40, 20)))[0])
        self.assertIn("lists 5 of its 10", picks_check.percentages(self.snapshot(5), self.extras(0))[0])


if __name__ == "__main__":
    unittest.main()
