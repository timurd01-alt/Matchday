"""No team is shown with a 0% or 100% chance to win a game (Build 1229N)."""
import json
import pathlib
import re
import shutil
import subprocess
import unittest

import build_static_pages as bsp

ROOT = pathlib.Path(__file__).resolve().parent.parent
CORE = (ROOT / "app-1-core.js").read_text(encoding="utf-8")


class WinChanceLimitTests(unittest.TestCase):
    @unittest.skipUnless(shutil.which("node"), "node is not on PATH")
    def test_the_two_sides_always_add_up(self):
        src = "\n".join(re.search(rf"^function {name}\(.*$", CORE, re.M).group(0)
                        for name in ("chanceShown", "modelPctLabel", "chanceWhole"))
        out = subprocess.run(["node", "-e", src + """
          const o=[];for(const v of [100,99.97,99.6,99.4,88.8,50,0.4,0.02,0])o.push([modelPctLabel(v),modelPctLabel(100-v),chanceWhole(v),chanceWhole(100-v)]);
          console.log(JSON.stringify({o,none:modelPctLabel(null)}))"""], capture_output=True, text=True, check=True, encoding="utf-8")
        got = json.loads(out.stdout)
        self.assertEqual(got["o"][0], ["99.9%", "0.1%", 99.9, 0.1])
        self.assertEqual(got["o"][-1], ["0.1%", "99.9%", 0.1, 99.9])
        self.assertEqual(got["none"], "\u2014")
        for a, b, whole_a, whole_b in got["o"]:
            self.assertAlmostEqual(float(a[:-1]) + float(b[:-1]), 100, 5)
            self.assertAlmostEqual(whole_a + whole_b, 100, 5)
            self.assertTrue(0 < whole_a < 100)

    def test_the_plain_pages_follow_the_same_limits(self):
        self.assertEqual([bsp._win_pct(v) for v in (100, 0, 60.04, None)], ["99.9%", "0.1%", "60.0%", "\u2013"])

    def test_every_view_uses_the_shared_rule(self):
        for name in ("app-2-views.js", "app-3-panels.js", "app-teams.js", "app-watch.js", "app-lounge.js"):
            text = (ROOT / name).read_text(encoding="utf-8", errors="replace")
            self.assertRegex(text, "chanceShown|chanceWhole|modelPctLabel", name)


if __name__ == "__main__":
    unittest.main()
