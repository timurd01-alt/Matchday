"""Pick 'Em season board: picks must grade, and players under the minimum must show.

2026-11-15: a player with ten picks saw "No one has 10 graded picks yet". The
server graded a pick only against data_<comp>.json, which holds the current
slate alone, so a pick whose game rolled off it before its owner synced could
never be graded; guests synced only when their own browser graded something;
and the Season board dropped everyone under ten graded picks.
"""
import csv
import datetime as dt
import json
import pathlib
import re
import shutil
import subprocess
import tempfile
import unittest

import build_team_form

ROOT = pathlib.Path(__file__).resolve().parent.parent


class SeasonFinalsFeedTests(unittest.TestCase):
    def test_finals_are_published_as_json_for_the_grader(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = pathlib.Path(tmp)
            source = root / "archive/games/ncaaf/2026-27.csv"
            source.parent.mkdir(parents=True)
            fields = ["game_id", "comp", "season", "date_utc", "stage", "venue", "home_name", "home_code",
                      "away_name", "away_code", "home_score", "away_score", "status", "source", "first_seen"]
            with source.open("w", encoding="utf-8", newline="") as handle:
                writer = csv.DictWriter(handle, fieldnames=fields)
                writer.writeheader()
                writer.writerow(dict.fromkeys(fields, "") | {
                    "game_id": "ncaaf-401858521", "date_utc": "2026-11-14T22:30:00Z", "home_name": "Michigan State",
                    "away_name": "Washington", "home_score": "14", "away_score": "21", "status": "FINISHED"})
                writer.writerow(dict.fromkeys(fields, "") | {
                    "game_id": "ncaaf-401858529", "home_name": "Michigan State", "away_name": "Oregon",
                    "status": "UPCOMING"})
            out = root / "_site"
            build_team_form.build(out, root, today=dt.date(2026, 11, 15))
            script = (out / "team-form-history.js").read_text(encoding="utf-8")
            packed = json.loads(re.search(r"^window\.MATCHDAY_FINALS=(\{.*\});$", script, re.MULTILINE)[1])
            self.assertEqual(packed["ncaaf"], {"t": ["Michigan State", "Washington"],
                                               "g": [[401858521, 29911590, 0, 1, 14, 21]]})
            # Never a plain data file of every game: the providers' terms forbid it.
            self.assertEqual([p.name for p in out.iterdir()], ["team-form-history.js"])
            if shutil.which("node"):
                check = """
                import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm';
                import { readFinals } from %s;
                const script=fs.readFileSync(%s,'utf8'), page={}; page.window=page; vm.runInNewContext(script,page);
                const game={id:'ncaaf-401858521',status:'FINISHED',home:{name:'Michigan State'},away:{name:'Washington'},score:{home:14,away:21}};
                assert.deepEqual(JSON.parse(JSON.stringify(page.MATCHDAY_TEAM_FORM.ncaaf)),[{...game,kickoff:'2026-11-14T22:30:00Z'}]);
                assert.deepEqual(readFinals(script),{ncaaf:[game],ncaam:[]});
                assert.equal(readFinals('nothing'),null);
                """ % (json.dumps((ROOT / "api" / "_finals.js").as_uri()), json.dumps(str(out / "team-form-history.js")))
                subprocess.run(["node", "--input-type=module", "-e", check], check=True, timeout=20)


class ServerGradingTests(unittest.TestCase):
    def setUp(self):
        self.source = (ROOT / "api" / "leaderboard.js").read_text(encoding="utf-8")

    def test_pick_off_the_slate_grades_from_season_finals(self):
        # Shared by a player's own sync and the everyone sweep (2026-12-05).
        grade = self.source[self.source.index("async function gradeRows("):self.source.index("async function syncOwner(")]
        self.assertIn("if (!match) {", grade)
        self.assertIn("await loadSeasonFinals()", grade)
        self.assertIn("numericId(row.match_id)", grade)
        loader = self.source[self.source.index("async function loadSeasonFinals("):self.source.index("async function lockPick(")]
        self.assertIn("loadFinals(PUBLIC_DATA_ORIGIN)", loader)
        finals = (ROOT / "api" / "_finals.js").read_text(encoding="utf-8")
        self.assertIn('team-form-history.js`, { redirect: "error" }', finals)

    def test_a_tied_final_never_grades(self):
        winner = self.source[self.source.index("function finalWinner("):self.source.index("async function lockPick(")]
        self.assertIn("home === away) return \"\"", winner)

    def test_season_board_lists_players_under_the_minimum_unranked(self):
        board = self.source[self.source.index("async function leaderboard("):self.source.index("async function consensus(")]
        self.assertNotIn("HAVING", board)
        self.assertIn("ORDER BY (COUNT(*) >= $2) DESC", board)
        self.assertIn("qualified: row.graded >= minimum", board)


class ClientBoardTests(unittest.TestCase):
    def setUp(self):
        self.views = (ROOT / "app-2-views.js").read_text(encoding="utf-8")

    def test_opening_pick_em_syncs_before_reading_the_board(self):
        load = self.views[self.views.index("function commLoad("):self.views.index("let COMM_BOARD=null")]
        self.assertIn("pushScore()", load)
        self.assertLess(load.index("pushScore()"), load.index("fetchLeaderboard("))

    def test_unqualified_players_render_unranked_with_their_own_row_kept(self):
        render = self.views[self.views.index("function renderCommunity("):self.views.index("// Recent activity.")]
        self.assertNotIn("No one has 10 graded picks yet.", render)
        self.assertIn("r.qualified===false", render)
        # Matched by profile id, falling back to the handle on an older server.
        self.assertIn("waiting.find(isMe)", render)
        self.assertIn("myPid&&r.pid?r.pid===myPid:r.handle===me", render)
        self.assertIn("rank<0?'–':rank+1", render)

    def test_you_are_line_is_gone(self):
        # Owner, 2026-12-12: the "You are ... new name / choose your own" line
        # under the leaderboard was removed; names live on the profile.
        render = self.views[self.views.index("function renderCommunity("):self.views.index("// Recent activity.")]
        self.assertNotIn("commYou", render)
        self.assertNotIn("choose your own", render)
        self.assertNotIn("reshuffleHandle()", render)


if __name__ == "__main__":
    unittest.main()
