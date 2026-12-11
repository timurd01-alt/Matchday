"""The Spotlight's feed (pipeline/build_welcome_feed.py, 1211C)."""
import sys
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "pipeline"))
import build_welcome_feed as feed  # noqa: E402


class WelcomeFeedTests(unittest.TestCase):
    def test_logos_resolve_like_the_site(self):
        tables = feed._logo_tables()
        self.assertEqual(feed.team_identity("Georgia Bulldogs", tables), ("Georgia", "georgia.png"))
        # A longer school name is never given a shorter school's mark.
        self.assertNotEqual(feed.team_identity("Georgia Tech Yellow Jackets", tables)[1], "georgia.png")
        # A name with no served logo gets none, never a guessed file.
        self.assertEqual(feed.team_identity("Nowhere Imaginary Flyers", tables)[1], "")

    def test_every_logo_it_names_is_served(self):
        available, _ = feed._logo_tables()
        out = feed.build()
        teams = [s for s in (out.get("cfp") or {}).get("seeds", [])]
        for g in out.get("featured", []) + ([out["game_of_the_week"]] if "game_of_the_week" in out else []):
            teams += [g["home"], g["away"]]
        for t in teams:
            if t["logo"]:
                self.assertIn(t["logo"], available)

    def test_silent_when_nothing_is_coming_up(self):
        # Far past every kickoff and every lock: no game, no open challenge.
        later = datetime.now(timezone.utc) + timedelta(days=400)
        out = feed.build(now=later)
        self.assertNotIn("game_of_the_week", out)
        self.assertEqual(out["featured"], [])
        if "cfp" in out:
            self.assertFalse(out["cfp"]["open"])


if __name__ == "__main__":
    unittest.main()
