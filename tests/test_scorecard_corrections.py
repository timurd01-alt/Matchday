import copy
import json
import pathlib
import tempfile
import unittest

import scorecard_corrections as sc
import trdlab_handoff

ROOT = pathlib.Path(__file__).resolve().parent.parent


def _card():
    row = {"event_name": "Away A at Home H", "starts_at": "2026-12-05T21:00:00Z", "selection": "Home H",
           "probability_pct": 85.0, "market_probability_pct": 80.0, "result": "loss", "score": "57–91"}
    rate = {"picks": 10, "wins": 7, "losses": 3, "hit_rate_pct": 70.0, "expected_hit_rate_pct": 72.0,
            "calibration_gap_points": -2.0, "confidence_interval_pct": [39.7, 89.2]}
    return {"scorecard": {"sports": {"ncaam": {
        "recent": [row], "record": dict(rate), "totals": {"graded_selections": 20},
        "versus_market": {"agreed_with_market": dict(rate), "disagreed_with_market": dict(rate)},
        "by_confidence": [{"band": "80–90%", "picks": 10, "hit_rate_pct": 70.0,
                           "expected_hit_rate_pct": 85.0, "calibration_gap_points": -15.0}]}}}}


class Corrections(unittest.TestCase):
    def run_fix(self, doc, final, **extra):
        fix = {"sport": "ncaam", "event_name": "Away A at Home H", "date": "2026-12-05",
               "wrong_score": "57–91", "final": final, **extra}
        with tempfile.TemporaryDirectory() as tmp:
            path = pathlib.Path(tmp) / "c.json"
            path.write_text(json.dumps({"corrections": [fix]}), encoding="utf-8")
            return sc.apply(doc, str(path))

    def test_a_swapped_score_becomes_a_win_everywhere(self):
        doc = _card()
        self.assertEqual(self.run_fix(doc, [91, 57]), 1)
        card = doc["scorecard"]["sports"]["ncaam"]
        self.assertEqual((card["recent"][0]["result"], card["recent"][0]["score"]), ("win", "91–57"))
        self.assertEqual((card["record"]["wins"], card["record"]["losses"]), (8, 2))
        self.assertEqual(card["by_confidence"][0]["hit_rate_pct"], 80.0)
        self.assertEqual(card["versus_market"]["agreed_with_market"]["wins"], 8)
        self.assertEqual(card["versus_market"]["disagreed_with_market"]["wins"], 7)

    def test_a_game_never_played_is_void(self):
        doc = _card()
        self.run_fix(doc, None)
        card = doc["scorecard"]["sports"]["ncaam"]
        self.assertEqual((card["record"]["picks"], card["record"]["wins"], card["record"]["losses"]), (9, 7, 2))
        self.assertEqual((card["recent"], card["totals"]["graded_selections"]), ([], 18))

    def test_silent_once_the_engine_regrades(self):
        doc = _card()
        doc["scorecard"]["sports"]["ncaam"]["recent"][0].update(result="win", score="91–57")
        before = copy.deepcopy(doc)
        self.assertEqual(self.run_fix(doc, [91, 57]), 0)
        self.assertEqual(doc, before)

    def test_refuses_a_correction_that_leaves_the_pick_a_loss(self):
        with self.assertRaises(ValueError):
            self.run_fix(_card(), [57, 91])

    def test_interval_matches_the_engine(self):
        self.assertEqual(sc._wilson(1628, 2094), [75.9, 79.5])

    def test_every_listed_correction_names_its_source(self):
        for fix in sc._load(str(ROOT / sc.DEFAULT_PATH)):
            self.assertTrue(fix["source"] and fix["reason"])


class ProjectedScore(unittest.TestCase):
    def score(self, margin, total, pick="h"):
        p = {"pick": pick, "projected_score": {"home": 28, "away": 23},
             "model_line": {"home_margin": margin, "total": total}}
        trdlab_handoff._score_from_line(p)
        return p["projected_score"]["home"], p["projected_score"]["away"]

    def test_score_gap_is_the_model_margin(self):
        self.assertEqual(self.score(1.2, 51.3), (26, 25))
        self.assertEqual(self.score(5.3, 46.2), (26, 21))
        self.assertEqual(self.score(-7.6, 50.0, "a"), (21, 29))

    def test_a_coin_flip_still_has_a_winner(self):
        self.assertEqual(self.score(0.2, 48.0), (25, 24))
        self.assertEqual(self.score(0.2, 48.0, "a"), (24, 25))

    def test_the_pick_never_loses_its_own_projected_score(self):
        # Louisiana at 50.5% beside Jacksonville State 25-23, on 2026-12-23.
        self.assertEqual(self.score(2.1, 48.3, "a"), (24, 25))
        self.assertEqual(self.score(-1.1, 50.9, "h"), (26, 25))


if __name__ == "__main__":
    unittest.main()
