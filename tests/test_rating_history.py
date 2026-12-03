"""The weekly rating line on team pages, and the history it is drawn from."""
import datetime as dt
import unittest

import build_static_pages as bsp
import rating_history as rh


def snap(date, season=2026, basis="adj_em", rows=None, key="MATCHDAY_CFB_RANKINGS"):
    rows = rows if rows is not None else [{"name": "A", "rating": 10.0, "rank": 2},
                                          {"name": "B", "rating": 12.5, "rank": 1}]
    return {key: {"available": True, "season": season, "published_on": date,
                  "basis": {"rating": basis}, "rankings": rows}}


class MergeTests(unittest.TestCase):
    def test_editions_accumulate_and_a_republish_replaces_only_its_date(self):
        h = rh.merge({}, snap("2026-09-07"))
        h = rh.merge(h, snap("2026-09-14", rows=[{"name": "A", "rating": 11, "rank": 1}]))
        h = rh.merge(h, snap("2026-09-14", rows=[{"name": "A", "rating": 11.5, "rank": 1}]))
        eds = h["ncaaf"]["editions"]
        self.assertEqual(sorted(eds), ["2026-09-07", "2026-09-14"])
        self.assertEqual(eds["2026-09-07"]["A"], [10.0, 2])
        self.assertEqual(eds["2026-09-14"]["A"], [11.5, 1])

    def test_new_season_or_basis_starts_a_new_line_but_old_snapshots_never_reset_it(self):
        h = rh.merge({}, snap("2025-11-30", season=2025))
        h = rh.merge(h, snap("2026-08-31", season=2026))
        self.assertEqual(list(h["ncaaf"]["editions"]), ["2026-08-31"])
        rh.merge(h, snap("2025-12-07", season=2025))
        self.assertEqual(h["ncaaf"]["season"], 2026)
        rh.merge(h, snap("2026-09-07", basis="elo"))
        self.assertEqual((h["ncaaf"]["basis"], list(h["ncaaf"]["editions"])), ("elo", ["2026-09-07"]))
        rh.merge(h, snap("2026-08-31", basis="adj_em"))  # an older edition on the old scale
        self.assertEqual(h["ncaaf"]["basis"], "elo")

    def test_unusable_tables_record_nothing(self):
        self.assertEqual(rh.merge({}, {}), {})
        self.assertEqual(rh.merge({}, snap("2026-09-07", rows=[])), {})
        self.assertEqual(rh.merge({}, snap("2026-09-07", rows=[{"name": "A", "rating": None, "rank": 1}])), {})

    def test_save_round_trips(self):
        import json, pathlib, tempfile
        h = rh.merge(rh.merge({}, snap("2026-09-07")), snap("2026-11-24", key="MATCHDAY_NCAAM_RANKINGS", season=2027))
        with tempfile.TemporaryDirectory() as tmp:
            path = pathlib.Path(tmp) / "h.json"
            rh.save(h, path)
            self.assertEqual(json.loads(path.read_text(encoding="utf-8")), h)


class WeeklyLineTests(unittest.TestCase):
    def test_a_sunday_ship_and_its_monday_or_tuesday_fix_are_one_week(self):
        eds = {d: {"A": [i, 1]} for i, d in enumerate(["2026-09-06", "2026-09-07", "2026-09-13", "2026-09-15", "2026-09-20"])}
        weeks = bsp._weekly(eds, (8, 20))
        self.assertEqual([str(d) for d, _ in weeks], ["2026-09-07", "2026-09-15", "2026-09-20"])

    def test_the_line_starts_at_the_last_preseason_edition(self):
        eds = {d: {"A": [1, 1]} for d in ["2026-08-31", "2026-10-11", "2026-10-25", "2026-11-09", "2026-11-16"]}
        self.assertEqual([str(d) for d, _ in bsp._weekly(eds, (11, 1))], ["2026-10-25", "2026-11-09", "2026-11-16"])

    def _sport(self, editions, key="ncaaf", bracketology=None):
        rows = [{"name": "Team A", "rating": 20, "rank": 1}]
        table = "MATCHDAY_CFB_RANKINGS" if key == "ncaaf" else "MATCHDAY_NCAAM_RANKINGS"
        return bsp.Sport(key, {table: {"rankings": rows}}, now=dt.datetime(2026, 12, 2),
                         history={key: {"editions": editions}}, bracketology=bracketology)

    def test_section_needs_two_weeks_and_describes_the_line(self):
        self.assertEqual(bsp._history_section("Team A", self._sport({"2026-09-07": {"Team A": [10, 9]}})), "")
        html = bsp._history_section("Team A", self._sport({
            "2026-09-07": {"Team A": [10.0, 9]}, "2026-09-14": {"Team A": [14.0, 3]},
            "2026-09-21": {"Team A": [13.0, 4]}}))
        self.assertIn("Rating this season", html)
        self.assertIn("Team A's power rating by week, from 10.0 (#9) on Sep 7 to 13.0 (#4) on Sep 21", html)
        self.assertIn("#3", html)
        self.assertIn('<span class="pct">+3.0</span>', html)

    def test_tournament_odds_come_from_bracketology_and_fail_quietly(self):
        brk = {"as_of": "2026-12-01T02:15:32Z", "teams": {"1": {"team_name": "Team A", "odds": {
            "make_field": 0.62, "seed": {"8": 0.2, "9": 0.25, "out": 0.38}, "rounds": None}}}}
        html = bsp._tourney_section("Team A", self._sport({}, "ncaam", brk))
        self.assertIn("62.0%", html)
        self.assertIn("25.0% chance", html)
        self.assertNotIn("Sweet 16", html)
        self.assertEqual(bsp._tourney_section("Team B", self._sport({}, "ncaam", brk)), "")
        self.assertEqual(bsp._chance(0.0004), "<0.1%")
        self.assertEqual(bsp._chance(0.99995), ">99.9%")


if __name__ == "__main__":
    unittest.main()
