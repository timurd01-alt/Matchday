"""The active competition must switch as one unit, or not at all.

COMP_KEY is a module-level singleton in fetch_data, and ~15 further module
values are derived from it: the two market URLs, seven per-competition cache
paths, the opening-odds store, the news search term, and the RSS feed set. Those derivations ran inline at import and never
again, so assigning COMP_KEY moved the key and left everything else pointing at
whichever competition was active when the module was first imported.

That was a live defect, not a theoretical one: callers that looped over the
competitions read files and caches belonging to whichever one was first, and
nothing anywhere reset RSS_FEEDS.

These tests pin the switch down from both directions: everything moves together
(DerivedStateTests), and callers actually use the switch (CallerDisciplineTests).
"""

import re
import unittest
from pathlib import Path
from urllib.parse import urlsplit

import fetch_data


def _feed_hosts(feeds):
    """The hostnames a feed set actually fetches from.

    Matching "bbci.co.uk" as a substring of the whole URL is the wrong test
    and CodeQL flags it (py/incomplete-url-substring-sanitization): the
    string can sit anywhere in a URL, so a path or query on an unrelated
    host would satisfy it. Comparing the parsed hostname is both precise and
    what this assertion actually means.
    """
    return {(urlsplit(url).hostname or "").lower() for _, url in feeds}


def _serves(hosts, domain):
    return any(host == domain or host.endswith("." + domain) for host in hosts)


# Every module-level name fetch_data derives from the active competition, with
# the fragment of the competition key each one must contain once switched.
DERIVED_PATHS = (
    "ODDS_CACHE_FILE",
    "SPORTSDATAIO_PREGAME_CACHE_FILE",
    "PREGAME_CONTEXT_CACHE_FILE",
    "SPORTSGAMEODDS_CACHE_FILE",
    "OPEN_FILE",
)


class DerivedStateTests(unittest.TestCase):
    def setUp(self):
        self.original = fetch_data.COMP_KEY
        self.addCleanup(fetch_data.set_competition, self.original)

    def test_every_derived_path_follows_the_competition(self):
        fetch_data.set_competition("NCAAM")
        for name in DERIVED_PATHS:
            with self.subTest(constant=name):
                self.assertIn("ncaam", getattr(fetch_data, name))

    def test_the_market_urls_follow_the_competition(self):
        fetch_data.set_competition("NCAAM")
        self.assertIn(fetch_data.COMPETITIONS["NCAAM"]["odds"], fetch_data.ODDS_URL)

    def test_college_odds_come_from_us_books(self):
        # EU books skip much of the small-conference college slate; the US
        # region costs the same single credit per call.
        for comp in ("NCAAF", "NCAAM"):
            with self.subTest(competition=comp):
                fetch_data.set_competition(comp)
                self.assertIn("regions=us&", fetch_data.ODDS_URL)

    def test_the_news_feed_set_follows_the_competition(self):
        # The one piece of competition-scoped state no caller ever reset,
        # because it was built by inline module-level code rather than by a
        # function anything could call again.
        fetch_data.set_competition("NCAAM")
        basketball = list(fetch_data.RSS_FEEDS)
        fetch_data.set_competition("NCAAF")
        football = list(fetch_data.RSS_FEEDS)
        self.assertNotEqual(basketball, football)
        self.assertTrue(_serves(_feed_hosts(football), "espn.com"))

    def test_switching_clears_the_previous_competitions_load_caches(self):
        fetch_data.set_competition("NCAAF")
        fetch_data._OPEN = {"sentinel": True}
        fetch_data.set_competition("NCAAM")
        self.assertIsNone(fetch_data._OPEN)

    def test_switching_clears_the_previous_competitions_market_and_news_caches(self):
        fetch_data.set_competition("NCAAF")
        fetch_data._ODDS_CACHE.update({"t": 9e9, "data": {"stale": 1}})
        fetch_data._NEWS_CACHE.update({"t": 9e9, "data": ["stale"]})
        fetch_data.set_competition("NCAAM")
        self.assertEqual(fetch_data._ODDS_CACHE, {"t": 0.0, "data": {}})
        self.assertEqual(fetch_data._NEWS_CACHE, {"t": 0.0, "data": []})

    def test_an_unknown_competition_falls_back_to_college_football(self):
        self.assertEqual(fetch_data.set_competition("NOT_A_COMPETITION"), "NCAAF")
        self.assertEqual(fetch_data.COMP_KEY, "NCAAF")
        self.assertEqual(fetch_data.OPEN_FILE, "odds_open_ncaaf.json")

    def test_a_removed_competition_is_not_reachable(self):
        for key in ("WC", "EPL", "NFL", "NBA", "MLB", "NHL"):
            with self.subTest(competition=key):
                self.assertEqual(fetch_data.set_competition(key), "NCAAF")

    def test_a_lowercase_key_is_accepted(self):
        self.assertEqual(fetch_data.set_competition("ncaam"), "NCAAM")
        self.assertEqual(fetch_data.OPEN_FILE, "odds_open_ncaam.json")

    def test_every_competition_switches_without_leaving_a_stale_value(self):
        # The regression in one assertion: no reachable competition may leave a
        # derived path still naming a different one.
        for key in fetch_data.COMPETITIONS:
            with self.subTest(competition=key):
                fetch_data.set_competition(key)
                self.assertEqual(fetch_data.COMP_KEY, key)
                self.assertIs(fetch_data.COMP, fetch_data.COMPETITIONS[key])
                for name in DERIVED_PATHS:
                    self.assertIn(key.lower(), getattr(fetch_data, name))


class CompetitionContextManagerTests(unittest.TestCase):
    def setUp(self):
        self.original = fetch_data.COMP_KEY
        self.addCleanup(fetch_data.set_competition, self.original)

    def test_the_previous_competition_is_restored_on_exit(self):
        fetch_data.set_competition("NCAAM")
        with fetch_data.competition("NCAAF") as active:
            self.assertEqual(active, "NCAAF")
            self.assertEqual(fetch_data.OPEN_FILE, "odds_open_ncaaf.json")
        self.assertEqual(fetch_data.COMP_KEY, "NCAAM")
        self.assertEqual(fetch_data.OPEN_FILE, "odds_open_ncaam.json")

    def test_the_previous_competition_is_restored_after_an_exception(self):
        # The reason to prefer this over an assignment pair: a failing
        # assertion mid-test must not leak the competition into the next test.
        fetch_data.set_competition("NCAAF")
        with self.assertRaises(RuntimeError):
            with fetch_data.competition("NCAAM"):
                raise RuntimeError("boom")
        self.assertEqual(fetch_data.COMP_KEY, "NCAAF")
        self.assertEqual(fetch_data.OPEN_FILE, "odds_open_ncaaf.json")

    def test_nesting_restores_each_level(self):
        fetch_data.set_competition("NCAAF")
        with fetch_data.competition("NCAAM"):
            with fetch_data.competition("NCAAF"):
                self.assertEqual(fetch_data.COMP_KEY, "NCAAF")
            self.assertEqual(fetch_data.COMP_KEY, "NCAAM")
            self.assertEqual(fetch_data.OPEN_FILE, "odds_open_ncaam.json")
        self.assertEqual(fetch_data.COMP_KEY, "NCAAF")


class CallerDisciplineTests(unittest.TestCase):
    """Production modules must switch competition through set_competition().

    Assigning the attribute still type-checks and still half-works, so nothing
    but this test stops the original defect being reintroduced by a caller that
    copies the old spelling. Tests are exempt: several deliberately set COMP_KEY
    alone to exercise a single lookup.
    """

    ASSIGNMENT = re.compile(r"\b(?:fetch_data|fd)\.COMP_KEY\s*=(?!=)")

    def test_no_production_module_assigns_comp_key_directly(self):
        offenders = []
        for path in sorted((Path(__file__).resolve().parent.parent / "pipeline").glob("*.py")):
            if path.name.startswith("test_"):
                continue
            for number, line in enumerate(
                    path.read_text(encoding="utf-8", errors="replace").splitlines(), 1):
                code = line.split("#", 1)[0]   # the rule is about code, not prose
                if self.ASSIGNMENT.search(code):
                    offenders.append(f"{path.name}:{number}: {line.strip()}")
        self.assertEqual(offenders, [], "use fetch_data.set_competition(key) instead:\n"
                                        + "\n".join(offenders))

class TestFileShapeTests(unittest.TestCase):
    """`python test_x.py` must run the same tests `python -m unittest` does.

    Six files had drifted the other way: a new test class was appended below
    the `if __name__ == "__main__"` block, so running the file directly stopped
    at unittest.main() and silently exercised only the classes above it --
    test_deploy_assets ran 1 of its 4 tests that way, test_provider_quota 59 of
    its 59 only under discovery. CI runs discovery so it was never wrong there,
    but a developer checking their work the obvious way got a fraction of the
    file with a cheerful OK.

    Same shape as the version-suffixed helpers in the front-end bundle: new
    code appended below the old rather than placed with it.
    """

    def test_no_test_class_is_defined_after_the_main_guard(self):
        import ast
        offenders = []
        for path in sorted(Path(".").glob("test_*.py")):
            tree = ast.parse(path.read_text(encoding="utf-8", errors="replace"))
            guards = [n for n in tree.body
                      if isinstance(n, ast.If) and "'__main__'" in ast.dump(n.test)]
            if not guards:
                continue
            guard = guards[-1]
            stranded = [n.name for n in tree.body
                        if isinstance(n, (ast.ClassDef, ast.FunctionDef))
                        and n.lineno > guard.lineno]
            if stranded:
                offenders.append(f"{path.name}: {', '.join(stranded)} "
                                 f"defined after unittest.main() on line {guard.lineno}")
        self.assertEqual(offenders, [],
                         "these never run under `python <file>.py`; move the "
                         "`if __name__` block to the end:\n" + "\n".join(offenders))


if __name__ == "__main__":
    unittest.main()
