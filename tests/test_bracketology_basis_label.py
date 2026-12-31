"""Readers must be able to find out what the bracket odds assume.

A team at 53% to make the field can show 46% to reach the Round of 64, because
round odds are for the bracket as drawn. The page's own footnote was removed
(owner, 2026-12-31); the explanation lives in Learn, so a new kind of odds from
the engine must update that lesson.
"""

import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class BracketologyBasisLabelTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.page = (ROOT / "app-bracketology.js").read_text(encoding="utf-8")
        cls.learn = (ROOT / "app-learn.js").read_text(encoding="utf-8")
        cls.handoff = json.loads((ROOT / "bracketology_ncaam.json").read_text(encoding="utf-8"))

    def test_learn_explains_the_published_odds_basis(self):
        self.assertEqual(self.handoff["odds_basis"], "season_unconditional_rounds_as_drawn")
        self.assertIn("Round and title odds are for the bracket as drawn", self.learn)

    def test_the_page_carries_no_footnotes(self):
        self.assertNotIn("bkSource", self.page)
        self.assertNotIn("Early-season uncertainty", self.page)

    def test_first_four_at_large_teams_are_the_lowest_at_large_seeds(self):
        at_large = [f for f in self.handoff["field"] if f["bid"] == "at_large"]
        play_in = [f["overall_seed"] for f in at_large if f["first_four"]]
        byes = [f["overall_seed"] for f in at_large if not f["first_four"]]
        if play_in and byes and self.handoff["bracket"]["kind"] == "projected":
            self.assertGreater(min(play_in), max(byes))


if __name__ == "__main__":
    unittest.main()
