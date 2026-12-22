import re
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent


class MobileNavigationTests(unittest.TestCase):
    def test_more_trigger_is_phone_only(self):
        css = (ROOT / "styles.css").read_text(encoding="utf-8")
        self.assertRegex(css, r"\.navMore\s*\{\s*display:none\s*\}")
        phone_rules = re.findall(
            r"@media\(max-width:700px\)\s*\{(.*?)(?=\n\})",
            css,
            flags=re.DOTALL,
        )
        self.assertTrue(
            any(re.search(r"\.sidebar\s+\.navMore\s*\{\s*display:flex\s*\}", block)
                for block in phone_rules),
            "the More trigger must remain available in the phone navigation",
        )
        desktop_rules = re.findall(
            r"@media\(min-width:701px\)\s*\{(.*?)(?=\n\})",
            css,
            flags=re.DOTALL,
        )
        self.assertTrue(any(".sidebar .navMore{display:none!important}" in block
                            for block in desktop_rules))

    def test_rail_is_eight_named_pages(self):
        """Every rail button is one page, named for it, so people can tell
        them apart; four of them fit the phone bar, the rest sit under More."""
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        rail = re.findall(
            r'<button class="navbtn" ((?:data-primary )?(?:data-mobile-primary )?)data-section="([^"]+)"[^>]*>.*?'
            r'<span class="lbl">([^<]+)</span>',
            html,
            flags=re.DOTALL,
        )
        self.assertEqual(
            [(key, label) for _, key, label in rail],
            [("home", "Home"), ("matches", "Games"), ("groups", "Rankings"), ("standings", "Standings"), ("teams", "Teams"),
             ("news", "Research"), ("score", "Scorecard"), ("bracket", "Bracket"), ("community", "Community")],
        )
        phone = [key for attrs, key, _ in rail if "data-mobile-primary" in attrs]
        self.assertEqual(phone, ["home", "matches", "groups", "news"])
        self.assertEqual(html.count('class="navbtn navMore"'), 1)
        css = (ROOT / "styles.css").read_text(encoding="utf-8")
        self.assertIn(".sidebar .navbtn:not([data-mobile-primary]):not(.navMore){display:none}", css)
        self.assertIn(".sidebar.navSheet .navbtn:not(.navMore){display:flex}", css)
        core = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
        self.assertIn("document.querySelector('#nav .navMore')?.focus()", core)

    def test_only_close_pairs_share_a_button(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        tabs = re.findall(r'class="subtab" data-section="([^"]+)" data-v="([^"]+)"', html)
        views = [v for _, v in tabs]
        self.assertEqual(len(views), len(set(views)))
        shared = {}
        for sec, v in tabs:
            shared.setdefault(sec, []).append(v)
        self.assertEqual(shared["matches"], ["matches", "pending", "results"])
        # Standings has its own link in the top bar since 1211C.
        self.assertEqual(shared["groups"], ["groups"])
        self.assertEqual(shared["standings"], ["standings"])
        self.assertEqual(shared["news"], ["news", "learn"])
        for sec in ("teams", "score", "bracket"):
            self.assertEqual(shared[sec], [sec])
        # One Community button (owner, 2026-12-14). Since 1217Q it opens on
        # Talk (debates and what's happening, one page, owner's pick of
        # 2026-12-17), then Pick 'Em, Players and profiles.
        self.assertEqual(shared["community"], ["talk", "lounge", "community", "players", "profile"])
        core = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
        self.assertIn("const NAV_SECTIONS={home:['home','reactions'],matches:['matches','pending','results'],"
                      "groups:['groups'],standings:['standings'],teams:['teams'],news:['news','learn'],score:['score'],"
                      "bracket:['bracket'],community:['talk','lounge','community','players','profile']};", core)
        # the old public names still resolve, so bookmarks keep working
        self.assertIn("games:'matches'", core)
        self.assertIn("rankings:'groups'", core)
        self.assertIn("research:'news'", core)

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
