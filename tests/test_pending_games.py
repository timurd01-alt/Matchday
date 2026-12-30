"""Exercise the same status helpers the Games tabs use."""
import pathlib
import shutil
import subprocess
import unittest


class PendingGames(unittest.TestCase):
    @unittest.skipUnless(shutil.which("node"), "requires Node")
    def test_games_are_in_one_tab_without_any_live_feed(self):
        core = pathlib.Path("app-1-core.js").read_text(encoding="utf-8")
        helpers = core[core.index("function hasFinalScore"):core.index("function fixtureSort")]
        script = """
        const assert = require('node:assert/strict');
        const kickMs=m=>m.kickoff, kickoffTimeTbd=m=>m.tbd;
        const past=Date.now()-36*3600e3, future=Date.now()+3600e3;
        """ + helpers + """
        function tabs(status,kickoff,score,tbd=false) {
          const m={status,kickoff,score,tbd,home:{name:'A'},away:{name:'B'}};
          return [isVisibleUpcoming(m),awaitingResult(m),isCompleteOrPast(m)];
        }
        assert.deepEqual(tabs('UPCOMING',future),[true,false,false]);
        assert.deepEqual(tabs('UPCOMING',past,null,true),[true,false,false]);
        assert.deepEqual(tabs('UPCOMING',past),[false,true,false]);
        assert.deepEqual(tabs('LIVE',past,{home:3,away:7}),[false,true,false]);
        assert.deepEqual(tabs('FINISHED',past,{home:0,away:null}),[false,true,false]);
        assert.deepEqual(tabs('FINISHED',past,{home:0,away:7}),[false,false,true]);
        assert.deepEqual(tabs('CANCELLED',past),[false,false,false]);
        """
        subprocess.run(["node", "-e", script], check=True, timeout=10)
