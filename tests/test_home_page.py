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

    def test_the_file_is_loaded_and_published(self):
        self.assertIn("'app-home.js'", (ROOT / "index.html").read_text(encoding="utf-8"))
        for name in ("deploy.yml", "publish-snapshot.yml"):
            text = (ROOT / ".github" / "workflows" / name).read_text(encoding="utf-8")
            self.assertIn(" app-home.js ", text)
            self.assertIn("assets/welcome/lounge-room.webp", text)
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
        self.assertIn(".jt :is(select,.jtVote button,.jtAfter button,.jtSite button){position:relative;z-index:2", self.css)

    def test_picks_use_the_one_pick_path(self):
        self.assertIn("onclick=\"pickInGame(", self.home)
        self.assertIn("isCommunityPickOpen(x.m)", self.home)
        views = (ROOT / "app-2-views.js").read_text(encoding="utf-8")
        self.assertIn("function paintGamePick(id){\n  homePickPaint(id);", views)

    def test_the_sport_on_screen_leads_and_the_slides_can_be_stopped(self):
        self.assertIn("...out.filter(x=>x.sport===here),...out.filter(x=>x.sport!==here)", self.core)
        self.assertIn("if(byHand)SPOT_HELD=1;", self.core)
        self.assertIn("if(SPOT_HELD||", self.core)

    def test_no_betting_words(self):
        words = re.sub(r"/\*.*?\*/|//[^\n]*", "", self.home, flags=re.S)
        self.assertIsNone(re.search(r"\b(bet|wager|odds|spread|break-even)\b", words, re.I))


if __name__ == "__main__":
    unittest.main()
