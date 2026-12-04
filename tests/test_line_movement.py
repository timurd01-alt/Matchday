"""Did the market come around? -- line_movement.py (2026-12-04)."""
import json
import pathlib
import tempfile
import unittest

import line_movement


def snap(fixture, observed, h, source="The Odds API consensus", kickoff="2026-11-20T00:00:00Z"):
    return {"source": source, "snapshots": [{
        "market_type": "moneyline", "competition": "NCAAM", "fixture_id": fixture,
        "observed_at": observed, "kickoff": kickoff,
        "participants": {"home": {"name": "Kansas Jayhawks"}, "away": {"name": "Missouri Tigers"}},
        "no_vig_probabilities": {"h": h, "a": round(1 - h, 4)}}]}


def pick(made="2026-11-19T12:00:00Z", prob=70.0, selection="Kansas Jayhawks"):
    return {"event_name": "Missouri Tigers at Kansas Jayhawks", "starts_at": "2026-11-20T00:00:00Z",
            "selection": selection, "probability_pct": prob, "result": "win",
            "forecast_generated_at": made}


class LineMovementTest(unittest.TestCase):
    def index(self, records):
        with tempfile.TemporaryDirectory() as tmp:
            path = pathlib.Path(tmp) / "ledger.jsonl"
            path.write_text("\n".join(json.dumps(r) for r in records), encoding="utf-8")
            return line_movement._index(line_movement.load_ledger(path))

    def test_a_move_toward_the_model_counts_toward(self):
        idx = self.index([snap("f1", "2026-11-19T13:00:00Z", .60), snap("f1", "2026-11-19T23:00:00Z", .64)])
        m = line_movement.movement(pick(), "ncaam", idx)
        self.assertAlmostEqual(m["toward"], .04)

    def test_the_other_side_reads_the_away_price(self):
        idx = self.index([snap("f1", "2026-11-19T13:00:00Z", .60), snap("f1", "2026-11-19T23:00:00Z", .64)])
        m = line_movement.movement(pick(prob=45.0, selection="Missouri Tigers"), "ncaam", idx)
        # Missouri 40% -> 36%, the model at 45% sat above: the market moved away.
        self.assertAlmostEqual(m["toward"], -.04)

    def test_prices_before_the_forecast_do_not_count(self):
        idx = self.index([snap("f1", "2026-11-19T08:00:00Z", .50), snap("f1", "2026-11-19T13:00:00Z", .60),
                          snap("f1", "2026-11-19T23:00:00Z", .60)])
        self.assertEqual(line_movement.movement(pick(), "ncaam", idx)["toward"], 0)

    def test_sources_are_never_mixed(self):
        idx = self.index([snap("f1", "2026-11-19T13:00:00Z", .60),
                          snap("f1", "2026-11-19T23:00:00Z", .70, source="SportsGameOdds consensus")])
        self.assertIsNone(line_movement.movement(pick(), "ncaam", idx))

    def test_a_row_without_its_forecast_time_is_left_out(self):
        idx = self.index([snap("f1", "2026-11-19T13:00:00Z", .60), snap("f1", "2026-11-19T23:00:00Z", .64)])
        self.assertIsNone(line_movement.movement(pick(made=None), "ncaam", idx))

    def test_too_few_games_shows_nothing(self):
        idx = self.index([snap("f1", "2026-11-19T13:00:00Z", .60), snap("f1", "2026-11-19T23:00:00Z", .64)])
        out = line_movement.summarise([pick()], "ncaam", idx)
        self.assertFalse(out["available"])

    def test_a_broken_ledger_never_raises(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = pathlib.Path(tmp) / "ledger.jsonl"
            path.write_text("not json\n{}\n", encoding="utf-8")
            out = line_movement.build({"scorecard": {"sports": {"ncaam": {"recent": [pick()]}}}}, path)
        self.assertFalse(out["ncaam"]["available"])


if __name__ == "__main__":
    unittest.main()
