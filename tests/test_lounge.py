"""The Lounge: saved looks, level unlocks, who is in the room and the lazily loaded page."""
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
        for kind in ("hair", "skin", "eyec", "eyesh", "browsh", "nosesh", "mouthsh", "mouthc", "beard", "legs", "cardbg", "cardc", "pose"):
            self.assertFalse([key for key in rules if key.startswith(kind + ":")])
        for key in ("style:spiky", "style:long", "kit:plain", "hat:none", "eyew:glasses", "shoes:sneakers", "pet:none"):
            self.assertNotIn(key, rules)


    def test_page_and_server_agree_on_the_starting_look(self):
        def base(text, start):
            block = text[text.index(start):]
            return re.findall(r"(\w+):\s*['\"]([^'\"]*)['\"]", block[:block.index("}")])
        self.assertEqual(base(CLIENT, "const BASE={"), [p for p in base(SERVER, "const BASE = {") if p[0] not in ("shape", "show")])

    def test_every_slider_is_on_both_sides(self):
        keys = lambda text: json.loads(re.search(r"SHAPE_KEYS ?= ?(\[.*?\]);", text).group(1))
        self.assertEqual(keys(CLIENT), keys(SERVER))
        self.assertEqual(len(keys(CLIENT)), 18)
        block = CLIENT[CLIENT.index("const SLIDERS={"):CLIENT.index("const PRESETS=")]
        self.assertEqual(sorted(re.findall(r"\['(\w+)','[^']+','[^']+','[^']+'\]", block)), sorted(keys(CLIENT)))

    def test_every_choice_can_be_changed_in_the_locker_room(self):
        tabs = CLIENT[CLIENT.index("const TABS=["):CLIENT.index("const NAMES=")]
        shown = set(re.findall(r"'[ct]:(\w+)'", tabs)) | set(re.findall(r"(?:swatches|tiles)\('(\w+)'\)", CLIENT))
        self.assertEqual(shown, set(client_lists()))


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
const S='555555555555555555';
const old={style:'spiky',hair:'brown',skin:'2',extra:'none',kit:'stripe',pet:'none',num:7};
const look=l.cleanLook(old);
assert.equal(look.style,'spiky');assert.equal(look.hat,'none');assert.equal(look.shape,S);
assert.deepEqual(l.unpackLook(l.packLook(look)),look);
assert.deepEqual(l.cleanLook({...look,owner:'x'}),look);
// Looks saved before the character creator turn into the same outfit.
const was=l.unpackLook('crown.black.4.cape.gold.golden.23');
assert.deepEqual([was.hat,was.style,was.back,was.kit,was.pet,was.num,was.skin],['crown','short','cape','gold','golden',23,'4']);
assert.equal(l.unpackLook('beanie.blue.3.headphones.number.none.12').ears,'phones');
// A stored look never changes meaning: lists only grow at the end.
const wild=l.cleanLook({...look,style:'locs',hair:'pink',skin:'9',eyec:'violet',beard:'big',beardc:'silver',hat:'crown',hatc:'navy',eyew:'wrap',paint:'band',ears:'phones',neck:'medal',back:'wings',kit:'flannel',topc:'teal',trimc:'tan',legs:'skirt',legc:'sky',shoes:'western',shoec:'pink',pet:'golden',eyesh:'lashes',browsh:'arched',browc:'white',nosesh:'button',mouthsh:'grin',mouthc:'blue',eyewc:'gold',paintc:'red',earsc:'tan',neckc:'trim',backc:'team',cardbg:'pennants',cardc:'green',pose:'groan',num:0,shape:'0123456789a5555555',show:'101010'});
assert.equal(l.packLook(wild).split('.')[1],'b98555ba53233b7h584c362812553h21765');
assert.deepEqual(l.unpackLook(l.packLook(wild)),wild);
assert.ok(l.packLook({...wild,num:99}).length<=80);
for(const bad of [null,[],'x',{},{...look,style:'<b>'},{...look,mouthsh:'x'},{...look,num:100},{...look,num:-1},{...look,num:1.5},{...look,num:88},{...look,num:'x'},{...look,shape:'5'},{...look,shape:S.slice(1)+'b'},{...look,shape:null},{...look,show:'11'},{...look,show:undefined},{...old,extra:'wings'}])
  assert.equal(l.cleanLook(bad),null);
for(const bad of [null,'','a.b','spiky.brown.2.none.stripe.none.7.8','2.zzz.'+S+'.7.111111','2..'+S+'.7.111111']) assert.equal(l.unpackLook(bad),null);
const at=n=>({level:{level:n}}), crown={...look,hat:'crown'};
assert.deepEqual(l.lookLocked(crown,look,at(29)),{field:'hat',error:'Reach level 30 to unlock this.'});
assert.equal(l.lookLocked(crown,look,at(30)),null);
assert.equal(l.lookLocked(crown,crown,at(0)),null);
assert.equal(l.lookLocked(look,null,at(0)),null);
for(const ok of ['t1:0','t4:5','couch:2','bar:4']) assert.ok(l.SEAT_RE.test(ok));
for(const no of ['t5:0','t1:6','couch:3','bar:5','roof:1','t1:0 ']) assert.ok(!l.SEAT_RE.test(no));
const now=Date.parse('2026-12-21T03:00:00Z');let args;
const db={query:async(q,a)=>{args=[q,a];return {rows:[
 {public_id:'2ecb38c76b',display_name:'Big Red',handle:'x',favorite_team:'Texas Longhorns',lounge_look:l.packLook(look),lounge_seat:'t1:0',lounge_room:'SEC',lounge_at:String(now),owner_id:'mdx-secret'},
 {public_id:'bad id',display_name:'No',handle:'x',lounge_seat:'t1:1',lounge_at:String(now)}]}}};
const out=await l.loungeRegulars(db,h=>h,now);
assert.equal(out.regulars.length,1);
assert.deepEqual(Object.keys(out.regulars[0]).sort(),['look','name','pid','room','seat','team']);
assert.equal(out.regulars[0].room,'SEC');
assert.ok(l.ROOMS.has('')&&!l.ROOMS.has('ROOF'));
assert.ok(!JSON.stringify(out).includes('mdx-secret'));
// Only fans in a room right now are listed.
assert.deepEqual(args[1],[now-150000]);
assert.equal((await l.loungeHere(db,'me',{room:'SEC',seat:'t1:0'},now)).status,200);
assert.deepEqual(args[1],['me','t1:0',now,'SEC']);
await l.loungeHere(db,'me',{room:''},now);assert.deepEqual(args[1],['me',null,now,'']);
for(const bad of [{room:'ROOF'},{room:'SEC',seat:'roof:1'}]) assert.equal((await l.loungeHere(db,'me',bad,now)).status,400);
await l.loungeHere(db,'me',{left:true},now);assert.ok(/lounge_at=NULL/.test(args[0]));assert.deepEqual(args[1],['me']);
"""
        result = subprocess.run(["node", "--input-type=module", "-e", script, ROOT.as_uri() + "/"],
                                capture_output=True, text=True, cwd=ROOT)
        self.assertEqual(result.returncode, 0, result.stderr)


    @unittest.skipUnless(shutil.which("node"), "Node.js is unavailable")
    def test_a_fan_of_any_shape_can_be_drawn_whole(self):
        # Every choice and both ends of every slider, standing, walking, sitting
        # and cheering: nothing throws and nothing reaches the edge of the frame.
        lists = CLIENT[CLIENT.index("const SK={"):CLIENT.index("// A fan who has not picked")]
        drawing = CLIENT[CLIENT.index("const DIG=["):CLIENT.index("// How far someone has walked")]
        script = "const document={createElement:()=>({getContext:()=>({fillRect(){},set fillStyle(v){if(!/^#[0-9a-f]{3,6}$/.test(v))throw Error('colour '+v)}})})},cols=()=>['#ffc627','#8c1d40'];" + lists + drawing + r"""
const at=(o,back,sit,step,e)=>{const c=sprite({look:{...BASE,...o}},back,false,sit,step,e,false);if(c.x0<1||c.y0<1||c.x0+c.cw>FW-1||c.y0+c.ch>FH-1)throw Error('cut off: '+JSON.stringify([o,back,step,e,c.x0,c.y0,c.cw,c.ch]))};
let n=7;const r=m=>(n=n*16807%2147483647)%m;
for(const k of LOOK_KEYS)for(const v in LOOKS[k])for(const b of [false,true])at({[k]:v},b,false,0,'');
const E=['','Cheer','Wave','Groan','Raise a glass','High five'];
for(let i=0;i<500;i++){const o=Object.fromEntries(LOOK_KEYS.map(k=>[k,Object.keys(LOOKS[k])[r(Object.keys(LOOKS[k]).length)]]));o.num=r(60);
 o.shape=SHAPE_KEYS.map(()=>i<250?'0a'[r(2)]:r(11).toString(11)).join('');const e=E[r(6)],b=e?false:!!r(2);at(o,b,!e&&!r(4),e?0:r(9),e)}
at({shape:'a'.repeat(18),hat:'tophat'},false,false,0,'Cheer');at({shape:'0'.repeat(18)},false,false,0,'');
"""
        path = "-"
        result = subprocess.run(["node", path], input=script, capture_output=True, text=True, encoding="utf-8")
        self.assertEqual(result.returncode, 0, result.stderr[-1500:])


class PageTests(unittest.TestCase):
    def test_seated_fans_bend_and_builds_stay_in_proportion(self):
        # Sitting is its own pose (lap, knees, bent arms), not a shortened standing one.
        self.assertIn("sit=p.seat?p.seat.bar?3:p.seat.sofa?2:1:0;", CLIENT)
        self.assertIn("if(!sit)legs();", CLIENT)
        self.assertIn("if(sit&&!back)lap();", CLIENT)
        names = re.findall(r"\['(\w+)','[0-9a]{12}'\]", CLIENT[CLIENT.index("const PRESETS="):][:600])
        self.assertEqual(names, ["Regular", "Slim", "Athletic", "Buff", "Stocky", "Big", "Tall", "Short"])

    @unittest.skipUnless(shutil.which("node"), "Node.js is unavailable")
    def test_every_room_has_its_own_talkative_bartender(self):
        keeps = CLIENT[CLIENT.index("const KEEPS={"):CLIENT.index("/* ---------- walking")]
        retort = CLIENT[CLIENT.index("const RETORT={"):CLIENT.index("/* ---------- talking to the bartender")]
        rooms = re.search(r"const INSIDE=\{(.*?)\};", CLIENT, re.S).group(1)
        script = keeps + retort + "console.log(JSON.stringify([KEEPS,RETORT]))"
        out = subprocess.run([shutil.which("node"), "-e", script], capture_output=True, text=True, encoding="utf-8", check=True)
        keepers, answers = json.loads(out.stdout)
        self.assertEqual(sorted(keepers), sorted(re.findall(r"^ '(.*?)':", rooms, re.M)))
        self.assertEqual(sorted(keepers), sorted(answers))
        lists = client_lists()
        names, lines = set(), []
        for room, (name, look, plate, drink, hello, why, others) in keepers.items():
            names.add(name)
            for key, value in look.items():
                if key != "kit":
                    self.assertIn(value, lists[key], (room, key))
            self.assertIn(" " + plate[1] + "(g,a,b)", CLIENT, plate)
            self.assertGreaterEqual(len(hello), 3)
            self.assertGreaterEqual(len(why), 3)
            self.assertGreaterEqual(len(others), 2)
            self.assertEqual(len(answers[room]), 3)
            lines += hello + why + others + answers[room]
        self.assertEqual(len(names), len(keepers))
        self.assertEqual(len(lines), len(set(lines)))
        # A bartender's own lines are talk. Records and years come from the site's history files.
        for line in lines:
            self.assertNotRegex(line, r"\b(19|20)\d\d\b")
            self.assertNotRegex(line.lower(), r"\b(bet|odds|spread|wager|beer|whiskey|wine)\b")

    def test_bartender_facts_come_from_the_team_history_files(self):
        self.assertIn("fetch(`team_history_${k}.json`", CLIENT)
        block = CLIENT[CLIENT.index("function factsOf(n){"):CLIENT.index("const ASKED=")]
        self.assertNotRegex(block.replace("1939", "").replace("2025", ""), r"\b(19|20)\d\d\b")

    def test_food_is_ordered_served_and_cleared(self):
        for part in ('data-lg="talk"', 'data-lg="bite"', "openTalk(1)", "every(400,kitchenTick)", "if(p===me)clearSeat();"):
            self.assertIn(part, CLIENT)

    def test_the_creator_has_a_cancel_beside_save(self):
        self.assertRegex(CLIENT, r'data-lg="lback">Cancel</button><button[^>]*data-lg="lsave">')
        self.assertIn("$$('lback').addEventListener('click',()=>openLocker(false)", CLIENT)
        # Opening starts from the worn look, so a cancelled draft never comes back.
        self.assertIn("if(on){showRing(false);TRY={...me.look};", CLIENT)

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

    def test_it_is_open_to_everyone(self):
        # One switch lists the tab, the view and its address, or hides all three.
        self.assertIn("window.MATCHDAY_LOUNGE_ENABLED=true;", CORE)
        self.assertNotIn("loungeTest", CORE)
        self.assertIn("(v!=='lounge'||window.MATCHDAY_LOUNGE_ENABLED)", CORE)
        self.assertEqual(CORE.count(".filter(viewOpen)"), 3)
        self.assertIn("What is the Lounge?", (ROOT / "qa.html").read_text(encoding="utf-8"))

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

    def test_every_conference_has_its_own_room(self):
        block = CLIENT[CLIENT.index("const LEAGUES={"):CLIENT.index("const LEAGUE_OF=")]
        rows = re.findall(r"'([^']+)':\[(null|'#[0-9a-f]{6}'),(null|'#[0-9a-f]{6}'),([^\]]*)\]", block)
        names = [n.lower() for key, _, _, rest in rows for n in {key, *re.findall(r"'([^']+)'", rest)}]
        self.assertEqual(len(names), len({*names}), "one name points at two conferences")
        for name in ("A-10", "ACC", "ASUN", "Am. East", "American", "American Athletic", "Big 12", "Big East", "Big Sky", "Big South",
                     "Big Ten", "Big West", "CAA", "CUSA", "Conference USA", "Horizon League", "Ivy", "MAC", "Mid-American", "MEAC", "MVC", "Metro",
                     "Mountain West", "NEC", "OVC", "Pac-12", "Patriot", "SEC", "SWAC", "SoCon", "Southland", "Summit", "Sun Belt", "UAC", "WCC"):
            self.assertIn(name.lower(), names)
        self.assertNotIn("fbs independents", names)
        # The Matchday bar never changes; each conference is a room of its own,
        # with a region outside and in, and the server knows the same rooms.
        keys = [row[0] for row in rows]
        self.assertIn("if(HALL!==ROOM.name){ROOM=dress(HALL)", CLIENT)
        lands = CLIENT[CLIENT.index("const LANDS={"):CLIENT.index("const land=")]
        self.assertEqual(sorted(re.findall(r"'([^']+)':land_\(", lands)), sorted(keys))
        rooms = SERVER[SERVER.index("export const ROOMS"):]
        self.assertEqual(sorted(re.findall(r'"([^"]*)"', rooms[:rooms.index("]")])), sorted(["", *keys]))
        self.assertIn('data-lg="door"', CLIENT)

    def test_every_region_uses_pieces_that_exist(self):
        def keys(name):
            start = CLIENT.index("const %s={" % name)
            return set(re.findall(r"^ (\w+)(?:\(|:\[)", CLIENT[start:CLIENT.index("\nconst ", start + 5)], re.M))
        lands = CLIENT[CLIENT.index("const LANDS={"):CLIENT.index("const land=")]
        rows = re.findall(r"""land_\("(\w+)","(\w+)",(?:\w+|\[[^\]]*\]),"(\w+)","(\w*)",.*?"#[0-9a-f]{6}","#[0-9a-f]{6}","(\w+)","(\w+)","(\w+)\"""", lands)
        self.assertEqual(len(rows), 32)
        for ground, tree, mark, yard, corner, side, pot in rows:
            self.assertIn(ground + ":[", CLIENT)
            self.assertIn(tree, keys("TREES"))
            self.assertIn(mark, keys("MARKS"))
            self.assertIn(yard, keys("YARDS") | {""})
            self.assertIn(corner, keys("CORNERS"))
            self.assertIn(side, keys("SIDES"))
            self.assertIn(pot, keys("POTS") | {"fern"})

    def test_rooms_show_memorabilia_not_cooking(self):
        # Owner, 2026-12-22: no fire grill in the bar; show the region through
        # design, decorations and memorabilia.
        block = CLIENT[CLIENT.index("const CORNERS={"):CLIENT.index("const POTS={")]
        for gone in ("smoker", "stove", "boil", "chile", "oven", "popcorn", "juice", "lobster", "hay", "logs", "crates", "pots"):
            self.assertNotRegex(block, r"(?m)^ %s[:(]" % gone)

    def test_every_room_has_its_own_inside(self):
        block = CLIENT[CLIENT.index("const INSIDE={"):CLIENT.index("const inside=")]
        rows = re.findall(r"'([^']*)':room_\((\d),([^)]*)\)", block)
        self.assertEqual(len(rows), 33)
        self.assertEqual(len({(plan, rest) for _, plan, rest in rows}), 33, "two rooms share an interior")

    def test_nothing_overlaps_in_any_floor_plan(self):
        block = CLIENT[CLIENT.index("const PLANS=["):CLIENT.index("const LIGHT=")]
        number = r"-?\d*\.?\d+"
        plans = [[float(n) for n in re.findall(number, line.split("{", 1)[1])] for line in block.splitlines() if "{bar:" in line]
        self.assertEqual(len(plans), 6)
        for n in plans:
            bar, tables, couch, corner = n[0], [n[1:3], n[3:5], n[5:7], n[7:9]], n[9:11], n[11:13]
            solid = [(x, y, 2.4, 1.1) for x, y in tables] + [(bar, 2.2, 6.3, .8), (bar - .5, 0, 7.8, 2.4), (*couch, 3.1, .85),
                     (couch[0] + .65, couch[1] + 1.9, 1.7, .7), (*corner, 1.8, .9), (.15, 6.9, .8, 1.2), (.1, 9.5, 2, 1.5), (.12, 4.35, .6, 1.95)]
            seats = [(x + o, y + side) for x, y in tables for o in (.35, 1.2, 2.05) for side in (-.55, 1.65)] + [(bar + .7 + i * 1.2, 3.65) for i in range(5)]
            for i, a in enumerate(solid):
                self.assertTrue(a[0] >= 0 and a[1] >= 0 and a[0] + a[2] <= 16 and a[1] + a[3] <= 12, a)
                for b in solid[i + 1:]:
                    if {a, b} == {solid[4], solid[5]}:
                        continue  # the counter stands in front of the space behind it
                    apart = a[0] + a[2] <= b[0] + .001 or b[0] + b[2] <= a[0] + .001 or a[1] + a[3] <= b[1] or b[1] + b[3] <= a[1]
                    self.assertTrue(apart, (a, b))
            for x, y in seats:
                for sx, sy, w, d in solid:
                    self.assertFalse(sx - .28 < x < sx + w + .28 and sy - .28 < y < sy + d + .28, ("seat blocked", x, y, (sx, sy, w, d), n))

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
        self.assertIn("cardParts(f,p)", CLIENT)

    def test_nobody_is_in_a_room_without_joining(self):
        # Owner, 2026-12-22: "u only join the lounge when u click join lounge",
        # "u cant be in the room unless u do it directly".
        self.assertIn("let JOINED=false", CLIENT)
        self.assertEqual(CLIENT.count("JOINED=true"), 1)
        self.assertIn("$$('joinGo').addEventListener('click',join)", CLIENT)
        self.assertIn('<div class="lg out">', CLIENT)
        self.assertIn("!left&&(!JOINED||HIDDEN||PRIVATE)", CLIENT)
        self.assertIn("function chatTick(){if(!JOINED||", CLIENT)
        self.assertIn("if(VIEW!=='lounge'||", CLIENT[CLIENT.index("function presence(){"):])
        # Said once a minute, so it must not spend the day's writes: 100 minutes
        # in the bar would have refused the fan's next pick.
        self.assertEqual(BOARD.count("!readOnly && !chatting && !present && !await consumeLimit"), 2)
        # Saving a look must not put anyone in a room.
        save = BOARD[BOARD.index("async function loungeSave("):BOARD.index("async function loungePresent(")]
        self.assertNotIn("lounge_at", save)

    def test_the_wall_flies_every_team_in_the_conference(self):
        self.assertIn("const T=wallTeams()", CLIENT)
        # Standings are this season's; the rankings lagged a realignment (2026-12-21).
        self.assertIn("const leagueRows=()=>(g_(()=>DATA.standings)||[])", CLIENT)
        self.assertLess(CLIENT.index("const now=ROOM.name&&leagueRows()"), CLIENT.index("const home=ROOM.name?rows.filter"))
        self.assertIn("LEAGUE_OF.get(String(r.conference||'').toLowerCase())===ROOM.name", CLIENT)

    def test_the_side_panel_can_be_hidden_and_brought_back(self):
        self.assertIn('data-lg="sideHide"', CLIENT)
        self.assertIn('data-lg="sideShow"', CLIENT)
        self.assertIn("setSide(store.get('side')!=='off')", CLIENT)

    def test_a_flag_never_cuts_a_school_name_to_another_school(self):
        self.assertIn("if(now)now[1].forEach(n=>_school.set(n,n))", CLIENT)

    def test_nothing_hangs_from_a_ceiling_the_room_does_not_have(self):
        self.assertNotIn("function lamp(", CLIENT)

    def test_chat_follows_the_talk_rules(self):
        chat = (ROOT / "api" / "_lounge_chat.js").read_text(encoding="utf-8")
        board = (ROOT / "api" / "leaderboard.js").read_text(encoding="utf-8")
        accounts = (ROOT / "api" / "_accounts.js").read_text(encoding="utf-8")
        self.assertIn("debate_blocked || await connectionStopped(db, ipKey, fpKey)", chat)
        self.assertIn("founder ? null : await recordStrike(", chat)
        self.assertIn("checkText(", chat)
        self.assertIn("reports >= REPORTS_TO_HIDE", chat)
        self.assertIn("KEEP_MS = 86400000,", chat)
        # Rooms, not device ids, and no team or look for a fan who is hidden.
        self.assertIn("!row.is_private && !row.lounge_hidden", chat)
        self.assertNotIn("owner_id:", chat)
        for call in ("eraseChatOwner(db, ownerKey)", "moveChatOwner(db, ownerKey, deviceId)", "sweepChat(db)"):
            self.assertIn(call, accounts)
        # Many fans in a room cost the server one read every few seconds.
        self.assertIn('"public, s-maxage=3, stale-while-revalidate=3"', board)
        backup = (ROOT / "scripts" / "backup_accounts_db.py").read_text(encoding="utf-8")
        self.assertIn('NOT_KEPT = {"lounge_chat", "lounge_chat_reports"}', backup)
        self.assertIn("deleted after a day", (ROOT / "legal.html").read_text(encoding="utf-8"))

    def test_chat_shows_words_through_the_censor_and_rests_when_you_leave(self):
        self.assertIn("const words=m=>SETTINGS.censor===false&&m.bodyRaw||m.body;", CLIENT)
        self.assertEqual(CLIENT.count("bodyRaw"), 1)
        self.assertIn("el('p','',words(m))", CLIENT)
        self.assertIn("Date.now()-touchedAt>CHAT_REST", CLIENT)
        self.assertIn("every(1000,chatTick)", CLIENT)
        self.assertIn('role="log"', CLIENT)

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
