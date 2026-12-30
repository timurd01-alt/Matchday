"""Football team pages: the Play style block and its scouting read.

The numbers come from the engine's own play-by-play (team_profiles.ncaaf
.teams[...].style in engine_picks.json). These checks pin what the page may
say: no explainer note under the block, method text only in the collapsed
panel, and every published team carries the full set of fields."""
import json
import pathlib
import unittest

import engine_handoff

ROOT = pathlib.Path(__file__).resolve().parent.parent
JS = (ROOT / "app-teams.js").read_text(encoding="utf-8")
KEYS = {"games", "early_down_pass_rate", "short_yardage_run_rate", "fourth_down_go_rate",
        "fourth_down_tries", "explosive_rate", "rush_epa_adj", "pass_epa_adj",
        "def_rush_epa_adj", "def_pass_epa_adj", "def_explosive_rate"}


class PlayStyleTests(unittest.TestCase):
    def block(self):
        start = JS.index("function teamPlayStyleHTML(name,prof){")
        return JS[start:JS.index("function teamStyleHTML(", start)]

    def test_football_efficiency_is_followed_by_play_style(self):
        self.assertIn("+teamPlayStyleHTML(name,prof);", JS)

    def test_no_note_under_the_block(self):
        self.assertNotIn("tpWhyNote", self.block())
        self.assertIn("Play style counts the model's own play-by-play", JS)

    def test_ranks_read_from_the_nearer_end(self):
        self.assertIn("f&&f.rank<r.rank?fewest(f):most(r)", self.block())

    def test_published_teams_carry_every_field(self):
        picks = json.loads(engine_handoff.current_path(ROOT / "engine_picks.json").read_text(encoding="utf-8"))
        teams = picks["team_profiles"]["ncaaf"]["teams"]
        styled = {n: t["style"] for n, t in teams.items() if "style" in t}
        if not styled:
            self.skipTest("no style block in this handoff")
        self.assertGreaterEqual(len(styled), 100)
        for name, style in styled.items():
            self.assertTrue(KEYS <= set(style), name)
            for key in ("early_down_pass_rate", "short_yardage_run_rate", "fourth_down_go_rate",
                        "explosive_rate", "def_explosive_rate"):
                self.assertTrue(0 <= style[key] <= 1, (name, key))


if __name__ == "__main__":
    unittest.main()
