"""The fifty trophies (owner, 2026-12-26): artwork, names and rules.

The owner approved fifty Codex designs with a requirement each and asked that
they replace the badges before them. These tests hold the artwork to the bytes
supplied, the page and the server to one list, and every rule to both an earning
and a near miss. A game we lack a fact for must never earn anything.
"""
import hashlib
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


TROPHIES = (ROOT / "api" / "_trophies.js").read_text(encoding="utf-8")
ART = ROOT / "assets" / "trophies"
# Every file name and byte of the approved artwork. It is used as supplied.
ART_SHA256 = "6b5fa3649e957729a6c7ffb1fa895b9f3806c36fec6d0df942eb473e6dc88060"


def _server_ids():
    body = TROPHIES[TROPHIES.index("export const TROPHY_IDS = ["):]
    return re.findall(r'"([a-z-]+)"', body[:body.index("];")])


def _client_ids():
    body = CLIENT[CLIENT.index("const PROFILE_BADGES={"):]
    body = body[:body.index("\n};")]
    return re.findall(r"^\s*'([a-z-]+)':\{name:", body, re.M)


class CatalogueTests(unittest.TestCase):
    def test_page_server_and_rules_list_the_same_fifty(self):
        ids = _server_ids()
        self.assertEqual((len(ids), len(set(ids))), (50, 50))
        self.assertEqual(_client_ids(), ids)
        rules = TROPHIES[TROPHIES.index("const rules = {"):]
        self.assertEqual(re.findall(r'^    "?([a-z-]+)"?: ', rules[:rules.index("\n  };")], re.M), ids)
        self.assertLessEqual(max(map(len, ids)), 24)  # the stored column

    def test_names_and_requirements_are_each_their_own(self):
        body = CLIENT[CLIENT.index("const PROFILE_BADGES={"):]
        body = body[:body.index("\n};")]
        for field in ("name", "desc"):
            values = re.findall(field + r':"([^"]+)"', body)
            self.assertEqual((len(values), len(set(values))), (50, 50), field)

    def test_the_artwork_is_the_approved_files_unchanged_and_ships(self):
        files = sorted(ART.glob("*.svg"))
        self.assertEqual(sorted(f.stem for f in files), sorted(_server_ids()))
        digest = hashlib.sha256()
        for file in files:
            digest.update(file.name.encode() + file.read_bytes())
        self.assertEqual(digest.hexdigest(), ART_SHA256)
        for workflow in ("deploy.yml", "publish-snapshot.yml"):
            text = (ROOT / ".github" / "workflows" / workflow).read_text(encoding="utf-8")
            self.assertIn("cp assets/trophies/*.svg _site/assets/trophies/", text, workflow)
            self.assertIn("python pipeline/trophy_facts.py _site", text, workflow)

    def test_an_earned_trophy_keeps_its_colors(self):
        for rule in re.findall(r"[^}]*trophyArt[^{]*\{[^}]*\}", CSS):
            self.assertNotIn("filter", rule)

    def test_five_is_the_most_shown_in_one_row(self):
        self.assertIn("export const BADGE_SHOW_MAX = 5;", PROFILES)
        self.assertIn("const PROFILE_BADGE_MAX=5;", CLIENT)
        self.assertIn(".fpTrophies{display:grid;grid-template-columns:repeat(var(--n,5),", CSS)
        # A longer choice saved before the limit dropped to five shows its first five.
        self.assertIn(".slice(0,PROFILE_BADGE_MAX)}", CLIENT)

    def test_the_window_lists_only_earned_trophies(self):
        case = CLIENT[CLIENT.index("function caseBadges("):CLIENT.index("// ---- Games ---")]
        self.assertIn("'Trophies earned',()=>profileTrophyList(Object.keys(PROFILE_BADGES).filter(id=>earned.has(id)),earned)", case)
        self.assertNotIn("!earned.has(id)", case)


class ChoiceTests(unittest.TestCase):
    def test_choices_are_saved_only_when_the_page_sends_them(self):
        self.assertIn("badge_pins=CASE WHEN $10::boolean THEN $11 ELSE badge_pins END", PROFILES)
        self.assertIn("badges_off=COALESCE($12::boolean, badges_off)", PROFILES)

    def test_visitors_see_only_held_badges(self):
        body = PROFILES[PROFILES.index("export function shownBadges"):]
        body = body[:body.index("\n}\n")]
        self.assertIn("pins.filter(id => earned.includes(id))", body)
        self.assertIn("if (profile?.badges_off) return [];", body)

    def test_a_profile_with_none_shown_has_no_badge_case(self):
        case = CLIENT[CLIENT.index("function caseBadges(p,st,mine){"):]
        case = case[:case.index("\n}\n")]
        self.assertIn("if(!shown.length&&(!mine||p.badgesOff||earned.size))return '';", case)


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

// ---- The rules ----
const {trophiesFor,joinGames,tournamentRound,readFacts,FLAGS:F}=await import(new URL('./api/_trophies.js', base).href);
const NOW=Date.parse('2027-06-01T12:00:00Z');
// g(comp, start, 'h'|'a' picked, home points, away points, {bits, conf, seed, home, away, unknown})
function run(list,opts={}){
  const finals={ncaaf:[],ncaam:[]},facts={ncaaf:{},ncaam:{}};
  const rows=list.map(([comp,iso,pick,hs,as,x={}],i)=>{
    finals[comp].push({id:`${comp}-${i+1}`,score:{home:hs,away:as}});
    if(!x.unknown)facts[comp][i+1]=[x.bits||0,...(x.conf||[0,0]),...(x.seed||[0,0])];
    return {comp,match_id:`x-${i+1}`,pick,result:hs>as?'h':'a',kickoff:Date.parse(iso),home:x.home||`H${i}`,away:x.away||`A${i}`};
  }).sort((a,b)=>a.kickoff-b.kickoff);
  const crowd=(opts.crowd||[]).map(([i,pickers,same])=>({...rows[i],pickers,same}));
  return new Set(trophiesFor(rows,{games:opts.nogames?null:joinGames(finals,facts),crowd,favoriteTeam:opts.team,now:opts.now||NOW}));
}
const SEEN=new Set();
const yes=(id,list,o)=>{SEEN.add(id);assert.ok(run(list,o).has(id),`${id} should be earned`)};
const no=(id,list,o)=>assert.ok(!run(list,o).has(id),`${id} should not be earned`);
const FB='ncaaf',BB='ncaam',SAT='2026-10-10T17:00:00Z',WED='2026-12-02T23:00:00Z',HSAT='2026-12-05T18:00:00Z';
const times=(n,f)=>Array.from({length:n},(_,i)=>f(i)),later=(iso,d)=>new Date(Date.parse(iso)+d*86400000).toISOString();
const fb=(p,h,a,x,t=SAT)=>[FB,t,p,h,a,x],bb=(p,h,a,x,t=WED)=>[BB,t,p,h,a,x];

yes('by-one',[fb('h',21,20)]);yes('by-one',[bb('a',70,71)]);no('by-one',[fb('a',21,20)]);no('by-one',[fb('h',22,20)]);
yes('at-the-horn',[bb('h',70,68,{bits:F.horn})]);no('at-the-horn',[bb('a',70,68,{bits:F.horn})]);
yes('regular',times(25,i=>bb('h',60,70,{},later(WED,i))));no('regular',times(26,i=>bb('h',70,60,{},later(WED,i%24))));
yes('fourth-and-short',[...times(4,i=>fb('h',30,20)),bb('h',60,70)]);no('fourth-and-short',[...times(3,()=>fb('h',30,20)),fb('h',1,2,{},later(SAT,1)),fb('h',30,20,{},later(SAT,2))]);
yes('heat-check',times(6,()=>bb('h',80,60)));no('heat-check',[...times(5,()=>bb('h',80,60)),fb('h',30,20)]);
yes('extra-session',[fb('h',30,20,{bits:F.overtime})]);no('extra-session',[fb('h',30,20)]);
yes('three-will-do',[fb('a',20,23)]);no('three-will-do',[bb('a',60,63)]);
yes('beyond-the-arc',[bb('a',60,63)]);no('beyond-the-arc',[fb('a',20,23)]);
yes('triple-splash',times(3,()=>bb('a',60,63)));no('triple-splash',times(2,()=>bb('a',60,63)));
yes('touchdown-margin',[fb('h',26,20)]);no('touchdown-margin',[fb('h',27,20)]);
yes('inside-the-pylon',[fb('h',28,20)]);no('inside-the-pylon',[bb('h',68,60)]);
yes('next-possession',times(5,i=>bb('h',70+i%2,69)));no('next-possession',times(4,()=>bb('h',70,69)));
yes('century-club',[bb('h',100,60)]);no('century-club',[bb('h',99,60)]);no('century-club',[bb('a',100,60)]);
yes('end-zone',[fb('h',49,0)]);no('end-zone',[fb('h',48,0)]);
yes('shutout',[fb('h',3,0)]);no('shutout',[fb('h',30,2)]);
yes('board-work',times(4,()=>bb('h',60,59)));no('board-work',times(4,()=>bb('h',61,59)));
yes('bring-the-chains',times(10,()=>fb('h',30,20)));no('bring-the-chains',times(12,i=>fb('h',30,20,{home:'T'+i%9})));
no('bring-the-chains',times(10,i=>fb('h',30,20,{},i<5?SAT:'2027-09-11T17:00:00Z'))); // two seasons
yes('fifty-yard-line',times(50,()=>fb('h',30,20)));no('fifty-yard-line',[...times(49,()=>fb('h',30,20)),fb('h',30,20,{},'2026-12-19T17:00:00Z')]);
// Days, floors and the clock (Eastern).
yes('maple-palace',times(5,()=>bb('h',80,60,{},HSAT)));no('maple-palace',times(5,()=>bb('h',80,60)));no('maple-palace',times(5,i=>bb('h',80,60,i?{}:{bits:F.neutral},HSAT)));
yes('throwback-saturday',times(5,()=>fb('h',30,20)));no('throwback-saturday',times(5,()=>fb('h',30,20,{},later(SAT,-1))));no('throwback-saturday',times(5,()=>fb('h',30,20,{unknown:true})));
yes('home-stand',[...times(4,()=>fb('h',30,20,{},HSAT)),bb('h',80,60,{},HSAT)]);no('home-stand',times(5,()=>bb('h',80,60,{},HSAT)));
yes('all-access',[fb('h',30,20,{},HSAT),bb('a',60,80,{},HSAT)]);no('all-access',[fb('h',30,20,{},later(HSAT,1)),bb('a',60,80,{},later(HSAT,1))]);
yes('two-for-two',[fb('h',30,20,{},WED),bb('a',60,80)]);no('two-for-two',[fb('h',30,20,{},WED),bb('a',60,80),bb('h',80,60)]);no('two-for-two',[fb('h',30,20,{},WED),bb('a',60,80)],{now:Date.parse('2026-12-03T02:00:00Z')});
yes('clean-sweep',times(6,()=>bb('h',80,60)));no('clean-sweep',[...times(6,()=>bb('h',80,60)),bb('a',80,60)]);no('clean-sweep',times(6,()=>bb('h',80,60)),{now:Date.parse('2026-12-03T03:00:00Z')});
yes('night-kick',times(3,()=>fb('h',30,20,{},'2026-10-11T00:00:00Z')));no('night-kick',times(3,()=>fb('h',30,20,{},'2026-10-10T23:30:00Z')));
yes('road-kicks',times(3,()=>bb('a',60,80)));no('road-kicks',times(3,()=>bb('a',60,80,{away:'Same'})));no('road-kicks',times(3,()=>bb('a',60,80,{bits:F.neutral})));
yes('letter-club',[...times(10,()=>fb('h',30,20)),...times(10,()=>bb('h',80,60))]);no('letter-club',[...times(11,()=>fb('h',30,20)),...times(9,()=>bb('h',80,60))]);
// Conferences.
yes('league-sweep',[...times(5,()=>bb('h',80,60,{bits:F.conference})),bb('a',80,60)]);no('league-sweep',[...times(5,()=>bb('h',80,60,{bits:F.conference})),bb('a',80,60,{bits:F.conference})]);
yes('timeout',[1,2,3].map(c=>bb('h',80,60,{conf:[c,9]},'2026-12-03T00:00:00Z')));no('timeout',[1,2,2].map(c=>bb('h',80,60,{conf:[c,9]},'2026-12-03T00:00:00Z')));no('timeout',[1,2,3].map(c=>bb('h',80,60,{conf:[c,9]},'2026-12-02T18:00:00Z')));
yes('drawn-up',times(3,()=>bb('h',80,60,{conf:[4,9]})));no('drawn-up',times(3,i=>bb('h',80,60,{conf:[4+i,9]})));no('drawn-up',times(3,()=>bb('h',80,60)));
// Football's calendar.
yes('season-opener',[fb('h',30,20,{bits:F.opening})]);no('season-opener',[fb('a',30,20,{bits:F.opening})]);
yes('pigskin-classic',[fb('a',30,20,{bits:F.opening})]);no('pigskin-classic',[fb('h',30,20)]);
const BOWL={bits:F.bowl|F.neutral};
yes('bowl-bound',times(3,()=>fb('h',30,20,BOWL,'2026-12-28T17:00:00Z')));no('bowl-bound',times(2,()=>fb('h',30,20,BOWL,'2026-12-28T17:00:00Z')));
yes('postseason-citrus',[fb('h',30,20,BOWL,'2027-01-02T01:00:00Z')]);no('postseason-citrus',[fb('h',30,20,BOWL,'2027-01-02T18:00:00Z')]);
yes('ring-season',[fb('h',30,20,{bits:F.title})]);no('ring-season',[fb('a',30,20,{bits:F.title})]);
yes('toppled',[bb('a',60,80,{bits:F.toppled})]);no('toppled',[bb('h',60,80,{bits:F.toppled})]);
yes('keeper-of-the-jug',[fb('h',27,20,{home:'Texas'})],{team:'Texas Longhorns'});no('keeper-of-the-jug',[fb('h',28,20,{home:'Texas'})],{team:'Texas Longhorns'});no('keeper-of-the-jug',[fb('h',27,20,{home:'Texas State'})],{team:'Texas Longhorns'});
// The crowd.
yes('road-dog',[fb('a',20,30)],{crowd:[[0,9,2]]});no('road-dog',[fb('a',20,30)],{crowd:[[0,8,2]]});no('road-dog',[fb('a',20,30,{bits:F.neutral})],{crowd:[[0,9,2]]});no('road-dog',[fb('h',30,20)],{crowd:[[0,9,2]]});
yes('front-page-upset',[fb('h',30,20)],{crowd:[[0,50,4]]});no('front-page-upset',[fb('h',30,20)],{crowd:[[0,50,5]]});no('front-page-upset',[fb('h',30,20)],{crowd:[[0,49,1]]});
yes('coachs-call',times(5,()=>fb('h',30,20)),{crowd:times(5,i=>[i,20,9])});no('coachs-call',times(5,()=>fb('h',30,20)),{crowd:times(5,i=>[i,20,i?9:10])});
// March: the first round starts on the third Thursday.
for(const [day,round] of [['2027-03-16',0],['2027-03-18',1],['2027-03-19',1],['2027-03-20',2],['2027-03-25',3],['2027-03-28',4],['2027-04-03',5],['2027-04-05',6],['2026-03-19',1],['2025-03-20',1],['2024-03-21',1],['2024-04-08',6],['2023-03-16',1],['2027-03-23',null]])
  assert.equal(tournamentRound(p.easternDay(Date.parse(day+'T20:00:00Z'))),round,day);
const m=(day,pick,seed,x={},h=pick==='h'?80:60)=>bb(pick,h,140-h,{bits:F.tournament|F.neutral,seed,...x},day+'T23:00:00Z');
yes('sixth-seed',[m('2027-03-18','h',[6,11])]);no('sixth-seed',[m('2027-03-18','h',[7,10])]);
yes('sweet-sixteen',[m('2027-03-25','h',[1,4])]);no('sweet-sixteen',[m('2027-03-21','h',[1,4])]);
yes('bracket-buster',[m('2027-03-18','a',[7,10])]);no('bracket-buster',[m('2027-03-20','a',[2,10])]);no('bracket-buster',[m('2027-03-16','a',[11,11])]);
yes('twelve-over-five',[m('2027-03-19','a',[5,12])]);no('twelve-over-five',[m('2027-03-19','h',[5,12])]);no('twelve-over-five',[m('2027-03-21','a',[4,12])]);
yes('glass-slipper',[m('2027-03-18','a',[6,11],{away:'Cin'}),m('2027-03-20','a',[3,11],{away:'Cin'})]);no('glass-slipper',[m('2027-03-18','a',[6,11],{away:'Cin'}),m('2027-03-20','a',[3,11],{away:'Ella'})]);
yes('elite-eight',times(4,i=>m(i<2?'2027-03-27':'2027-03-28','h',[1,2])));no('elite-eight',times(3,()=>m('2027-03-27','h',[1,2])));
yes('snip-the-net',[m('2027-04-05','h',[1,2])]);no('snip-the-net',[m('2027-04-05','h',[1,2],{},60)]);
yes('raise-the-banner',[m('2027-04-03','h',[1,2]),m('2027-04-03','h',[1,3]),m('2027-04-05','h',[1,1])]);no('raise-the-banner',[m('2027-04-03','h',[1,2]),m('2027-04-05','h',[1,1])]);
const run4=who=>['2027-03-25','2027-03-27','2027-04-03','2027-04-05'].map((d,i)=>m(d,'h',[1,2],{home:who(i)}));
yes('crown-jewel',run4(()=>'Champ'));no('crown-jewel',run4(i=>i?'Champ':'Other'));
yes('march-glory',times(20,()=>m('2027-03-20','h',[1,8])));no('march-glory',[...times(19,()=>m('2027-03-20','h',[1,8])),m('2027-04-05','h',[1,1])]);
// Every one of the fifty has been earned above.
assert.deepEqual(p.BADGE_IDS.filter(id=>!SEEN.has(id)),[]);
// No game on file: only what the pick rows say. Nothing at all for no picks.
assert.deepEqual([...run(times(6,()=>bb('h',101,98)),{nogames:true})],['clean-sweep','heat-check']);
assert.equal(run([]).size,0);
// A final that disagrees with the graded result says nothing.
assert.deepEqual(trophiesFor([{comp:BB,match_id:'x-1',pick:'h',result:'h',kickoff:1,home:'A',away:'B'}],{games:joinGames({ncaam:[{id:'ncaam-1',score:{home:60,away:61}}]},{})}),[]);
assert.deepEqual(readFacts('/* x */\nwindow.MATCHDAY_TROPHY_FACTS={"ncaaf":{"1":[3]}};\n'),{ncaaf:{1:[3]}});assert.equal(readFacts('nope'),null);

// What visitors see.
const earned=['by-one','shutout','heat-check'];
assert.deepEqual(p.shownBadges({badge_pins:null},earned),['heat-check','shutout','by-one']);
assert.deepEqual(p.shownBadges({badge_pins:'heat-check,toppled,by-one'},earned),['heat-check','by-one']);
assert.deepEqual(p.shownBadges({badge_pins:''},earned),[]);
// Choices made of badges that are gone: the latest show.
assert.deepEqual(p.shownBadges({badge_pins:'pick-six,welcome'},earned),['heat-check','shutout','by-one']);
assert.deepEqual(p.shownBadges({badge_pins:null,badges_off:true},earned),[]);
assert.equal(p.shownBadges({badge_pins:null},p.BADGE_IDS).length,5);
assert.deepEqual(p.parseBadgePins(['toppled','toppled','nope',...p.BADGE_IDS]).length,5);
assert.deepEqual(p.parseBadgePins(['nope']),[]);
assert.equal(p.parseBadgePins(null),null);
// Saving: choices pass through validated; an older page leaves them alone.
let e=p.parseProfileEdit({badges:['heat-check','<b>'],badgesOff:false});
assert.equal(e.fields.badge_pins,'heat-check');assert.equal(e.fields.badges_off,false);
e=p.parseProfileEdit({});
assert.equal(e.fields.badge_pins,undefined);assert.equal(e.fields.badges_off,undefined);
assert.equal(p.parseProfileEdit({badges:[]}).fields.badge_pins,'');
assert.equal(p.parseProfileEdit({badges:['pick-six']}).fields.badge_pins,undefined); // a page from before the fifty
// The public profile carries the shown list and never the owner.
const pub=p.publicProfile({owner_id:'mdx-secret123456',public_id:'AbCdEfGhIj',badge_pins:'heat-check',badges_off:false,showcases:'badges',created_at:1,last_seen_at:2},'Bo #3',{badges:earned});
assert.deepEqual(pub.stats.badgesShown,['heat-check']);assert.equal(pub.badgesChosen,true);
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
