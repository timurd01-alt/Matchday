"""Pregame lines that fill a team page's Market column where the lock has none."""
import tempfile
import types
import unittest
from datetime import date
from pathlib import Path
from unittest import mock

import build_static_pages as bsp
import market_lines as ml

ROOT = Path(__file__).resolve().parents[1]


def row(number, home=-200, away=170, spread=-5, provider="Draft Kings"):
    return {"gameId": number, "lines": [{"provider": provider, "homeMoneyline": home,
                                         "awayMoneyline": away, "spread": spread}]}


class FakeAdapter:
    def __init__(self, games, lines):
        self.answers, self.calls = {"/games": games, "/lines": lines}, []

    def _get(self, path, params):
        self.calls.append((path, params))
        return self.answers[path]


class MarketLinesTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)

    def test_the_margin_is_removed(self):
        self.assertEqual(ml.home_chance(row(1)), 64.3)
        self.assertEqual(ml.home_chance(row(1, 170, -200, 5)), 35.7)

    def test_a_line_that_cannot_be_trusted_is_refused(self):
        self.assertIsNone(ml.home_chance(row(1, None, 170)))
        self.assertIsNone(ml.home_chance(row(1, spread=5)))            # spread favours the other side
        self.assertIsNone(ml.home_chance(row(1, -10000, -10000, None)))  # not a real pair of prices
        self.assertIsNone(ml.home_chance(row(1, provider="Someone")))
        self.assertIsNone(ml.home_chance({"gameId": 1}))

    def test_only_hosted_games_are_kept(self):
        games = [{"id": 1, "neutralSite": False}, {"id": 2, "neutralSite": True}, {"id": 3}]
        fake = FakeAdapter(games, [row(1), row(2), row(3), row(4)])
        self.assertEqual(ml.refresh(fake, "2026-27", date(2026, 12, 22), self.root), 1)
        self.assertEqual(ml.load("2026-27", self.root), {"1": 64.3})
        # The first read covers the season; the next only the days around today.
        fake.calls.clear()
        ml.refresh(fake, "2026-27", date(2026, 12, 22), self.root)
        self.assertEqual([p for p, _ in fake.calls], ["/games", "/lines"])
        self.assertEqual(fake.calls[1][1]["startDateRange"], "2026-12-18T00:00:00Z")

    def test_archive_ids_give_the_provider_number(self):
        self.assertEqual(ml.provider_id("cbbd-377909"), "377909")
        self.assertEqual(ml.provider_id("ncaam-377909"), "377909")
        self.assertEqual(ml.provider_id("legacyfeed-377909"), "")
        self.assertEqual(ml.provider_id(None), "")

    def test_extras_carry_the_chance_for_that_game_only(self):
        def g(number, home, opponent, day):
            return {"id": f"cbbd-{number}", "date": day, "kickoff": day + "T20:00:00Z", "home": home,
                    "opponent": opponent, "for": 70, "against": 60, "post": False}
        season = {"games": {"A": [g(1, True, "B", "2026-12-01"), g(2, False, "C", "2026-12-03")]}}
        sport = types.SimpleNamespace(key="ncaam", teams=[], table={"season": 2027}, past=None, tourney_as_of="",
                                      factor_rank={}, rank={}, tourney={})
        with mock.patch.object(bsp, "load_archive_season", return_value=season), \
                mock.patch.object(ml, "load", return_value={"1": 64.3, "9": 20.0}):
            extras = bsp.team_extras(sport)
        self.assertEqual(extras["season_games"], [["2026-12-01T20:00:00Z", "A", "B", 70, 60, 64.3],
                                                  ["2026-12-03T20:00:00Z", "C", "A", 60, 70]])
        self.assertEqual(extras["line_ahead"], {"9": 20.0})

    def test_the_lock_always_wins_and_the_publisher_reads_the_lines(self):
        source = (ROOT / "app-teams.js").read_text(encoding="utf-8")
        self.assertIn("const g=r.market==null&&lined.find(", source)
        self.assertIn("if(g.market!=null)continue;", source)
        workflow = (ROOT / ".github/workflows/publish-snapshot.yml").read_text(encoding="utf-8")
        self.assertLess(workflow.index("market_lines.py"), workflow.index("Persist the private game archive"))


if __name__ == "__main__":
    unittest.main()
