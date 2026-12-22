"""The Spotlight's feed (pipeline/build_welcome_feed.py, 1211C)."""
import sys
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "pipeline"))
import build_welcome_feed as feed  # noqa: E402


class WelcomeFeedTests(unittest.TestCase):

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

    def test_a_bowl_is_marked_neutral(self):
        game = {"sport": "ncaaf", "kickoff": "2026-12-23T01:30:00Z",
                "home": {"name": "Washington Huskies"}, "away": {"name": "Arizona State Sun Devils"}}
        row = {"neutral": True, "kickoff": "2026-12-23T01:30:00Z",
               "home": {"name": "Washington"}, "away": {"name": "Arizona State"}}
        real = feed._load
        try:
            feed._load = lambda name: {"matches": [row]}
            self.assertTrue(feed._is_neutral(game))
            row["neutral"] = False
            self.assertFalse(feed._is_neutral(game))
        finally:
            feed._load = real

    def test_each_sport_gets_its_own_featured_games(self):
        # 2026-12-14: one shared cap let ranked bowls fill every slot, so
        # basketball Home showed a single game.
        now = datetime(2026, 12, 15, tzinfo=timezone.utc)
        kick = (now + timedelta(days=1)).isoformat()
        picks = [{"sport": "ncaaf", "event_id": f"f{i}", "kickoff": kick, "home": f"F{i}",
                  "away": f"G{i}", "pick_name": f"F{i}", "model_pct": 60} for i in range(4)]
        picks += [{"sport": "ncaam", "event_id": f"m{i}", "kickoff": kick, "home": f"M{i}",
                   "away": f"N{i}", "pick_name": f"M{i}", "model_pct": 60} for i in range(3)]
        polls = {"cfp_poll_snapshot.json": {"rankings": [{"name": f"F{i}", "rank": i + 1} for i in range(4)]},
                 "ap_poll_ncaam_snapshot.json": {"rankings": [{"name": f"M{i}", "rank": i + 10} for i in range(3)]},
                 "trdlab_picks.json": {"picks": picks}}
        real = feed._load
        feed._load = lambda name: polls.get(name)
        try:
            out = feed.build(now=now)
        finally:
            feed._load = real
        sports = [g["sport"] for g in out["featured"]]
        self.assertEqual(sports.count("ncaaf"), feed.FEATURED_COUNT)
        self.assertEqual(sports.count("ncaam"), 3)

    def test_unranked_games_fill_a_short_week_after_ranked_ones(self):
        # Bowl week had one ranked game: Home showed a single card in a 387px column.
        now = datetime(2026, 12, 22, tzinfo=timezone.utc)
        picks = [{"sport": "ncaaf", "event_id": f"f{i}", "kickoff": (now + timedelta(hours=6 + i)).isoformat(),
                  "home": f"F{i}", "away": f"G{i}", "pick_name": f"F{i}", "model_pct": 60} for i in range(6)]
        polls = {"cfp_poll_snapshot.json": {"rankings": [{"name": "F5", "rank": 22}]},
                 "trdlab_picks.json": {"picks": picks}}
        real = feed._load
        feed._load = lambda name: polls.get(name)
        try:
            out = feed.build(now=now)
        finally:
            feed._load = real
        hours = [g["kickoff"][11:13] for g in out["featured"]]
        self.assertEqual(hours, ["11", "06", "07", "08"])


if __name__ == "__main__":
    unittest.main()
