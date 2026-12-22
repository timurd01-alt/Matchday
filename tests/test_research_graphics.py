"""Research's Rabbit holes section (research-graphics.js)."""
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

    def test_every_panel_can_be_jumped_to(self):
        for title in ("We beat a team that beat a team", "Circle of chaos", "Every final score", "Weather games", "Style twins"):
            self.assertIn(f"rsTop('{title}'", self.src)
            self.assertIn(f"'{title}']", self.views)

    def test_final_names_no_prefix_reaches_match_the_page_builder(self):
        import sys
        sys.path.insert(0, str(ROOT / "pipeline"))
        import build_static_pages
        for full, short in build_static_pages.ARCHIVE_ALIASES.items():
            self.assertIn(f"'{full}':'{short}'", self.views)


if __name__ == "__main__":
    unittest.main()
