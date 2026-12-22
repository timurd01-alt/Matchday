"""Phone, keyboard and search fixes from the 2026-12-21 review (Build 1222H)."""
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


class DesignFixesTests(unittest.TestCase):
    def test_team_search_covers_both_sports(self):
        core = read("app-1-core.js")
        go = core[core.index("function teamFindGo("):core.index("function changeSport(")]
        self.assertIn("teamFindOtherNames()", go)
        self.assertLess(go.index("pickSport("), go.index("openTeamPage(hit)"))

    def test_home_does_not_open_on_an_empty_recap(self):
        core = read("app-1-core.js")
        tab = core[core.index("function homeWeekTab("):core.index("function homeFollowsHere(")]
        self.assertIn("!homeRecapData().graded.length?'stakes'", tab)

    def test_team_page_leads_with_the_next_game(self):
        teams = read("app-teams.js")
        self.assertIn("${teamNextHTML(name,games.upcoming[0])}<div class=\"tpStatGrid teamStats\">", teams)
        # tmOpp() is a button for a rated opponent; one inside another is cut short.
        self.assertNotIn('<button type="button" class="teamNext"', teams)

    def test_every_clickable_team_name_is_reachable_by_keyboard(self):
        panels = read("app-3-panels.js")
        self.assertNotIn('<div class="gteam teamClickable" data-team', panels)
        self.assertNotIn('<span class="pollTeamInner">${teamMark', panels)
        self.assertIn(".teamClickable [role=link]", panels)

    def test_game_window_takes_and_returns_focus(self):
        features = read("app-4-features.js")
        self.assertIn("opener.focus({preventScroll:true})", features)
        self.assertIn(".modalClose')?.focus(", features)

    def test_phone_rankings_wrap_names_and_scroll_with_the_page(self):
        css = read("styles.css")
        phone = css[css.index("/* The sort tabs wrap under the heading"):]
        self.assertIn(".pollSection>.pollScroll{max-height:none}", phone)
        self.assertIn(".powerTable .pollTeam,.powerTable .pollTeamInner{white-space:normal}", phone)

    def test_card_kickoff_time_keeps_its_zone_on_a_second_line(self):
        # "11:00 AM CST" on one line ran into the team names (2026-12-21).
        core = read("app-1-core.js")
        score = core[core.index("function scoreText("):core.index("function scorePlainText(")]
        self.assertIn("kickClockHTML(m.kickoff)", score)
        self.assertIn(".kickZone{display:block", read("styles.css"))


if __name__ == "__main__":
    unittest.main()
