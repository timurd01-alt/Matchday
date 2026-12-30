import io
import json
import tempfile
import unittest
from pathlib import Path

import recover_published_data


class Response(io.BytesIO):
    def __enter__(self):
        return self

    def __exit__(self, *_args):
        self.close()


class PublishedDataRecoveryTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)

    @staticmethod
    def payload(key="ncaaf"):
        return {
            "updated": "2026-07-29T00:00:00Z",
            "competition": "College Football",
            "comp_key": key.upper(),
            "matches": [],
        }

    def test_recovers_valid_first_party_snapshot(self):
        raw = json.dumps(self.payload()).encode("utf-8")
        calls = []

        def opener(request, timeout):
            calls.append((request.full_url, timeout))
            return Response(raw)

        result = recover_published_data.recover(self.root, ("ncaaf",), opener)
        self.assertEqual(result["recovered"], ["ncaaf"])
        self.assertEqual(calls, [("https://matchdayterminal.com/data_ncaaf.json", 30)])
        saved = json.loads((self.root / "data_ncaaf.json").read_text(encoding="utf-8"))
        self.assertEqual(saved["comp_key"], "NCAAF")
        self.assertEqual(saved["source_freshness"]["state"], "fallback")
        self.assertEqual(saved["source_freshness"]["last_successful_at"], saved["updated"])
        self.assertGreaterEqual(saved["source_freshness"]["fallback_age_hours"], 0)

    def test_keeps_valid_local_snapshot_without_network(self):
        path = self.root / "data_ncaaf.json"
        path.write_text(json.dumps(self.payload()), encoding="utf-8")

        def opener(_request, _timeout):
            raise AssertionError("network should not be called")

        result = recover_published_data.recover(self.root, ("ncaaf",), opener)
        self.assertEqual(result["present"], ["ncaaf"])

    def test_rejects_wrong_competition_without_overwriting(self):
        raw = json.dumps(self.payload("ncaam")).encode("utf-8")
        result = recover_published_data.recover(
            self.root, ("ncaaf",), lambda _request, timeout: Response(raw))
        self.assertIn("ncaaf", result["failed"])
        self.assertFalse((self.root / "data_ncaaf.json").exists())

    def test_the_untrimmed_copy_is_not_published(self):
        # data.json held whichever sport was fetched last, untrimmed. No page reads it.
        root = Path(__file__).resolve().parent.parent
        for name in ("deploy.yml", "publish-snapshot.yml"):
            workflow = (root / ".github" / "workflows" / name).read_text(encoding="utf-8")
            self.assertNotRegex(workflow, r"(?m)^\s*cp .*\bdata\.json\b", name)
        for page in [*root.glob("*.js"), *root.glob("*.html"), *root.glob("api/*.js")]:
            if page.name != "updates.js":  # release notes may name it
                self.assertNotRegex(page.read_text(encoding="utf-8"), r"[\"'`/]data\.json", page.name)
        self.assertNotIn("default", recover_published_data.SPORT_KEYS)

    def test_workflow_deploys_validated_last_good_after_refresh_failure(self):
        workflow = (Path(__file__).resolve().parent.parent / ".github" / "workflows" / "deploy.yml").read_text(
            encoding="utf-8")
        recovery = workflow.index("Recover published last-good fixtures after a cold cache miss")
        refresh = workflow.index("Fetch one adaptive round for all sports")
        assembly = workflow.index("Assemble public site (curated allowlist only)")
        self.assertLess(recovery, refresh)
        self.assertLess(refresh, assembly)
        self.assertIn("id: adaptive-fetch", workflow)
        self.assertIn("if: github.event_name != 'push'", workflow)
        self.assertGreaterEqual(workflow.count("if: github.event_name != 'push'"), 2)
        self.assertIn("continue-on-error: true", workflow)
        self.assertIn("market_snapshot_ledger.jsonl", workflow)
        self.assertIn("if: github.event_name != 'push' && steps.adaptive-fetch.outcome == 'failure'", workflow)
        self.assertIn('git push origin HEAD:main', workflow)
        self.assertIn('git pull --rebase --autostash origin main', workflow)
        self.assertIn('Could not persist refreshed ratings/picks after three rebased attempts', workflow)


if __name__ == "__main__":
    unittest.main()
