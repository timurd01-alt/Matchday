"""The Workshop's Ideas in development section (Build 1229L)."""
import pathlib
import re
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
JS = (ROOT / "app-workshop.js").read_text(encoding="utf-8")


class WorkshopIdeasTests(unittest.TestCase):
    def test_each_idea_is_named_once_on_the_page(self):
        for idea in ("Fan Top 25", "Fan-made rooms", "Fan-made tools", "Color themes"):
            self.assertEqual(JS.count(idea), 1, idea)

    def test_a_theme_is_only_a_preview(self):
        body = JS[JS.index("window.workshopTheme"):JS.index("function sampleTop")]
        self.assertNotRegex(body, r"localStorage|saveSettings|documentElement|--signal")
        self.assertIn("Only a preview for now.", JS)

    def test_every_color_has_a_name_and_readable_button_text(self):
        def light(h):
            v = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
            v = [c / 12.92 if c <= .03928 else ((c + .055) / 1.055) ** 2.4 for c in v]
            return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]
        rows = re.findall(r"\['(\w+)','(#\w{6})','(#\w{6})','(#\w{6})'\]", JS)
        self.assertEqual(len(rows), 6)
        for name, color, text, dark in rows:
            self.assertGreater((light(color) + .05) / (light(text) + .05), 4.5, name)
            self.assertGreater((light(color) + .05) / (light(dark) + .05), 3, name)


if __name__ == "__main__":
    unittest.main()
