import contextlib
import io
import json
import pathlib
import re
import unittest

import usage_check as uc

ROOT = pathlib.Path(__file__).resolve().parents[1]
BOARD = (ROOT / "api" / "leaderboard.js").read_text(encoding="utf-8")
ACCOUNTS = (ROOT / "api" / "_accounts.js").read_text(encoding="utf-8")
LIVE = (ROOT / "api" / "live.js").read_text(encoding="utf-8")
CORE = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
VIEWS = (ROOT / "app-2-views.js").read_text(encoding="utf-8")
LEGAL = (ROOT / "legal.html").read_text(encoding="utf-8")


def answer(**report):
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        code = uc.main(lambda url: (200, json.dumps(report)))
    return code, out.getvalue()


class UsageCheck(unittest.TestCase):
    def test_quiet_under_half(self):
        self.assertEqual(answer(ok=True, awakeHours=199, freeHours=400, storedMb=34, freeMb=1000), (0, "Free plans are fine\n"))

    def test_warns_from_half_and_names_the_plan(self):
        code, text = answer(ok=True, awakeHours=200, freeHours=400, storedMb=34, freeMb=1000)
        self.assertEqual(code, 1)
        self.assertIn("Database hours this month: about 200 of 400 free hours used (50%)", text)
        self.assertNotIn("storage", text)

    def test_an_api_that_is_down_is_not_reported_twice(self):
        def down(url):
            raise TimeoutError()
        with contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(uc.main(down), 0)


class DatabaseSleeps(unittest.TestCase):
    """What a visitor who only reads must not do: wake the database."""

    def test_the_sign_in_check_never_connects(self):
        handler = BOARD[BOARD.index("export default async function handler"):]
        self.assertLess(handler.index('=== "providers"'), handler.index("newClient()"))

    def test_community_data_loads_only_on_its_own_page(self):
        load = VIEWS[VIEWS.index("function commLoad("):][:900]
        self.assertLess(load.index("if(VIEW!=='community')return;"), load.index("COMM_FETCHED=stamp"))

    def test_live_scores_answer_from_memory_first(self):
        handler = LIVE[LIVE.index("export default async function handler"):]
        self.assertLess(handler.index("memory.get(sport)"), handler.index("newClient()"))

    def test_spent_counters_are_cleared_after_every_window_has_passed(self):
        self.assertIn('DELETE FROM rate_limits WHERE bucket_start < $1", [Date.now() - 2 * 86400000]', ACCOUNTS)
        windows = [int(n) for n in re.findall(r"consumeLimit\(db, [^\n]*?, (\d{5,}), ", BOARD)]
        self.assertLessEqual(max(windows), 86400000)


class SignInNotice(unittest.TestCase):
    def test_the_notice_comes_before_google(self):
        sign = CORE[CORE.index("async function signIn("):][:200]
        self.assertIn("await confirmSignIn(provider)", sign)

    def test_it_says_age_what_is_saved_what_is_public_and_how_to_leave(self):
        box = VIEWS[VIEWS.index("function confirmSignIn("):VIEWS.index("async function submitDraft(")]
        for text in ("13 or older", "What we save", "What others see", "delete your account any time", "Agree and continue"):
            self.assertIn(text, box)
        for anchor in re.findall(r"legal\.html#([a-z]+)", box):
            self.assertIn(f'id="{anchor}"', LEGAL)
        self.assertIn('id="accounts"', LEGAL)


if __name__ == "__main__":
    unittest.main()
