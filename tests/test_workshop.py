"""The Workshop: its order, the ideas fans vote on (Build 1232H) and the theme preview."""
import pathlib
import re
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
JS = (ROOT / "app-workshop.js").read_text(encoding="utf-8")


class WorkshopPageTests(unittest.TestCase):
    def test_the_page_is_the_project_then_ideas_then_one_roadmap(self):
        page = JS[JS.index("window.renderWorkshop"):]
        marks = ['id="wvName"', "${formHTML()}", "${ideasHTML()}", 'id="wvRoad"']
        places = [page.index(mark) for mark in marks]
        self.assertEqual(places, sorted(places))
        self.assertEqual(page.count("<section"), 2)  # and the ideas, drawn by ideasHTML

    def test_no_page_promises_a_launcher_marketplace_or_fan_builds(self):
        """The owner dropped them on 2026-12-29: a hobby project, kept running."""
        for name in ("app-workshop.js", "index.html", "qa.html", "legal.html", "404.html", "manifest.json"):
            text = (ROOT / name).read_text(encoding="utf-8")
            self.assertNotRegex(text, r"(?i)launcher|marketplace|storefront|submit a build|fan-made"
                                      r"|something bigger|coming soon|fan community", name)


class WorkshopIdeasTests(unittest.TestCase):
    def test_each_idea_is_named_once_on_the_page(self):
        for idea in ("Fan Top 25", "Color themes"):
            self.assertEqual(JS.count(idea), 1, idea)

    def test_a_theme_is_only_a_preview(self):
        body = JS[JS.index("window.workshopTheme"):JS.index("function sampleTop")]
        self.assertNotRegex(body, r"localStorage|saveSettings|documentElement|--signal")
        self.assertIn("It's only a preview.", JS)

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


class VotingTests(unittest.TestCase):
    API = (ROOT / "api" / "_ideas.js").read_text(encoding="utf-8")
    BOARD = (ROOT / "api" / "leaderboard.js").read_text(encoding="utf-8")

    def test_the_cards_are_the_same_ideas_on_the_server(self):
        server = re.findall(r'^  \["([a-z0-9]{10})", "([^"]+)"', self.API, re.M)
        cards, retired = (re.findall(r"'([a-z0-9]{10})'", re.search(rf"{name}=\[([^\]]+)", JS).group(1))
                          for name in ("CARDS", "RETIRED"))
        self.assertEqual([i for i, _ in server], cards + retired)
        # Retired ideas keep their row and votes on the server; the page drops them.
        self.assertIn("filter(i=>!RETIRED.includes(i.id))", JS)
        for idea, title in server:
            if idea in retired:
                self.assertNotIn(title, JS)
                continue
            self.assertRegex(JS, rf"cardTag\('{idea}','\w+'\)\}}<h3>{re.escape(title)}</h3>")
            self.assertIn(f"cardVote('{idea}')", JS)

    def test_public_reads_never_say_who(self):
        shown = self.API[self.API.index("const shown"):self.API.index("export async function votesOf")]
        self.assertNotRegex(shown, r"owner|ip_key|fp_key|starter")

    def test_every_idea_waits_and_every_answer_has_a_reason(self):
        self.assertIn("VALUES($1,$2,$3,$4,'pending'", self.API)
        self.assertIn('if (answer !== "open" && !note)', self.API)
        moderate = self.BOARD[self.BOARD.index("async function moderateIdeas"):]
        self.assertLess(moderate.index("founderOwner"), moderate.index("judgeIdea"))

    def test_no_number_shows_before_the_first_vote(self):
        self.assertIn("count=n?`<b>", JS)

    def test_a_fans_words_are_escaped(self):
        for field in ("i.title", "i.why", "idea.note", "DRAFT.title", "DRAFT.why"):
            self.assertIn("${esc(" + field + ")}", JS)
        self.assertNotRegex(JS, r"\$\{(?:i|idea)\.(?:title|why|note)\}")


if __name__ == "__main__":
    unittest.main()
