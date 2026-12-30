"""The Scorecard's weekly bars use the US game day and skip an unfinished week."""
import pathlib
import shutil
import subprocess
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent


def function(path, name):
    source = (ROOT / path).read_bytes().decode("utf-8")
    start = source.index(f"function {name}(")
    return source[start:source.index("\n}\n", start) + 2]


class ScoreWeeksTests(unittest.TestCase):
    @unittest.skipUnless(shutil.which("node"), "node not installed")
    def test_sunday_night_stays_in_its_week_and_open_week_waits(self):
        script = """
const assert=require('assert');
const esc=String,uiLocale=()=>'en-US',rsTop=(a,b,c)=>c;
const centralDayKey=ms=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(ms));
Date.now=()=>Date.parse('2026-12-22T18:00:00Z');
""" + function("app-3-panels.js", "_scWeeks") + """
const row=(at,result='win')=>({starts_at:at,result,probability_pct:70});
const three=at=>[row(at),row(at),row(at,'loss')];
const html=_scWeeks([...three('2026-12-09T23:00Z'),...three('2026-12-16T23:00Z'),...three('2026-12-21T03:00Z'),...three('2026-12-22T01:00Z')]);
assert.equal((html.match(/class="scWeek"/g)||[]).length,2);
assert.ok(html.includes('Week of Dec 14: 4'));
assert.ok(!html.includes('Dec 21'));
"""
        run = subprocess.run(["node", "-e", script], capture_output=True, text=True, encoding="utf-8")
        self.assertEqual(run.returncode, 0, run.stderr)


if __name__ == "__main__":
    unittest.main()
