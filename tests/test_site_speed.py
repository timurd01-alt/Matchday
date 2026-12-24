"""Rules that keep the site from getting slow again. Each one is a lag the owner reported."""
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CSS = {p.name: re.sub(r"/\*.*?\*/", "", p.read_text(encoding="utf-8"), flags=re.S) for p in ROOT.glob("*.css")}
JS = {p.name: re.sub(r"^\s*//.*$", "", p.read_text(encoding="utf-8", errors="replace"), flags=re.M)
      for p in ROOT.glob("*.js") if p.name != "updates.js"}
# Endless animations that can never sit in a parked page.
NOT_IN_A_PAGE = re.compile(r"\.welcome")


def rules(css):
    for match in re.finditer(r"([^{}]+)\{([^{}]*)\}", css):
        yield match.group(1).strip(), match.group(2)


class SiteSpeedTests(unittest.TestCase):
    def test_every_endless_animation_stops_in_a_parked_page(self):
        paused = {part.strip().replace(".viewParked ", "", 1)
                  for css in CSS.values() for selector, body in rules(css)
                  if "animation-play-state:paused" in body
                  for part in selector.split(",") if part.strip().startswith(".viewParked ")}
        endless = {part.strip() for css in CSS.values() for selector, body in rules(css)
                   if re.search(r"animation[^;]*\binfinite\b", body)
                   for part in selector.split(",") if not NOT_IN_A_PAGE.search(part)}
        self.assertTrue(endless, "the scan found no endless animation, so it is not reading the CSS")
        self.assertEqual(endless - paused, set(),
                         "add these to the .viewParked pause rule in styles.css, or they slow every other tab")

    def test_parking_never_restyles_a_whole_page(self):
        for name, css in CSS.items():
            for selector, _ in rules(css):
                for part in selector.split(","):
                    if re.search(r"\.viewParked[\s>]", part):
                        # A last step without a class makes the browser check every such tag again.
                        self.assertRegex(re.split(r"[\s>]+", part.strip())[-1], r"^\.[\w-]", f"{name}: {part.strip()}")

    def test_building_a_team_page_never_measures_the_old_one(self):
        for name in ("clientWidth", "offsetWidth", "getBoundingClientRect"):
            code = JS["app-teams.js"].replace("return TEAM_ROOM||document.getElementById('view-teams')?.clientWidth||0", "")
            self.assertNotIn(name, code, "use teamRoom()")

    def test_windows_do_not_make_the_site_inert(self):
        for name, js in JS.items():
            self.assertNotIn(".showModal(", js, f"{name}: open a layer over the page instead (see resume() in app-bracketology.js)")

    def test_parked_pages_are_clipped_not_content_visibility(self):
        rule = next(body for selector, body in rules(CSS["styles.css"]) if selector.endswith(".view.viewParked"))
        self.assertIn("contain:strict", rule)
        self.assertNotIn("content-visibility", rule)

    def test_every_site_change_is_opened_in_a_browser_before_it_ships(self):
        # Every workflow that can publish the site, so a new one cannot skip the check.
        publishers = [p for p in (ROOT / ".github/workflows").glob("*.yml")
                      if "actions/upload-pages-artifact" in p.read_text(encoding="utf-8")]
        self.assertGreaterEqual(len(publishers), 2)
        for path in publishers:
            steps = path.read_text(encoding="utf-8")
            self.assertIn("python pipeline/speed_check.py _site", steps, path.name)
            self.assertLess(steps.index("python pipeline/speed_check.py _site"), steps.index("uses: actions/upload-pages-artifact"), path.name)


if __name__ == "__main__":
    unittest.main()
