"""Any game of the season opens, by an old id or by its teams (Build 1229A)."""
import pathlib
import shutil
import subprocess
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
CORE = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
PANELS = (ROOT / "app-3-panels.js").read_text(encoding="utf-8")


class OldGames(unittest.TestCase):
    @unittest.skipUnless(shutil.which("node"), "requires Node")
    def test_old_ids_and_other_spellings_find_the_same_game(self):
        finder = CORE[CORE.index("const GAME_ID_FEEDS"):CORE.index("function renderResults()")]
        lock = PANELS[PANELS.index("function lockedPickSpelledOtherwise("):PANELS.index("function finalSummaryPanel(")]
        script = """
        const assert=require('node:assert/strict');
        const g=(id,away,home,kickoff,a,h)=>({id,status:'FINISHED',kickoff,home:{name:home},away:{name:away},score:{home:h,away:a}});
        const old=[g('ncaam-11','Alabama State','Hawaii','2026-12-23T05:00:00Z',67,79),g('ncaam-12','UConn','Virginia','2026-12-20T20:00:00Z',59,70),
          g('ncaam-13','Denver','Kansas City','2026-12-20T20:00:00Z',61,66),g('ncaam-14','Southern','Houston','2026-09-12T23:00:00Z',6,77)];
        const DATA={comp_key:'NCAAM',matches:[g('cbbd-10','Duke','Kansas','2026-12-24T01:00:00Z',70,71)]},BYID={'cbbd-10':DATA.matches[0]};
        const seasonFinalMatches=()=>old,isCompleteOrPast=()=>true,fixtureSort=(a,b)=>a.kickoff.localeCompare(b.kickoff);
        const homeSame=(a,b)=>a===b,bbNameMatches=(a,b)=>a.startsWith(b)||b.startsWith(a);
        const RATED={'Alabama St Hornets':'Alabama State Hornets','Alabama State':'Alabama State Hornets'};
        const teamsRated=n=>RATED[n]?{name:RATED[n]}:null;
        """ + finder + """
        assert.equal(gameById('cbbd-10').id,'cbbd-10');
        assert.equal(gameById('ncaam-10').id,'cbbd-10');
        assert.equal(gameById('cbbd-12').id,'ncaam-12');
        for(const id of ['12','cfbd-12','bb-result-12','cbbd-99','',null,undefined])assert.equal(gameById(id),null,String(id));
        const at=(h,a,k,s)=>gameByTeams(h,a,k,s)?.id;
        assert.equal(at('Hawaii Rainbow Warriors','Alabama St Hornets','2026-12-23T04:59:00Z'),'ncaam-11');
        assert.equal(at('UConn Huskies','Virginia Cavaliers','2026-12-20T20:00:00Z'),'ncaam-12','neutral site, sides the other way round');
        assert.equal(at('Hawaii','Alabama State','2026-12-10T05:00:00Z'),undefined,'another day is another game');
        const lone=['UMKC Kangaroos','Denver Pioneers','2026-12-20T20:00:00Z'];
        assert.equal(at(...lone),undefined);assert.equal(at(...lone,'66\u201361'),'ncaam-13');
        assert.equal(at('Auburn Tigers','Southern Mississippi Golden Eagles','2026-09-12T23:45:00Z','43\u20138'),undefined);
        assert.equal(sameFinal('66\u201361',[61,66]),true);assert.equal(sameFinal(null,[61,66]),false);assert.equal(sameFinal([null,null],[0,0]),false);
        assert.deepEqual(gameFinals().map(m=>m.id),['ncaam-14','ncaam-12','ncaam-13','ncaam-11','cbbd-10']);
        let rows=[];const lockedPicksOn=()=>rows;
        """ + lock + """
        const pick=m=>lockedPickSpelledOtherwise([],[],m,m.home.name,m.away.name)?.selection;
        rows=[{event_name:'Denver Pioneers at UMKC Kangaroos',starts_at:'2026-12-20T20:00:00Z',score:'66\u201361',selection:'UMKC Kangaroos'}];
        assert.equal(pick(old[2]),'Kansas City');
        rows=[{event_name:'Southern Mississippi Golden Eagles at Auburn Tigers',starts_at:'2026-09-12T23:45:00Z',score:'43\u20138',selection:'Auburn Tigers'}];
        assert.equal(pick(old[3]),undefined,'Southern is not Southern Miss');
        """
        subprocess.run(["node", "-"], input=script, text=True, encoding="utf-8", check=True, timeout=20)

    def test_every_way_into_the_window_uses_the_one_finder(self):
        features = (ROOT / "app-4-features.js").read_text(encoding="utf-8")
        self.assertIn("if(requestedMatch&&gameById(requestedMatch))", features)
        self.assertIn("if(!gameById(key))return false;", features)
        self.assertIn("if(isCompleteOrPast(m))return gameFinals();", features)
        self.assertIn("const m=gameById(ev.game);", (ROOT / "app-debates.js").read_text(encoding="utf-8"))
        self.assertIn("gameByTeams(home,away,ms,score)", (ROOT / "app-teams.js").read_text(encoding="utf-8"))


if __name__ == "__main__":
    unittest.main()
