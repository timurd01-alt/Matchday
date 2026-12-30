"""The private archive: rebuilt from licensed providers, never read from git."""
import json
import os
import tempfile
import unittest
from datetime import date
from pathlib import Path

import game_archive
import private_archive as pa


class FakeAdapter:
    def __init__(self, rows):
        self.rows, self.calls = rows, []

    def _get(self, path, params):
        self.calls.append((path, params))
        return self.rows


class PrivateArchiveTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.old = os.getcwd()
        os.chdir(self.tmp.name)
        self.addCleanup(lambda: (os.chdir(self.old), self.tmp.cleanup()))

    def test_labels_are_this_season_and_last(self):
        self.assertEqual(pa.season_labels("ncaam", date(2026, 12, 15)), ["2026-27", "2025-26"])
        self.assertEqual(pa.season_labels("ncaam", date(2027, 2, 1)), ["2026-27", "2025-26"])

    def test_basketball_windows_stay_under_the_row_cap_and_stop_today(self):
        current = pa.windows("ncaam", "2026-27", date(2026, 12, 15))
        self.assertEqual(len(current), 1)
        self.assertEqual(current[0]["season"], 2027)
        self.assertEqual(current[0]["endDateRange"], "2026-12-16T00:00:00Z")
        self.assertEqual(len(pa.windows("ncaam", "2025-26", date(2026, 12, 15))), 3)
        self.assertEqual(pa.windows("ncaaf", "2025-26", date(2026, 12, 15)),
                         [{"year": 2025, "seasonType": "both", "classification": "fbs"}])

    def test_only_finals_with_scores_are_kept(self):
        final = {"id": 7, "status": "final", "homeTeam": "Duke", "awayTeam": "Army",
                 "homePoints": 80, "awayPoints": 60, "startDate": "2026-11-10T00:00:00.000Z"}
        self.assertEqual(pa.to_match("ncaam", final)["id"], "cbbd-7")
        self.assertIsNone(pa.to_match("ncaam", dict(final, status="scheduled")))
        self.assertIsNone(pa.to_match("ncaam", dict(final, homePoints=None)))

    def test_rebuild_and_published_finals_share_ids(self):
        rows = [{"id": 7, "status": "final", "homeTeam": "Duke", "awayTeam": "Army",
                 "homePoints": 80, "awayPoints": 60, "startDate": "2026-11-10T00:00:00Z"}]
        fake = FakeAdapter(rows)
        self.assertEqual(pa.rebuild_season("ncaam", "2026-27", date(2026, 12, 15), fake), 1)
        Path("data_ncaam.json").write_text(json.dumps({"matches": [
            {"id": "cbbd-7", "provider_id": 7, "kickoff": "2026-11-10T00:00:00Z", "status": "FINISHED",
             "home": {"name": "Duke"}, "away": {"name": "Army"}, "score": {"home": 80, "away": 60}}]}))
        Path("data_ncaaf.json").write_text(json.dumps({"matches": []}))
        for label in ("2025-26",):
            path = game_archive.partition_path("games", "ncaam", label)
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text("")
        for label in ("2026-27", "2025-26"):
            path = game_archive.partition_path("games", "ncaaf", label)
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text("")
        pa.main(date(2026, 12, 15))
        self.assertEqual(len(game_archive.load_games("ncaam", "2026-27")), 1)

    def test_no_key_leaves_the_season_empty_without_raising(self):
        os.environ.pop("CBBD_KEY", None)
        self.assertEqual(pa.rebuild_season("ncaam", "2026-27", date(2026, 12, 15)), 0)


if __name__ == "__main__":
    unittest.main()
