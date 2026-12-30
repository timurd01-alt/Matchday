"""The Watch Party: one game's page, on the site's own scores, picks and rooms."""
import re
import shutil
import subprocess
import textwrap
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def read(name):
    return (ROOT / name).read_text(encoding="utf-8", errors="replace")


PAGE, CSS, CORE = read("app-watch.js"), read("watch.css"), read("app-1-core.js")
PANELS, START, INDEX = read("app-3-panels.js"), read("app-4-features.js"), read("index.html")
LIVE, LOUNGE, CHAT = read("api/live.js"), read("api/_lounge.js"), read("api/_lounge_chat.js")
CODE = re.sub(r"(?m)^\s*//.*$", "", PAGE)


class AddressTests(unittest.TestCase):
    def test_published_but_loaded_only_when_opened(self):
        for name in ("app-watch.js", "watch.css"):
            self.assertNotIn(name, INDEX)
            self.assertIn(name, PANELS)
            for flow in ("deploy.yml", "publish-snapshot.yml"):
                self.assertIn(name, read(f".github/workflows/{flow}"), flow)

    def test_the_address_names_the_game(self):
        self.assertIn('id="view-watch"', INDEX)
        self.assertRegex(CORE, r"const VIEWS=new Set\(\[[^\]]*'watch'")
        self.assertIn("(v!=='watch'||window.MATCHDAY_LOUNGE_ENABLED)", CORE)
        self.assertIn("setWatchGame", START)

    def test_the_game_window_and_the_lounge_open_it(self):
        views = read("app-2-views.js")
        self.assertIn("function gameWatchGo(id){closeMatchModal();setWatchGame(id);setView('watch')}", views)
        self.assertIn("gameWatchOpen(m)", views)
        self.assertIn("gameWatchGo(sm.id)", read("app-lounge.js"))


class HonestPageTests(unittest.TestCase):
    def test_nothing_is_invented(self):
        self.assertNotIn("Math.random", CODE)
        self.assertNotRegex(CODE, r"(?i)sample|placeholder(?!=)|demo|test fan")
        for source in ("LIVE_SCORES", "lounge-chat&room=", "COMM_CONSENSUS", "engineReadFor", "'lounge-here'"):
            self.assertIn(source, CODE)

    def test_the_models_chance_is_from_before_the_game(self):
        self.assertIn("The model, before ", CODE)
        self.assertNotRegex(CODE, r"(?i)win probability|live chance|chance now")

    def test_plain_words(self):
        shown = " ".join(re.findall(r"'[^'\n]*'|`[^`\n]*`", CODE)).lower()
        for word in ("odds", "spread", "moneyline", "over/under", "bet ", "betting", "sigma", "platform26", "terminal engine"):
            self.assertNotIn(word, shown)

    def test_nobody_is_in_the_room_without_joining(self):
        here = CODE[CODE.index("function sayHere"):]
        self.assertTrue(here.startswith("function sayHere(){if(!JOINED||!shown())return;"))

    def test_the_next_piece_has_its_place(self):
        self.assertIn("E.slot.id='watchTogether'", CODE)
        self.assertIn("matchday:watch", CODE)


class LayoutTests(unittest.TestCase):
    def test_styles_reach_only_this_page(self):
        body = re.sub(r"/\*.*?\*/", "", CSS, flags=re.S)
        for rule in re.findall(r"([^{}]+)\{", body):
            rule = rule.strip()
            if not rule.startswith("@") and rule not in ("to",) and not re.fullmatch(r"[\d%]+", rule):
                self.assertRegex(rule, r"\.wp|\.app\.watching", rule)

    def test_one_thing_at_a_time(self):
        """The owner found the first version too mixed: one panel beside the chat."""
        for tab, card in (("run", "wpRun"), ("stats", "wpStats"), ("game", "wpNow")):
            self.assertIn(f".wp:not(.t-{tab}) .{card}", CSS)
        areas = re.findall(r"grid-template-areas:([^;}]*)", CSS)
        for area in areas:
            self.assertFalse({"run", "stats", "now"} & set(re.findall(r"[a-z]+", area)), area)

    def test_each_part_of_a_game_opens_on_what_fits_it(self):
        self.assertIn("{pre:'game',wait:'game',half:'stats',final:'game'}[S.phase]||'run'", PAGE)

    def test_fans_are_their_own_profile_pictures(self):
        self.assertIn("profileAvatarHTML(f,'md')", PAGE)
        self.assertNotIn("<svg viewBox=\"0 0 56 56\"", PAGE)
        # Only a picture the founder approved ever leaves the server.
        self.assertIn("pp.status = 'approved'", LOUNGE[LOUNGE.index("function loungeRegulars"):])

    def test_the_chat_is_only_about_the_game(self):
        self.assertNotIn("debate-topics", PAGE)

    def test_typing_on_a_phone_keeps_the_score(self):
        self.assertIn("visualViewport", PAGE)
        hidden = re.search(r"\.wp\.typing :is\(([^)]*)\)\{display:none\}", CSS).group(1)
        self.assertNotIn("wpScore", hidden)

    def test_news_never_covers_the_score(self):
        self.assertRegex(CSS, r"\.wpBand\{position:fixed;[^}]*pointer-events:none")

    def test_reduced_motion(self):
        self.assertIn("prefers-reduced-motion:reduce", CSS)


class ServerTests(unittest.TestCase):
    def test_a_game_is_a_room_and_nothing_else_new_is(self):
        pattern = re.search(r"GAME_ROOM_RE = /(.+?)/;", LOUNGE).group(1)
        for room in ("cfbd-401874415", "cbbd-376169"):
            self.assertRegex(room, pattern)
        for room in ("espn-1", "cfbd-", "cfbd-1x", "cfbd-1 ", "SEC-1", "cbbd-123456789012"):
            self.assertIsNone(re.search(pattern, room), room)
        for text in (LOUNGE, CHAT):
            self.assertNotRegex(text.replace("ROOMS.has(room) || GAME_ROOM_RE", ""), r"ROOMS\.has")

    def test_the_score_trail_costs_no_provider_call(self):
        block = LIVE[LIVE.index("async function keepTrail"):LIVE.index("async function readTrail")]
        self.assertNotIn("fetch(", block)
        self.assertIn("ON CONFLICT DO NOTHING", block)
        self.assertIn("catch (error)", block)
        self.assertIn("DELETE FROM live_trail", block)


@unittest.skipUnless(shutil.which("node"), "requires Node")
class ScriptTests(unittest.TestCase):
    def run_node(self, script):
        subprocess.run(["node", "--input-type=module", "-e", textwrap.dedent(script)], check=True, timeout=20, cwd=ROOT)

    def test_trail_rows(self):
        self.run_node("""
            import assert from 'node:assert/strict';
            import { trailRows } from './api/_live.js';
            const rows=trailRows({games:{'cbbd-1':{s:'live',p:'1st',c:'8:20',h:4,a:2},'cbbd-2':{s:'live',h:0,a:0},'cbbd-3':{s:'final',h:70,a:68}}});
            assert.deepEqual(rows,[{game:'cbbd-1',p:'1st',c:'8:20',h:4,a:2},{game:'cbbd-3',p:'FINAL',c:'',h:70,a:68}]);
            assert.deepEqual(trailRows(null),[]);
        """)

    def test_states_of_a_game(self):
        self.run_node("""
            import assert from 'node:assert/strict';
            import fs from 'node:fs';
            import vm from 'node:vm';
            const w={kickMs:m=>m.k,setInterval(){},setTimeout(){},addEventListener(){}};w.window=w;w.document={};w.localStorage={};
            vm.runInNewContext(fs.readFileSync('app-watch.js','utf8'),w);
            const {gone,phaseOf,periodName}=w.MatchdayWatch._test,m={k:1000,status:'UPCOMING'},at=(s,p,c,h,a)=>phaseOf(s,m,{s:'live',p,c,h,a},5000);
            assert.equal(phaseOf('ncaam',m,null,500),'pre');
            assert.equal(phaseOf('ncaam',m,null,5000),'wait');
            assert.equal(at('ncaam','1st','8:20',20,18),'live');
            assert.equal(at('ncaam','HALF','',30,28),'half');
            assert.equal(at('ncaam','2nd','4:10',60,58),'close');
            assert.equal(at('ncaam','2nd','4:10',60,40),'live');
            assert.equal(at('ncaaf','4th','3:00',21,17),'close');
            assert.equal(at('ncaaf','OT','',24,24),'close');
            assert.equal(phaseOf('ncaaf',m,{s:'final',h:24,a:21},5000),'final');
            assert.equal(gone('ncaam','2nd','20:00'),1200);
            assert.equal(periodName('ncaaf','2OT'),'Overtime 2');
        """)

    def test_scripts_parse(self):
        subprocess.run(["node", "--check", str(ROOT / "app-watch.js")], check=True, timeout=20)


if __name__ == "__main__":
    unittest.main()
