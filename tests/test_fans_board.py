"""Fans is the one full board; Pick 'Em shows its first five (Build 1229M)."""
import json
import pathlib
import re
import shutil
import subprocess
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
PROFILE = (ROOT / "app-profile.js").read_text(encoding="utf-8")
VIEWS = (ROOT / "app-2-views.js").read_text(encoding="utf-8")
SERVER = (ROOT / "api" / "leaderboard.js").read_text(encoding="utf-8")

CHECK = r"""
const assert=require('assert');
let VIEW='players',LEADERBOARD_URL='x',PLAYERS_FAILED=false,PLAYERS_QUERY='',PLAYERS_SORT='season',PLAYERS=[];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),homeShort=x=>x;
const profileRecord=x=>`${x.hits}–${x.graded-x.hits}`,profilePct=(h,g)=>Math.round(h/g*100)+'%';
const profileRoleTag=()=>'',profileAvatarHTML=()=>'<i></i>',profileLevelBadge=n=>`<b>${n}</b>`,myProfileId=()=>'me',myHandle=()=>'Me #1';
const boxes={fansBoard:{},playersCount:{}},document={getElementById:id=>boxes[id]};
const loadPlayers=()=>{},setView=()=>{};
%s
const fan=(pid,graded,hits,o={})=>({pid,name:'Fan '+pid,team:null,graded,hits,picks:graded,level:1,form:[true],bestRun:2,memberSince:1,bySport:{ncaaf:{graded,hits},ncaam:{graded:0,hits:0}},...o});
const row=(p,need)=>({pid:p.pid,handle:'H',name:p.name,graded:p.graded,hits:p.hits,rated:p.rated??p.graded,rating:p.rating??50.4,qualified:(p.rated??p.graded)>=need});
const html=()=>{renderPlayersList();return boxes.fansBoard.innerHTML};
const count=(s,x)=>s.split(x).length-1;

// Waiting on the server, then a failure that can be retried.
assert.match(html(),/Loading/);
FAN_BOARDS.all={rows:null,failed:true};assert.match(html(),/fansRetry/);

// Three fans, one short of ten rated picks, the next place open.
const a=fan('a',15,13,{rating:52.6}),b=fan('me',77,47,{level:5,rating:49}),c=fan('c',1,1,{level:0});
PLAYERS=[b,a,c];FAN_BOARDS.all={rows:[a,b,c].map(p=>row(p,10))};
let h=html();
assert.equal(count(h,'class="playerCard'),3);assert.equal(count(h,'fanTable'),0);
assert.ok(h.indexOf('Fan a')<h.indexOf('Fan me')&&h.indexOf('Fan me')<h.indexOf('Fan c'),'server order');
assert.match(h,/9 more rated picks for a place/);assert.match(h,/class="win">53<\/b><i>Pick rating/);assert.match(h,/<b>–<\/b><i>Pick rating/);
// Graded picks without a model chance do not count toward a place.
FAN_BOARDS.all={rows:[row(b,10),row({...a,rated:6},10)]};assert.match(html(),/4 more rated picks for a place/);FAN_BOARDS.all={rows:[a,b,c].map(p=>row(p,10))};assert.match(h,/3rd place is open/);assert.equal(boxes.playersCount.textContent,'3 fans');
// Sorting by level keeps each fan's real place, and no open place shows.
PLAYERS_SORT='level';h=html();
assert.ok(h.indexOf('Fan me')<h.indexOf('Fan a'));assert.match(h,/Place 2/);assert.doesNotMatch(h,/is open/);

// A week: its own record, three picks to rank, everyone still listed.
PLAYERS_SORT='week';FAN_BOARDS.week={rows:[{...row(b,3),graded:24,hits:17}]};h=html();
assert.equal(count(h,'class="playerCard'),3);assert.match(h,/17–7/);assert.match(h,/47–30/);
assert.equal(count(h,'3 more rated picks for a place'),2);assert.match(h,/2nd place is open/);

// Busy: three cards, the rest rows with their own places; search keeps them.
PLAYERS_SORT='season';PLAYERS=Array.from({length:30},(_,i)=>fan('p'+i,20,19-(i%%19),{name:'<b>'+i+'</b>'}));
FAN_BOARDS.all={rows:PLAYERS.map(p=>row(p,10))};h=html();
assert.equal(count(h,'class="playerCard'),3);assert.equal(count(h,'<button type="button" class="fanRow'),27);
assert.doesNotMatch(h,/is open/);assert.doesNotMatch(h,/<b>7<\/b><\/b>/);
PLAYERS_QUERY='<b>29<';h=html();assert.match(h,/Place 30/);assert.equal(boxes.playersCount.textContent,'1 fan');PLAYERS_QUERY='';

// Pick 'Em: five, plus your own place when it is further down.
const five=topFansHTML(PLAYERS.slice(0,8).map(p=>row(p,10)).concat(row(b,10)),'all');
assert.equal(count(five,'<li>'),6);assert.match(five,/topFan me"[^>]*><span class="fanNo">9</);
const short=topFansHTML([row(a,10),row(c,10)],'all');assert.match(short,/9 to go/);assert.match(short,/53 rating/);assert.match(short,/<span class="fanNo">–/);
assert.equal(count(topFansHTML([{handle:'Old #2',graded:12,hits:6}],'all'),' disabled'),1);
"""


class FansBoardTests(unittest.TestCase):
    @unittest.skipUnless(shutil.which("node"), "node is not installed")
    def test_board_and_top_five(self):
        fans = PROFILE[PROFILE.index("let FAN_BOARDS={};"):PROFILE.index("function renderPlayers(fromFetch){")]
        top = VIEWS[VIEWS.index("function topFansHTML("):VIEWS.index("function renderCommunity(")]
        done = subprocess.run(["node", "-e", CHECK.replace("%%", "%").replace("%s", fans + top, 1)],
                              capture_output=True, text=True, encoding="utf-8", timeout=30)
        self.assertEqual(done.returncode, 0, done.stderr)

    def test_places_come_from_the_server_only(self):
        # Two copies of the ranking rule could disagree between the pages.
        self.assertNotIn("graded>=10", PROFILE[PROFILE.index("let FAN_BOARDS={};"):] + VIEWS)
        self.assertIn("await fetchLeaderboard(period)", PROFILE)

    @unittest.skipUnless(shutil.which("node"), "node is not installed")
    def test_pick_rating_rewards_hard_picks_and_long_records(self):
        rule = SERVER[SERVER.index("const PICK_PRIOR"):SERVER.index("async function leaderboard(")].replace("export ", "")
        code = rule + "const r=(n,h,p)=>pickRating(h,n*p,n*p*(1-p));console.log(JSON.stringify([r(15,14,.95),r(15,9,.45),r(40,28,.8),r(40,28,.6),r(1,1,.3),r(50,25,.5)]))"
        done = subprocess.run(["node", "-e", code], capture_output=True, text=True, timeout=30, check=True)
        self.assertEqual(json.loads(done.stdout), [49.5, 53.8, 44.3, 54.8, 51.5, 50])

    def test_a_private_profile_is_on_neither_board(self):
        board = SERVER[SERVER.index("async function leaderboard("):SERVER.index("async function consensus(")]
        self.assertIn("AND NOT COALESCE(p.is_private, FALSE)", board)
        self.assertIn("pp.status = 'approved'", board)

    def test_pick_em_links_to_the_full_board(self):
        self.assertIn("openFansBoard('${period}')", VIEWS)
        self.assertTrue(re.search(r"function openFansBoard\(period\)\{.*setView\('players'\)", PROFILE))


if __name__ == "__main__":
    unittest.main()
