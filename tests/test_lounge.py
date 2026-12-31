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
// A look saved, or sent by an open page, before head shapes existed still loads.
const packed=l.packLook({...look,style:'locs',pet:'gray'}).split('.');packed[1]=packed[1].slice(0,-1);const before=l.unpackLook(packed.join('.'));
assert.deepEqual([before.style,before.pet,before.headsh],['locs','gray','classic']);
const{headsh:_h,...without}=look;assert.equal(l.cleanLook(without).headsh,'classic');
// A stored look never changes meaning: lists only grow at the end.
const wild=l.cleanLook({...look,style:'locs',hair:'pink',skin:'9',eyec:'violet',beard:'big',beardc:'silver',hat:'crown',hatc:'navy',eyew:'wrap',paint:'band',ears:'phones',neck:'medal',back:'wings',kit:'flannel',topc:'teal',trimc:'tan',legs:'skirt',legc:'sky',shoes:'western',shoec:'pink',pet:'golden',eyesh:'lashes',browsh:'arched',browc:'white',nosesh:'button',mouthsh:'grin',mouthc:'blue',eyewc:'gold',paintc:'red',earsc:'tan',neckc:'trim',backc:'team',cardbg:'pennants',cardc:'green',pose:'groan',num:0,shape:'0123456789a5555555',show:'101010'});
assert.equal(l.packLook(wild).split('.')[1],'b98555ba53233b7h584c362812553h2176500');
// The same look as it was stored before "In your hand" existed comes back unchanged.
const stored=l.packLook(wild).split('.');stored[1]='b98555ba53233b7h584c362812553h217650';
assert.deepEqual(l.unpackLook(stored.join('.')),wild);
// One character holds a choice, so no list may pass 36.
for(const key of l.LOOK_KEYS) assert.ok(l.LOOK_LISTS[key].length<=36,key);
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
assert.deepEqual(Object.keys(out.regulars[0]).sort(),['avatar','frame','look','name','picture','pid','room','seat','team']);
assert.equal(out.regulars[0].room,'SEC');
assert.ok(l.ROOMS.has('')&&!l.ROOMS.has('ROOF'));
assert.ok(!JSON.stringify(out).includes('mdx-secret'));
// Only fans in a room right now are listed.
assert.deepEqual(args[1],[now-150000]);
assert.equal((await l.loungeHere(db,'me',{room:'SEC',seat:'t1:0'},now)).status,200);
assert.deepEqual(args[1],['me','t1:0',now,'SEC',now-150000]);
await l.loungeHere(db,'me',{room:''},now);assert.deepEqual(args[1],['me',null,now,'',now-150000]);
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
        script = "const document={createElement:()=>({getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})})},cols=()=>['#ffc627','#8c1d40'];" + lists + drawing + r"""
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
        self.assertIn("kindOf=s=>s.bar?3:s.sofa?2:1;", CLIENT)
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

    @unittest.skipUnless(shutil.which("node"), "Node.js is unavailable")
    def test_every_bartender_knows_their_own_league(self):
        def table(name):
            start = CLIENT.index("const %s={" % name)
            return CLIENT[start:CLIENT.index("\n", CLIENT.index("]};" if name == "VOICE" else "]]};", start))]
        out = subprocess.run([shutil.which("node"), "-"], input=table("VOICE") + "\n" + table("STORIES") + "\nconsole.log(JSON.stringify([VOICE,STORIES]))",
                             capture_output=True, text=True, encoding="utf-8", check=True)
        voices, stories = json.loads(out.stdout)
        rooms = re.findall(r"'([^']*)':room_\(", CLIENT)
        self.assertEqual(sorted(voices), sorted(rooms))
        self.assertEqual(sorted(stories), sorted(rooms))
        for room, told in stories.items():
            self.assertGreaterEqual(len(told), 3, room)
            for title, *parts in told:
                self.assertTrue(title and len(parts) >= 2 and all(len(part) > 40 for part in parts), (room, title))
        titles = [s[0] for told in stories.values() for s in told]
        self.assertEqual(len(titles), len(set(titles)), "two bartenders tell the same story")

    def test_bartender_facts_come_from_the_team_history_files(self):
        self.assertIn("fetch(`team_history_${k}.json`", CLIENT)
        block = CLIENT[CLIENT.index("function factsOf(n){"):CLIENT.index("const ASKED=")]
        self.assertNotRegex(block.replace("1939", "").replace("2025", ""), r"\b(19|20)\d\d\b")

    def test_food_is_ordered_served_and_cleared(self):
        for part in ('data-lg="talk"', 'data-lg="bite"', "openTalk(1)", "every(400,kitchenTick)", "if(p===me)clearSeat();"):
            self.assertIn(part, CLIENT)

    @unittest.skipUnless(shutil.which("node"), "Node.js is unavailable")
    def test_the_waitress_can_be_talked_to(self):
        # Owner, 2026-12-22: "Why cant I talk to the waitress?"
        for part in ("if(onDot(p))return openDot();", "[d(dot.x,dot.y),openDot]", "if(f&&onDot(p)&&closer(p,dot,f))return openDot();", "if(f&&onGus(p)&&closer(p,sully,f))return openTalk();"):
            self.assertIn(part, CLIENT)
        block = CLIENT[CLIENT.index("const DOT={"):CLIENT.index("const pair=k=>")]
        out = subprocess.run([shutil.which("node"), "-"], input=block + "\nconsole.log(JSON.stringify(DOT))",
                             capture_output=True, text=True, encoding="utf-8", check=True)
        dot = json.loads(out.stdout)
        for kind in ("gossip",):
            for line, a, first, b, second in dot[kind]:
                self.assertTrue(line and a != b and len(first) >= 2 and len(second) >= 2, line)
                self.assertLessEqual(max(len(a), len(b)), 24, line)
        self.assertTrue(all(len(q) == 5 for q in dot["rather"]))
        self.assertNotRegex(block, r"\b(19|20)\d\d\b")

    @unittest.skipUnless(shutil.which("node"), "Node.js is unavailable")
    def test_every_talk_can_be_finished(self):
        # Owner, 2026-12-22: "The conversations are only based around sports ... don't make them so basic".
        block = CLIENT[CLIENT.index("const SCRIPT=`"):CLIENT.index("// What this fan told each of them")]
        out = subprocess.run([shutil.which("node"), "-"], input=block + "\nconsole.log(JSON.stringify([SCENES,RECALL]))",
                             capture_output=True, text=True, encoding="utf-8", check=True)
        scenes, recall = json.loads(out.stdout)
        notes, sports = set(), re.compile(r"\b(football|basketball|touchdown|quarterback|playoff|bracket|kickoff)\b", re.I)
        for who in ("dot", "bar"):
            self.assertGreaterEqual(len(scenes[who]), 8)
            for name, talk in scenes[who].items():
                seen, todo = set(), ["start"]
                while todo:
                    at = todo.pop()
                    self.assertIn(at, talk, (name, at))
                    if at in seen:
                        continue
                    seen.add(at)
                    for label, to, note in talk[at]["go"]:
                        self.assertLessEqual(len(label), 36, label)
                        todo.append(to)
                        if note:
                            notes.add(note)
                self.assertEqual(seen, set(talk), name)
                self.assertGreaterEqual(len(talk), 5, name)
                for part in talk.values():
                    self.assertLessEqual(len(part["t"]), 330, part["t"])
                    self.assertNotRegex(part["t"], sports)
        self.assertEqual(notes, set(recall))  # everything remembered is brought up again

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
        rows = re.findall(r"""land_\("(\w+)","(\w+)",(?:\w+|\[[^\]]*\]),"(\w+)","(\w*)",.*?"#[0-9a-f]{6}","#[0-9a-f]{6}","(\w+)\"""", lands)
        self.assertEqual(len(rows), 32)
        for ground, tree, mark, yard, pot in rows:
            self.assertIn(ground + ":[", CLIENT)
            self.assertIn(tree, keys("TREES"))
            self.assertIn(mark, keys("MARKS"))
            self.assertIn(yard, keys("YARDS") | {""})
            self.assertIn(pot, keys("POTS") | {"fern"})

    def test_every_town_is_laid_out_differently(self):
        # Owner, 2026-12-22: "The outdoors of every town looks the same."
        def keys(name):
            start = CLIENT.index("const %s={" % name)
            return set(re.findall(r"^ (\w+)\(", CLIENT[start:CLIENT.index("\nconst ", start + 5) if name == "EDGES" else CLIENT.index("\nlet T_", start)], re.M))
        block = CLIENT[CLIENT.index("const TOWNS={"):CLIENT.index("// A canopy on four posts")]
        rows = re.findall(r"'([^']*)':\['(\w+)','(\w+)','(\w+)'\]", block)
        self.assertEqual({r[0] for r in rows}, set(re.findall(r"'([^']*)':room_\(", CLIENT)))
        self.assertEqual(len({r[1:] for r in rows}), 33, "two towns share a layout")
        for _, behind, ahead, beside in rows:
            self.assertIn(behind, keys("BEHINDS"))
            self.assertIn(ahead, keys("EDGES"))
            self.assertIn(beside, keys("EDGES"))

    def test_every_room_has_its_own_feature_and_only_the_wall_is_shared(self):
        # Owner, 2026-12-22: the flags, the screens and the leaders board are in
        # every lounge; the hoop, arcade, shelves and the rest only where they fit.
        block = CLIENT[CLIENT.index("const EXTRAS={"):CLIENT.index("const SIZE={")]
        rows = re.findall(r"'([^']*)':\['(\w+)','(\w*)','(\w*)',([\d.]+)[\d.,]*\]", block)
        self.assertEqual({r[0] for r in rows}, set(re.findall(r"'([^']*)':room_\(", CLIENT)))
        self.assertEqual(len({r[1] for r in rows}), 33, "two rooms share a feature")
        corners = [r[2] for r in rows if r[2]]
        self.assertEqual(len(corners), len(set(corners)), "two rooms share a keepsake")
        features = CLIENT[CLIENT.index("const FEATURES={"):CLIENT.index("/* the restroom")]
        sides = CLIENT[CLIENT.index("const SIDES={"):CLIENT.index("const POTS={")]
        pieces = CLIENT[CLIENT.index("const CORNERS={"):CLIENT.index("/* ---------- the one big thing")]
        for _, big, corner, side, _ in rows:
            if big not in ("games", "cabs", "hoop"):
                self.assertIn("\n %s:[" % big, features)
            if corner:
                self.assertIn("\n %s:[" % corner, pieces)
            if side:
                self.assertIn("\n %s(g,b)" % side, sides)
        still = CLIENT[CLIENT.index("function still(g){"):CLIENT.index("/* ---------- what the room shows")]
        for shared in ("wallTeams()", "PICK 'EM LEADERS", "restroom(g);"):
            self.assertIn(shared, still)
        self.assertIn("screen(g);smallTv(g,now);", CLIENT)
        for gone in ("trophies", "gameballs"):
            self.assertNotIn(gone, CLIENT)

    def test_rooms_show_memorabilia_not_cooking(self):
        # Owner, 2026-12-22: no fire grill in the bar; show the region through
        # design, decorations and memorabilia.
        block = CLIENT[CLIENT.index("const CORNERS={"):CLIENT.index("const POTS={")]
        for gone in ("smoker", "stove", "boil", "chile", "oven", "popcorn", "juice", "lobster", "hay", "logs", "crates", "pots"):
            self.assertNotRegex(block, r"(?m)^ %s[:(]" % gone)

    def test_every_room_has_its_own_inside(self):
        block = CLIENT[CLIENT.index("const INSIDE={"):CLIENT.index("const inside=")]
        rows = re.findall(r"'([^']*)':room_\(([^)]*)\)", block)
        self.assertEqual(len(rows), 33)
        self.assertEqual(len({rest for _, rest in rows}), 33, "two rooms share an interior")

    def test_the_drawn_bar_has_its_pictures_and_keeps_real_seat_names(self):
        block = CLIENT[CLIENT.index("const BAKED={"):CLIENT.index("const ALL=[...SEATS]")]
        # The Matchday bar and one for every conference. Each room has its own pictures.
        bars = dict(re.findall(r"^ '([A-Z0-9 -]+)':\['([\w-]+)'", block, re.M))
        leagues = CLIENT[CLIENT.index("const LEAGUES={"):CLIENT.index("const LEAGUE_OF=")]
        self.assertEqual(set(bars), set(re.findall(r"'([A-Z0-9 -]+)':\[(?:'#|null)", leagues)))
        self.assertEqual(len(bars), 32)
        names = [re.search(r"file:'(\w+)'", block).group(1), *bars.values()]
        for part in ("quiet", "pre", "live", "half", "close", "final", "near", "tile"):
            seen = set()
            for name in names:
                picture = ROOT / "assets" / "lounge" / f"{name}-{part}.webp"
                self.assertLess(picture.stat().st_size, 250_000, picture.name)
                seen.add(picture.read_bytes())
            # Drawing two rooms in one run once saved one under the other's name.
            self.assertEqual(len(seen), len(names), part)
        for hall, schools in (("BIG TEN", 18), ("SEC", 16), ("ACC", 18), ("BIG 12", 16), ("BIG EAST", 11), ("AMERICAN", 15), ("MAAC", 13), ("SWAC", 12), ("IVY LEAGUE", 8)):
            flags = re.search(rf"^ '{hall}':\[.*\],'([^']+)'\],$", block, re.M).group(1)
            self.assertEqual(len(flags.split(",")), schools, hall)
        for workflow in ("deploy.yml", "publish-snapshot.yml"):
            self.assertIn("cp assets/lounge/*.webp _site/assets/lounge/", (ROOT / ".github/workflows" / workflow).read_text(encoding="utf-8"))
        # A seat here has to be one the server already knows.
        rows = json.loads(re.search(r"seats:(\[\[.*?\]\]),", block).group(1))
        room = {"t1": 6, "t2": 6, "t3": 6, "t4": 6, "bar": 5, "couch": 3}
        self.assertEqual(len({r[0] for r in rows}), 22)
        for seat, *_ in rows:
            zone, number = seat.split(":")
            self.assertLess(int(number), room[zone], seat)
        # Owner, 2026-12-24: an old room must never show. A picture that fails is asked
        # for again, and a hall without its own bar gets the Matchday bar.
        self.assertNotIn("BROKEN", CLIENT)
        self.assertIn("const b=BAKED[HALL]||BAKED[''];", CLIENT)
        self.assertIn("{barPic(n);kick()}},4000)", CLIENT)

    @unittest.skipUnless(shutil.which("node"), "Node.js is unavailable")
    def test_every_room_is_laid_out_like_a_real_bar(self):
        # Owner, 2026-12-22: nothing in front of the exit, no couch stranded in
        # the middle, and no two rooms on the same plan.
        block = CLIENT[CLIENT.index("const row=(xs,a,b)"):CLIENT.index("const LIGHT={")]
        inside = CLIENT[CLIENT.index("const INSIDE={"):CLIENT.index("const inside=")]
        backs = re.findall(r"""'([^']*)':room_\("\w+","\w+","\w+","(?:chair|rattan)\"""", inside)
        script = block + "const BACKS=%s;" % json.dumps(backs) + r"""
const B=(x,y,w,d,n)=>({x,y,w,d,n}),bad=[],plans=new Set();
const hit=(a,b,m=0)=>a.x<b.x+b.w-.001+m&&b.x<a.x+a.w-.001+m&&a.y<b.y+b.d-.001+m&&b.y<a.y+a.d-.001+m;
// The outline of a piece as it is seen, and whether two outlines cross.
const P=(x,y,z)=>[(x-y)*32,(x+y)*16-z],sil=b=>{const m=.05,x=b.x+m,y=b.y+m,X=b.x+b.w-m,Y=b.y+b.d-m;return[P(x,Y,0),P(X,Y,0),P(X,y,0),P(X,y,b.h),P(x,y,b.h),P(x,Y,b.h)]};
const cross=(a,b)=>![a,b].some(o=>o.some((p,i)=>{const q=o[(i+1)%6],n=[q[1]-p[1],p[0]-q[0]];if(Math.hypot(...n)<1e-6)return false;const f=v=>v.map(t=>t[0]*n[0]+t[1]*n[1]),u=f(a),w=f(b);return Math.max(...u)<=Math.min(...w)+.01||Math.max(...w)<=Math.min(...u)+.01}));
for(const[name,[side,groups,[cx,cy,face],[gx,gy]]]of Object.entries(FLOORS)){
  const E=EXTRAS[name],right=side==='R',bar=right?8.7:.9,T=setTables(groups),say=(...m)=>bad.push([name,...m].join(' '));
  plans.add(JSON.stringify([side,groups,cx]));
  const sofa=face?B(cx,cy,3.1,.85,'sofa'):B(cx,cy,.85,3.1,'sofa'),coffee=face?B(cx+.65,cy+1.9,1.7,.7,'coffee'):B(cx+1.9,cy+.65,.7,1.7,'coffee');
  const fixed=[B(bar,2.2,6.3,.8,'bar'),B(bar-.5,0,7.8,2.199,'back bar'),...setExtras(E).map(([n,...p])=>B(...p,n)),...(E[1]?[B(gx,gy,1.8,.9,'corner')]:[])];
  const solid=[...T.pieces.map(t=>({...t,n:t.kind})),sofa,coffee,...fixed];
  solid.forEach((a,i)=>{if(a.x<0||a.y<0||a.x+a.w>16||a.y+a.d>12)say(a.n,'leaves the room');solid.slice(i+1).forEach(b=>{if(hit(a,b))say(a.n,'overlaps',b.n)})});
  const door=B(12.6,9.4,3.4,2.6,'door');solid.forEach(b=>{if(hit(b,door))say(b.n,'blocks the door')});
  if(face?cy>.6:cx>.6)say('sofa has no wall behind it');
  // Owner, 2026-12-22: "No overlaps!!!" Nothing may touch the sofa, its table
  // or its rug, on the floor or on screen.
  const rug=face?B(cx,cy+1.1,3.1,2):B(cx+1.1,cy,2,3.1),sit=Object.values(T.seats).flat().map(s=>{const back=s.dir<2;if(!s.on.booth)return Object.assign(B(s.x-.32,s.y-.32,.64,.64,'seat'),{h:back&&BACKS.includes(name)?34:18});return Object.assign(s.dir%2?B(s.x-.425,s.y-(back?.42:.26),.85,.68,'booth back'):B(s.x-(back?.42:.26),s.y-.425,.68,.85,'booth back'),{h:back?43:30})});
  const around=[...sit,...T.pieces.map(t=>({...t,n:t.kind,h:36})),...fixed.filter(b=>b.n!=='back bar').map(b=>({...b,h:56}))];
  [{...sofa,h:44},{...coffee,h:28},{...rug,h:0,n:'rug'}].forEach(a=>around.forEach(b=>{if(cross(sil(a),sil(b)))say(b.n,'covers the',a.n)}));
  const way=B(0,E[3]-.05,1.25,1.35,'restroom door');solid.forEach(b=>{if(hit(way,b))say(b.n,'blocks the restroom')});if(E[3]<4&&!right)say('restroom is behind the bar');
  const seats=[...Object.values(T.seats).flat(),...[0,1,2,3,4].map(i=>({x:bar+.7+i*1.2,y:3.65})),...[0,1,2].map(i=>face?{x:cx+.7+i*.85,y:cy+1.35}:{x:cx+1.35,y:cy+.7+i*.85})];
  if(seats.length!==32)say('has',seats.length,'seats');
  seats.forEach(s=>solid.forEach(b=>{if(s.x>b.x-.25&&s.x<b.x+b.w+.25&&s.y>b.y-.25&&s.y<b.y+b.d+.25)say('seat',s.x,s.y,'is inside',b.n)}));
  // Walk from the door: every seat and every game has to be reachable.
  const u=.1,free=(i,j)=>{const x=i*u,y=j*u;return x>.2&&y>.2&&x<15.8&&y<11.8&&!solid.some(b=>x>b.x-.2&&x<b.x+b.w+.2&&y>b.y-.2&&y<b.y+b.d+.2)},seen=new Set(['144,105']),todo=[[144,105]];
  while(todo.length){const[i,j]=todo.pop();[[1,0],[-1,0],[0,1],[0,-1]].forEach(([a,b])=>{const k=(i+a)+','+(j+b);if(!seen.has(k)&&free(i+a,j+b)){seen.add(k);todo.push([i+a,j+b])}})}
  const near=(x,y)=>{for(let i=-3;i<4;i++)for(let j=-3;j<4;j++)if(seen.has((Math.round(x/u)+i)+','+(Math.round(y/u)+j)))return true;return false};
  [...seats,{x:.8,y:E[3]+.62}].forEach(s=>{if(!near(s.x,s.y))say('cannot walk to',s.x,s.y)})}
console.log(JSON.stringify({rooms:Object.keys(FLOORS).length,plans:plans.size,bad}))"""
        out = subprocess.run([shutil.which("node"), "-e", script], capture_output=True, text=True, encoding="utf-8", check=True)
        got = json.loads(out.stdout)
        self.assertEqual(got["bad"], [])
        self.assertEqual((got["rooms"], got["plans"]), (33, 33))
        names = re.findall(r"'([^']*)':room_\(", CLIENT)
        for name in names:
            self.assertIn("'%s':['" % name, block, "no floor plan for this room")

    @unittest.skipUnless(shutil.which("node"), "Node.js is unavailable")
    def test_no_two_lounges_share_a_layout_or_a_wall_set(self):
        block = CLIENT[CLIENT.index("const row=(xs,a,b)"):CLIENT.index("/* ---------- end of floor plans")]
        decor = CLIENT[CLIENT.index("const DECOR={"):CLIENT.index("const signs=(g,p")]
        script = block + decor + r"""
const zone=(x,y)=>(x<5?'left':x<11?'middle':'right')+(y<4?' back':' front'),seen={},bad=[];
for(const[n,[side,groups,[cx,cy]]]of Object.entries(FLOORS)){
  const big=setExtras(EXTRAS[n])[0],k=[side,zone(big[1]+big[3]/2,big[2]+big[4]/2),zone(cx+1,cy+1),groups.map(g=>g[0]).sort().join()].join('|');
  if(seen[k]!==undefined)bad.push(n+' is laid out like '+seen[k]);seen[k]=n}
const used={};for(const[n,d]of Object.entries(DECOR)){if(n!=='MAC'&&d.length!==4)bad.push(n+' has no wall set');
  for(const v of[d[0]&&d[0][1],d[1]&&d[1][0],d[2]&&d[2].join()].filter(Boolean)){if(used[v])bad.push(n+' repeats '+used[v]);used[v]=n}}
console.log(JSON.stringify({rooms:Object.keys(DECOR).sort().join()===Object.keys(FLOORS).sort().join(),bad}))"""
        done = subprocess.run([shutil.which("node"), "-e", script], capture_output=True, text=True, encoding="utf-8", check=True)
        self.assertEqual(json.loads(done.stdout), {"rooms": True, "bad": []})

    @unittest.skipUnless(shutil.which("node"), "Node.js is unavailable")
    def test_the_arcade_games_can_be_played_and_lost(self):
        block = CLIENT[CLIENT.index("/* ---------- the arcade ----------"):CLIENT.index("/* ---------- the cabinet's screen")]
        script = block + r"""
const out={};for(const[k,g]of Object.entries(GAMES)){const s=g.start(),i={dir:0,x:null};let n=0;
 while(!s.over&&s.t<240){if(n++%45===0){g.press&&g.press(s)}else if(n%45===20)g.release&&g.release(s);g.step(s,1/60,i)}
 out[k]={over:!!s.over,ok:Number.isFinite(s.score)&&s.score>=0,sport:g.sport,named:!!(g.name&&g.unit&&g.how),first:g.level(g.start()),later:g.level({...g.start(),score:90,made:40,t:90,wall:6})}}
console.log(JSON.stringify(out))"""
        out = subprocess.run([shutil.which("node"), "-e", script], capture_output=True, text=True, encoding="utf-8", check=True)
        got = json.loads(out.stdout)
        self.assertEqual(set(got), {"kick", "run", "buzz", "board", "stars", "brick", "burger", "plane"})
        for name, game in got.items():
            self.assertTrue(game["over"] and game["ok"] and game["named"], (name, game))
            self.assertEqual(game["first"], 1, name)
            self.assertGreater(game["later"], 3, (name, "never gets harder"))
        self.assertEqual({g["sport"] for g in got.values()}, {"Football", "Basketball", "Arcade"})
        self.assertIn("'arcade'", re.search(r"const POPS=\[[^\]]*\]", CLIENT).group(0))
        cabinet = CLIENT[CLIENT.index("/* ---------- the cabinet's screen"):CLIENT.index("/* ---------- pointer and keys")]
        self.assertEqual(cabinet.count("'arcade2.'"), 2)
        self.assertNotIn("'arcade.'", cabinet, "a best from the easier games is never the one to beat")

    @unittest.skipUnless(shutil.which("node"), "Node.js is unavailable")
    def test_the_arcade_is_hard_but_never_unfair(self):
        block = CLIENT[CLIENT.index("/* ---------- the arcade ----------"):CLIENT.index("/* ---------- the cabinet's screen")]
        script = block + r"""
const out={},DT=1/60;
// Rebound: somebody always under the next ball never drops one.
{const G=GAMES.board,s=G.start();while(!s.over&&s.t<90){const b=s.balls.map(b=>{const T=(-b.vy+Math.sqrt(b.vy*b.vy+300*(110-b.y)))/150;return[T,b.x+b.vx*T]}).filter(b=>b[0]>0).sort((a,b)=>a[0]-b[0])[0];G.step(s,DT,{dir:0,x:b?b[1]:120})}out.board=[s.over||false,s.miss,G.level(s)]}
// Breakaway: a wall of three leaves a gap wide enough, near enough, all the way down.
{const G=GAMES.run;let least=99,far=-9,walls=0;for(let i=0;i<300;i++){const s=G.start();s.t=8+i%60;s.rows=2;s.x=20+i%200;const v=G.speed(s);G.send(s,v);if(s.men.length!==3)continue;walls++;const m=s.men.map(m=>m.x),mid=(m[0]+m[1])/2,secs=112/(v*1.12);least=Math.min(least,Math.abs(m[0]-m[1])-2*4*secs);far=Math.max(far,(Math.abs(mid-s.x)-5)/155-secs)}out.run=[walls,least>28,far<0]}
// Field goal: the wind can always be aimed off, and the green always fits the bar.
{const G=GAMES.kick,worst=[];for(let i=0;i<400;i++){const s=G.next({score:i,miss:0,yards:60,t:i,note:''});worst.push((Math.abs(s.wind0)+s.gust)*1.15<62&&s.need+G.zone(s)<=1&&s.clock-s.t>=5)}out.kick=worst.every(Boolean)}
// Buzzer beater: the hand is down more than half the time.
{const G=GAMES.buzz;let down=0;for(let i=0;i<2000;i++)down+=G.hand({t:i/50,made:16})>64?1:0;out.buzz=down/2000}
// Paper plane: a gap never closes or leaves the screen, and holds its stars.
{const G=GAMES.plane;let ok=true;for(let n=0;n<200;n++){const s=G.start();s.score=n;s.t=n;s.gates=[];G.gate(s,190);for(let i=0;i<300;i++){s.t+=DT;const g=G.slide(s,s.gates[0]);ok=ok&&g.a>=25&&g.b<=134&&g.b-g.a>=39.9}}out.plane=ok}
// Star patrol: a big rock breaks in two. Brick breaker: steel takes two hits, and
// losing one of two balls costs nothing. Burger stack: three perfect drops widen it.
{const G=GAMES.stars,s=G.start();s.wait=1e9;s.rocks=[{x:120,home:120,y:60,big:true,r:14,v:0,pop:0,sway:0,t:0}];s.shots=[{x:120,y:62}];s.fire=9;G.step(s,DT,{dir:0,x:null});out.stars=[s.score,s.rocks.length]}
{const G=GAMES.brick,s=G.start(),q=s.bricks.find(q=>q.hp===2),n=s.bricks.length,hit=()=>{s.t+=1;G.move(s,{x:q.x+13,y:q.y+9,vx:0,vy:-1},60,DT)};hit();const a=s.bricks.length;hit();const b=s.bricks.length;s.t=s.go+1;s.balls=[{x:50,y:90,vx:0,vy:1},{x:50,y:160,vx:0,vy:1}];G.step(s,DT,{dir:0,x:null});out.brick=[n-a,n-b,s.balls.length,s.miss]}
{const G=GAMES.burger,s=G.start();s.pile.push({x:80,w:40,c:0});for(let i=0;i<3;i++){const top=s.pile.at(-1);while(Math.abs(G.at(s)-top.x)>1.5)s.t+=1/400;G.press(s)}out.burger=[s.pile.at(-1).w,s.note]}
console.log(JSON.stringify(out))"""
        done = subprocess.run([shutil.which("node"), "-e", script], capture_output=True, text=True, encoding="utf-8")
        self.assertEqual(done.returncode, 0, done.stderr)
        got = json.loads(done.stdout)
        self.assertEqual(got["board"][:2], [False, 0])
        self.assertGreater(got["run"][0], 100)
        self.assertEqual(got["run"][1:], [True, True])
        self.assertTrue(got["kick"] and got["plane"], got)
        self.assertGreater(got["buzz"], .5)
        self.assertEqual(got["stars"], [1, 2])
        self.assertEqual(got["brick"], [0, 1, 1, 0])
        self.assertEqual(got["burger"], [52, "Wider!"])

    @unittest.skipUnless(shutil.which("node"), "Node.js is unavailable")
    def test_nothing_stands_inside_or_in_the_wrong_order_with_anything_else(self):
        # Owner, 2026-12-23: hay through a barn, a helmet poking out of its shelf.
        root = Path(__file__).resolve().parents[1]
        runs = [subprocess.Popen([shutil.which("node"), str(root / "tests/lounge_clashes.cjs"), str(root / "app-lounge.js"), part],
                                 stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, encoding="utf-8") for part in ("towns", "rooms")]
        for run in runs:
            out, err = run.communicate(timeout=100)
            self.assertEqual(run.returncode, 0, err[-600:])
            self.assertTrue(out.rstrip().endswith("TOTAL 0"), out[-3000:])

    @unittest.skipUnless(shutil.which("node"), "Node.js is unavailable")
    def test_people_move_the_way_a_body_does(self):
        # Knees only fold backwards, a run folds them further than a walk, the
        # cycle joins up without a jump, and nobody runs hunched over.
        block = CLIENT[CLIENT.index("const GAITS={"):CLIENT.index("// Which picture of an action")]
        script = block + r"""
const o={};for(const[k,g]of Object.entries(GAITS)){const s=[...Array(121)].map((_,i)=>[onCurve(g.hip,i/120),onCurve(g.knee,i/120)]);let jump=0;for(let i=1;i<121;i++)jump=Math.max(jump,Math.abs(s[i][0]-s[i-1][0]),Math.abs(s[i][1]-s[i-1][1]));o[k]={least:Math.min(...s.map(v=>v[1])),most:Math.max(...s.map(v=>v[1])),jump,bow:g.bow}}
console.log(JSON.stringify(o))"""
        out = subprocess.run([shutil.which("node"), "-e", script], capture_output=True, text=True, encoding="utf-8", check=True)
        got = json.loads(out.stdout)
        for name, gait in got.items():
            self.assertGreaterEqual(gait["least"], 0, name)
            self.assertLess(gait["jump"], 9, name)
            self.assertLessEqual(gait["bow"], .12, name)
        self.assertGreater(got["run"]["most"], got["walk"]["most"] + 20)

    @unittest.skipUnless(shutil.which("node"), "Node.js is unavailable")
    def test_new_fans_do_not_all_share_one_face(self):
        # Owner, 2026-12-22: "everyone just has the same smile and eyes".
        block = CLIENT[CLIENT.index("const LOOKS={"):CLIENT.index("const mk=(name,team")]
        script = block + r"""
const L=Array.from({length:300},(_,i)=>looksFor('device-'+i)),n=f=>new Set(L.map(f)).size;
console.log(JSON.stringify({bad:L.filter(l=>!cleanLook(l)).length,steady:JSON.stringify(looksFor('a'))===JSON.stringify(looksFor('a')),eyes:n(l=>l.eyesh),mouths:n(l=>l.mouthsh),faces:n(l=>[l.eyesh,l.eyec,l.browsh,l.nosesh,l.mouthsh,l.shape].join())}))"""
        out = subprocess.run([shutil.which("node"), "-e", script], capture_output=True, text=True, encoding="utf-8", check=True)
        got = json.loads(out.stdout)
        self.assertEqual((got["bad"], got["steady"], got["eyes"], got["mouths"]), (0, True, 8, 6))
        self.assertGreater(got["faces"], 290)

    @unittest.skipUnless(shutil.which("node"), "Node.js is unavailable")
    def test_people_outside_keep_to_the_sidewalk_and_crosswalks(self):
        # Owner, 2026-12-22: "they just cross the street jaywalking and such".
        towns = CLIENT[CLIENT.index("const TOWNS={"):CLIENT.index("// A canopy on four posts")]
        talk = CLIENT[CLIENT.index("const BEAT="):CLIENT.index("function murmur(")]
        moves = CLIENT[CLIENT.index("const legsOf="):CLIENT.index("function street(g,now)")]
        script = r"""
const RW=16,RD=12;let ROOM={name:''},GAME=null;const school=x=>x,mk=(name)=>({name,look:{},path:[]});
""" + towns + talk + moves + r"""
const bad=[],heads={};let crossings=0,chats=0;
for(const name of Object.keys(TOWNS)){ROOM={name};const S=newStreet(),[behind,ahead,beside]=TOWNS[name];heads[name]=S.groups.reduce((a,q)=>a+q.in.length,0);let now=1000,last=new Map();
 for(let f=0;f<3000;f++){now+=100;streetMoves(S,.1,now);
  S.groups.forEach((q,n)=>{if(q.wait===2&&q.talk)chats++;q.in.forEach((_,i)=>{const k=q.k-i*q.gap;if(k<0||k>q.len)return;const a=along(q.R,k),x=a.x,y=a.y;
   const near=y>=RD&&y<=RD+1.7&&x<=RW+1.7||x>=RW&&x<=RW+1.7&&y<=RD+1.7&&y>-3.2||y>=-3.2&&y<=-1.6,far=ahead==='road'&&y>=RD+5&&y<=RD+6.6||beside==='road'&&x>=RW+5&&x<=RW+6.6;
   const zx=ahead==='road'&&x>12.6&&x<14.2&&y>RD&&y<RD+6.6,zy=beside==='road'&&y>8.4&&y<10&&x>RW&&x<RW+6.6;if(zx&&y>RD+1.7&&y<RD+5||zy&&x>RW+1.7&&x<RW+5){crossings++;
    const l=S.lanes.find(l=>l.z&&l.ax===(zx?'x':'y'));if(l&&l.s>.3&&l.p<l.z[1]&&l.p+2.5>l.z[0]&&Math.abs((zx?y-RD:x-RW)-2.5)<.9)bad.push([name,'hit',n])}
   if(!near&&!far&&!zx&&!zy)bad.push([name,n,+x.toFixed(1),+y.toFixed(1)])})})}}
const M=CLIENT_MOTES,used=[...TALK,...Object.values(HERE),...Object.values(ALONE)].flat();
console.log(JSON.stringify({heads,bad:bad.slice(0,5),crossings,chats,undrawn:used.filter(m=>!M.includes(m)),towns:Object.values(TOWNS).flatMap(t=>t.slice(1)).filter(k=>!HERE[k]&&k!=='road')}))"""
        block = CLIENT[CLIENT.index("const MOTE={"):CLIENT.index("function moteBubble(")]
        script = script.replace("CLIENT_MOTES", json.dumps(re.findall(r"^ (\w+)\(g", block, re.M)))
        out = subprocess.run([shutil.which("node"), "-e", script], capture_output=True, text=True, encoding="utf-8", check=True)
        got = json.loads(out.stdout)
        self.assertEqual((got["bad"], got["undrawn"], got["towns"]), ([], [], []))
        self.assertGreater(got["crossings"], 0)
        # Owner: "a tiny bit too many NPCs at once ... some kind of math that makes sense".
        self.assertTrue(all(3 <= n <= 7 for n in got["heads"].values()), got["heads"])
        self.assertGreater(got["heads"][""], got["heads"]["SOCON"])  # a city block is busier than a creek
        self.assertGreater(got["chats"], 0)

    def test_every_action_has_its_own_movement(self):
        # Owner, 2026-12-22: "Every actions needs an animation!"
        moves = re.search(r"const MOVES=\{(.*?)\};", CLIENT, re.S).group(1)
        drawn = set(re.findall(r"(?:^|[ ,\n])'?([A-Z][a-z]+(?: [a-z]+)*)'?:(?:t|\(\))=>", moves))
        used = set(re.findall(r"\bact\('([A-Z][\w ]+)'", CLIENT)) | set(re.findall(r"\{k:'([A-Z]\w+)'", CLIENT))
        used |= {name for line in re.findall(r"\.act=([^;]+);", CLIENT) for name in re.findall(r"'([A-Z]\w+)'", line)}
        self.assertGreater(len(used), 12)
        self.assertEqual(used - drawn, set())

    def test_the_swac_lounge_is_about_the_band_not_football_fields(self):
        # Owner, 2026-12-22: "A bunch of football fields?" / "idk if the design hits at all"
        self.assertIn("'SWAC':['main','parade','tailgate']", CLIENT)
        self.assertIn("'SWAC':['risers','bassdrum'", CLIENT)
        self.assertIn("'major','horn','horn','sousa','sousa','snare','snare'", CLIENT)

    def test_no_helper_is_defined_twice(self):
        names = re.findall(r"^(?:async )?function ([\w$]+)", CLIENT, re.M)
        self.assertEqual(sorted({n for n in names if names.count(n) > 1}), [])

    def test_the_restroom_can_be_used(self):
        self.assertIn("if(inWc(p))return toWc();", CLIENT)
        self.assertIn("[d(.8,WC.y+.62),toWc]", CLIENT)
        self.assertIn("if(!p.away)o.push([depth(p)", CLIENT)
        self.assertIn("me.away=0;me.x=.8", CLIENT)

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
        self.assertIn('<div class="lgPage out">', CLIENT)
        self.assertIn("if(!LEADERBOARD_URL||!left&&!JOINED)return;", CLIENT)
        self.assertIn("function chatTick(){if(!JOINED||", CLIENT)
        self.assertIn("if(VIEW!=='lounge'||", CLIENT[CLIENT.index("function presence(){"):])
        # Said once a minute, so it must not spend the day's writes: 100 minutes
        # in the bar would have refused the fan's next pick.
        self.assertEqual(BOARD.count("!readOnly && !chatting && !present && !playing && !await consumeLimit"), 2)
        # Saving a look must not put anyone in a room.
        save = BOARD[BOARD.index("async function loungeSave("):BOARD.index("async function loungePresent(")]
        self.assertNotIn("lounge_at", save)

    def test_a_drink_fills_once_and_worn_items_fit(self):
        # Owner, 2026-12-30: items must move with the hand and fit the body.
        self.assertIn("Pour:t=>Math.min(4,", CLIENT)  # fills and stays full, never up and down
        self.assertIn("Polish:t=>(t/230|0)%4", CLIENT)
        self.assertIn("y0=Math.max(SY-3,chin+1)", CLIENT)  # a scarf starts under the chin
        self.assertIn("if(at(x,y+1)&&at(x,y))", CLIENT)  # glasses end at the head

    def test_animals_are_drawn_like_the_fans(self):
        # Owner, 2026-12-30: "change the animals. I think they run on an old version".
        draw = CLIENT[CLIENT.index("function drawDog("):]
        self.assertIn("Q=BAR?BAR.cell:FULL", draw[:400])  # the fans' own cell size
        self.assertNotIn("DOGTOP", CLIENT)
        # "Make them more mascot related": every pet wears its owner's team colors.
        self.assertIn("teamCols(dog===pup?me.team:dog.team)||HOUSE", draw)
        coats = CLIENT[CLIENT.index("const COAT={"):CLIENT.index("/* Animals are built")]
        kinds = set(re.findall(r'is:"(\w+)"', coats))
        self.assertIn('bird=["eagle",', CLIENT)
        self.assertEqual({k for k in kinds if f'kind==="{k}"' not in CLIENT}, {"gator", "eagle"})  # the last one, and the bird the others vary

    def test_mascots_are_hard_to_earn(self):
        # Owner, 2026-12-30: "harder to attain because the bar will be flooded with animals".
        levels = [int(n) for n in re.findall(r'"pet:\w+": \{ level: (\d+) \}', SERVER)]
        self.assertEqual((len(levels), min(levels), max(levels)), (28, 15, 100))

    def test_the_wall_flies_every_team_in_the_conference(self):
        self.assertIn("const T=wallTeams()", CLIENT)
        # Standings are this season's; the rankings lagged a realignment (2026-12-21).
        self.assertIn("const leagueRowsNow=()=>(g_(()=>DATA.standings)||[])", CLIENT)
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

    def test_lounge_styles_reach_only_the_lounge(self):
        # Its page was once plain "lg", also the "large" of the level ring and
        # profile picture: a visit to the Lounge pushed every level number out
        # of its ring until the site was reloaded (2026-12-23).
        bare = re.sub(r"/\*.*?\*/", "", CSS, flags=re.S)
        for name in set(re.findall(r"\.([A-Za-z][\w-]*)", re.sub(r"\{[^{}]*\}", "{}", bare))):
            if name == "lg":
                self.fail("lounge.css styles the shared class .lg")
        self.assertIn('class="lgPage out"', (ROOT / "app-lounge.js").read_text(encoding="utf-8"))

    def test_nothing_covers_the_room_before_you_join(self):
        # Owner, 2026-12-24: the door sits beside the room, not on top of it.
        script = (ROOT / "app-lounge.js").read_text(encoding="utf-8")
        page = script[script.index('host.innerHTML=`<div class="lgPage out">'):]
        stage, door = page.index('data-lg="stage"'), page.index('data-lg="join"')
        inside = page[stage:door]
        self.assertEqual(inside.count("<div") + 1, inside.count("</div>"))
        self.assertNotIn("lgPop lgJoin", script)

    @unittest.skipUnless(shutil.which("node"), "Node.js is unavailable")
    def test_busy_rooms_come_first_and_show_the_game_and_the_fans(self):
        script = (ROOT / "app-lounge.js").read_text(encoding="utf-8")
        lines = [l for l in script.splitlines() if l.startswith(("const roomOrder=", "const roomNote="))]
        self.assertEqual(len(lines), 2)
        run = "\n".join(lines) + """
const fans=new Map([['SEC',1],['MAC',4]]),live=new Set(['ACC','SEC']);
console.log(JSON.stringify([roomOrder(['A-10','ACC','BIG 12','MAC','SEC'],fans,live,'BIG 12'),roomOrder(['A-10','ACC','MAC'],new Map(),new Set()),
 roomNote(false,true,3),roomNote(true,true,1),roomNote(false,false,1),roomNote(false,false,0)]))"""
        out = subprocess.run(["node", "-e", run], capture_output=True, text=True, encoding="utf-8")
        self.assertEqual(out.returncode, 0, out.stderr)
        self.assertEqual(json.loads(out.stdout), [["MAC", "SEC", "BIG 12", "ACC", "A-10"], ["A-10", "ACC", "MAC"],
            "Live game \u00b7 3 fans", "You are here \u00b7 Live game \u00b7 1 other fan", "1 fan", ""])

    def test_the_screens_game_opens_over_the_room(self):
        script = (ROOT / "app-lounge.js").read_text(encoding="utf-8")
        body = script[script.index("function openScreen()"):].split("\n", 1)[0]
        self.assertIn("openMatchModal(m.id)", body)
        self.assertNotIn("setView", body)

    @unittest.skipUnless(shutil.which("node"), "requires Node")
    def test_the_script_parses(self):
        result = subprocess.run(["node", "--check", str(ROOT / "app-lounge.js")], capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stderr)


if __name__ == "__main__":
    unittest.main()
