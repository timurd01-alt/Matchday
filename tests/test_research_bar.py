"""Research: topics and the team filter share one bar, and page titles stand alone."""
import pathlib
import re
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
read = lambda name: (ROOT / name).read_text(encoding="utf-8", errors="replace")


class ResearchBar(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.js = read("app-2-views.js")
        cls.menu = cls.js[cls.js.index("function rsTeamFilterMenu("):cls.js.index("function rsTeamFilterSet(")]

    def test_the_menu_offers_every_group_the_filter_understands(self):
        ok = self.js[self.js.index("function rsTeamOK("):]
        for value in ("all", "top:25", "top:50", "top:100", "tier:power", "tier:g5"):
            self.assertIn(f"opt('{value}'", self.menu)
        self.assertIn("opt('conf:'+c,c)", self.menu)
        for kind in ("top", "conf"):
            self.assertIn(f"'{kind}", ok[:900])
        self.assertIn("set='rsTeamFilterSet'", self.menu)
        self.assertIn('onchange="${set}(this.value)"', self.menu)

    def test_power_ratings_carry_the_same_filter(self):
        panels = read("app-3-panels.js")
        self.assertIn("rsTeamFilterMenu(currentSportKey()==='ncaaf',false,powerFilterValue(),'Filter the power ratings','powerFilterSet')", panels)
        setter = panels[panels.index("function powerFilterSet("):panels.index("function powerMoreRows(")]
        # Rows are hidden in place, so ranks stay national and the page never redraws.
        self.assertIn("linkView()", setter)
        self.assertNotIn("renderGroups", setter)
        self.assertIn("groups:{get:()=>({filter:powerFilterValue()", panels)
        self.assertIn(".powerTable tr.powerOut{display:none}", read("styles.css"))

    def test_the_filter_rests_on_compare_only(self):
        self.assertIn("rsTeamFilterMenu(football,RS_TOPIC==='compare')", self.js)

    def test_methodology_comes_before_the_bar_on_the_left(self):
        self.assertIn("${rsMethodology(football)}${tabs}", self.js)
        self.assertNotIn("rsMethod\"", self.js)

    def test_no_descriptions_beside_page_titles(self):
        self.assertNotIn("PAGE_TAGS", read("app-3-panels.js"))
        self.assertNotIn("How to read the numbers", read("app-learn.js"))
        for name in ("app-1-core.js", "app-teams.js", "app-learn.js"):
            for tag in re.findall(r'<small class="pageTag">([A-Za-z &·]+)</small>', read(name)):
                self.assertEqual(tag, "Updates every minute", name)


if __name__ == "__main__":
    unittest.main()
