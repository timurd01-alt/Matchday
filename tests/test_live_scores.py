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
        assert.equal(refreshAfter('ncaam',b,0,now),60000);
        assert.equal(refreshAfter('ncaam',b,cap*.7,now),120000);
        assert.equal(refreshAfter('ncaam',b,cap,now),Infinity);
        assert.equal(refreshAfter('ncaam',idle,0,now),900000);
        assert.equal(refreshAfter('ncaam',{playing:0,nextStart:null},0,now),900000);
        assert.equal(refreshAfter('ncaam',null,0,now),60000);
        const M=60000, quiet=n=>({playing:0,nextStart:n});
        assert.equal(boardHolds(b,now,now),20000); assert.equal(boardHolds(null,0,now),20000);
        assert.equal(boardHolds(quiet(null),now,now),10*M); assert.equal(boardHolds(quiet(now+5*M),now,now),3*M);
        assert.equal(boardHolds(quiet(now+M),now,now),20000); assert.equal(boardHolds(quiet(null),now-12*M,now),3*M);
        assert.equal(boardHolds(quiet(null),now-16*M,now),20000);
        assert.equal(mayCall(null),true); assert.equal(mayCall(900),false); assert.equal(mayCall(29000),true);
        """ % json.dumps((ROOT / "api" / "_live.js").as_uri())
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
