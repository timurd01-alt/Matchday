"""The Learn board: every step has words and a drawing, and old links still land."""
import pathlib
import re
import sys
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "pipeline"))
import build_static_pages as bsp  # noqa: E402


def _entries(body):
    """Count the top-level items of a JavaScript array body, minding strings and brackets."""
    depth, items, quote, seen, i = 0, 0, "", False, 0
    while i < len(body):
        ch = body[i]
        if quote:
            if ch == "\\":
                i += 1
            elif ch == quote:
                quote = ""
        elif ch in "'`\"":
            quote, seen = ch, True
        elif ch in "([{":
            depth, seen = depth + 1, True
        elif ch in ")]}":
            if depth == 0:
                return items + seen
            depth -= 1
        elif ch == "," and depth == 0:
            items, seen = items + 1, False
        elif not ch.isspace():
            seen = True
        i += 1
    return items + seen


class LearnBoard(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.js = (ROOT / "app-learn.js").read_text(encoding="utf-8")
        cls.css = (ROOT / "styles.css").read_text(encoding="utf-8")
        cls.lessons, cls.glossary = bsp.load_learn(ROOT / "app-learn.js")
        cls.ids = [l["id"] for l in cls.lessons]

    def test_every_step_has_one_drawing(self):
        draw = self.js[self.js.index("const DRAW={"):self.js.index("const GROUPS=")]
        for lesson in self.lessons:
            at = re.search(r"\n    " + lesson["id"] + r":\[", draw)
            self.assertIsNotNone(at, lesson["id"])
            self.assertEqual(_entries(draw[at.end():]), len(lesson["sections"]), lesson["id"])

    def test_every_lesson_is_listed_once_and_leads_somewhere(self):
        groups = re.search(r"const GROUPS=(.*?);\n", self.js).group(1)
        listed = [x for ids in re.findall(r"',\[([^\]]*)\]\]", groups) for x in re.findall(r"'(\w+)'", ids)]
        self.assertEqual(sorted(listed), sorted(self.ids))
        leads = self.js[self.js.index("const LEADS_TO={"):self.js.index("const HOOPS=")]
        for i in self.ids:
            self.assertRegex(leads, r"\b" + i + r":\[")

    def test_a_step_is_short_enough_to_read_beside_its_drawing(self):
        for lesson in self.lessons:
            for title, text in lesson["sections"]:
                self.assertLessEqual(len(text), 270, f"{lesson['id']}: {title}")

    def test_links_into_learn_name_real_lessons(self):
        for path in ROOT.glob("app-*.js"):
            for i in re.findall(r"openLesson\('(\w+)'\)", path.read_text(encoding="utf-8", errors="replace")):
                self.assertIn(i, self.ids, path.name)
        self.assertIn("get('finding')", self.js)

    def test_home_field_matches_the_model(self):
        self.assertNotIn("three and a half", self.js)
        self.assertIn("about three points in football", self.js)

    def test_every_finding_has_a_drawing_the_board_can_make_and_its_basis(self):
        charts = self.js[self.js.index("const FIND_CHART={"):self.js.index("let FINDING=")]
        for f in bsp.load_findings(ROOT / "learn-findings.json"):
            board = f["board"]
            self.assertRegex(charts, r"\n    " + board["chart"]["kind"] + r":", f["id"])
            self.assertLessEqual(len(board["basis"]), 45, f["id"])
            self.assertLessEqual(len(f["hook"]), 100, f["id"])

    def test_the_drawings_say_what_they_show(self):
        self.assertIn('role="img" aria-label="${say}"', self.js)
        self.assertIn('aria-live="polite"', self.js)


if __name__ == "__main__":
    unittest.main()
