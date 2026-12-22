"""The Lounge: saved looks, level unlocks, regulars and the lazily loaded page."""
import json
import re
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SERVER = (ROOT / "api" / "_lounge.js").read_text(encoding="utf-8")
BOARD = (ROOT / "api" / "leaderboard.js").read_text(encoding="utf-8")
ACCOUNTS = (ROOT / "api" / "_accounts.js").read_text(encoding="utf-8")
CLIENT = (ROOT / "app-lounge.js").read_text(encoding="utf-8")
CSS = (ROOT / "lounge.css").read_text(encoding="utf-8")
INDEX = (ROOT / "index.html").read_text(encoding="utf-8")
PANELS = (ROOT / "app-3-panels.js").read_text(encoding="utf-8", errors="replace")
CORE = (ROOT / "app-1-core.js").read_text(encoding="utf-8")


def unlocks(text):
    block = text[text.index("LOUNGE_UNLOCKS"):]
    return dict(re.findall(r'"([a-z]+:[a-z]+)": \{ level: (\d+) \}', block[:block.index("};")]))


def server_lists():
    block = SERVER[SERVER.index("LOOK_LISTS = {"):]
    return {key: re.findall(r'"([^"]+)"', items)
            for key, items in re.findall(r"(\w+): \[([^\]]*)\]", block[:block.index("};")])}


def client_lists():
    block = CLIENT[CLIENT.index("const LOOKS={"):]
    return {key: re.findall(r"(?:^|,)(\w+):'", items)
            for key, items in re.findall(r"(\w+):\{([^{}]*)\}", block[:block.index("};") + 1])}


class SharedListTests(unittest.TestCase):
    def test_page_and_server_agree_on_every_choice(self):
        self.assertEqual(client_lists(), server_lists())

    def test_page_and_server_agree_on_every_unlock(self):
        self.assertGreater(len(unlocks(SERVER)), 15)
        self.assertEqual(unlocks(SERVER), unlocks(CLIENT))

    def test_unlocks_name_real_choices_and_the_basics_are_open(self):
        lists, rules = server_lists(), unlocks(SERVER)
        for key in rules:
            kind, value = key.split(":")
            self.assertIn(value, lists[kind], key)
        for kind in ("hair", "skin"):
            self.assertFalse([key for key in rules if key.startswith(kind + ":")])
        for key in ("style:spiky", "style:long", "kit:plain", "extra:none", "pet:none"):
            self.assertNotIn(key, rules)


class ServerTests(unittest.TestCase):
    def test_the_schema_is_created_with_the_rest(self):
        self.assertIn("await ensureLoungeSchema(db);", ACCOUNTS)

    def test_opening_the_lounge_is_a_read(self):
        own = BOARD[BOARD.index("export const OWN_READS"):][:200]
        self.assertIn('"lounge-mine"', own)
        self.assertNotIn('"lounge-save"', own)

    def test_hidden_and_private_fans_are_never_listed(self):
        self.assertIn("NOT p.is_private AND NOT p.lounge_hidden", SERVER)

    @unittest.skipUnless(shutil.which("node"), "Node.js is unavailable")
    def test_looks_locks_and_regulars(self):
        script = r"""
import assert from 'node:assert/strict';
const base=process.argv[1];
const l=await import(new URL('./api/_lounge.js', base).href);
const look={style:'spiky',hair:'brown',skin:'2',extra:'none',kit:'stripe',pet:'none',num:7};
assert.deepEqual(l.unpackLook(l.packLook(l.cleanLook(look))),look);
assert.deepEqual(l.cleanLook({...look,owner:'x'}),look);
for(const bad of [null,[],'x',{},{...look,style:'<b>'},{...look,num:100},{...look,num:-1},{...look,num:1.5},{...look,num:88},{...look,num:'x'}])
  assert.equal(l.cleanLook(bad),null);
for(const bad of [null,'','a.b','spiky.brown.2.none.stripe.none.7.8']) assert.equal(l.unpackLook(bad),null);
const at=n=>({level:{level:n}}), crown={...look,style:'crown'};
assert.deepEqual(l.lookLocked(crown,look,at(29)),{field:'style',error:'Reach level 30 to unlock this.'});
assert.equal(l.lookLocked(crown,look,at(30)),null);
assert.equal(l.lookLocked(crown,crown,at(0)),null);
assert.equal(l.lookLocked(look,null,at(0)),null);
for(const ok of ['t1:0','t4:5','couch:2','bar:4']) assert.ok(l.SEAT_RE.test(ok));
for(const no of ['t5:0','t1:6','couch:3','bar:5','roof:1','t1:0 ']) assert.ok(!l.SEAT_RE.test(no));
const now=Date.parse('2026-12-21T03:00:00Z');let args;
const db={query:async(q,a)=>{args=[q,a];return {rows:[
 {public_id:'2ecb38c76b',display_name:'Big Red',handle:'x',favorite_team:'Texas Longhorns',lounge_look:l.packLook(look),lounge_seat:'t1:0',lounge_at:String(now),owner_id:'mdx-secret'},
 {public_id:'bad id',display_name:'No',handle:'x',lounge_seat:'t1:1',lounge_at:String(now)}]}}};
const out=await l.loungeRegulars(db,h=>h,now);
assert.equal(out.regulars.length,1);
assert.deepEqual(Object.keys(out.regulars[0]).sort(),['day','look','name','pid','seat','team']);
assert.equal(out.regulars[0].day,'2026-12-20');
assert.ok(!JSON.stringify(out).includes('mdx-secret'));
assert.deepEqual(args[1],[now-14*86400000]);
"""
        result = subprocess.run(["node", "--input-type=module", "-e", script, ROOT.as_uri() + "/"],
                                capture_output=True, text=True, cwd=ROOT)
        self.assertEqual(result.returncode, 0, result.stderr)


class PageTests(unittest.TestCase):
    def test_the_page_is_published_but_loaded_only_when_opened(self):
        listed = re.search(r"var MATCHDAY_FILES=\[(.*?)\];", INDEX, re.S).group(1)
        self.assertNotIn("app-lounge.js", listed)
        self.assertNotIn("lounge.css", INDEX)
        self.assertIn("matchdayAsset('app-lounge.js')", PANELS)
        self.assertIn("matchdayAsset('lounge.css')", PANELS)
        for workflow in ("deploy.yml", "publish-snapshot.yml"):
            text = (ROOT / ".github" / "workflows" / workflow).read_text(encoding="utf-8")
            self.assertIn("app-lounge.js", text, workflow)
            self.assertIn("lounge.css", text, workflow)

    def test_it_is_a_tab_in_community(self):
        self.assertIn('<div class="view" id="view-lounge"></div>', INDEX)
        self.assertIn('data-section="community" data-v="lounge"', INDEX)
        self.assertIn("lounge:()=>renderLounge(),", PANELS)
        self.assertNotIn("lounge", re.search(r"const PRERENDER_VIEWS=\[(.*?)\]", PANELS).group(1))

    def test_nobody_in_the_room_is_invented(self):
        for name in ("DawgsByDawn", "MaizeDays", "SelectionSam", "SAMPLE GAME", "GoldenDomer"):
            self.assertNotIn(name, CLIENT)
        self.assertNotIn("function chatter", CLIENT)

    def test_the_screen_reads_the_shared_live_board(self):
        # Live scores stay off until LIVE_URL names a licensed feed; the Lounge
        # then follows the same board as the game cards.
        self.assertIn("return m?liveScore(m):null;", CLIENT)
        self.assertIn("window.MatchdayLounge?.live();", CORE)
        # A live game is shown even when the picks list has already dropped it,
        # and before any old final.
        block = CLIENT[CLIENT.index("function bigGame("):CLIENT.index("const gameWhen=")]
        self.assertLess(block.index("if(live)return"), block.index("const graded="))

    def test_the_bar_dresses_for_every_conference_and_only_for_conference_games(self):
        block = CLIENT[CLIENT.index("const LEAGUES={"):CLIENT.index("const LEAGUE_OF=")]
        rows = re.findall(r"'([^']+)':\[(null|'#[0-9a-f]{6}'),(null|'#[0-9a-f]{6}'),([^\]]*)\]", block)
        names = [n.lower() for key, _, _, rest in rows for n in {key, *re.findall(r"'([^']+)'", rest)}]
        self.assertEqual(len(names), len({*names}), "one name points at two conferences")
        for name in ("A-10", "ACC", "ASUN", "Am. East", "American", "American Athletic", "Big 12", "Big East", "Big Sky", "Big South",
                     "Big Ten", "Big West", "CAA", "CUSA", "Conference USA", "Horizon League", "Ivy", "MAC", "Mid-American", "MEAC", "MVC", "Metro",
                     "Mountain West", "NEC", "OVC", "Pac-12", "Patriot", "SEC", "SWAC", "SoCon", "Southland", "Summit", "Sun Belt", "UAC", "WCC"):
            self.assertIn(name.lower(), names)
        self.assertNotIn("fbs independents", names)
        self.assertIn("return h&&h===side(m?.away,x.away)?h:'';", CLIENT)

    def test_a_small_tv_plays_past_results_beside_the_big_screen(self):
        self.assertIn("screen(g);smallTv(g,now);", CLIENT)
        self.assertIn("['past','Past results']", CLIENT)
        self.assertIn("return showPane('past')", CLIENT)

    def test_walking_is_smooth_and_an_idle_room_stays_light(self):
        self.assertIn("(busy(now)?14:31)", CLIENT)
        self.assertIn("if(!active()){looping=false;return}", CLIENT)

    def test_a_name_never_covers_another_fan(self):
        self.assertIn("!placed.some(q=>hits(t,q))&&!regulars.some(q=>q!==p&&hits(t,bodyBox(q)))", CLIENT)

    def test_hovering_a_fan_opens_their_card(self):
        self.assertIn("overFan(f)", CLIENT)
        self.assertIn("profileGet(f.pid)", CLIENT)
        self.assertNotIn("'here '+dayName", CLIENT)
        # A regular may not be here right now, so the card says when they last were.
        self.assertIn("fact('Last here',dayName(f.day)", CLIENT)

    def test_the_wall_flies_every_team_in_the_conference(self):
        self.assertIn("const T=wallTeams()", CLIENT)
        # Standings are this season's; the rankings lagged a realignment (2026-12-21).
        self.assertIn("const leagueRows=()=>(g_(()=>DATA.standings)||[])", CLIENT)
        self.assertLess(CLIENT.index("const now=ROOM.name&&leagueRows()"), CLIENT.index("const home=ROOM.name?rows.filter"))
        self.assertIn("LEAGUE_OF.get(String(r.conference||'').toLowerCase())===ROOM.name", CLIENT)

    def test_the_side_panel_can_be_hidden_and_brought_back(self):
        self.assertIn('data-lg="sideHide"', CLIENT)
        self.assertIn('data-lg="sideShow"', CLIENT)
        self.assertIn("if(store.get('side')==='off')setSide(false)", CLIENT)

    def test_a_flag_never_cuts_a_school_name_to_another_school(self):
        self.assertIn("if(now)now[1].forEach(n=>_school.set(n,n))", CLIENT)

    def test_nothing_hangs_from_a_ceiling_the_room_does_not_have(self):
        self.assertNotIn("function lamp(", CLIENT)

    def test_no_betting_words(self):
        for word in ("wager", "odds", "spread", "price", "parlay"):
            self.assertNotIn(word, CLIENT.lower(), word)

    def test_reduced_motion_is_respected(self):
        self.assertIn("prefers-reduced-motion", CLIENT)
        self.assertNotRegex(CSS, r"\b(animation|transition)\s*:")

    @unittest.skipUnless(shutil.which("node"), "Node.js is unavailable")
    def test_the_script_parses(self):
        result = subprocess.run(["node", "--check", str(ROOT / "app-lounge.js")], capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stderr)


if __name__ == "__main__":
    unittest.main()
