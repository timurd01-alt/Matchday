"""Home's front page: the tiles and this week's picks (app-home.js, 1226G)."""
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


class HomePageTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.home = (ROOT / "app-home.js").read_text(encoding="utf-8")
        cls.core = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
        cls.css = (ROOT / "styles.css").read_text(encoding="utf-8")

    def test_the_banner_reads_the_same_pick_as_the_cards(self):
        root = __import__("pathlib").Path(__file__).resolve().parent.parent
        core = (root / "app-1-core.js").read_text(encoding="utf-8")
        for slide in ("f.game_of_the_week", "feat"):
            self.assertIn(f"out.push(spotGameSlide(spotGameNow({slide}),", core)
        now = core[core.index("function spotGameNow("):core.index("function spotlightSlides(")]
        self.assertIn("kickoff:p.kickoff", now)
        self.assertIn("model_pct:p.model_pct", now)
        feed = (root / "pipeline" / "build_welcome_feed.py").read_text(encoding="utf-8")
        self.assertIn("engine_handoff.follow_schedule(picks_doc, football)", feed)

    def test_the_file_is_loaded_and_published(self):
        self.assertIn("'app-home.js'", (ROOT / "index.html").read_text(encoding="utf-8"))
        for name in ("deploy.yml", "publish-snapshot.yml"):
            text = (ROOT / ".github" / "workflows" / name).read_text(encoding="utf-8")
            self.assertIn(" app-home.js ", text)
            self.assertIn("assets/welcome/lounge-room.webp", text)
            self.assertIn("assets/welcome/lounge-room-small.webp", text)
        self.assertTrue((ROOT / "assets/welcome/lounge-room.webp").exists())

    def test_opening_home_never_wakes_the_database(self):
        # Reading must cost nothing: debates come with the feed, and only someone
        # who already has a card asks for it, once a day.
        for call in ("lbPost(", "commFetch(", "talkLoad("):
            self.assertNotIn(call, self.home)
        hydrate = self.home[self.home.index("function homeFanHydrate("):]
        self.assertIn("if(!kept&&!myProfileId())return;", hydrate[:hydrate.index("\n}")])
        self.assertIn("864e5", hydrate[:hydrate.index("\n}")])

    def test_every_tile_is_one_button_with_its_controls_above_it(self):
        self.assertIn('<h3><button type="button" class="jtGo"', self.home)
        self.assertIn(".jtGo::after{content:\"\";position:absolute;inset:0;z-index:1", self.css)
        self.assertIn(".jt :is(select,.jtVote button,.jtAfter button,.jtSite select){position:relative;z-index:2", self.css)

    def test_picks_use_the_one_pick_path(self):
        self.assertIn("onclick=\"pickInGame(", self.home)
        self.assertIn("isCommunityPickOpen(x.m)", self.home)
        views = (ROOT / "app-2-views.js").read_text(encoding="utf-8")
        self.assertIn("function paintGamePick(id){\n  homePickPaint(id);", views)

    def test_your_picks_cost_nothing_and_hide_when_empty(self):
        # The visitor's open picks under the big game (owner's pick A, 2026-12-24).
        row = self.home[self.home.index("function homeOpenPicks("):self.home.index("/* ---- Pick this week's games:")]
        for call in ("fetch(", "lbPost(", "lockGlobalPick(", "submitPick(", "btmSave("):
            self.assertNotIn(call, row)
        self.assertIn("isCommunityPickOpen(m)", row)
        self.assertIn("if(!next.length)return '';", row)
        self.assertIn('onclick="openMatchModal(this.dataset.pick)"', row)
        self.assertIn("homeMineHTML()+homeJumpHTML()+homePicksHTML()", self.core)

    def test_a_saved_pick_moves_to_your_picks(self):
        # Never while it is still being sent, and never shown twice on a fresh Home.
        self.assertIn("VIEW!=='home'||GAME_PICK_SENDING", self.home)
        self.assertIn("function homePickPaint(id){\n  homeMinePaint();", self.home)
        self.assertIn("isCommunityPickOpen(x.m)&&!picks[x.m.id]", self.home)

    def test_the_sport_on_screen_leads_and_the_slides_can_be_stopped(self):
        self.assertIn("...out.filter(x=>x.sport===here),...out.filter(x=>x.sport!==here)", self.core)
        self.assertIn("if(byHand)SPOT_HELD=1;", self.core)
        self.assertIn("if(SPOT_HELD||", self.core)

    def test_the_rising_tile_lists_three_climbers(self):
        views = (ROOT / "app-2-views.js").read_text(encoding="utf-8")
        self.assertIn("climbers:byMove.filter(r=>Number(r.movement_since_preseason)>0&&r.preseason_rank!=null).slice(0,3)", views)
        self.assertIn("rsMoversData()?.climbers", self.home)

    def test_the_search_sits_in_the_menu_row(self):
        self.assertIn("body .app .teamFind{grid-row:2;grid-column:1/-1;justify-self:end", self.css)
        self.assertNotIn(".teamFind{grid-row:1", self.css)

    def test_the_fan_card_picture_does_not_trail_the_page(self):
        self.assertIn(".jt .jtWho .pf-neon::before{animation:none;will-change:auto}", self.css)

    def test_last_week_boxes_fill_their_height(self):
        # A bar in every box, the last five results in Your team (owner, 2026-12-23).
        self.assertIn("${bar(p(r),homeMarket(r))}", self.core)
        self.assertIn("null,'isRecord')", self.core)
        self.assertIn("one&&yours[0].form", self.core)
        self.assertIn("#view-home .homeWeekTiles>.homeWeekTile{gap:12px;padding:20px 20px 22px;align-content:space-between}", self.css)

    def test_the_big_game_is_a_court_without_a_chance_on_it(self):
        # Nobody could tell whose percentage it was (owner, 2026-12-23).
        i = self.core.index("function spotCourtHTML(")
        court = self.core[i:self.core.index("function spotGameSlide(", i)]
        self.assertNotIn("pct", court.lower())
        self.assertIn("t.record", court)
        self.assertNotIn("spotClash", self.core + self.css)

    def test_compare_lives_in_research_only(self):
        views = (ROOT / "app-2-views.js").read_text(encoding="utf-8")
        panels = (ROOT / "app-3-panels.js").read_text(encoding="utf-8")
        self.assertIn("['compare','Compare']", views)
        self.assertNotIn("matchupBlockHTML", panels)
        self.assertIn("function homeOpenCompare(){homeOpenTopic('compare')}", self.home)
        self.assertIn("'app-compare.js'", (ROOT / "index.html").read_text(encoding="utf-8"))
        for flow in ("deploy.yml", "publish-snapshot.yml"):
            self.assertIn(" app-compare.js ", (ROOT / ".github/workflows" / flow).read_text(encoding="utf-8"))

    def test_your_team_boxes_match_the_cards_above(self):
        self.assertIn("#view-home .ysA :is(.ysBoard,.ysTile,.ysAlso),#view-home .ysA .ysTiles .ysTile{background:#0c1118;border:1px solid #263244", self.css)

    def test_no_betting_words(self):
        words = re.sub(r"/\*.*?\*/|//[^\n]*", "", self.home, flags=re.S)
        self.assertIsNone(re.search(r"\b(bet|wager|odds|spread|break-even)\b", words, re.I))


if __name__ == "__main__":
    unittest.main()
