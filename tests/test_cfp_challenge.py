"""CFP bracket challenge: one tree on both sides, a valid field, honest scoring."""
import json
import pathlib
import re
import shutil
import subprocess
import unittest
from datetime import datetime

ROOT = pathlib.Path(__file__).resolve().parent.parent
SERVER = (ROOT / "api" / "_cfp_bracket.js").read_text(encoding="utf-8")
CLIENT = (ROOT / "app-4-features.js").read_text(encoding="utf-8")
FIELD = json.loads((ROOT / "cfp_field_ncaaf.json").read_text(encoding="utf-8"))


def _js_value(source, name):
    match = re.search(name + r"\s*=\s*(\[[^;]*\]);", source)
    return json.loads(match.group(1)) if match else None


def _entrants(picks, slot, first, byes):
    if slot < 4:
        return first[slot]
    if slot < 8:
        return [byes[slot - 4], picks[slot - 4]]
    if slot < 10:
        return [picks[4 + (slot - 8) * 2], picks[5 + (slot - 8) * 2]]
    return [picks[8], picks[9]]


class TreeAgreementTests(unittest.TestCase):
    def test_client_and_server_share_the_tree_and_points(self):
        for server, client in (("CFP_FIRST_ROUND", "CFPX_FIRST_ROUND"), ("CFP_BYES", "CFPX_BYES"), ("CFP_POINTS", "CFPX_POINTS")):
            self.assertIsNotNone(_js_value(SERVER, server), server)
            self.assertEqual(_js_value(SERVER, server), _js_value(CLIENT, client), server)

    def test_points_reward_later_rounds(self):
        points = _js_value(SERVER, "CFP_POINTS")
        self.assertEqual(points, [1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 8])
        self.assertEqual(sum(points), 28)


class FieldFileTests(unittest.TestCase):
    def test_twelve_distinct_seeds_with_a_lock_time(self):
        seeds = FIELD["seeds"]
        self.assertEqual(sorted(int(k) for k in seeds), list(range(1, 13)))
        self.assertEqual(len(set(seeds.values())), 12)
        lock = datetime.fromisoformat(FIELD["lock_at"].replace("Z", "+00:00"))
        self.assertEqual(lock.year, FIELD["season"])

    def test_seed_names_are_rated_teams(self):
        snapshot = (ROOT / "matchday-cfb-snapshot.js").read_text(encoding="utf-8")
        for name in FIELD["seeds"].values():
            self.assertIn(f'"name": "{name}"', snapshot, name)

    def test_model_bracket_follows_the_tree(self):
        first, byes = _js_value(SERVER, "CFP_FIRST_ROUND"), _js_value(SERVER, "CFP_BYES")
        picks = FIELD["model_bracket"]["picks"]
        self.assertEqual(len(picks), 11)
        for slot, seed in enumerate(picks):
            self.assertIn(seed, _entrants(picks, slot, first, byes), slot)

    def test_deploy_publishes_the_field(self):
        deploy = (ROOT / ".github" / "workflows" / "deploy.yml").read_text(encoding="utf-8")
        self.assertIn("cp cfp_field_ncaaf.json _site/", deploy)


class ServerWiringTests(unittest.TestCase):
    board = (ROOT / "api" / "leaderboard.js").read_text(encoding="utf-8")
    accounts = (ROOT / "api" / "_accounts.js").read_text(encoding="utf-8")

    def test_brackets_lock_server_side(self):
        self.assertIn('if (now >= cfp.lockAt - 30000) return { status: 409', self.board)
        self.assertIn("WHERE $7 > EXCLUDED.updated_at + 30000", self.board)

    def test_brackets_are_hidden_until_the_lock(self):
        self.assertIn("picks: locked ? picks : null", self.board)

    def test_brackets_follow_the_account_lifecycle(self):
        self.assertIn("CREATE TABLE IF NOT EXISTS cfp_brackets", self.accounts)
        self.assertIn('DELETE FROM cfp_brackets WHERE device_id=$1", [ownerKey]', self.accounts)
        self.assertIn("UPDATE cfp_brackets b SET device_id=$1", self.accounts)
        self.assertIn("DELETE FROM cfp_brackets WHERE device_id LIKE 'mdx-%'", self.accounts)
        self.assertIn("UPDATE cfp_brackets SET handle=$1", self.board)


@unittest.skipUnless(shutil.which("node"), "Node.js is unavailable")
class ScoringTests(unittest.TestCase):
    def test_server_validates_places_and_scores(self):
        script = r"""
import assert from 'node:assert/strict';
const m=await import(new URL('./api/_cfp_bracket.js', 'file://'+process.cwd().replace(/\\/g,'/')+'/').href);
const model=[9,5,7,6,1,4,7,3,1,3,1];
assert.deepEqual(m.parseBracket(model),model);
assert.equal(m.parseBracket([9,5,7,6,8,4,7,3,1,3,1]),null);   // 8 lost its first-round pick
assert.equal(m.parseBracket(model.slice(0,10)),null);
assert.equal(m.parseBracket([9,5,7,6,1,4,7,3,1,3,13]),null);
assert.deepEqual([m.parseTiebreak('52'),m.parseTiebreak(-1),m.parseTiebreak(2.5),m.parseTiebreak(201)],[52,null,null,null]);
assert.deepEqual([m.meetingSlot(8,9),m.meetingSlot(1,9),m.meetingSlot(1,12),m.meetingSlot(2,3),m.meetingSlot(4,6)],[0,4,8,9,10]);
const seedOf=new Map([['BYU',8],['Indiana',9],['Texas',5],['Boise',12],['Georgia',1]]);
const games=[
  {home:'BYU',away:'Indiana',home_score:31,away_score:24,state:'final'},
  {home:'Texas',away:'Boise',home_score:7,away_score:7,state:'final'},       // a level score is a placeholder
  {home:'Georgia',away:'BYU',home_score:20,away_score:10,state:'live'},       // not final yet
];
const r=m.slotWinners(games,seedOf);
assert.deepEqual(r.winners,[8,0,0,0,0,0,0,0,0,0,0]);
assert.deepEqual(r.losers,[9]);
// The model had Indiana: the first-round point is gone and so is everything Indiana could earn.
assert.deepEqual(m.scoreBracket(model,r.winners,r.losers),{points:0,max:27,correct:0});
const alt=[8,5,7,6,8,4,7,3,8,3,8];
assert.deepEqual(m.scoreBracket(alt,r.winners,r.losers),{points:1,max:28,correct:1});
"""
        path = ROOT / "tests" / "_cfp_challenge_check.mjs"
        path.write_text(script, encoding="utf-8")
        try:
            result = subprocess.run(["node", str(path)], cwd=ROOT, capture_output=True, text=True, timeout=60)
        finally:
            path.unlink(missing_ok=True)
        self.assertEqual(result.returncode, 0, result.stderr or result.stdout)


if __name__ == "__main__":
    unittest.main()
