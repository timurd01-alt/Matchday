"""The public repository never holds the engine's list of game results."""
import json
import os
import pathlib
import re
import unittest
from unittest import mock

import build_cfb_snapshot
import sealed_results

ROOT = pathlib.Path(__file__).resolve().parent.parent
RESULTS = [{"sport": "ncaaf", "home": "A", "home_score": 21}, {"sport": "ncaam", "home": "San Jos\u00e9 State", "home_score": 70}]


class Committed(unittest.TestCase):
    def test_no_results_in_the_committed_files(self):
        # Also what stops a ship that skipped the sealing step: it runs this
        # suite before it commits.
        handoff = json.loads((ROOT / "trdlab_picks.json").read_text(encoding="utf-8"))
        self.assertEqual(handoff["results"], [])
        self.assertGreater(len(handoff["results_sealed"]), 1000)
        if os.environ.get("MATCHDAY_SITE_BUILD") != "1":
            snapshot = (ROOT / "matchday-cfb-snapshot.js").read_text(encoding="utf-8")
            self.assertRegex(snapshot, r"(?m)^  const MATCHDAY_TRDLAB_RESULTS=\[\];$")

    def test_no_public_data_file_of_finals(self):
        for path in (ROOT / ".github" / "workflows").glob("*.yml"):
            self.assertNotIn("team-form-history.json", path.read_text(encoding="utf-8"), path.name)

    def test_both_publishers_can_open_the_seal(self):
        for name in ("deploy.yml", "publish-snapshot.yml"):
            text = (ROOT / ".github" / "workflows" / name).read_text(encoding="utf-8")
            step = max(re.split(r"\n      - ", text), key=lambda s: "pipeline/build_cfb_snapshot.py" in s)
            self.assertIn("MATCHDAY_SITE_BUILD: '1'", step, name)
        self.assertIn("CFBD_KEY: ${{ secrets.CFBD_KEY }}", step)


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
        with site('x\n  const MATCHDAY_TRDLAB_RESULTS=[{"home":"A"}];\ny'):
            self.assertEqual(build_cfb_snapshot.published_results(), '[{"home":"A"}]')
        with site("  const MATCHDAY_TRDLAB_RESULTS=[];"), self.assertRaises(ValueError):
            build_cfb_snapshot.published_results()


if __name__ == "__main__":
    unittest.main()
