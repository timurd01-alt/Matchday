"""Team page Program history (Build 1204L).

team_history_<sport>.json is built from public-record lists by
build_team_history.py. These tests pin a few facts that never change, the
shape the page reads, and the owner's rule that the block carries no visible
explanatory note.
"""
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def load(sport):
    return json.loads((ROOT / f"team_history_{sport}.json").read_text(encoding="utf-8"))


class TeamHistoryDataTests(unittest.TestCase):
    def test_basketball_known_facts(self):
        teams = load("ncaam")["teams"]
        self.assertEqual(teams["UCLA Bruins"]["title_years"][:7], [1964, 1965, 1967, 1968, 1969, 1970, 1971])
        self.assertIn(1966, teams["UTEP Miners"]["title_years"])
        self.assertEqual(teams["Kentucky Wildcats"]["tourney"]["first_bid"], 1942)
        # UMass is Massachusetts, never UMass Lowell.
        self.assertIn(1996, teams["Massachusetts Minutemen"]["final4_years"])
        self.assertNotIn("UMass Lowell River Hawks", teams)

    def test_football_known_facts(self):
        teams = load("ncaaf")["teams"]
        heis = {(h["year"], h["name"]) for h in teams["Georgia Bulldogs"]["heisman"]}
        self.assertIn((1982, "Herschel Walker"), heis)
        self.assertIn(1980, [t["year"] for t in teams["Georgia Bulldogs"]["poll_titles"]])
        # Footnote marks are stripped from names and game titles.
        for team in teams.values():
            for h in team.get("heisman", []):
                self.assertRegex(h["name"], r"^[\w .'\-]+$")
            game = (team.get("bowls") or {}).get("last_game") or ""
            self.assertNotRegex(game, r"[*\u2020\u2021(]")

    def test_keys_are_ratings_table_names(self):
        snap = (ROOT / "matchday-cfb-snapshot.js").read_text(encoding="utf-8")
        for sport, var in (("ncaam", "MATCHDAY_NCAAM_RANKINGS"), ("ncaaf", "MATCHDAY_CFB_RANKINGS")):
            i = snap.index(var + "=") + len(var) + 1
            names = {r["name"] for r in json.JSONDecoder().raw_decode(snap[i:])[0]["rankings"]}
            keys = set(load(sport)["teams"])
            # A team can drop out of a weekly table; a wholesale miss means the
            # file was keyed by another name list (the profiles' App State vs
            # the table's App State Mountaineers spelling, for one).
            self.assertGreaterEqual(len(keys & names) / len(keys), 0.97, f"{sport}: {sorted(keys - names)[:5]}")

    def test_source_is_attributed(self):
        for sport in ("ncaam", "ncaaf"):
            self.assertIn("CC BY-SA", load(sport)["source"])


class TeamHistoryPageTests(unittest.TestCase):
    def setUp(self):
        self.src = (ROOT / "app-teams.js").read_bytes().decode("utf-8")

    def test_page_loads_and_shows_the_block(self):
        self.assertIn("fetch(`team_history_${key}.json`", self.src)
        self.assertIn("['Program history',teamProgramHistoryHTML(name)]", self.src)

    def test_block_has_no_visible_note(self):
        body = self.src[self.src.index("function teamProgramHistoryHTML("):]
        body = body[:body.index("\n}\n")]
        self.assertNotIn("tpWhyNote", body)

    def test_attribution_sits_in_the_collapsed_explanation(self):
        explain = self.src[self.src.index("function teamExplainHTML("):]
        self.assertIn("Wikipedia's list pages (CC BY-SA)", explain[:explain.index("<details")])

    def test_deploy_publishes_the_files(self):
        deploy = (ROOT / ".github/workflows/deploy.yml").read_text(encoding="utf-8")
        self.assertIn("cp team_history_ncaaf.json team_history_ncaam.json _site/", deploy)


if __name__ == "__main__":
    unittest.main()
