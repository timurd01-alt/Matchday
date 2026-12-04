"""Team page scouting read (Build 1204F).

The read is written from the four factors and tempo Matchday already
publishes. It must say that it has no play-type data, so a reader never takes
it for a scheme breakdown, and every factor it can name as a weak spot must
carry an opponents' route.
"""
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


class TeamScoutTests(unittest.TestCase):
    def setUp(self):
        self.src = (ROOT / "app-teams.js").read_bytes().decode("utf-8")

    def test_basketball_page_carries_the_read(self):
        self.assertIn("+teamScoutHoopsHTML(name,prof,ranks,factorsRanked);", self.src)

    def test_read_states_it_has_no_play_type_data(self):
        self.assertIn("Matchday has no play-type data", self.src)

    def test_every_factor_has_a_route(self):
        body = self.src[self.src.index("function teamScoutHoopsHTML("):]
        keys = re.findall(r"^\s{4}(\w+):\{off:", body, re.M)
        self.assertEqual(len(keys), 8)
        self.assertEqual(body.count("route:'"), 8)


if __name__ == "__main__":
    unittest.main()
