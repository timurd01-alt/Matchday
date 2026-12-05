"""Team page Program history (Builds 1204L and 1204P).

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
        lowell = teams.get("UMass Lowell River Hawks", {})
        self.assertNotIn("tourney", lowell)
        self.assertNotIn("final4_years", lowell)

    def test_title_games_sit_inside_final_fours(self):
        # A finalist reached the Final Four that year; the list once gave
        # Butler "2009, 2010" for its 2010 and 2011 runs.
        for name, team in load("ncaam")["teams"].items():
            finals = set(team.get("title_years", [])) | set(team.get("runner_up_years", []))
            self.assertLessEqual(finals, set(team.get("final4_years", [])), name)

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

    def test_every_rated_team_has_a_story(self):
        snap = (ROOT / "matchday-cfb-snapshot.js").read_text(encoding="utf-8")
        for sport, var in (("ncaam", "MATCHDAY_NCAAM_RANKINGS"), ("ncaaf", "MATCHDAY_CFB_RANKINGS")):
            i = snap.index(var + "=") + len(var) + 1
            names = {r["name"] for r in json.JSONDecoder().raw_decode(snap[i:])[0]["rankings"]}
            teams = load(sport)["teams"]
            missing = sorted(n for n in names if not (teams.get(n) or {}).get("story"))
            self.assertEqual(missing, [], sport)

    def test_stories_are_short_and_keyed_to_the_table(self):
        for sport in ("ncaam", "ncaaf"):
            stories = json.loads((ROOT / f"team_stories_{sport}.json").read_text(encoding="utf-8"))
            teams = load(sport)["teams"]
            for name, text in stories.items():
                if name.startswith("_"):
                    continue
                self.assertIn(name, teams, f"{sport}: story for an unknown team")
                self.assertEqual(teams[name]["story"], text.strip(), name)
                # A paragraph or two, never a wall of text or a bare line.
                self.assertTrue(15 <= len(text.split()) <= 130, f"{name}: {len(text.split())} words")
                self.assertNotIn("<", text, name)

    def test_vacated_and_missed_rows_stay_correct(self):
        teams = load("ncaam")["teams"]
        # Rows the matcher once missed: "Southern", "Cal Baptist", "IU Indy".
        self.assertEqual(teams["Southern Jaguars"]["tourney"]["bids"], 9)
        self.assertEqual(teams["California Baptist Lancers"]["tourney"]["first_bid"], 2026)
        self.assertEqual(teams["IU Indianapolis Jaguars"]["tourney"]["first_bid"], 2003)
        self.assertNotIn("tourney", teams.get("Southern Indiana Screaming Eagles", {}))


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
        self.assertIn("written history above the numbers is Matchday's own", explain[:explain.index("<details")])

    def test_story_renders_as_escaped_paragraphs(self):
        body = self.src[self.src.index("function teamProgramHistoryHTML("):]
        body = body[:body.index("\n}\n")]
        self.assertIn("tpStory", body)
        # One full-width paragraph: the owner does not want the story in columns.
        self.assertIn("<p>${esc(paras.join(' '))}</p>", body)
        self.assertNotIn("tpStoryCols", body)
        self.assertNotIn("tpStoryCols", (ROOT / "styles.css").read_text(encoding="utf-8"))

    def test_deploy_publishes_the_files(self):
        deploy = (ROOT / ".github/workflows/deploy.yml").read_text(encoding="utf-8")
        self.assertIn("cp team_history_ncaaf.json team_history_ncaam.json _site/", deploy)


if __name__ == "__main__":
    unittest.main()
