import json
import tempfile
import unittest
from pathlib import Path

import build_public_payload
import engine_handoff


class PublicPayloadTests(unittest.TestCase):
    def test_ncaaf_drops_only_browser_redundancy(self):
        payload = {
            "competition": "NCAAF",
            "scorecard": {"graded": 12, "picks": [{"input_snapshot": {"large": True}}]},
            "matches": [{"id": "one", "prediction": {"pick": "h"},
                         "engine_pick": {"model_pct": 60.0}}],
        }
        out = build_public_payload.public_payload(payload, "ncaaf")
        self.assertEqual(out["scorecard"], {"graded": 12})
        self.assertEqual(out["matches"][0], {"id": "one", "prediction": {"pick": "h"}})

    def test_player_leaders_stay_private(self):
        for sport in ("ncaaf", "ncaam"):
            payload = {"matches": [], "leaders": {"categories": [{"leaders": [{"name": "A Player"}]}]}}
            self.assertEqual(build_public_payload.public_payload(payload, sport), {"matches": []})

    def test_ncaam_keeps_attached_pick_until_snapshot_carries_it(self):
        payload = {"matches": [{"engine_pick": {"model_pct": 55.0}}]}
        out = build_public_payload.public_payload(payload, "ncaam")
        self.assertIn("engine_pick", out["matches"][0])

    def _pick(self, home, away):
        return {"sport": "ncaaf", "home": home, "away": away, "kickoff": "2026-12-30T16:30:00Z",
                "sides": [{"is_home": True, "model_pct": 58.2}, {"is_home": False, "model_pct": 41.8}]}

    def _with_chances(self, pick, status="UPCOMING"):
        payload = {"matches": [{"id": "g", "status": status, "kickoff": "2026-12-30T16:30:00Z",
                                "home": {"name": "Auburn"}, "away": {"name": "Louisville"}}]}
        build_public_payload.add_pick_chances(payload, engine_handoff.index({"picks": [pick]}))
        return payload["matches"][0]

    def test_an_upcoming_game_carries_the_chance_saved_with_a_pick(self):
        match = self._with_chances(self._pick("Auburn Tigers", "Louisville Cardinals"))
        self.assertEqual(match["pick_pct"], {"h": 58.2, "a": 41.8})

    def test_reversed_sides_keep_each_team_its_own_chance(self):
        match = self._with_chances(self._pick("Louisville Cardinals", "Auburn Tigers"))
        self.assertEqual(match["pick_pct"], {"h": 41.8, "a": 58.2})

    def test_a_played_game_gets_no_chance(self):
        match = self._with_chances(self._pick("Auburn Tigers", "Louisville Cardinals"), "FINISHED")
        self.assertNotIn("pick_pct", match)

    def test_writer_uses_compact_json(self):
        with tempfile.TemporaryDirectory() as folder:
            source, destination = Path(folder) / "in.json", Path(folder) / "out.json"
            source.write_text(json.dumps({"matches": [], "scorecard": {"picks": []}}, indent=2))
            build_public_payload.build(source, destination, "ncaaf")
            text = destination.read_text(encoding="utf-8")
            self.assertNotIn("\n", text)
            self.assertEqual(json.loads(text), {"matches": [], "scorecard": {}})


if __name__ == "__main__":
    unittest.main()
