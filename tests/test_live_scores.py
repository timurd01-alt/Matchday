"""Live scores: one shared, budgeted, minimal board per sport, never a feed."""
import json
import pathlib
import re
import shutil
import subprocess
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
LIVE = (ROOT / "api" / "live.js").read_text(encoding="utf-8")
RULES = (ROOT / "api" / "_live.js").read_text(encoding="utf-8")
CORE = (ROOT / "app-1-core.js").read_text(encoding="utf-8", errors="replace")


class Guards(unittest.TestCase):
    def test_only_the_sites_own_pages_are_answered(self):
        self.assertLess(LIVE.index("isTrustedOrigin(String(req.headers.origin"), LIVE.index("newClient()"))
        self.assertIn("status(403)", LIVE)

    def test_the_key_stays_on_the_server(self):
        self.assertIn("process.env.CFBD_API_KEY", LIVE)
        self.assertNotIn("CFBD_API_KEY", CORE)
        self.assertNotIn("res.status(200).json(await", LIVE)

    def test_a_full_month_fits_the_plan(self):
        caps = [int(n) for n in re.findall(r"dailyCalls: (\d+)", RULES)]
        reserve = int(re.search(r"LIVE_RESERVE = (\d+)", RULES).group(1))
        football, basketball = caps
        # Basketball every day, football on ten game days.
        self.assertLessEqual(basketball * 31 + football * 10, 30000 - reserve + 200)

    def test_only_a_game_in_play_is_ever_read_for_stats(self):
        self.assertLess(LIVE.index("?.s !== \"live\""), LIVE.index("fetch(statsUrl("))
        self.assertIn("mayReadStats(sport, pool?.remaining, spent, now)", LIVE)

    def test_an_old_score_is_not_shown_as_live(self):
        self.assertIn("x.s!=='final'&&!(Date.now()-x.at<LIVE_STALE_MS)", CORE)


@unittest.skipUnless(shutil.which("node"), "requires Node")
class Rules(unittest.TestCase):
    def test_board_and_budget(self):
        script = """
        import assert from 'node:assert/strict';
        import { shapeBoard, refreshAfter, mayCall, boardHolds, LIVE_SOURCES } from %s;
        const now=Date.parse('2026-12-22T03:00:00Z'), at=h=>new Date(now+h*3600e3).toISOString();
        const g=(id,status,start,h,a,period,clock)=>({id,status,startDate:at(start),period,clock,venue:'x',homeTeam:{points:h},awayTeam:{points:a}});
        const b=shapeBoard('ncaam',[g(1,'in_progress',-1,32,23,1,'0:00'),g(2,'in_progress',-1,67,46,2,'8:02'),g(3,'in_progress',-2,80,80,3,'4:59'),
          g(4,'final',-3,70,60),g(5,'final',-30,70,60),g(6,'scheduled',2),g(7,'in_progress',-1,null,3,1,'1:00'),g('x<','in_progress',-1,1,3,1,'1:00')],now);
        assert.deepEqual(b.games,{'cbbd-1':{s:'live',h:32,a:23,p:'HALF',c:'0:00'},'cbbd-2':{s:'live',h:67,a:46,p:'2nd',c:'8:02'},
          'cbbd-3':{s:'live',h:80,a:80,p:'OT',c:'4:59'},'cbbd-4':{s:'final',h:70,a:60}});
        assert.equal(b.playing,3);
        const f=shapeBoard('ncaaf',[g(1,'in_progress',-3,31,31,6,'0:00'),g(2,'completed',-4,3,0),g(3,'in_progress',-1,7,0,2,'0:00')],now).games;
        assert.deepEqual(f['cfbd-1'],{s:'live',h:31,a:31,p:'2OT',c:''});
        assert.equal(f['cfbd-2'].s,'final'); assert.equal(f['cfbd-3'].p,'HALF');
        assert.deepEqual(shapeBoard('ncaam',{error:1},now).games,{});
        const cap=LIVE_SOURCES.ncaam.dailyCalls, idle={playing:0,nextStart:now+5*3600e3};
        assert.equal(refreshAfter('ncaam',b,0,now),20000);
        assert.equal(refreshAfter('ncaam',b,cap*.7,now),60000);
        assert.equal(refreshAfter('ncaam',b,cap*.9,now),120000);
        assert.equal(refreshAfter('ncaam',b,cap,now),Infinity);
        assert.equal(refreshAfter('ncaam',idle,0,now),900000);
        assert.equal(refreshAfter('ncaam',{playing:0,nextStart:null},0,now),900000);
        assert.equal(refreshAfter('ncaam',null,0,now),20000);
        const M=60000, quiet=n=>({playing:0,nextStart:n});
        assert.equal(boardHolds(b,now,now),8000); assert.equal(boardHolds(null,0,now),8000);
        assert.equal(boardHolds(quiet(null),now,now),10*M); assert.equal(boardHolds(quiet(now+5*M),now,now),3*M);
        assert.equal(boardHolds(quiet(now+M),now,now),8000); assert.equal(boardHolds(quiet(null),now-12*M,now),3*M);
        assert.equal(boardHolds(quiet(null),now-16*M,now),8000);
        assert.equal(mayCall(null),true); assert.equal(mayCall(900),false); assert.equal(mayCall(29000),true);
        """ % json.dumps((ROOT / "api" / "_live.js").as_uri())
        subprocess.run(["node", "--input-type=module", "-e", script], check=True, timeout=20)

    def test_fresh_picks_are_checked_before_a_page_sees_them(self):
        script = """
        import assert from 'node:assert/strict';
        import { shapePicks } from %s;
        const ok={id:'0cff87',k:'2027-01-02T18:00:00Z',t:'2027-01-02T16:00:00+00:00',p:'h',m:61.2,s:[61.2,38.8]};
        assert.deepEqual(shapePicks({picks:[ok,{...ok,id:'<b>'},{...ok,m:100},{...ok,p:'x'},{...ok,s:[61.2]},{...ok,t:'soon'}]}),[ok]);
        assert.deepEqual(shapePicks(null),[]);
        """ % json.dumps((ROOT / "api" / "_live.js").as_uri())
        subprocess.run(["node", "--input-type=module", "-e", script], check=True, timeout=20)

    def test_the_database_sleeps_until_a_win_chance_can_change(self):
        script = """
        import assert from 'node:assert/strict';
        import { picksHold } from %s;
        const M=60000, now=Date.parse('2027-01-02T12:00:00Z');
        // `lock` and `sent` are minutes from now; a game starts an hour after its lock.
        const hold=(locks,sent)=>picksHold(locks.map(l=>({k:new Date(now+(l+60)*M).toISOString()})),now+sent*M,now)/M;
        assert.equal(hold([],-60),15);
        assert.equal(hold([300],-60),15);      // nothing soon
        assert.equal(hold([30],-60),9);        // wakes as the look comes due
        assert.equal(hold([15],-60),2);        // due and not in yet
        assert.equal(hold([1],-60),2);
        assert.equal(hold([15],-3),15);        // the look is in
        assert.equal(hold([-5],-60),15);       // locked: nothing more can change
        assert.equal(hold([15,26],-3),5);      // the next lock needs its own look
        """ % json.dumps((ROOT / "api" / "_live.js").as_uri())
        subprocess.run(["node", "--input-type=module", "-e", script], check=True, timeout=20)
        self.assertIn("picksHold(body.picks, body.at)", LIVE)

    def test_a_page_stops_asking_once_every_game_is_locked(self):
        code = CORE[CORE.index("let PICKS_ASKED="):CORE.index("async function pollFreshPicks")]
        script = """
        const assert=require('node:assert/strict');const PICK_LOCK_MS=3600e3;
        %s
        const at=s=>Date.parse('2027-01-02T'+s+':00Z'),games=[{kickoff:'2027-01-02T18:00:00Z'}];
        assert.equal(freshPicksDue(games,0,at('12:30')),false);          // over five hours away
        assert.equal(freshPicksDue(games,0,at('17:30')),true);           // opened after the lock: ask once
        assert.equal(freshPicksDue(games,at('17:30'),at('17:32')),false);
        assert.equal(freshPicksDue(games,at('16:50'),at('16:52')),true); // still open
        assert.equal(freshPicksDue(games,at('16:50'),at('17:40')),true); // asleep through the lock
        assert.equal(freshPicksDue(games,0,at('18:01')),false);
        """ % code
        subprocess.run(["node", "-e", script], check=True, timeout=20)

    def test_a_number_made_after_the_lock_never_replaces_the_locked_one(self):
        code = CORE[CORE.index("const PICK_POLL_MS="):CORE.index("let PICKS_UNSHOWN")]
        script = """
        const assert=require('node:assert/strict');
        const pick=(id)=>({event_id:id,kickoff:'2027-01-02T18:00:00Z',generated_at:'2026-12-30T00:00:00Z',pick:'h',pick_name:'A',model_pct:55,sides:[{selection:'A',is_home:true,model_pct:55},{selection:'B',is_home:false,model_pct:45}]});
        var MATCHDAY_ENGINE_PICKS=[pick('open'),pick('late')],DATA={matches:[]};
        %s
        const row=(id,t)=>({id,t,p:'a',m:52,s:[48,52],x:50,c:[70,71],l:[-1,141]});
        assert.equal(applyFreshPicks([row('open','2027-01-02T16:59:00Z'),row('late','2027-01-02T17:01:00Z'),row('gone','2027-01-02T16:00:00Z')]),1);
        const [a,b]=MATCHDAY_ENGINE_PICKS;
        assert.deepEqual([a.pick,a.pick_name,a.model_pct,a.edge_points,a.sides[0].model_pct],['a','B',52,2,48]);
        assert.deepEqual([b.pick,b.model_pct],['h',55]);
        assert.equal(applyFreshPicks([row('open','2027-01-02T16:59:00Z')]),0);
        """ % code
        subprocess.run(["node", "-e", script], check=True, timeout=20)

    def test_a_card_says_locked_from_exactly_an_hour_before_kickoff(self):
        code = CORE[CORE.index("const PICK_POLL_MS="):CORE.index("async function pollFreshPicks")]
        features = (ROOT / "app-4-features.js").read_text(encoding="utf-8")
        card = features[features.index("function matchdayLivePickHTML"):features.index("// Game cards give each name")]
        script = """
        const assert=require('node:assert/strict');
        const at=s=>Date.parse('2027-01-02T'+s+'Z');
        let clock=0;Date.now=()=>clock;
        const base={kickoff:'2027-01-02T18:00:00Z',generated_at:'2027-01-02T16:50:00Z',pick_name:'A',model_pct:55};
        let pick=base,tbd=false;
        const DATA={comp_key:'ncaam'},engineReadFor=()=>pick,kickoffTimeTbd=()=>tbd,kickMs=m=>Date.parse(m.kickoff);
        const powerName=x=>x,modelPctLabel=x=>x+'%%',pickMarginHTML=()=>'',esc=x=>x;
        %s
        %s
        const locked=(time,status='UPCOMING')=>{clock=at(time);return matchdayLivePickHTML({status,kickoff:base.kickoff}).includes('Model · Locked')};
        assert.equal(locked('16:59:59'),false);
        assert.equal(locked('17:00:00'),true);
        assert.equal(locked('18:30:00','LIVE'),true);
        assert.equal(locked('21:00:00','FINISHED'),false);
        pick={...base,generated_at:'2027-01-02T17:01:00Z'};assert.equal(locked('17:30:00'),false);
        pick={...base,graded:false};assert.equal(locked('17:30:00'),false);
        pick=null;assert.equal(locked('17:30:00'),false);
        pick=base;tbd=true;assert.equal(locked('17:30:00'),false);
        // An open page changes by itself, but not in the background or under an open window.
        let drawn=0,open=null;tbd=false;
        const document={visibilityState:'hidden',querySelector:()=>open,activeElement:null};
        const renderCurrent=()=>{drawn++;matchdayLivePickHTML({status:'UPCOMING',kickoff:base.kickoff})};
        const redraws=time=>{clock=at(time);const was=drawn;redrawPicks();return drawn-was};
        NEXT_LOCK=Infinity;assert.equal(locked('16:55:00'),false);
        assert.equal(redraws('17:00:05'),0);
        document.visibilityState='visible';
        assert.equal(redraws('16:59:55'),0);
        open={};assert.equal(redraws('17:00:05'),0);
        open=null;assert.equal(redraws('17:00:10'),1);
        assert.equal(redraws('17:00:15'),0);
        """ % (code, card)
        subprocess.run(["node", "-e", script], check=True, timeout=20, encoding="utf-8")

    def test_team_stats(self):
        script = """
        import assert from 'node:assert/strict';
        import { shapeStats, mayReadStats, statsUrl, STATS_DAILY } from %s;
        const f=(m,a)=>({made:m,attempted:a,pct:0}), box=(pts,fg,three,ft,orb,drb,to)=>({points:{total:pts},fieldGoals:f(...fg),
          threePointFieldGoals:f(...three),freeThrows:f(...ft),rebounds:{total:orb+drb,offensive:orb,defensive:drb},turnovers:{total:to}});
        const h=box(61,[23,48],[8,19],[7,10],8,19,11), a=box(49,[18,50],[5,18],[8,11],12,16,13);
        const want={ppp:[1.09,.88],efg:[56,41],tov:[20,23],orb:[33,39],fg:[[23,48],[18,50]],three:[[8,19],[5,18]],reb:[27,28],to:[11,13]};
        const rows=[{gameId:7,isHome:false,teamStats:a,opponentStats:h},{gameId:7,isHome:true,teamStats:h,opponentStats:a},
          {gameId:8,isHome:true,teamStats:{...h,turnovers:{total:null}},opponentStats:a},{gameId:9,isHome:true,teamStats:null,opponentStats:null}];
        assert.deepEqual(shapeStats('ncaam',rows),{'cbbd-7':want});
        assert.deepEqual(shapeStats('ncaam',{error:1}),{});
        const t=(homeAway,x)=>({homeAway,team:'x',deserveToWin:.9,plays:47,drives:8,epaPerPlay:.1371,successRate:.4894,pointsPerOpportunity:4.8,
          epaPerPass:.21,epaPerRush:null,scoringOpportunities:5,...x});
        const g=shapeStats('ncaaf',{id:5,teams:[t('away',{epaPerPlay:-.031}),t('home',{})]})['cfbd-5'];
        assert.deepEqual(g.epa,[.14,-.03]); assert.deepEqual(g.success,[49,49]); assert.deepEqual(g.rush,[null,null]);
        assert.ok(!JSON.stringify(g).includes('.9')&&Object.keys(g).length===8);
        assert.deepEqual(shapeStats('ncaaf',{id:5,teams:[t('home',{plays:0}),t('away',{plays:0})]}),{});
        assert.deepEqual(shapeStats('ncaaf',{id:5,teams:[t('home',{}),t('away',{plays:0})]}),{});
        // Scores keep their share of the month: stats stop first.
        const early=Date.parse('2027-01-01T01:00:00Z'), late=Date.parse('2026-12-24T01:00:00Z');
        assert.equal(mayReadStats('ncaam',30000,0,early),true); assert.equal(mayReadStats('ncaam',20000,0,early),false);
        assert.equal(mayReadStats('ncaam',9500,0,late),true); assert.equal(mayReadStats('ncaam',8900,0,late),false);
        assert.equal(mayReadStats('ncaaf',30000,STATS_DAILY.ncaaf,early),false); assert.equal(mayReadStats('ncaaf',null,0,early),false);
        assert.equal(statsUrl('ncaaf','cfbd-401',{}),'https://api.collegefootballdata.com/live/plays?gameId=401');
        assert.ok(statsUrl('ncaam','cbbd-7',{'cbbd-7':{t:late-3600e3}},late).endsWith('startDateRange=2026-12-23T23:50:00Z&endDateRange=2026-12-24T01:10:00Z'));
        """ % json.dumps((ROOT / "api" / "_stats.js").as_uri())
        subprocess.run(["node", "--input-type=module", "-e", script], check=True, timeout=20)

    def test_labels(self):
        line = next(l for l in CORE.splitlines() if l.startswith("function liveLabel"))
        script = line + """
        const t=(p,c,s)=>liveLabel({s:s||'live',p,c}); const assert=require('node:assert/strict');
        assert.deepEqual([t('HALF','0:00'),t('2nd','08:02'),t('2OT',''),t('2nd','0:00'),t('',''),t('2nd','1:00','final')],
          ['Halftime','2nd · 8:02','2OT','End 2nd','Live','Final']);
        """
        subprocess.run(["node", "-e", script], check=True, timeout=20)


class PublishCheckTests(unittest.TestCase):
    def test_publish_check_looks_for_text_the_pages_really_have(self):
        """A renamed tab must not make every publish look failed (1222D did)."""
        import re
        from pathlib import Path
        root = Path(__file__).resolve().parent.parent
        flow = (root / ".github/workflows/publish-snapshot.yml").read_text(encoding="utf-8")
        line = next(x for x in flow.splitlines() if "for path, needle in" in x)
        pairs = re.findall(r"\('([^']+)',\s*'([^']+)'\)", line)
        self.assertEqual(len(pairs), 2)
        for page, text in pairs:
            self.assertIn(text, (root / page).read_text(encoding="utf-8"), page)
