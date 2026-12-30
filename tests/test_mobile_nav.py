import re
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent


class MobileNavigationTests(unittest.TestCase):
    def setUp(self):
        self.html = (ROOT / "index.html").read_text(encoding="utf-8")
        self.css = (ROOT / "styles.css").read_text(encoding="utf-8")
        self.core = (ROOT / "app-1-core.js").read_text(encoding="utf-8")

    def bar(self, hidden):
        nav = self.html[self.html.index('id="nav"'):]
        nav = nav[:nav.index("</nav>")]
        buttons = re.findall(r'<button class="([^"]+)".*?<span class="lbl">([^<]+)</span>', nav, flags=re.DOTALL)
        return [label for cls, label in buttons if hidden not in cls.split()]

    def panel(self, name):
        block = self.html[self.html.index(f'id="{name}"'):]
        block = block[:block.index("\n")]
        return re.findall(r'class="navLink" data-v="([^"]+)"', block)

    def test_main_menu_is_the_owners_pick(self):
        """Owner, 2026-12-23: five places, with Profile in the phone's bar
        where a wide screen has the Workshop."""
        self.assertEqual(self.bar("navPhone"), ["Home", "Games", "Explore", "Community", "Workshop"])
        self.assertEqual(self.bar("navDesk"), ["Home", "Games", "Explore", "Community", "Profile"])
        self.assertIn(".navPhone,.navPanel .navPhone{display:none}", self.css)
        self.assertIn(".sidebar .navDesk,", self.css)

    def test_every_page_is_named_in_the_menu(self):
        """The five-section rail of 1211A was undone because it hid page
        names, so each page is a named link in a panel or a tab of Games. The
        Watch Party is about one game, so it opens from a game, not a menu."""
        self.assertEqual(self.panel("navExplore"),
                         ["teams", "standings", "groups", "news", "score", "learn", "bracket", "workshop"])
        self.assertEqual(self.panel("navCommunity"), ["community", "talk", "lounge", "players"])
        views = set(re.search(r"const VIEWS=new Set\(\[(.*?)\]", self.core).group(1).replace("'", "").split(","))
        named = set(self.panel("navExplore") + self.panel("navCommunity"))
        self.assertEqual(views - named, {"home", "reactions", "matches", "pending", "results", "profile", "watch"})

    def test_panels_close_and_say_whether_they_are_open(self):
        for name in ("explore", "community"):
            self.assertRegex(self.html, rf'data-menu="{name}" aria-expanded="false" aria-controls="nav{name.title()}"')
        self.assertIn("e.key==='Escape'&&navSheetOpen()", self.core)

    def test_tabs_match_the_sections(self):
        tabs = re.findall(r'class="subtab" data-section="([^"]+)" data-v="([^"]+)"', self.html)
        shared = {}
        for sec, v in tabs:
            shared.setdefault(sec, []).append(v)
        line = re.search(r"const NAV_SECTIONS=\{(.*?)\};", self.core).group(1)
        sections = {k: v.replace("'", "").split(",") for k, v in re.findall(r"(\w+):\[([^\]]*)\]", line)}
        self.assertEqual(shared, sections)
        self.assertEqual(shared["matches"], ["matches", "pending", "results"])
        self.assertEqual(shared["community"], ["community", "talk", "lounge", "players"])

    def test_old_addresses_still_open(self):
        for alias in ("games:'matches'", "rankings:'groups'", "research:'news'", "fans:'players'", "roadmap:'workshop'"):
            self.assertIn(alias, self.core)

    def test_the_phone_keeps_what_the_account_button_held(self):
        """The account button leaves the phone's top bar, so Profile opens the
        same panel (teams, sign-in, settings)."""
        self.assertIn('class="acctOpen" onclick="toggleAccountMenu()"', self.html)
        self.assertIn("#acctPanel,#acctBtn,.acctOpen", self.core)

    def test_account_menu_keeps_your_teams_and_games(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn('id="acctBtn"', html)
        self.assertIn('id="acctPanel"', html)
        core = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
        self.assertIn("setView('community')", core[core.index("function renderAccountMenu()"):])

    def test_desktop_full_width_grid_cannot_override_the_phone_layout(self):
        css = (ROOT / "styles.css").read_text(encoding="utf-8")
        # The top bar's grid (1211C) is declared only for screens wider than a
        # phone, so the phone's strip-main-bottom-bar grid stays in charge there.
        top = css[css.index("/* Top bar (1211C, two rows since 1211F)"):]
        self.assertIn('@media(min-width:701px){\n  body{--topPad:', top)
        self.assertIn('grid-template-areas:"strip strip" "strip strip" "main insight"', top)
        outside = re.sub(r"@media\(min-width:701px\)[^{]*\{(?:[^{}]|\{[^{}]*\})*\}", "", top)
        self.assertNotIn("grid-template-areas", outside)
        phone_grids = re.findall(
            r"@media\(max-width:700px\)\s*\{\s*(\.app,\.app\.noinsight,\.app\.gamesWide\{[^}]+\})",
            css,
        )
        self.assertTrue(phone_grids, "The app's phone grid rule is missing")
        phone = phone_grids[-1]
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
