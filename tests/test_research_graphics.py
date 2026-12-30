"""Research's topics, and its Just for fun graphics (research-graphics.js)."""
import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


class ResearchGraphics(unittest.TestCase):
    def setUp(self):
        self.src = (ROOT / "research-graphics.js").read_text(encoding="utf-8")
        self.views = (ROOT / "app-2-views.js").read_text(encoding="utf-8")

    def test_loaded_after_the_helpers_it_uses(self):
        index = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn("'app-2-views.js','research-graphics.js',", index)

    def test_the_team_filter_only_redraws_research(self):
        # The Scorecard shares the class and comes first in the page: unscoped,
        # the filter overwrote it and left Research unfiltered (1223V).
        self.assertIn("document.querySelector('#view-news .collegeResearch')", self.views)
        self.assertNotIn("document.querySelector('.collegeResearch')", self.views)
        self.assertNotIn("querySelector('.rsGfx')", self.src)

    def test_the_loop_search_is_bounded(self):
        self.assertIn("function rsGfxLoop(teams,beat,limit=20000)", self.src)
        self.assertIn("if(++steps>limit)return false;", self.src)

    def test_research_opens_one_topic_and_keeps_every_panel(self):
        for label in ("This week", "Strength", "Playing style", "Luck", "Just for fun"):
            self.assertIn(f"'{label}']", self.views)
        body = self.views[self.views.index("const topics={"):self.views.index("const label=RS_TOPICS")]
        for call in ("rrWeek(football)", "matchupBlockHTML()", "rrStrength(football)", "rrStyle(football)", "rrLuck()", "rsGraphics('fun')"):
            self.assertIn(call, body)
        for panel in ("rsGfxChain(D)", "rsGfxCircle(D)", "rsGfxScores(D,", "rsGfxWeather()", "rsGfxTwins(D)"):
            self.assertIn(panel, self.src)

    def test_a_bigger_lead_is_never_less_safe(self):
        block = self.src[self.src.index("const RS_LEAD={"):self.src.index("function rsGfxLead()")]
        lists = [json.loads(x) for x in re.findall(r"\[[\d.,]+\]", block)]
        self.assertEqual(len(lists), 10)  # five moments, each a chance list and a count list
        for chances, teams in zip(lists[::2], lists[1::2]):
            self.assertEqual((len(chances), len(teams)), (25, 25))
            self.assertEqual(chances, sorted(chances))
            self.assertTrue(50 < chances[0] and chances[-1] < 100)
            self.assertTrue(all(isinstance(n, int) and n >= 10 for n in teams))

    def test_moving_the_slider_keeps_the_slider(self):
        setter = self.src[self.src.index("function rsGfxLeadSet("):self.src.index("// part: 'fun'")]
        self.assertIn("['h3','.rsLeadCols']", setter)
        self.assertNotIn("rsGfxRedraw", setter)

    def test_final_names_no_prefix_reaches_match_the_page_builder(self):
        import sys
        sys.path.insert(0, str(ROOT / "pipeline"))
        import build_static_pages
        for full, short in build_static_pages.ARCHIVE_ALIASES.items():
            self.assertIn(f"'{full}':'{short}'", self.views)


if __name__ == "__main__":
    unittest.main()
