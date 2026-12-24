"""The alert bell: weekly alerts must reach a real page, and stop being news once played."""
import json
import pathlib
import re
import shutil
import subprocess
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
class Bell(unittest.TestCase):
    def test_weekly_alerts_and_results(self):
        bell = CORE[CORE.index("function _alertEnabled("):CORE.index("function openAlertMatch(")]
        script = """
        const assert=require('node:assert/strict'),vm=require('node:vm');
        const H=3600e3,now=Date.now(),iso=h=>new Date(now+h*H).toISOString();
        const pick=(slot,kick,x={})=>({slot,sport:'ncaaf',home:`H${slot}`,away:`A${slot}`,selection:`A${slot}`,kickoff:iso(kick),model_pct:40,market_pct:30,result:null,...x});
        const match=(n,status,score,kick=-4)=>({id:`m${n}`,status,kickoff:iso(kick),home:{name:`H${n}`},away:{name:`A${n}`},score});
        const box={SETTINGS:{},probabilityMovement:()=>null,wlLoad:()=>['H6'],isFavoriteMatch:()=>false,uiLocale:()=>'en-US',currentSportKey:()=>'ncaaf',
          _alertReadJSON:(k,f)=>f,liveScore:m=>m.live||null,
          homeSame:(a,b)=>a===b,homeFindMatch:p=>box.DATA.matches.find(m=>m.home.name===p.home&&m.away.name===p.away)||null,
          DATA:{updated:iso(0),matches:[match(1,'UPCOMING',{},5),match(2,'FINISHED',{home:20,away:27}),match(3,'UPCOMING',{},-1),
            match(5,'FINISHED',{home:9,away:3}),{...match(6,'UPCOMING',{}),live:{home:7,away:10,final:true}}]}};
        // Code generation off, as the page's policy has it.
        const ctx=vm.createContext(box,{codeGeneration:{strings:false}});
        vm.runInContext(`const MATCHDAY_TRDLAB_UPSET=${JSON.stringify({available:true,recorded:true,week:'W',picks:[pick(1,5),pick(2,-4,{home:'H2 St'}),pick(3,-1),pick(4,-9),
            pick(5,-4,{selection:'H5',result:'win',home_score:9,away_score:3})]})};
          const MATCHDAY_CFB_RANKINGS={available:true,published_on:'2026-12-21',rankings:[{name:'X'}]};
          const MATCHDAY_TRDLAB_GAME_OF_THE_WEEK={available:true,game:{event_id:'g',kickoff:'${iso(5)}',home:{team:'H1'},away:{team:'A1'}}};
          const MATCHDAY_CFB_AP_POLL={fetched_on:'2026-12-06',rankings:[{name:'X',rank:1}]};
          const MATCHDAY_TRDLAB_BALLOT={available:true,published_on:'2026-12-06'};`,ctx);
        vm.runInContext(BELL,ctx);
        const got=vm.runInContext('computeSignalAlerts()',ctx),of=t=>got.filter(a=>a.t===t);
        for(const t of ['ratings','poll','ballot','gotw'])assert.equal(of(t).length,1,t);
        assert.equal(of('gotw')[0].id,'m1');
        assert.deepEqual([...of('pick').map(a=>[a.key,a.id])].map(String),['pick:W:1,m1']);
        assert.deepEqual([...of('result').map(a=>a.txt.split('. ')[0])],['A2 beat H2 St, 27\\u201320','H5 beat A5, 9\\u20133']);
        assert.deepEqual([...of('final').map(a=>a.txt)],['A6 10, H6 7.']);
        """.replace("runInContext(BELL", "runInContext(" + json.dumps(bell))
        result = subprocess.run(["node", "-e", script], capture_output=True, text=True, encoding="utf-8", timeout=60)
        self.assertEqual(result.returncode, 0, result.stderr)


if __name__ == "__main__":
    unittest.main()
