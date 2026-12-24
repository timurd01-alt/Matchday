"""Rules for the Research share images (research-share.js, Build 1201F).

A shared image leaves the site, so what it may carry is fixed here:
docs/research/2026-12-01-share-stat-graphics.md.
"""
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


class ResearchShareTests(unittest.TestCase):
    def setUp(self):
        self.src = (ROOT / "research-share.js").read_text(encoding="utf-8")
        self.views = (ROOT / "app-2-views.js").read_text(encoding="utf-8")

    def test_every_image_names_the_site_and_date(self):
        self.assertIn("RS_SHARE_SITE='matchdayterminal.com'", self.src)
        # Drawn by the frame every card goes through. The independence line
        # was removed as repetitive (owner, 2026-12-12).
        frame = self.src[self.src.index("function rsShareFrame"):self.src.index("function rsSharePaintChart")]
        self.assertIn("RS_SHARE_SITE", frame)
        self.assertIn("rsShareDate()", frame)
        self.assertNotIn("not affiliated with any team or league", frame)

    def test_no_market_figures_on_an_image(self):
        # The Odds API allows derived values on the site; a shared image keeps
        # to Matchday's own figures and never carries a price or bookmaker.
        # Comments may name what is excluded; only the code is checked.
        code = re.sub(r"/\*.*?\*/|(?<![:'\"])//[^\n]*", "", self.src, flags=re.S).lower()
        for banned in ("market_pct", "market_probability", "edge_points",
                       "disagreement_points", "bookmaker", "odds"):
            self.assertNotIn(banned, code, banned)

    def test_lists_stay_short(self):
        # One finding or a short list, never a whole table.
        # Never more than eight a side; fewer when a team filter leaves fewer (1216Q).
        self.assertIn("k=Math.min(8,Math.ceil(sorted.length/2))", self.views)
        self.assertIn("best:sorted.slice(0,k)", self.views)
        self.assertIn("RS_HEAT={games:5,homeEdge:1.75,show:10", self.views)

    def test_every_card_kind_has_a_button_on_the_page(self):
        kinds = re.findall(r"^\s{2}(\w+):\{title:", self.src, re.M)
        self.assertEqual(sorted(kinds), ["bracketology", "cfp", "closeGames", "conferences", "consistency", "contender", "defence", "efficiency", "game", "heat", "luck", "luckChart", "matchup", "movers", "netEff", "pollGap", "qualityWins", "rating", "schedules"])
        read_js = (Path(__file__).resolve().parents[1] / "research-read.js").read_text(encoding="utf-8")
        for kind in ("closeGames", "conferences", "consistency", "contender", "defence", "efficiency", "heat", "luck",
                     "luckChart", "movers", "netEff", "pollGap", "qualityWins", "rating", "schedules"):
            self.assertIn(f"'{kind}'", read_js)
        for fn in ("rsMoversData", "rsSchedulesData", "rsConferencesData"):
            self.assertIn(f"function {fn}()", self.views)
        # Build 1204E: the game window and the CFP tab carry their own cards.
        root = Path(__file__).resolve().parents[1]
        panels = (root / "app-3-panels.js").read_bytes().decode("utf-8")
        features = (root / "app-4-features.js").read_bytes().decode("utf-8")
        self.assertIn("rsShareBtn('game',{match:m.id})", panels)
        self.assertIn("function gameShareSpec(id)", panels)
        self.assertIn("rsShareBtn('cfp')", features)
        self.assertIn("function cfpShareSpec()", features)
        # Build 1205M: the Rankings matchup tool and basketball Bracketology.
        bracketology = (root / "app-bracketology.js").read_bytes().decode("utf-8")
        self.assertIn("rsShareBtn('matchup')", features)
        self.assertIn("function matchupShareSpec()", features)
        self.assertIn("rsShareBtn('bracketology')", bracketology)
        self.assertIn("function shareSpec()", bracketology)

    def test_every_research_image_is_the_box_on_the_page(self):
        # Build 1227V: a box hands its own title, caption and rows to its
        # image, so the two cannot drift apart.
        read_js = (ROOT / "research-read.js").read_text(encoding="utf-8")
        for kind in ("closeGames", "conferences", "consistency", "contender", "efficiency", "heat", "luck",
                     "luckChart", "movers", "netEff", "pollGap", "qualityWins", "rating", "schedules"):
            self.assertIn(f"rrShare('{kind}',", read_js, kind)
        self.assertIn("share:'defence'", read_js)
        self.assertIn("rrShare(o.share,", read_js)
        self.assertIn("RR_CARD.get(kind)", self.src)


if __name__ == "__main__":
    unittest.main()
