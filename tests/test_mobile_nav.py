import re
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent


class MobileNavigationTests(unittest.TestCase):
    def test_rail_holds_five_sections_that_all_fit_on_a_phone(self):
        """The rail is five sections; with no More sheet, every one is primary."""
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        sections = re.findall(
            r'<button class="navbtn" data-primary data-mobile-primary data-section="([^"]+)"[^>]*>.*?'
            r'<span class="lbl">([^<]+)</span>',
            html,
            flags=re.DOTALL,
        )
        self.assertEqual(
            sections,
            [("today", "Today"), ("games", "Games"), ("teams", "Teams"), ("model", "Model"), ("postseason", "Playoff")],
        )
        self.assertNotIn('class="navbtn navMore"', html)
        css = (ROOT / "styles.css").read_text(encoding="utf-8")
        # five buttons share the phone bar at a fifth each
        self.assertIn(".sidebar .navbtn{width:20%;min-width:0;flex:1 1 20%}", css)

    def test_every_page_is_a_tab_in_exactly_one_section(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        tabs = re.findall(r'class="subtab" data-section="([^"]+)" data-v="([^"]+)"', html)
        views = [v for _, v in tabs]
        self.assertEqual(len(views), len(set(views)))
        self.assertEqual(
            tabs,
            [("today", "home"), ("today", "reactions"), ("games", "matches"), ("games", "results"),
             ("teams", "groups"), ("teams", "standings"), ("teams", "teams"),
             ("model", "score"), ("model", "news"), ("model", "learn"), ("postseason", "bracket")],
        )
        core = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
        self.assertIn("const NAV_SECTIONS={today:['home','reactions'],games:['matches','results'],"
                      "teams:['groups','standings','teams'],model:['score','news','learn'],postseason:['bracket']};", core)
        # the old public names still resolve, so bookmarks keep working
        self.assertIn("games:'matches'", core)
        self.assertIn("rankings:'groups'", core)
        self.assertIn("research:'news'", core)

    def test_pick_em_lives_in_the_account_menu(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertNotIn('data-v="community"', html)
        self.assertIn('id="acctBtn"', html)
        self.assertIn('id="acctPanel"', html)
        core = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
        self.assertIn("setView('community')", core[core.index("function renderAccountMenu()"):])
        # Pick 'Em is reachable without a rail button, so the sport switch
        # must not bounce a visitor off it.
        self.assertIn("VIEW==='community'||", core)

    def test_desktop_full_width_grid_cannot_override_the_phone_layout(self):
        css = (ROOT / "styles.css").read_text(encoding="utf-8")
        desktop = css[css.rindex("@media(min-width:701px){"):]
        # Inspect the app grid, not whichever component happens to declare
        # the last phone breakpoint (the CFP row has its own two-column grid).
        phone_grids = re.findall(
            r"@media\(max-width:700px\)\s*\{\s*(\.app,\.app\.noinsight,\.app\.gamesWide\{[^}]+\})",
            css,
        )
        self.assertTrue(phone_grids, "The app's phone grid rule is missing")
        phone = phone_grids[-1]
        self.assertIn("grid-template-columns:62px minmax(0,1fr)", desktop)
        self.assertIn("grid-template-columns:1fr", phone)
        self.assertIn('grid-template-areas:"strip" "main" "side"', phone)

    def test_wide_desktop_grid_reserves_the_full_navigation_width(self):
        """The rail's grid track must widen at the same breakpoint the rail does.

        This asserted the track at min-width:1400px while the rail widens to
        112px at min-width:1181px, so between those two widths -- 1280 and 1366
        among them -- the rail sat 112px wide in a 62px track and covered the
        first 50px of the content beside it. Pinning the literal breakpoint is
        what let the two drift apart, so the relationship is checked instead.
        """
        import re
        css = (ROOT / "styles.css").read_text(encoding="utf-8")

        def breakpoints(declaration):
            found = []
            for match in re.finditer(r"@media\(min-width:(\d+)px\)\{", css):
                start = match.end()
                depth, i = 1, start
                while i < len(css) and depth:
                    if css[i] == "{":
                        depth += 1
                    elif css[i] == "}":
                        depth -= 1
                    i += 1
                if declaration in css[start:i]:
                    found.append(int(match.group(1)))
            return found

        # The two-column rule is the one that wins: a later min-width:701px
        # block collapses the three-column layout for every desktop width, so
        # matching the bare declaration would also hit the three-column rule
        # that block overrides -- and pass whatever the two-column one says.
        rail = breakpoints(".sidebar{width:112px")
        track = breakpoints(
            ".app,.app.noinsight,.app.gamesWide{grid-template-columns:112px minmax(0,1fr)}"
        )
        self.assertTrue(rail, "no breakpoint widens the rail to 112px")
        self.assertTrue(track, "no breakpoint widens the rail's grid track to 112px")
        self.assertLessEqual(
            min(track), min(rail),
            f"the rail widens to 112px at {min(rail)}px but its grid track only "
            f"grows at {min(track)}px, so between those widths it covers the content",
        )

    def test_public_navigation_urls_support_history(self):
        panels = (ROOT / "app-3-panels.js").read_text(encoding="utf-8")
        features = (ROOT / "app-4-features.js").read_text(encoding="utf-8")
        self.assertIn("matches:'games',groups:'rankings',news:'research'", panels)
        self.assertIn("window.history[mode==='replace'?'replaceState':'pushState']", panels)
        self.assertIn("window.addEventListener('popstate'", features)
        self.assertIn("setView(target,{history:false})", features)

    def test_stale_sport_load_cannot_replace_current_board(self):
        panels = (ROOT / "app-3-panels.js").read_text(encoding="utf-8")
        self.assertIn("const loadSequence=++LOAD_SEQUENCE,requestedFile=DATA_FILE", panels)
        self.assertIn("requestedFile!==DATA_FILE", panels)


if __name__ == "__main__":
    unittest.main()


class ParkedViewSpaceTests(unittest.TestCase):
    """A parked (hidden) tab must never leave blank space on a phone.

    Hidden views are parked with content-visibility:hidden instead of
    display:none. Where a browser kept a parked view's height, every other
    tab's height stacked up as empty space above the one on screen.
    """

    def setUp(self):
        self.js = (ROOT / "app-3-panels.js").read_text(encoding="utf-8")

    def test_parking_is_gated_on_a_collapse_probe(self):
        probe = re.search(r"let VIEW_PARK_DISPLAY=\(\(\)=>\{(.*?)\}\)\(\);", self.js, flags=re.DOTALL)
        self.assertIsNotNone(probe, "VIEW_PARK_DISPLAY must be decided by a probe")
        body = probe.group(1)
        self.assertIn("contentVisibility='hidden'", body)
        self.assertRegex(body, r"parked===0\?'block':'none'")

    def test_switch_checks_parked_views_after_paint(self):
        self.assertIn("afterPaint(checkParkedViewsCollapse)", self.js)
        guard = re.search(r"function checkParkedViewsCollapse\(\)\{(.*?)\n\}", self.js, flags=re.DOTALL)
        self.assertIsNotNone(guard)
        self.assertIn("offsetHeight>0", guard.group(1))
        self.assertIn("VIEW_PARK_DISPLAY='none'", guard.group(1))
