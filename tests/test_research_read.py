"""Research's topic tabs as the owner approved them on 2026-12-23 (research-read.js)."""
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


class ResearchRead(unittest.TestCase):
    def setUp(self):
        self.src = read("research-read.js")

    def part(self, start, end="\n\n"):
        i = self.src.index(start)
        return self.src[i:self.src.index(end, i)]

    def test_loaded_and_published(self):
        self.assertIn("'research-graphics.js','research-read.js'", read("index.html"))
        for flow in ("deploy.yml", "publish-snapshot.yml"):
            self.assertIn("research-read.js", read(f".github/workflows/{flow}"))

    def test_every_panel_sits_in_its_topic(self):
        for topic, panels in {
            "const rrWeek=": ("rrFeatured", "rrDogs", "rrRecord", "rrMovers", "rrUpsets", "rrHeat"),
            "function rrStrengthLists": ("rrSchedules", "rrConferences", "rrBigWins", "rrVoters", "rrStrengthChart", "rrZone"),
            "const rrStyle=": ("rrStyleFootball", "rrStyleHoops", "rsGraphics('twins'"),
            "const rrLuck=": ("rrLuckChart", "rrLucky", "rrClose", "rrSteady"),
        }.items():
            body = self.src[self.src.index(topic):][:900]
            for panel in panels:
                self.assertIn(panel + ("(" if "(" not in panel else ""), body, topic)

    def test_a_chance_never_reads_100(self):
        self.assertIn("Math.min(99.9,v).toFixed(1)", self.src)
        self.assertIn("Math.min(99.4,Number(p.model_pct))", self.src)

    def test_independents_are_not_a_conference(self):
        views = read("app-2-views.js")
        body = views[views.index("function rsConferencesData("):views.index("function rsSchedulesData(")]
        self.assertIn("!/independent/i.test(name)", body)

    def test_compare_has_one_methodology(self):
        self.assertNotIn("matchupMethod", read("app-4-features.js"))

    def test_the_menu_leaves_room_for_the_keyboard_outline(self):
        # The menu hides what sticks out of it: without this room the outline on
        # HOME was cut to a single green line beside it.
        self.assertTrue(re.search(r"\.sidebar\{[^}]*margin-left:calc\(var\(--topPad\) - 6px\)[^}]*padding:6px", read("styles.css")))


if __name__ == "__main__":
    unittest.main()
