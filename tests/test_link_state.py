"""Links that keep what was picked, and lists that fit a phone (Build 1233A)."""
import pathlib
import re
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
read = lambda name: (ROOT / name).read_text(encoding="utf-8")
PANELS, CSS = read("app-3-panels.js"), read("styles.css")


class LinkStateTests(unittest.TestCase):
    def test_every_picker_updates_the_address(self):
        for name, start in (("app-1-core.js", "function setGameFilter("), ("app-2-views.js", "function rsTopicSet("),
                            ("app-2-views.js", "function rsTeamFilterSet("), ("app-3-panels.js", "function standingsFilter("),
                            ("app-teams.js", "function teamsFilter("), ("app-teams.js", "function teamsSort("),
                            ("app-debates.js", "function talkBoardSet("), ("app-debates.js", "function talkSortSet("),
                            ("app-learn.js", "window.__learnTab=")):
            text = read(name)
            self.assertIn("linkView()", text[text.index(start):][:320], start)

    def test_links_are_read_at_the_start_and_on_back(self):
        self.assertEqual(read("app-4-features.js").count("applyLinkState("), 4)

    def test_a_saved_list_is_never_put_in_a_link(self):
        self.assertIn("['all','saved'].includes(TALK_BOARD)?''", PANELS)


class PhoneFitTests(unittest.TestCase):
    def test_filters_and_categories_do_not_slide_sideways(self):
        for selector in (".gameFilters", ".talkRail"):
            for rule in re.findall(re.escape(selector) + r"\{([^}]*)\}", CSS):
                self.assertNotIn("overflow-x:auto", rule, selector)

    def test_a_search_or_conference_is_never_cut_short(self):
        self.assertIn("LIST_PHONE.matches&&!q&&!TEAM_LIST.conf?TEAMS_SHOWN:Infinity", read("app-teams.js"))
        # Standings show every team of every conference: no button (owner, 2026-12-31).
        self.assertNotIn("standingsOpen", PANELS)


class FanShareTests(unittest.TestCase):
    def test_all_fans_is_100_and_chances_stay_under(self):
        self.assertIn("n>=100?100:n>=99.95?99.9", read("app-2-views.js"))
        self.assertIn("function chanceShown(v){return Math.max(.1,Math.min(99.9,Number(v)))}", read("app-1-core.js"))


if __name__ == "__main__":
    unittest.main()
