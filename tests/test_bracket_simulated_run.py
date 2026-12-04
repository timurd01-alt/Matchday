"""The NCAAM full bracket plays one of the engine's sample tournaments through,
instead of putting the likeliest team in every slot (which always crowned the
top-rated team), and it uses the site's lime bracket palette, not gold."""
import pathlib
import re
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
JS = (ROOT / "app-bracketology.js").read_text(encoding="utf-8")
CSS = (ROOT / "bracketology.css").read_text(encoding="utf-8")


class SimulatedRunTests(unittest.TestCase):
    def full(self):
        start = JS.index("function fullBracket(d){")
        return JS[start:JS.index("function connectBracket", start)]

    def test_full_bracket_draws_a_sample_tournament(self):
        self.assertIn("d.sample_tournaments?.tournaments", JS)
        self.assertIn("const sim=simulatedRun(d);", self.full())
        self.assertIn("sim?simCard(g,d,sim", self.full())

    def test_draw_happens_once_per_build(self):
        body = JS[JS.index("function simulatedRun(d){"):JS.index("function simCard(")]
        self.assertEqual(body.count("Math.random()"), 1)
        self.assertIn("state.sim?.build!==d.build_id", body)

    def test_real_results_win_over_the_sample(self):
        body = JS[JS.index("function simulatedRun(d){"):JS.index("function simCard(")]
        self.assertLess(body.index("g.winner_key&&two.includes(g.winner_key)"), body.index("run[g.id]"))

    def test_simulated_winners_are_not_marked_as_real(self):
        self.assertNotIn("bkWinner", JS[JS.index("function simCard("):JS.index("function fullBracket(")])

    def test_bracket_lines_and_trophy_are_lime(self):
        rules = [r for r in re.findall(r"[^{}]+\{[^}]*\}", CSS)
                 if re.search(r"bkConnections path|bkTrophy|bkChampHead span|bkFullFinal", r)]
        self.assertTrue(rules)
        for rule in rules:
            self.assertNotRegex(rule, r"#d6bd80|#ad9563", rule)


if __name__ == "__main__":
    unittest.main()
