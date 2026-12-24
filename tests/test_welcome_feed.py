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

    def test_every_game_it_names_has_both_records(self):
        # Providence was unranked in the AP poll, so it had none (2026-12-23).
        out = feed.build()
        for g in out.get("featured", []) + ([out["game_of_the_week"]] if "game_of_the_week" in out else []):
            for side in ("home", "away"):
                self.assertRegex(g[side].get("record") or "", r"^\d+-\d+", g[side]["name"])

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
                  "away": f"G{i}", "pick_name": f"F{i}", "model_pct": 60} for i in range(8)]
        picks += [{"sport": "ncaam", "event_id": f"m{i}", "kickoff": kick, "home": f"M{i}",
                   "away": f"N{i}", "pick_name": f"M{i}", "model_pct": 60} for i in range(3)]
        polls = {"cfp_poll_snapshot.json": {"rankings": [{"name": f"F{i}", "rank": i + 1} for i in range(8)]},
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
        self.assertEqual(hours, ["11", "06", "07", "08", "09", "10"])

    def test_close_games_come_before_blowouts(self):
        # Basketball Home offered 99% games to pick (2026-12-23).
        now = datetime(2026, 12, 22, tzinfo=timezone.utc)
        kick = (now + timedelta(hours=6)).isoformat()
        def pick(eid, home, pct):
            return {"sport": "ncaam", "event_id": eid, "kickoff": kick, "home": home, "away": f"{home} foe",
                    "pick_name": home, "model_pct": pct}
        polls = {"ap_poll_ncaam_snapshot.json": {"rankings": [{"name": n, "rank": i + 1} for i, n in enumerate(["Rout", "Big", "Big foe"])]},
                 "trdlab_picks.json": {"picks": [pick("a", "Rout", 99), pick("b", "Low", 60), pick("c", "High", 60), pick("d", "Big", 80)],
                                       "rankings": {"ncaam": {"rankings": [
                                           {"team_name": n, "rank": {"High": 20, "Low": 200}.get(n), "wins": 5, "losses": 3}
                                           for team in ("Rout", "Low", "High", "Big") for n in (team, f"{team} foe")]}}}}
        real = feed._load
        feed._load = lambda name: polls.get(name)
        try:
            out = feed.build(now=now)
        finally:
            feed._load = real
        # Two ranked teams always count; then close games, the better pair first; the rout is last.
        self.assertEqual([g["home"]["name"] for g in out["featured"]], ["Big", "High", "Low", "Rout"])

    def test_only_matchdays_own_debates_reach_home(self):
        base = {"id": "a", "kind": "sides", "question": "Keep it?", "sides": ["Keep", "Change"], "starter": None}
        rows = [base, base | {"id": "b", "starter": {"name": "A fan"}}, base | {"id": "c", "sides": ["A", "B", "C"]},
                base | {"id": "d", "kind": "open", "sides": []}, base | {"id": "e", "question": "x" * 200}]
        self.assertEqual([t["id"] for t in feed.debates({"ncaaf": rows})["ncaaf"]], ["a"])
        self.assertEqual(feed.debates({}), {})

    def test_the_final_four_is_each_regions_likeliest_team(self):
        def team(key, region, p):
            return {"team_key": key, "team_name": key, "seed": 1, "region": region, "odds": {"rounds": {"F4": p}}}
        semi = lambda i, a, b: {"id": f"f4-{i}", "round": "F4", "slots": [{"label": f"{a} champion"}, {"label": f"{b} champion"}]}
        bk = {"field": [team("E1", "East", .2), team("E2", "East", .4), team("W1", "West", .3), team("S1", "South", .3), team("M1", "Midwest", .3)],
              "bracket": {"games": [semi(2, "South", "Midwest"), semi(1, "East", "West")]}}
        self.assertEqual([[t["name"] for t in two] for two in feed._final_four(bk)], [["E2", "W1"], ["S1", "M1"]])
        self.assertEqual(feed._final_four({"field": [], "bracket": {"games": []}}), [])


if __name__ == "__main__":
    unittest.main()
