"""The 1215F badge set: rules, artwork and the badges a player chooses to show.

The owner picked the Codex badge catalogue (2026-12-15) and asked that players
choose which badges their profile shows, at most twelve, or show none. These
tests hold the rules for the eighteen badges the server's own rows can award,
the old-id mapping (nobody loses a badge), the choice limits, and that every
badge has artwork that the publish step actually ships.
"""
import pathlib
import re
import shutil
import subprocess
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
PROFILES = (ROOT / "api" / "_profiles.js").read_text(encoding="utf-8")
BOARD = (ROOT / "api" / "leaderboard.js").read_text(encoding="utf-8")
ACCOUNTS = (ROOT / "api" / "_accounts.js").read_text(encoding="utf-8")
CLIENT = (ROOT / "app-profile.js").read_text(encoding="utf-8")
CSS = (ROOT / "profile.css").read_text(encoding="utf-8")


def _server_ids():
    body = PROFILES[PROFILES.index("export const BADGE_IDS = ["):]
    return re.findall(r'"([a-z-]+)"', body[:body.index("];")])


def _client_ids():
    body = CLIENT[CLIENT.index("const PROFILE_BADGES={"):]
    body = body[:body.index("\n};")]
    return re.findall(r"^\s*'([a-z-]+)':\{name:", body, re.M)


class CatalogueTests(unittest.TestCase):
    def test_page_and_server_list_the_same_badges_in_order(self):
        self.assertEqual(len(_server_ids()), 23)
        self.assertEqual(_client_ids(), _server_ids())
        awarded = re.findall(r'\["([a-z-]+)", ', PROFILES[PROFILES.index("export function badgesFor"):])
        # The Lounge's two are stored when they happen, not worked out later.
        lounge = re.findall(r'award\(db, "([a-z-]+)"', (ROOT / "api" / "_lounge_play.js").read_text(encoding="utf-8"))
        self.assertEqual(awarded + lounge, _server_ids())

    def test_every_badge_has_artwork_and_the_publish_ships_it(self):
        for badge in _server_ids():
            art = ROOT / "assets" / "badges" / f"{badge}.webp"
            self.assertTrue(art.is_file(), badge)
            self.assertLess(art.stat().st_size, 20000, badge)
        for workflow in ("deploy.yml", "publish-snapshot.yml"):
            text = (ROOT / ".github" / "workflows" / workflow).read_text(encoding="utf-8")
            self.assertIn("cp assets/badges/*.webp _site/assets/badges/", text, workflow)
            self.assertIn("_site/assets/badges", text[:text.index("cp assets/badges/*.webp")], workflow)

    def test_art_is_fitted_not_cropped(self):
        self.assertIn("object-fit:contain", CSS[CSS.index(".pg .profTrophy img{"):][:200])
        self.assertIn('width="128" height="128"', CLIENT)

    def test_twelve_is_the_most_shown_and_rows_divide_twelve(self):
        self.assertIn("export const BADGE_SHOW_MAX = 12;", PROFILES)
        self.assertIn("const PROFILE_BADGE_MAX=12;", CLIENT)
        # Beside the big spot three to a row, on their own six: both divide twelve.
        self.assertIn("cols=beside?(n<3?n:n<5?2:3):Math.min(n,6)", CLIENT)


class ChoiceTests(unittest.TestCase):
    def test_choices_are_saved_only_when_the_page_sends_them(self):
        self.assertIn("badge_pins=CASE WHEN $11::boolean THEN $12 ELSE badge_pins END", PROFILES)
        self.assertIn("badges_off=COALESCE($13::boolean, badges_off)", PROFILES)

    def test_visitors_see_only_held_badges(self):
        body = PROFILES[PROFILES.index("export function shownBadges"):]
        body = body[:body.index("\n}\n")]
        self.assertIn("pins.filter(id => earned.includes(id))", body)
        self.assertIn("if (profile?.badges_off) return [];", body)

    def test_a_profile_with_none_shown_has_no_badge_case(self):
        case = CLIENT[CLIENT.index("function caseBadges(st,beside=false,inSpot=''){"):]
        case = case[:case.index("\n}\n")]
        self.assertIn("if(!shown.length)return '';", case)


class TeamNameTests(unittest.TestCase):
    def test_picks_save_both_teams_when_they_lock(self):
        self.assertIn("ADD COLUMN IF NOT EXISTS home VARCHAR(80)", ACCOUNTS)
        self.assertIn("teamName(match.home), teamName(match.away)", BOARD)

    def test_older_picks_are_filled_without_overwriting(self):
        body = BOARD[BOARD.index("async function fillPickTeams"):]
        body = body[:body.index("\n}\n")]
        self.assertIn("AND home IS NULL", body)
        self.assertNotIn("result=", body)


@unittest.skipUnless(shutil.which("node"), "Node.js is unavailable")
class RuleTests(unittest.TestCase):
    def test_rules(self):
        script = r"""
import assert from 'node:assert/strict';
const base='file://'+process.cwd().replace(/\\/g,'/')+'/';
const p=await import(new URL('./api/_profiles.js', base).href);
// Eastern time: 7:30 p.m. ET on Saturday 2026-11-28 is 00:30 UTC the next day.
const et=p.easternDay(Date.parse('2026-11-29T00:30:00Z'));
assert.deepEqual([et.year,et.month,et.day,et.hour,et.season],[2026,11,28,19,2026]);
assert.equal(p.easternDay(Date.parse('2027-03-20T18:00:00Z')).season,2026);
// Monday to Sunday: Sat Nov 28 and Mon Nov 30 are different weeks.
assert.notEqual(et.week,p.easternDay(Date.parse('2026-11-30T17:00:00Z')).week);
assert.equal(et.week,p.easternDay(Date.parse('2026-11-23T17:00:00Z')).week);

const row=(comp,iso,pick,result,home='A',away='B')=>({comp,kickoff:Date.parse(iso),pick,result,home,away});
// Six football weeks; five night wins; a perfect four-game basketball day.
const rows=[];
for(let w=0;w<6;w++) rows.push(row('ncaaf',new Date(Date.parse('2026-09-06T00:00:00Z')+w*7*86400000).toISOString(),'h','h'));
const hoops=['2026-12-05T17:00:00Z','2026-12-05T19:00:00Z','2026-12-05T21:00:00Z','2026-12-05T23:00:00Z'].map(t=>row('ncaam',t,'a','a'));
let f=p.pickFacts([...rows,...hoops],null);
assert.equal(f.footballWeeks,6);assert.equal(f.hoopsWeeks,1);
assert.equal(f.nightHits,6);        // 8 p.m. ET football starts all count
assert.equal(f.perfectHoopsDay,true);
assert.equal(f.postseason,false);
// One miss spoils the day; ungraded picks never count.
f=p.pickFacts([...hoops.slice(0,3),row('ncaam','2026-12-05T23:00:00Z','a','h'),row('ncaam','2026-12-06T23:00:00Z','h',null)],null);
assert.equal(f.perfectHoopsDay,false);assert.equal(f.hoopsWeeks,1);
// Postseason: bowls from Dec 14, March's tournament from Mar 15; not the
// conference title games or early March.
assert.equal(p.pickFacts([row('ncaaf','2026-12-19T17:00:00Z','h','a')],null).postseason,true);
assert.equal(p.pickFacts([row('ncaaf','2026-12-05T17:00:00Z','h','a')],null).postseason,false);
assert.equal(p.pickFacts([row('ncaam','2027-03-20T17:00:00Z','h','h')],null).postseason,true);
assert.equal(p.pickFacts([row('ncaam','2027-03-07T17:00:00Z','h','h')],null).postseason,false);
// Favourite team: games counted case-blind; a right pick against them is a flag.
const team=[row('ncaaf','2026-09-06T17:00:00Z','h','h','Texas','Rice'),row('ncaaf','2026-09-13T17:00:00Z','h','h','Ohio State','texas'),
  row('ncaaf','2026-09-20T17:00:00Z','a','h','Texas','UTSA')];
f=p.pickFacts(team,'Texas');
assert.equal(f.teamGraded,3);assert.equal(f.teamSeasonMost,3);assert.equal(f.againstTeamHit,true);
assert.equal(p.pickFacts(team,null).teamGraded,0);
assert.equal(p.pickFacts([team[2]],'Texas').againstTeamHit,false); // wrong pick against them is not a flag

const st={picks:120,graded:110,hits:70,bestRun:6,bracket:{},createdAt:Date.parse('2027-02-01'),calledChampion:true,
  bySport:{ncaaf:{graded:60,hits:40},ncaam:{graded:50,hits:20}},
  facts:{footballWeeks:6,hoopsWeeks:5,postseason:true,nightHits:5,perfectHoopsDay:true,teamGraded:5,teamSeasonMost:10,againstTeamHit:true}};
assert.deepEqual(p.badgesFor(st),['welcome','under-center','move-the-chains','pick-six','full-court','split-the-posts','ground-game','final-whistle',
  'under-the-lights','nothing-but-net','school-pride','home-turf','flag-on-the-play','play-caller','championship','move-the-chains:2','move-the-chains:3']);
assert.deepEqual(p.badgesFor({picks:0,graded:0,hits:0,bestRun:5,bySport:{},createdAt:0}),[]);

assert.deepEqual(p.badgesFor({createdAt:Date.parse('2027-02-01')}),['welcome']);
assert.deepEqual(p.orderBadges([{badge:'welcome',earned_at:20},{badge:'pick-six',earned_at:10}]).badges,['welcome','pick-six']);
// What visitors see.
const earned=['under-center','number-one','pick-six'];
assert.deepEqual(p.shownBadges({badge_pins:null},earned),['pick-six','number-one','under-center']);
assert.deepEqual(p.shownBadges({badge_pins:'pick-six,championship,under-center'},earned),['pick-six','under-center']);
assert.deepEqual(p.shownBadges({badge_pins:''},earned),[]);
assert.deepEqual(p.shownBadges({badge_pins:null,badges_off:true},earned),[]);
assert.equal(p.shownBadges({badge_pins:null},p.BADGE_IDS).length,12);
assert.deepEqual(p.parseBadgePins(['pick-six','pick-six','nope',...p.BADGE_IDS]).length,12);
assert.deepEqual(p.parseBadgePins(['nope']),[]);
assert.equal(p.parseBadgePins(null),null);
// Saving: choices pass through validated; an older page leaves them alone.
let e=p.parseProfileEdit({badges:['pick-six','<b>'],badgesOff:false});
assert.equal(e.fields.badge_pins,'pick-six');assert.equal(e.fields.badges_off,false);
e=p.parseProfileEdit({});
assert.equal(e.fields.badge_pins,undefined);assert.equal(e.fields.badges_off,undefined);
assert.equal(p.parseProfileEdit({badges:[]}).fields.badge_pins,'');
// The public profile carries the shown list and never the owner.
const pub=p.publicProfile({owner_id:'mdx-secret123456',public_id:'AbCdEfGhIj',badge_pins:'pick-six',badges_off:false,showcases:'badges',created_at:1,last_seen_at:2},'Bo #3',{badges:earned});
assert.deepEqual(pub.stats.badgesShown,['pick-six']);assert.equal(pub.badgesChosen,true);
assert.ok(!JSON.stringify(pub).includes('mdx-secret'));
"""
        path = ROOT / "tests" / "_badge_rules_check.mjs"
        path.write_text(script, encoding="utf-8")
        try:
            result = subprocess.run(["node", str(path)], cwd=ROOT, capture_output=True, text=True, timeout=60)
        finally:
            path.unlink(missing_ok=True)
        self.assertEqual(result.returncode, 0, result.stderr or result.stdout)


if __name__ == "__main__":
    unittest.main()
