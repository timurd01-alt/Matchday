import json
import unittest
import urllib.error

import uptime_check as uc


def fake(responses):
    """responses: url -> list of (status, body) or Exception, consumed in order."""
    calls = []

    def fetcher(url):
        calls.append(url)
        item = responses[url].pop(0)
        if isinstance(item, Exception):
            raise item
        return item
    return fetcher, calls


GOOD = {
    uc.CHECKS[0][1]: [(200, "<title>Matchday Terminal</title>")],
    uc.CHECKS[1][1]: [(200, "window.MATCHDAY_TRDLAB_SCORECARD = {}")],
    uc.CHECKS[2][1]: [(200, json.dumps({"ok": True, "providers": []}))],
}


class UptimeCheckTest(unittest.TestCase):
    def test_all_up_is_silent(self):
        fetcher, calls = fake({k: list(v) for k, v in GOOD.items()})
        self.assertEqual(uc.run(fetcher=fetcher, sleep=lambda s: None), [])
        self.assertEqual(len(calls), 3)

    def test_one_slow_answer_is_not_an_outage(self):
        url = uc.CHECKS[0][1]
        fetcher, calls = fake({url: [TimeoutError("timed out"), (200, "Matchday")]})
        self.assertIsNone(uc.check_one(*uc.CHECKS[0], fetcher=fetcher, sleep=lambda s: None))
        self.assertEqual(len(calls), 2)

    def test_down_after_every_try_names_the_check(self):
        url = uc.CHECKS[2][1]
        err = urllib.error.HTTPError(url, 500, "boom", {}, None)
        fetcher, _ = fake({url: [err, err, err]})
        reason = uc.check_one(*uc.CHECKS[2], fetcher=fetcher, sleep=lambda s: None)
        self.assertIn("Community API", reason)
        self.assertIn("HTTP 500", reason)

    def test_wrong_content_counts_as_down(self):
        # A host's error page served with 200 is still an outage.
        url = uc.CHECKS[1][1]
        fetcher, _ = fake({url: [(200, "<html>Site not found</html>")] * 3})
        self.assertIn("expected content", uc.check_one(*uc.CHECKS[1], fetcher=fetcher, sleep=lambda s: None))

    def test_api_must_say_ok(self):
        self.assertFalse(uc._api_ok('{"ok":false,"error":"service unavailable"}'))
        self.assertFalse(uc._api_ok("not json"))
        self.assertTrue(uc._api_ok('{"ok":true}'))


if __name__ == "__main__":
    unittest.main()
