"""The alert bell: weekly alerts must reach a real page, and stop being news once played."""
import json
import pathlib
import re
import shutil
import subprocess
import tempfile
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
CORE = (ROOT / "app-1-core.js").read_text(encoding="utf-8", errors="replace")


class Policy(unittest.TestCase):
    def test_no_script_uses_what_the_page_policy_blocks(self):
        policy = re.search(r'Content-Security-Policy" content="([^"]+)', (ROOT / "index.html").read_text(encoding="utf-8")).group(1)
        self.assertNotIn("unsafe-eval", policy)
        for path in sorted(ROOT.glob("*.js")):
            code = re.sub(r"^[ \t]*//.*$", "", path.read_text(encoding="utf-8", errors="replace"), flags=re.M)
            with self.subTest(path.name):
                self.assertIsNone(re.search(r"(?<![\w.$])(?:eval|(?:new\s+)?Function)\s*\(", code))

    def test_a_live_final_reaches_the_bell(self):
        paint = CORE[CORE.index("function paintLiveScores"):]
        self.assertIn("renderAlerts()", paint[:paint.index("\n}\n")])


@unittest.skipUnless(shutil.which("node"), "requires Node")
class Behaviour(unittest.TestCase):
    def run_node(self, script):
        with tempfile.TemporaryDirectory() as folder:
            path = pathlib.Path(folder) / "check.mjs"
            path.write_text(script, encoding="utf-8")
            result = subprocess.run(["node", str(path)], cwd=ROOT, capture_output=True, text=True, encoding="utf-8", timeout=60)
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_the_three_groups(self):
        start = CORE.index("const ALERT_SWITCHES=")
        bell = CORE[start:CORE.index("function markAlertsRead(", start)]
        self.run_node("const bell=" + json.dumps(bell) + r""";
import assert from 'node:assert/strict'; import vm from 'node:vm';
const H=3600e3,now=Date.parse('2026-12-23T18:00:00Z');
class Clock extends Date{constructor(...a){a.length?super(...a):super(now)} static now(){return now}}
const iso=h=>new Date(now+h*H).toISOString();
const match=(id,h,a,kick,status='UPCOMING',score={},x={})=>({id,kickoff:iso(kick),status,score,home:{name:h},away:{name:a},...x});
const store={};
const box={Date:Clock,console,SETTINGS:{},LEADERBOARD_URL:'x',document:{visibilityState:'visible'},REVALIDATE:{},SPORT_DATA_CACHE:{},SPORT_PREFETCH:{},
  localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>store[k]=v},_alertReadJSON:(k,f)=>JSON.parse(store[k]||JSON.stringify(f)),
  favoriteTeams:()=>['Lobos U Lobos'],wlLoad:()=>[],homeSame:(a,b)=>a.startsWith(b)||b.startsWith(a),homeShort:n=>n,liveScore:m=>m.live||null,
  kickMs:m=>Date.parse(m.kickoff),uiLocale:()=>'en-US',currentSportKey:()=>'ncaaf',myProfileId:()=>'me',authToken:()=>'',btmLoad:()=>({}),
  bbLockedPickFor:m=>m.id==='cbbd-1'?{selection:'Lobos U'}:m.id==='cbbd-2'?{selection:'Rival'}:null,renderAlerts(){},deviceId:()=>'d',guestHandle:()=>'g',
  PROFILE_BADGES:{'pick-six':{name:'Pick Six'}},
  DATA:{matches:[match('cfbd-1','Lobos U','Flames',2),match('cfbd-2','Other','Nobody',2),match('cfbd-3','Lobos U','Late',60),match('cfbd-4','Lobos U','Began',-1),
    match('cfbd-5','Lobos U','Going',-1,'UPCOMING',{},{live:{home:7,away:3,final:false,label:'2nd'}})]}};
// Code generation off, as the page's policy has it.
const ctx=vm.createContext(box,{codeGeneration:{strings:false}});
vm.runInContext(`const MATCHDAY_CFB_RANKINGS={available:true,published_on:'2026-12-21',rankings:[{name:'X'}]};
  const MATCHDAY_CFB_AP_POLL={fetched_on:'2026-12-06',rankings:[{name:'Lobos U',rank:25,previous_rank:null},{name:'X',rank:1,previous_rank:1}]};
  const MATCHDAY_NCAAM_AP_POLL={published_on:'2026-12-21',rankings:[{name:'Lobos U',rank:4,previous_rank:7},{name:'X',rank:1,previous_rank:1}]};`,ctx);
vm.runInContext(bell,ctx);
// The other sport's board, kept for followed teams only.
let asked=0;box.fetch=async()=>{asked++;return {ok:true,json:async()=>({matches:[match('cbbd-1','Lobos U','B',-20,'FINISHED',{home:73,away:61}),match('cbbd-2','Lobos U','Rival',-30,'FINISHED',{home:80,away:70}),
  match('cbbd-3','Lobos U','C',-40,'FINISHED',{home:1,away:2}),match('cbbd-4','Lobos U','Old',-90,'FINISHED',{home:1,away:2}),match('cbbd-9','Not','Mine',-3,'FINISHED',{home:1,away:2})]})}};
await vm.runInContext('alertBoardLoad()',ctx);await vm.runInContext('alertBoardLoad()',ctx);assert.equal(asked,1);
// The fan's own group: asked once, and kept.
let posts=0;box.lbPost=async a=>{posts++;assert.equal(a,'alerts-mine');return {ok:true,picks:{week:'2026-12-14',graded:10,hits:7,at:now-H},replies:[{topicId:'t',takeId:'k',n:2,at:now-2*H,text:'Best defense'}],badges:[{id:'pick-six',at:now-3*H},{id:'gone',at:now}],ideas:[{id:'i',title:'A page for every rivalry',what:'up',at:now-4*H}]}};
await vm.runInContext('alertMineLoad()',ctx);await vm.runInContext('alertMineLoad()',ctx);assert.equal(posts,1);
const all=()=>[...vm.runInContext('computeSignalAlerts()',ctx)],keys=g=>all().filter(a=>a.g===g).map(a=>a.key);
assert.deepEqual(keys('teams'),['today:cfbd-5','today:cfbd-1','final:cbbd-1','final:cbbd-2','final:cbbd-3','rank:ncaam:Lobos U:7:4']);
assert.deepEqual(all().filter(a=>a.t==='final').map(a=>a.hit),[true,false,null]);
assert.deepEqual(all().filter(a=>a.g==='you').map(a=>a.title),["You went 7 for 10 in Pick 'Em",'2 replies to your take','New badge: Pick Six','Your idea is up for votes']);
assert.equal(all().find(a=>a.t==='picks').sub,'Week of Dec 14–20');
assert.deepEqual(keys('week'),['week:ncaaf:2026-12-21']);
// Every switch turns off its own alert and nothing else.
const kinds={alertsToday:'today',alertsFinal:'final',alertsRank:'rank',alertsPicks:'picks',alertsReplies:'reply',alertsBadges:'badge',alertsIdeas:'idea',alertsWeek:'week'};
for(const [k,t] of Object.entries(kinds)){box.SETTINGS={[k]:false};const left=new Set(all().map(a=>a.t));assert.ok(!left.has(t),k);assert.equal(left.size,7,k)}
// Another person on this browser never sees the last one's alerts.
box.SETTINGS={};box.myProfileId=()=>'someone-else';assert.deepEqual(keys('you'),[]);
""")

    def test_the_server_side(self):
        self.run_node("""
import assert from 'node:assert/strict';
import { alertsFor, pickWeek, weekOf } from %s;
const now=Date.parse('2026-12-23T18:00:00Z'), at=s=>Date.parse(s);
assert.equal(weekOf(at('2026-12-21T05:30:00Z')),'2026-12-14'); // still Sunday night in Chicago
assert.equal(weekOf(at('2026-12-21T06:30:00Z')),'2026-12-21');
const row=(k,pick,result,g=5)=>({kickoff:String(at(k)),pick,result,graded_at:result?String(g):null});
const last=[row('2026-12-19T18:00:00Z','h','h',9),row('2026-12-20T18:00:00Z','h','a',4)];
assert.deepEqual(pickWeek([...last,row('2026-12-22T18:00:00Z','h','h')],now),{week:'2026-12-14',graded:2,hits:1,at:9});
const waiting=[...last,row('2026-12-20T20:00:00Z','a',null)];
assert.equal(pickWeek(waiting,at('2026-12-21T18:00:00Z')),null);
assert.equal(pickWeek(waiting,now).graded,2);
assert.equal(pickWeek([],now),null);
const db={query:async(sql,args)=>{assert.equal(args[0],'owner');
  if(sql.includes('FROM verified_picks'))return {rows:last};
  if(sql.includes('FROM debate_takes')){assert.ok(sql.includes('r.owner_id<>$1'));return {rows:[{take_id:'k',topic_id:'t',body:'x'.repeat(200),n:2,latest:'7'}]}}
  if(sql.includes('FROM profile_badges'))return {rows:[{badge:'welcome',earned_at:'8'},{badge:'heat-check',earned_at:'6'},{badge:'made-up',earned_at:'6'}]};
  if(sql.includes('FROM workshop_ideas'))return {rows:[{id:'i',title:'A page for every rivalry',status:'live',answer:'planned',answer_note:'After the season.',reviewed_at:'3',answered_at:'5',kept:null}]};
  throw new Error(sql)}};
const got=await alertsFor(db,'owner',now);
assert.deepEqual(got.badges,[{id:'heat-check',at:6}]);
assert.deepEqual(got.ideas,[{id:'i',title:'A page for every rivalry',kept:null,note:'After the season.',what:'planned',at:5}]);
assert.equal(got.replies[0].text.length,80);assert.equal(got.replies[0].at,7);
assert.ok(!JSON.stringify(got).includes('owner'));
""" % json.dumps((ROOT / "api" / "_alerts.js").as_uri()))


if __name__ == "__main__":
    unittest.main()
