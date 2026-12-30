"""The public repository never holds the engine's list of game results."""
import json
import os
import pathlib
import re
import tempfile
import unittest
from unittest import mock

import build_cfb_snapshot
import engine_handoff
import sealed_results

ROOT = pathlib.Path(__file__).resolve().parent.parent
RESULTS = [{"sport": "ncaaf", "home": "A", "home_score": 21}, {"sport": "ncaam", "home": "San Jos\u00e9 State", "home_score": 70}]


class Committed(unittest.TestCase):
    def test_no_results_in_the_committed_files(self):
        # Also what stops a ship that skipped the sealing step: it runs this
        # suite before it commits.
        # The PC commits the old name, so it has to be sealed as well.
        for name in ("engine_picks.json", engine_handoff.OLD_HANDOFF_PATH):
            if not (ROOT / name).exists():
                continue
            handoff = json.loads((ROOT / name).read_text(encoding="utf-8"))
            self.assertEqual(handoff["results"], [], name)
            self.assertGreater(len(handoff["results_sealed"]), 1000, name)
            self.assertFalse(sealed_results.drop_bookmaker_fields(handoff), name)
        if os.environ.get("MATCHDAY_SITE_BUILD") != "1":
            snapshot = (ROOT / "matchday-cfb-snapshot.js").read_text(encoding="utf-8")
            self.assertRegex(snapshot, r"(?m)^  const MATCHDAY_ENGINE_RESULTS=\[\];$")

    def test_no_public_data_file_of_finals(self):
        for path in (ROOT / ".github" / "workflows").glob("*.yml"):
            self.assertNotIn("team-form-history.json", path.read_text(encoding="utf-8"), path.name)

    def test_both_publishers_can_open_the_seal(self):
        for name in ("deploy.yml", "publish-snapshot.yml"):
            text = (ROOT / ".github" / "workflows" / name).read_text(encoding="utf-8")
            step = max(re.split(r"\n      - ", text), key=lambda s: "pipeline/build_cfb_snapshot.py" in s)
            self.assertIn("MATCHDAY_SITE_BUILD: '1'", step, name)
        self.assertIn("CFBD_KEY: ${{ secrets.CFBD_KEY }}", step)


class BookmakerFields(unittest.TestCase):
    """Only the market's chance is published, never a bookmaker's own values."""

    RAW = {"upsets": {"ncaaf": {"upsets": [{"winner": "A", "winner_pregame_pct": 4.2, "winner_spread": 29.5, "book": "X"}]}},
           "upset_of_the_week": {"pick": {"market_pct": 23.6, "best_price": 4.3}, "picks": [{"best_price": 4.3}]}}

    def test_they_go_and_the_chance_stays(self):
        doc = json.loads(json.dumps(self.RAW))
        self.assertTrue(sealed_results.drop_bookmaker_fields(doc))
        self.assertEqual(doc, {"upsets": {"ncaaf": {"upsets": [{"winner": "A", "winner_pregame_pct": 4.2}]}},
                               "upset_of_the_week": {"pick": {"market_pct": 23.6}, "picks": [{}]}})
        self.assertFalse(sealed_results.drop_bookmaker_fields(doc))

    def test_a_ship_that_carries_them_is_cleaned_at_every_step(self):
        def carries(path):
            return sealed_results.drop_bookmaker_fields(json.loads(path.read_text(encoding="utf-8")))
        with tempfile.TemporaryDirectory() as folder:
            new, old = (pathlib.Path(folder) / n for n in (engine_handoff.DEFAULT_HANDOFF_PATH, engine_handoff.OLD_HANDOFF_PATH))
            ship = {"handoff_version": 11, "source": "platform26", "picks": [], "results": [], **self.RAW}
            old.write_text(json.dumps(ship), encoding="utf-8")
            self.assertFalse(sealed_results.drop_bookmaker_fields(engine_handoff.load(str(new))))  # what the site is built from
            self.assertTrue(engine_handoff.take_in_old(folder))
            self.assertFalse(carries(new))
            self.assertTrue(sealed_results.seal_file(old))  # the step a ship runs before it commits
            self.assertFalse(carries(old))
            self.assertFalse(sealed_results.seal_file(old))
            engine_handoff.save(json.loads(json.dumps(ship)), str(new))
            self.assertFalse(carries(new) or carries(old))

    def test_the_site_neither_carries_nor_shows_them(self):
        for name in ("matchday-cfb-snapshot.js", "app-2-views.js"):
            text = (ROOT / name).read_text(encoding="utf-8")
            for field in ("winner_spread", "best_price"):
                self.assertNotIn(field, text, name)


class Seal(unittest.TestCase):
    def setUp(self):
        try:
            sealed_results._openssl()
        except sealed_results.SealError:
            self.skipTest("openssl is unavailable")

    def test_round_trip_and_wrong_key(self):
        with mock.patch.dict(os.environ, {"CFBD_KEY": "one"}):
            doc = {"results": [dict(r) for r in RESULTS]}
            self.assertTrue(sealed_results.seal(doc))
            self.assertEqual(doc["results"], [])
            self.assertNotIn("home_score", json.dumps(doc))
            self.assertFalse(sealed_results.seal(doc))
            self.assertEqual(sealed_results.unseal(json.loads(json.dumps(doc)))["results"], RESULTS)
        with mock.patch.dict(os.environ, {"CFBD_KEY": "two"}):
            self.assertEqual(sealed_results.unseal(doc)["results"], [])

    def test_a_ship_that_lost_a_sport_is_refused(self):
        with mock.patch.dict(os.environ, {"CFBD_KEY": "one"}), self.assertRaises(sealed_results.SealError):
            sealed_results.seal({"results": RESULTS[:1]})


class Fallback(unittest.TestCase):
    def test_an_unopened_seal_keeps_the_published_finals_or_fails(self):
        def site(text):
            reply = mock.MagicMock()
            reply.__enter__.return_value.read.return_value = text.encode()
            return mock.patch("urllib.request.urlopen", return_value=reply)
        with site('x\n  const MATCHDAY_ENGINE_RESULTS=[{"home":"A"}];\ny'):
            self.assertEqual(build_cfb_snapshot.published_results(), '[{"home":"A"}]')
        with site('  const MATCHDAY_PLATFORM26_RESULTS=[{"home":"A"}];'):  # until the next deploy
            self.assertEqual(build_cfb_snapshot.published_results(), '[{"home":"A"}]')
        with site("  const MATCHDAY_ENGINE_RESULTS=[];"), self.assertRaises(ValueError):
            build_cfb_snapshot.published_results()


if __name__ == "__main__":
    unittest.main()
