import pathlib
import unittest


ROOT = pathlib.Path(__file__).resolve().parent.parent


class MobileStartupTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.html = (ROOT / "index.html").read_text(encoding="utf-8")
        cls.panels = (ROOT / "app-3-panels.js").read_text(encoding="utf-8")

    def test_the_site_opens_straight_on_home(self):
        # 1211C retired the separate welcome page: the owner wanted the site
        # itself to be the front door. Nothing may put a gate back in front
        # of it -- no gate markup, no body class hiding the app, no entry step.
        self.assertNotIn('id="welcomeGate"', self.html)
        self.assertNotIn('<body class="welcomeOpen">', self.html)
        self.assertNotIn("window.matchdayEnterNow=function", self.html)
        self.assertIn("<body>", self.html)
        # The bundles start as soon as the loader runs, not after a click.
        loader = self.html[self.html.index("window.startMatchdayApp=function()"):]
        self.assertIn("\nwindow.startMatchdayApp();", loader)
        # The top strip's mark leads Home, not back to a welcome page.
        self.assertIn('class="ls-brand ls-brandHome" onclick="setView(\'home\')"', self.html)
        core = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
        self.assertIn("function openWelcome(){setView('home')}", core)

    def test_home_leads_with_the_spotlight(self):
        core = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
        home = core[core.index("function renderHome(){"):]
        home = home[:home.index("\n}")]
        self.assertIn("host.innerHTML=spotlightHTML()", home)
        self.assertIn("spotlightHydrate(host)", home)
        self.assertIn("fetch('welcome_feed.json'", core)
        # Home keeps a heading for the page even while the banner loads.
        self.assertIn('<h1 class="srOnly">', core)
        # A slide changes in place and only steps on its own without reduced motion.
        hydrate = core[core.index("function spotlightHydrate(host){"):]
        self.assertIn("if(prefersReducedMotion())return;", hydrate[:hydrate.index("\n}")])
        workflow = (ROOT / ".github" / "workflows" / "deploy.yml").read_text(encoding="utf-8")
        self.assertIn("python pipeline/build_welcome_feed.py _site/welcome_feed.json", workflow)

    def test_spotlight_spacing_is_one_step(self):
        css = (ROOT / "styles.css").read_text(encoding="utf-8")
        spot = css[css.index("/* Spotlight (1211C)"):]
        # Two equal halves in every team split, and the same gap between cards.
        self.assertIn("#view-home .spotSplit{align-self:stretch;height:104px;display:grid;grid-template-columns:1fr 1fr", spot)
        self.assertIn("#view-home .spotFeatGrid{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:var(--spot-gap,16px)}", spot)
        self.assertIn("#view-home .spotRest{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr))", spot)
        self.assertNotIn("margin-left:-", spot)

    def test_large_scripts_do_not_block_welcome_interaction(self):
        for filename in (
            "translations.js", "matchday-cfb-snapshot.js",
            "app-1-core.js", "app-2-views.js", "app-3-panels.js",
            "app-4-features.js", "research-signals.js",
        ):
            self.assertNotIn(f'<script src="{filename}', self.html)
            self.assertIn(f"'{filename}'", self.html)
        self.assertIn("window.startMatchdayApp=function()", self.html)
        # Entry starts the application immediately. A fixed delay was added to
        # hide a two-minute snapshot merge; the merge is fixed, and the delay
        # was pure latency.
        self.assertIn("window.startMatchdayApp()", self.html)
        self.assertNotIn("window.setTimeout(window.startMatchdayApp", self.html)
        # The bundles download in parallel and execute in order. Chaining each
        # file's load to the next cost one network round trip per file.
        self.assertIn("script.async=false", self.html)
        self.assertNotIn("files.reduce(function(chain,file)", self.html)
        # The welcome page warms the bundles into cache without executing them.
        self.assertIn("link.rel='preload'", self.html)
        self.assertIn("window.warmMatchdayApp", self.html)

    def test_snapshot_merge_is_not_quadratic(self):
        """The CFB snapshot merge locked the main thread for ~163s on load.

        Every fixture was compared against every other one, and each comparison
        rebuilt the team-logo candidate list from scratch -- 2.8 million calls.
        Fixtures are now bucketed by kickoff day and the pure name helpers are
        memoized, which took the same merge (identical output) to well under a
        second.
        """
        core = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
        # Pure per-name helpers keep their answers.
        self.assertIn("_LOGO_CANDIDATE_CACHE", core)
        self.assertIn("_TEAM_KEY_CACHE", core)
        self.assertIn("_INFERRED_LOGO_CACHE", core)
        # The logo table is built once, not rebuilt and re-sorted per call.
        self.assertIn("_TEAM_LOGO_ENTRIES", core)
        self.assertNotIn("Object.entries(TEAM_LOGO_FILES)\n    .filter", core)
        # A no-copy accessor for the comparison hot path.
        self.assertIn("function primaryTeamLogo(name)", core)

        self.assertIn("function makeCfbFixtureIndex()", self.panels)
        self.assertIn("_BB_NAME_KEY_CACHE", self.panels)
        self.assertIn("_BB_QUALIFIER_CACHE", self.panels)
        # The two whole-board scans the index replaced.
        self.assertNotIn("[...payload.matches||[],...added].some", self.panels)
        self.assertNotIn("unique.findIndex(other=>sameCfbFixture(other,m))", self.panels)

    def test_web_fonts_do_not_block_first_render(self):
        font_line = next(line for line in self.html.splitlines()
                         if "fonts.googleapis.com/css2" in line and "noscript" not in line)
        self.assertIn('media="print"', font_line)
        self.assertIn("onload=", font_line)

    def test_mobile_does_not_prefetch_other_multi_megabyte_sport(self):
        self.assertIn("connection?.saveData", self.panels)
        self.assertIn("matchMedia('(max-width:760px)').matches", self.panels)
        self.assertIn("requestIdleCallback", self.panels)


if __name__ == "__main__":
    unittest.main()
