"""Phone, keyboard and search fixes from the 2026-12-21 review (Build 1222H)."""
import re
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

    def test_phone_rankings_wrap_names(self):
        css = read("styles.css")
        phone = css[css.index("/* The sort tabs wrap under the heading"):]
        self.assertIn(".powerTable .pollTeam,.powerTable .pollTeamInner{white-space:normal}", phone)

    def test_card_kickoff_time_keeps_its_zone_on_a_second_line(self):
        # "11:00 AM CST" on one line ran into the team names (2026-12-21).
        core = read("app-1-core.js")
        score = core[core.index("function scoreText("):core.index("function scorePlainText(")]
        self.assertIn("kickClockHTML(m.kickoff)", score)
        self.assertIn(".kickZone{display:block", read("styles.css"))

    def test_power_rating_scrolls_inside_its_box(self):
        # The owner asked for the inside scroll back and no button (2026-12-22).
        # The wheel must still carry on to the page at either end.
        css, panels = read("styles.css"), read("app-3-panels.js")
        rule = css[css.index(".pollScroll.powerScroll{"):]
        rule = rule[:rule.index("}")]
        self.assertIn("overflow-y:auto", rule)
        self.assertNotIn("overscroll-behavior", rule)
        self.assertRegex(panels, r'class="pollScroll powerScroll"[^>]* tabindex="0"')
        self.assertNotIn("powerShowAll", panels)

    def test_in_play_keeps_finished_games_apart(self):
        core = read("app-1-core.js")
        body = core[core.index("function renderPending("):core.index("function renderMatches(")]
        self.assertIn("x.L&&!x.L.final", body)
        self.assertIn("'Just finished',done", body)

    def test_tab_switches_reuse_built_pages(self):
        # Both of these had quietly switched off (found 2026-12-22): parked
        # pages kept 10px of padding, so parking fell back to display:none,
        # and pages were looked up on rail buttons that no longer name them.
        panels = read("app-3-panels.js")
        # content-visibility:hidden kept the last tab's scroll limit, so pages
        # stopped part way down (1223E). Parked views are clipped to nothing.
        parked = re.search(r"\.view\.viewParked\{([^}]*)\}", read("styles.css")).group(1)
        self.assertNotIn("content-visibility", parked)
        for rule in ("height:0!important", "padding:0!important", "overflow:clip!important", "contain:strict"):
            self.assertIn(rule, parked)
        # inert restyles every element of a view, so a switch never sets it; the
        # Tab and find keys do, before the browser acts on them (2026-12-22).
        switch = panels[panels.index("function setView("):panels.index("function viewIsShowable(")]
        self.assertNotIn("el.inert=!on", switch)
        self.assertIn("el.setAttribute('aria-hidden','true')", switch)
        self.assertIn("e.key==='Tab'", panels)
        self.assertIn("el.inert=true", panels)

    def test_rankings_lay_out_the_first_rows_only(self):
        # All 365 rows at once tripled the time to open Rankings.
        panels = read("app-3-panels.js")
        self.assertIn('onscroll="powerMoreRows(this)"', panels)
        self.assertIn(".powerTable tr.powerLater{display:none}", read("styles.css"))
        need = panels[panels.index("function viewNeedsPrerender("):panels.index("function scheduleViewPrerender(")]
        self.assertIn("sectionViews(sectionOf(v)).includes(v)", need)
        self.assertNotIn('.navbtn[data-v="', need)
        # Each page built ahead must be a sub-tab, or it is never built.
        ahead = panels.split("const PRERENDER_VIEWS=[")[1].split("]")[0].replace("'", "").split(",")
        for view in ahead:
            self.assertRegex(read("index.html"), rf'class="subtab"[^>]*data-v="{view}"')

    def test_games_board_is_rebuilt_once_a_game_kicks_off(self):
        panels = read("app-3-panels.js")
        self.assertEqual(panels.count("v==='matches'&&kickoffSince(VIEW_STAMPS[v]?.at)"), 2)

    def test_research_builds_only_what_is_on_screen(self):
        # 86% of the page was hidden rows, closed tabs and charts drawn at two
        # sizes nobody was looking at (22,000 elements, now under 5,000).
        views = read("app-2-views.js")
        charts = views[views.index("function rsZoomCharts("):views.index("function rsZoomDraw(")]
        self.assertEqual(charts.count("return rsZoomDraw("), 3)
        self.assertNotIn("+rsZoomDraw(", charts)
        # The same limits as the stylesheet, or the drawn size would be hidden.
        self.assertIn("matchMedia('(max-width:600px)')", views)
        self.assertIn("@media(min-width:601px) and (max-width:1280px){.rsWide{display:none}", read("styles.css"))
        for name in ("rsResumeList", "rsSchedules", "rsQuadTabs"):
            body = views[views.index(f"function {name}("):]
            self.assertIn("rsDeferredList(", body[:body.index("\nfunction ", 10)], name)


if __name__ == "__main__":
    unittest.main()
