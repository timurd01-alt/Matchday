"""The site says which games the record leaves out only when the record leaves them out."""
import json
from pathlib import Path
import re
import shutil
import subprocess
from tempfile import TemporaryDirectory
import unittest

import record_scope as rs
import write_ship_release as release

ROOT = Path(__file__).resolve().parents[1]
PANELS = (ROOT / "app-3-panels.js").read_text(encoding="utf-8")


def card(wins=1581, losses=524, excluded=(381, 372, 3)):
    out = {"record": {"picks": wins + losses, "wins": wins, "losses": losses, "hit_rate_pct": 75.1,
                      "expected_hit_rate_pct": 76.3}, "totals": {}}
    if excluded:
        games, right, wrong = excluded
        out["totals"]["lower_division_games_not_counted"] = games
        out["excluded"] = {"games": games, "graded": right + wrong, "wins": right, "losses": wrong}
    return out


def scorecard(football=True, basketball=True):
    return {"sports": {"ncaaf": card(excluded=(123, 117, 6) if football else None),
                       "ncaam": card(excluded=(381, 372, 3) if basketball else None)}}


class DeployedWordsTests(unittest.TestCase):
    def _site(self, data):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        site = Path(folder.name)
        for name in ("qa.html", "legal.html", "app-learn.js"):
            shutil.copy(ROOT / name, site / name)
        (site / "learn" / "glossary").mkdir(parents=True)
        (site / "learn" / "glossary" / "index.html").write_text(rs.SENTENCES[1][1], encoding="utf-8")
        (site / rs.SNAPSHOT).write_text("x\n  const MATCHDAY_ENGINE_SCORECARD=" + json.dumps(data) + ";\n",
                                        encoding="utf-8")
        return site, rs.apply(site)

    def test_the_pages_carry_the_rule(self):
        for name, sentence, count in (("qa.html", 0, 2), ("legal.html", 0, 1), ("app-learn.js", 1, 1)):
            self.assertEqual((ROOT / name).read_text(encoding="utf-8").count(rs.SENTENCES[sentence][1]), count, name)

    def test_nothing_is_touched_once_the_record_follows_the_rule(self):
        self.assertEqual(self._site(scorecard())[1], [])

    def test_until_then_every_page_keeps_the_earlier_words(self):
        for data in (scorecard(False, False), {}):
            site, changed = self._site(data)
            self.assertEqual(changed, ["legal.html", "qa.html", "app-learn.js", "learn/glossary/index.html"])
            for name in changed:
                text = (site / name).read_text(encoding="utf-8")
                self.assertIn("usually easy wins", text, name)
                self.assertNotRegex(text, r"left out of the record|opponents are not graded", name)
        # The answer search engines read is still the one the page shows.
        page = (site / "qa.html").read_text(encoding="utf-8")
        self.assertEqual(page.count(rs.SENTENCES[0][2]), 2)

    def test_one_sport_alone_does_not_speak_for_both(self):
        self.assertEqual(self._site(scorecard(football=True, basketball=False))[1], ["legal.html", "qa.html"])

    def test_both_publishers_run_it_after_the_pages_are_built(self):
        for name in ("deploy.yml", "publish-snapshot.yml"):
            text = (ROOT / ".github" / "workflows" / name).read_text(encoding="utf-8")
            built, scoped = text.index("build_static_pages.py _site"), text.index("record_scope.py _site")
            self.assertLess(built, scoped, name)
            self.assertLess(scoped, text.index("upload-pages-artifact"), name)


@unittest.skipUnless(shutil.which("node"), "Node.js is unavailable")
class ScorecardLineTests(unittest.TestCase):
    def _line(self, data, comp):
        body = PANELS[PANELS.index("function leftOutOfRecord("):PANELS.index("function renderScore(")]
        script = (f"const MATCHDAY_ENGINE_SCORECARD={json.dumps(data)};const DATA={{comp_key:{json.dumps(comp)}}};"
                  + body + "process.stdout.write(_scLeftOut());")
        done = subprocess.run(["node", "-"], input=script, capture_output=True, text=True, encoding="utf-8")
        self.assertEqual(done.returncode, 0, done.stderr)
        return done.stdout.strip()

    def test_it_counts_the_games_and_their_misses(self):
        self.assertEqual(self._line(scorecard(), "ncaaf"), "Games against FCS teams are left out of the record: "
                         "123 so far, and the model went 117\u20136 on them.")
        self.assertEqual(self._line(scorecard(), "ncaam"), "Games against teams outside Division I are left out of the "
                         "record: 381 so far, and the model went 372\u20133 on the 375 graded.")

    def test_without_the_data_the_new_line_is_absent(self):
        for data in (scorecard(False, False), {}, None):
            line = self._line(data, "ncaam")
            self.assertNotIn("left out", line)
            self.assertIn("usually easy wins", line)


class ReleaseNoteTests(unittest.TestCase):
    def test_the_first_shipment_states_before_and_after_from_the_files(self):
        old, new = {"scorecard": scorecard(False, False)}, {"scorecard": scorecard()}
        old["scorecard"]["sports"]["ncaam"]["record"].update(picks=2480, wins=1953, losses=527, hit_rate_pct=78.8,
                                                              expected_hit_rate_pct=79.3)
        football, basketball = release.record_rule_notes(old, new)
        self.assertIn("read 1953\u2013527 (78.8% right, 79.3% expected) and now reads 1581\u2013524 "
                      "(75.1% right, 76.3% expected)", basketball)
        self.assertIn("372\u20133", basketball)
        self.assertIn("117\u20136", football)

    def test_every_other_shipment_says_nothing(self):
        before, after = {"scorecard": scorecard(False, False)}, {"scorecard": scorecard()}
        for old, new in ((after, after), (before, before), (None, after), (before, None), (after, before)):
            self.assertEqual(release.record_rule_notes(old, new), [])


if __name__ == "__main__":
    unittest.main()
