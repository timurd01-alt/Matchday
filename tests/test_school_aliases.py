"""The page matches team names with the same alias table as the server.

2026-12-05: three D1 games (Texas A&M-Corpus Christi at New Orleans, UNC
Asheville and Arkansas State at St. Thomas) had engine picks the page never
showed. trdlab_handoff attaches picks with its own alias table, but only on a
scheduled fetch, and GitHub fires those a few times a day; the page's matcher
had no table, so "St. Thomas Tommies" never met "St. Thomas-Minnesota".
"""
import ast
import json
import pathlib
import re
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent


def server_table():
    src = (ROOT / "pipeline" / "trdlab_handoff.py").read_text(encoding="utf-8")
    block = src[src.index("_BASKETBALL_SCHOOLS = {"):]
    return ast.literal_eval(block[block.index("{"):block.index("}\n") + 1])


def page_source():
    return (ROOT / "app-3-panels.js").read_bytes().decode("utf-8")


class SchoolAliasTests(unittest.TestCase):
    def test_page_aliases_match_the_server_table(self):
        page = page_source()
        literal = page[page.index("const _BB_SCHOOL_ALIASES="):]
        literal = literal[literal.index("{"):literal.index("};") + 1]
        client = json.loads(re.sub(r",\s*}$", "}", literal))
        self.assertEqual(client, server_table())

    def test_every_name_comparison_goes_through_the_table(self):
        page = page_source()
        # bbNameKey feeds bbNameWords, which every matcher and index uses; the
        # qualifier check reads the raw label, so it needs the table too.
        self.assertEqual(page.count("const label=bbCanonName(name);"), 2)
        key = page[page.index("function bbNameKey("):page.index("function bbNameWords(")]
        self.assertIn("bbCanonName(name)", key)
        qualifier = page[page.index("function bbNameQualifier("):page.index("function bbNameMatches(")]
        self.assertIn("bbCanonName(name)", qualifier)


if __name__ == "__main__":
    unittest.main()
