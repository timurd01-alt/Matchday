"""Player profiles, chosen names and the Community tab (Build 1211Q).

The owner asked (2026-12-11) for Steam-style profiles where people pick their
own names, with a safeguard against offensive ones. These tests hold the
parts that must not drift: the name filter, the option lists the browser and
server share, and the rule that a profile never exposes its owner id (a device
id is a credential: anyone holding one can pick as that guest).
"""
import json
import pathlib
import re
import shutil
import subprocess
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
PROFILES = (ROOT / "api" / "_profiles.js").read_text(encoding="utf-8")
NAMES = (ROOT / "api" / "_names.js").read_text(encoding="utf-8")
BOARD = (ROOT / "api" / "leaderboard.js").read_text(encoding="utf-8")
ACCOUNTS = (ROOT / "api" / "_accounts.js").read_text(encoding="utf-8")
CLIENT = (ROOT / "app-profile.js").read_text(encoding="utf-8")


def _server_list(name):
    body = PROFILES[PROFILES.index(f"export const {name} = ["):]
    body = body[body.index("[") + 1:body.index("];")]
    return re.findall(r'"([^"]+)"', body)


def _client_keys(name):
    body = CLIENT[CLIENT.index(f"const {name}={{"):]
    body = body[:body.index("};")]
    # Top-level keys only: quoted ('mono-lime':) or bare (none:).
    return re.findall(r"(?:^|[{,]\s*)'?([a-z][a-z0-9-]*)'?:", body)


def _client_keys_upper(name):
    body = CLIENT[CLIENT.index(f"const {name}={{"):]
    body = body[:body.index("};")]
    return re.findall(r"(?:^|[{,])([A-Z]{2}):", body)


def _drawn(const):
    """Ids drawn in one of profile-grounds.js's art tables."""
    art = (ROOT / "profile-grounds.js").read_text(encoding="utf-8")
    body = art[art.index(f"const {const}={{"):]
    return re.findall(r"^  (\w+):\(\)=>", body[:body.index("\n};")], re.M)


class SharedListsTests(unittest.TestCase):
    def test_browser_and_server_offer_the_same_choices(self):
        pairs = {
            "AVATARS": "PROFILE_AVATARS", "FRAMES": "PROFILE_FRAMES",
            "BACKDROPS": "PROFILE_BACKDROPS",
            "SHOWCASES": "PROFILE_SHOWCASES",
            "AURAS": "PROFILE_AURAS", "INKS": "PROFILE_INKS",
        }
        for server, client in pairs.items():
            keys = [k for k in _client_keys(client) if k not in {"label", "kind"}]
            self.assertEqual(keys, _server_list(server), server)
        # Lime is the plain neon frame; every other glow colour is stored.
        self.assertEqual(_client_keys("PROFILE_NEON_COLORS"), ["lime"] + _server_list("NEON_COLORS"))
        self.assertIn('pickFrom(ALL_FRAMES, body?.frame, "none")', PROFILES)

    def test_hometown_lists_match(self):
        server = re.search(r'export const COUNTRIES = "([A-Z ]+)"', PROFILES).group(1)
        client = re.search(r'const PROFILE_COUNTRIES="([A-Z ]+)"', CLIENT).group(1)
        self.assertEqual(server, client)
        states = re.search(r'export const US_STATES = "([A-Z ]+)"', PROFILES).group(1).split()
        self.assertEqual(states, _client_keys_upper("PROFILE_US_STATES"))
        self.assertEqual(len(states), 51)


class ExtrasTests(unittest.TestCase):
    """Build 1229V: earned borders, glows and name styles.

    Owner, 2026-12-24: "make sure people need to work for those".
    """
    CSS = (ROOT / "profile.css").read_text(encoding="utf-8")

    EARNED = ("silver", "bronze", "carbon", "ruby", "emerald", "holo", "ember", "pixel", "football", "basketball", "crest", "ticket", "goalposts", "backboard", "jumbotron", "stadium", "laurel", "ring",
              "corners", "stripes", "hashmarks", "pennants", "letterman", "marquee", "whistle", "checkers", "net", "rope", "steel")

    def test_every_extra_and_newer_border_must_be_earned(self):
        rules = PROFILES[PROFILES.index("export const UNLOCKS = {"):]
        rules = rules[:rules.index("\n};")]
        items = [f"frame:{f}" for f in self.EARNED]
        for kind, name in (("aura", "AURAS"), ("ink", "INKS")):
            items += [f"{kind}:{i}" for i in _server_list(name) if i != "none"]
        self.assertEqual(len(items), 48)
        for item in items:
            self.assertIn(f'"{item}": {{', rules)

    def test_the_server_refuses_an_extra_that_is_not_earned(self):
        api = (ROOT / "api" / "leaderboard.js").read_text(encoding="utf-8")
        self.assertIn("parsed.fields.extras !== undefined) {", api)
        self.assertIn("parsed.fields.extras ?? current.extras);", api)

    def test_every_choice_has_its_look(self):
        drawn = {"pf": _drawn("BORDERS"), "au": _drawn("GLOWS")}
        for prefix, name in (("pf", "FRAMES"), ("au", "AURAS"), ("ink", "INKS")):
            for i in _server_list(name):
                if i != "none":
                    self.assertTrue(re.search(rf"\.{prefix}-{i}\b", self.CSS) or i in drawn.get(prefix, ()), i)

    def test_drawn_looks_match_the_lists(self):
        """The drawn pictures, borders and glows (2026-12-30) each have a drawing and a name."""
        code = "globalThis.window={};" + (ROOT / "profile-grounds.js").read_text(encoding="utf-8")
        for const in ("PICTURES", "BORDERS", "GLOWS"):
            self.assertIn(f"Object.keys({const})", code)
        art = (ROOT / "profile-grounds.js").read_text(encoding="utf-8")
        files = dict(re.findall(r"(\w+):'([\w-]+)'", art[art.index("const PICTURE_FILES={"):art.index("function picture(")]))
        retired = set(re.findall(r"'pic-(\w+)'", re.search(r"const PROFILE_RETIRED=\[(.*?)\]", CLIENT)[1]))
        offered = set(re.findall(r"'pic-(\w+)':\{label:", CLIENT)) - retired
        self.assertEqual(offered, set(files))
        # A fan who wears a retired picture keeps it.
        self.assertEqual(retired, set(_drawn("PICTURES")))
        self.assertEqual({"pic-" + i for i in offered | retired}, {a for a in _server_list("AVATARS") if a.startswith("pic-")})
        self.assertEqual({f + ".webp" for f in files.values()}, {p.name for p in (ROOT / "assets" / "pictures").iterdir()})
        for flow in ("deploy.yml", "publish-snapshot.yml"):
            self.assertIn("cp assets/pictures/*.webp _site/assets/pictures/", (ROOT / ".github" / "workflows" / flow).read_text(encoding="utf-8"))
        self.assertTrue(set(_drawn("BORDERS")) <= set(_server_list("FRAMES")))
        self.assertTrue(set(_drawn("GLOWS")) <= set(_server_list("AURAS")))
        # Every value has to fit its column.
        self.assertLessEqual(max(map(len, _server_list("AVATARS"))), 24)
        self.assertLessEqual(max(map(len, _server_list("BACKDROPS"))), 16)
        self.assertLessEqual(max(len("neon-" + c) for c in _server_list("NEON_COLORS")), 16)


class OwnReadLimitTests(unittest.TestCase):
    """2026-12-17: the owner's profile showed "daily limit reached".

    Loading your own profile is a POST (it carries the device id), so it spent
    the connection's 500-a-day write allowance. Own reads count as reads.
    """

    def test_own_reads_use_the_read_allowance(self):
        api = (ROOT / "api" / "leaderboard.js").read_text(encoding="utf-8")
        self.assertIn('export const OWN_READS = new Set(["profile-mine", "session", "bracket-mine", "debate-topic", "debate-queue", "debate-mine", "lounge-mine", "alerts-mine", "visits", "workshop-mine"]);', api)
        self.assertIn('const reads = req.method === "GET" || OWN_READS.has(String(req.query.action || ""));', api)
        self.assertIn('${reads ? "read" : chatting ? "chat" : present ? "here" : playing ? "play" : "write"}', api)
        self.assertIn("const readOnly = OWN_READS.has(action);", api)


class FanCardTests(unittest.TestCase):
    """Build 1217J: the fan card, class years and showcases that open by level.

    Owner, 2026-12-17: the profile felt like Steam; it should show who someone
    is as a fan, keep a level number beside a class year, make class years
    30-50 levels wide and open more showcases as players climb.
    """

    def test_unlock_tables_match(self):
        server = PROFILES[PROFILES.index("export const UNLOCKS = {"):]
        server = server[:server.index("\n};")]
        client = CLIENT[CLIENT.index("const PROFILE_UNLOCKS={"):]
        client = client[:client.index("};")]
        rule = r"""["']([a-z]+:[a-z]+)["']: ?\{ ?([^}]*?) ?\}"""
        norm = lambda body: {k: re.sub(r"[\s\"']", "", v) for k, v in re.findall(rule, body)}
        self.assertEqual(norm(client), norm(server))
        self.assertGreaterEqual(len(norm(server)), 25)

    def test_showcase_levels_and_class_years_match(self):
        server = re.search(r"export const SHOWCASE_LEVELS = \{([^}]*)\}", PROFILES).group(1)
        client = re.search(r"const PROFILE_SHOWCASE_LEVELS=\{([^}]*)\}", CLIENT).group(1)
        pairs = lambda body: dict((k, int(v)) for k, v in re.findall(r"(\w+): ?(\d+)", body))
        self.assertEqual(pairs(client), pairs(server))
        years = re.findall(r'\["(\w+)", (\d+)\]', PROFILES[PROFILES.index("export const CLASS_YEARS"):PROFILES.index("export function classYear")])
        page = re.findall(r"\{id:'(\w+)',name:'[^']+',from:(\d+)", CLIENT)
        self.assertEqual(page, years)
        self.assertEqual([int(f) for _, f in years], [*range(0, 100, 10), *range(100, 251, 50)])
        # Every rank has its own ring (Build 1230H).
        art = (ROOT / "profile-grounds.js").read_text(encoding="utf-8")
        rings = art[art.index("const RINGS={"):art.index("function ringColor")]
        self.assertEqual(re.findall(r"(\w+):\[", rings), [rank for rank, _ in years])
        self.assertIn("'profile-grounds.js','app-debates.js','app-profile.js'", (ROOT / "index.html").read_text(encoding="utf-8"))
        for flow in ("deploy.yml", "publish-snapshot.yml"):
            self.assertIn(" profile-grounds.js ", (ROOT / ".github" / "workflows" / flow).read_text(encoding="utf-8"))

    @unittest.skipUnless(shutil.which("node"), "node not installed")
    def test_every_ring_draws_and_changes_color(self):
        code = "globalThis.window={};" + (ROOT / "profile-grounds.js").read_text(encoding="utf-8")
        ranks = re.findall(r"\{id:'(\w+)',name:'[^']+',from:(\d+)", CLIENT)
        check = """
const A=window.PROFILE_ART,ranks=%s.map(([id,from])=>({id,from:+from}));
const at=n=>ranks.filter(r=>n>=r.from).pop(),seen=new Map();
for(let n=0;n<=250;n+=10){const s=A.ring(at(n),n);
  if(/NaN|undefined/.test(s)||!s.includes('>'+n+'<'))throw Error('level '+n);
  // Every ten levels look new.
  const look=s.replace('>'+n+'<','').replace(/ y="[^"]*"| font-size="\\d+"/g,'');if(seen.has(look))throw Error(n+' looks like '+seen.get(look));seen.set(look,n)}
const shape=n=>(A.ring(at(n),n).match(/ d="[^"]+/g)||[]).join('');const shapes=new Set(ranks.map(r=>shape(r.from)));if(shapes.size!==ranks.length)throw Error('shapes '+shapes.size);
const c={bg:'#123456',fg:'#ffffff'};
for(const id of %s){if(!A.grounds.includes(id))throw Error('ground '+id);for(const t of [c,null]){const g=A.ground(id,t,t);if(/NaN|undefined/.test(g))throw Error('ground '+id)}}
""" % (json.dumps(ranks), json.dumps(_server_list("BACKDROPS")))
        done = subprocess.run(["node", "-e", code + check], capture_output=True, text=True, timeout=60)
        self.assertEqual(done.returncode, 0, done.stderr[-800:])

    def test_locked_showcases_never_show(self):
        public = PROFILES[PROFILES.index("export function publicProfile"):]
        self.assertIn("showcaseOpen(id, stats.level?.level)", public)
        self.assertIn("!profileShowcaseLock(id,level)).map(id=>[id,profileBlockHTML(id,p,st,mine)])", CLIENT)
        self.assertIn("profileShowcaseLock(id,PROFILE_ME?.stats?.level?.level))return;", CLIENT)

    def test_memories_must_be_the_players_own_graded_picks(self):
        save = PROFILES[PROFILES.index("export async function saveProfile"):]
        save = save[:save.index("if (fields.name_key)")]
        self.assertIn("AND result IS NOT NULL", save)

    def test_another_players_pick_is_never_shown_before_kickoff(self):
        pin = CLIENT[CLIENT.index("function profilePinned("):CLIENT.index("// Right picks, hardest first.")]
        self.assertIn("if(!side&&mine&&p.potw)", pin)
        self.assertIn("if (kickoff > now) return { ...out, hidden: true };", PROFILES)
        for name in ("fanDna", "scoutingReport", "careerSeasons", "seasonDiary", "rivalLastGame"):
            body = PROFILES[PROFILES.index(f"export function {name}("):]
            body = body[:body.index("\n}\n")]
            self.assertIn("result", body, name)

    def test_page_text_is_escaped(self):
        # Everything a fan types: bio, favorite game, notes and caption.
        for snippet in ("${esc(p.bio)}", "${esc(info)}", "${esc(score)}", "${esc(why)}", "${esc(cap)}", "${esc(note||",
                        "${esc(profileShort(a))} vs ${esc(profileShort(b))}", "${esc(teamLetters(a))}"):
            self.assertIn(snippet, CLIENT)


class SectionsTests(unittest.TestCase):
    """Build 1216Z: section switches replace the five Showcase dropdowns."""

    def test_filled_sections_turn_on_and_extras_are_limited(self):
        self.assertIn("if(key==='topTeams'&&v)profileEditAutoShow('top5');", CLIENT)
        self.assertIn("PROFILE_EXTRAS_MAX=4;", CLIENT)
        self.assertIn("!PROFILE_BASE_BLOCKS.includes(id)&&profileExtras().length>=PROFILE_EXTRAS_MAX", CLIENT)

    def test_switched_off_sections_are_not_added_back(self):
        # Every section is drawn from the fan's own list and nowhere else.
        page = CLIENT[CLIENT.index("function profilePageHTML("):CLIENT.index("// ---- Profile page ---")]
        self.assertIn("blocks=p.page.blocks.filter(id=>PROFILE_BLOCKS[id]", page)
        self.assertEqual(CLIENT.count("profileBlockHTML(id,p,st,mine)"), 2)

    def test_a_visitor_never_sees_an_empty_section(self):
        cases = CLIENT[CLIENT.index("const PROFILE_BLOCKS="):CLIENT.index("// ---- Profile page ---")]
        for line in cases.splitlines():
            if "profileWaits('" in line or 'profileWaits("' in line:
                self.assertRegex(line, r"mine\?", line[:80])

    def test_page_choices_match_the_server(self):
        for server, client in (("PAGE_BLOCKS", "PROFILE_BLOCKS"), ("PAGE_SIDES", "PROFILE_SIDES"), ("PAGE_SMALLS", "PROFILE_SMALLS")):
            body = re.search(rf"\b{client}=\{{(.*?)\}}", CLIENT, re.S).group(1)
            self.assertEqual(re.findall(r"(\w+):['\"]", body), _server_list(server), server)
        for server, client in (("PAGE_SMALL_MAX", "PROFILE_SMALL_MAX"), ("OWN_WHY_MAX", "PROFILE_OWN_WHY"), ("NOTE_MAX", "PROFILE_NOTE_MAX")):
            value = re.search(rf"\b{server} = (\d+)", PROFILES).group(1)
            self.assertRegex(CLIENT, rf"\b{client}={value}\b", server)

    @unittest.skipUnless(shutil.which("node"), "requires Node")
    def test_typed_words_on_the_page_are_checked(self):
        script = """
import assert from 'node:assert/strict';
import * as p from './api/_profiles.js';
const own=(more={})=>p.parsePage({blocks:['fav'],own:{a:'Kansas',b:'Memphis',as:'75',bs:'68',when:'Apr 2008',comp:'ncaam',why:'With my dad',...more}});
assert.deepEqual(own().page.own,{a:'Kansas',b:'Memphis',as:75,bs:68,when:'Apr 2008',comp:'ncaam',why:'With my dad'});
for(const bad of [{b:''},{a:'<b>x</b>'},{a:'fuck'},{bs:''},{as:'x'},{when:'yesterday'},{why:'visit spam.com'},{why:'fuck this'},{why:'y '.repeat(70)}])assert.equal(own(bad).field,'own',JSON.stringify(bad));
const note=t=>p.parsePage({blocks:[],notes:{'ncaam:401':t}});
assert.equal(note('Down 16 at the half').page.notes['ncaam:401'],'Down 16 at the half');
for(const bad of ['see spam.com','fuck','z '.repeat(60)])assert.equal(note(bad).field,'memories',bad);
const odd=p.parsePage({blocks:['fav','fav','nope','dna'],side:'x',small:['team','rival','run','next','team']}).page;
assert.deepEqual([odd.blocks,odd.side,odd.small],[['fav','dna'],'calls',['team','rival','run']]);
assert.equal(p.parsePage('x').ok,false);assert.equal(p.readPage('{'),null);
"""
        out = subprocess.run(["node", "--input-type=module", "-e", script], cwd=ROOT, capture_output=True, text=True, encoding="utf-8")
        self.assertEqual(out.returncode, 0, out.stderr[-900:])

    def test_crowd_calls_reach_the_profile(self):
        self.assertIn("stats.calls = crowdCalls(crowd);", PROFILES)
        self.assertIn("const crowd = await crowdRows(db, owner);", PROFILES)
        self.assertIn("case 'calls':return caseCalls(st,mine)", CLIENT)


class TeamBannerTests(unittest.TestCase):
    """Build 1215G: the team-banner profile."""

    def test_change_opens_on_the_favorite_game(self):
        self.assertEqual(CLIENT.count("startProfileEdit('#profFav','sections')"), 2)
        self.assertIn('id="profFav" tabindex="-1"', CLIENT)
        self.assertIn('<select id="profPin"', CLIENT)
        self.assertIn("if(served&&!(Number(x.ts)>(PROFILE_FETCHED.me||0)))continue;", CLIENT)

    def test_pinned_pick_must_be_the_players_own(self):
        save = PROFILES[PROFILES.index("export async function saveProfile"):]
        save = save[:save.index("if (fields.name_key)")]
        self.assertIn("FROM verified_picks WHERE device_id=$1 AND comp=$2 AND match_id=$3", save)
        self.assertIn("[ownerId,", save)

    def test_server_limits_match_the_page(self):
        for server, client in (("SHOWCASE_MAX", "PROFILE_SHOWCASE_MAX"), ("TOP_TEAMS_MAX", "PROFILE_TOP_MAX")):
            value = re.search(rf"export const {server} = (\d+);", PROFILES).group(1)
            self.assertRegex(CLIENT, rf"{client}={value}\b", server)

    def test_team_lists_are_drawn_escaped(self):
        for snippet in ("${esc(profileShort(name))}", '<option value="${esc(n)}"></option>'):
            self.assertIn(snippet, CLIENT)


class PrivacyTests(unittest.TestCase):
    def test_owner_ids_never_leave_the_server(self):
        public = PROFILES[PROFILES.index("export function publicProfile"):]
        self.assertNotIn("owner_id", public)
        players = BOARD[BOARD.index("async function players(db)"):BOARD.index("export default async function handler")]
        mapped = players[players.index("players: rows.rows.map"):]
        self.assertNotIn("owner_id", mapped)
        self.assertNotIn("device_id", mapped)

    def test_profiles_follow_the_account_lifecycle(self):
        self.assertIn('DELETE FROM profiles WHERE owner_id=$1", [ownerKey]', ACCOUNTS)
        self.assertIn("DELETE FROM profiles WHERE owner_id LIKE 'mdx-%' AND last_seen_at < $1", ACCOUNTS)
        self.assertIn("UPDATE profiles p SET owner_id=$1, handle=$2", ACCOUNTS)

    def test_name_changes_are_rationed(self):
        self.assertIn("`rename:${opaqueKey(owner.ownerId)}`, 86400000, 5", BOARD)
        self.assertIn("CREATE UNIQUE INDEX IF NOT EXISTS profiles_name_key_idx", PROFILES)

    def test_players_from_before_profiles_get_one(self):
        schema = PROFILES[PROFILES.index("export async function ensureProfileSchema"):PROFILES.index("const newPublicId")]
        self.assertIn("FROM verified_picks", schema)
        self.assertIn("SELECT device_id, handle, created_at FROM cfp_brackets", schema)
        self.assertIn("ON CONFLICT DO NOTHING", schema)
        # An md5 prefix is ten hex characters, which PUBLIC_ID_RE accepts.
        self.assertIn("substr(md5(random()::text || x.device_id), 1, 10)", schema)
        accounts = ACCOUNTS[ACCOUNTS.index("export async function ensureSchema"):]
        self.assertLess(accounts.index("CREATE TABLE IF NOT EXISTS cfp_brackets"), accounts.index("ensureProfileSchema(db)"))


class PrivateProfileTests(unittest.TestCase):
    """A private profile (Build 1218B) is left off Players and shows others only who it is."""

    def test_players_list_leaves_private_profiles_off(self):
        players = BOARD[BOARD.index("async function players(db)"):]
        players = players[:players.index("LIMIT 200")]
        self.assertIn("AND NOT p.is_private", players)

    def test_another_player_gets_only_name_and_picture(self):
        view = BOARD[BOARD.index("async function viewProfile("):]
        view = view[:view.index("profileStats(")]
        self.assertIn("if (row.is_private) return", view)
        self.assertIn("privateProfile(row,", view)
        body = PROFILES[PROFILES.index("export function privateProfile("):]
        body = body[:body.index("\n}\n")]
        for leak in ("favorite_team", "bio", "stats", "rival_team", "top_teams", "potw", "memories", "home_"):
            self.assertNotIn(leak, body)

    def test_the_setting_is_saved_and_drawn(self):
        self.assertIn("is_private=COALESCE($28::boolean, is_private)", PROFILES)
        self.assertIn('typeof body?.private === "boolean"', PROFILES)
        self.assertIn("if(!mine&&p0.private){", CLIENT)
        self.assertIn("private:!!p.private};", CLIENT)


class PickDifficultyTests(unittest.TestCase):
    """Pick difficulty (Build 1218G): the model's chance on each pick, from the server's own data."""

    def test_chance_is_read_on_the_server_never_sent_by_the_page(self):
        lock = BOARD[BOARD.index("async function lockPick("):BOARD.index("const teamName =")]
        self.assertIn("pickChance(match, pick)", lock)
        self.assertNotIn("body?.chance", lock)
        self.assertNotIn("body.chance", lock)

    def test_backfill_runs_with_the_housekeeping_sweep(self):
        self.assertIn("await fillPickChances(db);", BOARD)
        self.assertIn("pick_chance IS NULL AND result IS NOT NULL", BOARD)

    def test_fan_dna_shows_expected_beside_right(self):
        reads = CLIENT[CLIENT.index("function profileReads("):CLIENT.index("const profileReadPlates")]
        self.assertIn("${o.hits} right, ${Math.round(o.expected||0)} expected", reads)
        for label in ("Mostly favorites", "Mostly underdogs", "Average pick"):
            self.assertIn(label, reads)

    @unittest.skipUnless(shutil.which("node"), "Node.js is unavailable")
    def test_chance_logic(self):
        script = r"""
import assert from 'node:assert/strict';
const base='file://'+process.cwd().replace(/\\/g,'/')+'/';
const p=await import(new URL('./api/_profiles.js', base).href);
const m={engine_pick:{sides:[{is_home:true,model_pct:100},{is_home:false,model_pct:0}]}};
assert.equal(p.pickChance(m,'h'),99); assert.equal(p.pickChance(m,'a'),1);
assert.equal(p.pickChance({pick_pct:{h:58.2,a:41.8}},'a'),41.8); assert.equal(p.pickChance({pick_pct:{h:null}},'h'),null);
assert.equal(p.pickChance({},'h'),null); assert.equal(p.pickChance(m,'d'),null);
const text='x\n  const MATCHDAY_ENGINE_SCORECARD={"sports":{"ncaaf":{"recent":[{"event_name":"Army Black Knights at Navy Midshipmen","starts_at":"2026-12-12T20:00:00Z","selection":"Navy Midshipmen","probability_pct":56}]}}};\n';
const games=p.scorecardChances(text); assert.equal(games.length,1);
assert.equal(p.scorecardChances(text.replace('_ENGINE_','_PLATFORM26_')).length,1); // the site's names before Build 1234B
assert.equal(p.pickChance({platform26_pick:m.engine_pick},'h'),99);
const row={comp:'ncaaf',home:'Navy',away:'Army',kickoff:Date.parse('2026-12-12T20:00:00Z'),pick:'h'};
assert.equal(p.chanceFromScorecard(row,games),56);
assert.equal(p.chanceFromScorecard({...row,pick:'a'},games),44);
assert.equal(p.chanceFromScorecard({...row,home:'Nav'},games),null);
assert.equal(p.chanceFromScorecard({...row,kickoff:row.kickoff+3*86400000},games),null);
const dna=p.fanDna([{pick:'h',result:'h',pick_chance:80},{pick:'a',result:'h',pick_chance:60},{pick:'h',result:'h',pick_chance:null}],null);
assert.deepEqual(dna.odds,{games:2,hits:1,expected:1.4,avg:70});
"""
        import subprocess
        out = subprocess.run(["node", "--input-type=module", "-e", script], cwd=ROOT, capture_output=True, text=True)
        self.assertEqual(out.returncode, 0, out.stderr)


class BackdropTests(unittest.TestCase):
    """Owner, 2026-12-26: basic backdrops, all of them available."""

    def test_every_backdrop_is_drawn_and_free(self):
        art = (ROOT / "profile-grounds.js").read_text(encoding="utf-8")
        body = re.search(r"const GROUNDS=\{(.*?)\};", art, re.S).group(1)
        self.assertEqual(sorted(re.findall(r"(\w+):\[", body)), sorted(_server_list("BACKDROPS")))
        self.assertNotIn("backdrop:", PROFILES[PROFILES.index("export const UNLOCKS = {"):PROFILES.index("export function parseProfileEdit")].split("\n};")[0])
        self.assertNotIn("'backdrop:", CLIENT[CLIENT.index("const PROFILE_UNLOCKS="):CLIENT.index("const PROFILE_BACKDROPS=")].split("\n// Short label")[0])

    def test_trying_one_on_never_saves_it(self):
        peek = CLIENT[CLIENT.index("function profilePeek("):CLIENT.index("function profilePeekEnd(")]
        self.assertNotRegex(peek, r"PROFILE_EDIT(\.|\[)\w+\]?=")
        self.assertIn("PROFILE_PEEK={key,id}", peek)


class PageTests(unittest.TestCase):
    def test_profile_bundle_ships_and_loads_before_startup(self):
        index = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn("'app-profile.js','app-4-features.js'", index)
        self.assertIn('href="profile.css?v=__BUILD__"', index)
        deploy = (ROOT / ".github" / "workflows" / "deploy.yml").read_text(encoding="utf-8")
        self.assertIn("app-profile.js", deploy)
        self.assertIn("profile.css", deploy)

    def test_founder_role_is_assigned_only_by_the_server(self):
        # Owner, 2026-12-12: the founder's profile (Roger Staubach #16).
        self.assertIn('export const ROLES = { "2ecb38c76b": "founder" };', PROFILES)
        public = PROFILES[PROFILES.index("export function publicProfile"):]
        self.assertIn("role: roleFor(profile.public_id)", public)
        self.assertIn("role: roleFor(row.public_id)", BOARD)
        # Nothing a player sends can set a role.
        self.assertNotIn("role", PROFILES[PROFILES.index("export function parseProfileEdit"):PROFILES.index("export async function saveProfile")])
        self.assertIn('"founder"', NAMES[NAMES.index("const RESERVED_WORD"):NAMES.index("const LEET")])
        self.assertIn("const PROFILE_ROLES={founder:'Matchday'}", CLIENT)

    def test_chosen_name_replaces_the_assigned_one(self):
        # Owner, 2026-12-12: a chosen name shows alone, with no
        # "Also known as" line naming the assigned one.
        self.assertNotIn("Also known as", CLIENT)

    def test_accounts_are_marked_beta(self):
        # Owner, 2026-12-12: accounts are in beta testing, and say so.
        self.assertIn('class="betaTag" title="Accounts are in beta testing">Beta<', CLIENT)
        self.assertIn("'Your profile':'Profile'}${ACCOUNTS_BETA_TAG}", CLIENT)
        self.assertIn("Fans${ACCOUNTS_BETA_TAG}", CLIENT)
        core = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
        self.assertIn("<b>Your profile <span class=\"betaTag\"", core)

    def test_typed_and_stored_text_is_escaped(self):
        # Every player-supplied field passes through esc() before it is drawn.
        for field in ("name", "team", "handle", "rival"):
            raw = re.findall(r"\$\{(?:p|me|base|preview)\.%s\}" % field, CLIENT)
            self.assertEqual(raw, [], field)


@unittest.skipUnless(shutil.which("node"), "Node.js is unavailable")
class ServerLogicTests(unittest.TestCase):
    def test_name_filter_levels_and_badges(self):
        script = r"""
import assert from 'node:assert/strict';
const base='file://'+process.cwd().replace(/\\/g,'/')+'/';
const n=await import(new URL('./api/_names.js', base).href);
const p=await import(new URL('./api/_profiles.js', base).href);
const ok=s=>n.checkName(s).ok;
for (const s of ['Timurety','Big Red','Hancock','Dickerson','Analytics','Therapist Tom','Torpedo',
  'Crisis Mode','Raccoon','Cocky Gamecock','Essex','Montenegro',"Sky's Limit",'OkState 4L',"D'Andre",
  'Skunk','Peacock','Coach K','Mississippi','Classy','Sussex']) assert.ok(ok(s), s);
for (const s of ['n1gg3r','N.I.G.G.E.R','niiigger','f4ggot','fagggot','Fag','sh1tposter','FUCKER','kike',
  'K1KE','Hitler Fan','nazi','admin','Matchday Staff','matchday_official','MOD','d1ck','Big Dick 22',
  'cumlord','rapist','kys','1488','White Power','kkkk','r3tard','tr4nny','ab','12345','<b>x</b>',
  'hi\u{1F600}','Bo__b']) assert.ok(!ok(s), s);
assert.equal(n.nameKey('Big Red'), n.nameKey('big_red'));
assert.equal(n.isOffensive('Texas A&M'), false);
// Build 1217J: every level costs 300 XP, grouped into class years.
assert.deepEqual([0,99,100,299,300,600,2960].map(x=>p.levelFor(x).level),[0,0,0,0,1,2,9]);
assert.deepEqual(p.levelFor(37350),{level:124,xp:37350,floor:37200,next:37500});
assert.deepEqual([74999,75000,900000].map(x=>p.levelFor(x).level),[249,250,250]);assert.deepEqual(p.levelFor(75000),{level:250,xp:75000,floor:74700,next:75000});
assert.deepEqual([0,9,10,25,49,50,99,100,149,150,300,499,500,999,1000,2400].map(p.classYear),
  ['walkon','walkon','freshman','sophomore','senior','varsity','allamerican','ringseason','ringseason','captain','collector','collector','collector','collector','collector','collector']);
// Unlock levels kept the XP they asked for under the old curve.
assert.equal(p.UNLOCKS['glow:rainbow'].level*300>=21000,true);
assert.equal(p.lockedReason('frame:emerald',{level:{level:18}}),'Reach level 19 to unlock this.');
assert.equal(p.lockedReason('frame:emerald',{level:{level:19}}),null);
assert.equal(p.longestRun([true,true,false,true,true,true]),3);
const st={picks:30,graded:25,hits:16,bySport:{ncaaf:{graded:20,hits:13},ncaam:{graded:5,hits:3}},bestRun:6,bracket:null,verified:false,createdAt:Date.parse('2026-12-01')};
const edit=p.parseProfileEdit({name:'  Big   Red ',avatar:'nope',frame:'neon',showcases:['form','form','x','team','record','badges'],team:'Texas A&M'});
assert.ok(edit.ok);
assert.equal(edit.fields.display_name,'Big Red');
assert.equal(edit.fields.avatar,'mono-lime');
assert.deepEqual(edit.fields.showcases,['form','team','record','badges']);
// Build 1215G: fields an older page leaves out are left as they are.
for (const k of ['rival_team','top_teams','potw']) assert.equal(edit.fields[k],undefined,k);
const more=p.parseProfileEdit({team:'Texas',rival:'Texas A&M',topTeams:['Texas','Ohio State','texas','Oregon','Georgia','Notre Dame','Alabama'],potw:'ncaaf:401752812'});
assert.ok(more.ok);
assert.equal('tagline' in p.parseProfileEdit({taglines:['homer']}).fields,false);
assert.equal(more.fields.rival_team,'Texas A&M');
assert.equal(more.fields.top_teams,'Texas|Ohio State|Oregon|Georgia|Notre Dame');
assert.equal(more.fields.potw,'ncaaf:401752812');
assert.equal(p.parseProfileEdit({team:'Texas',rival:'texas'}).field,'rival');
assert.equal(p.parseProfileEdit({rival:'Nazi U'}).field,'rival');
assert.equal(p.parseProfileEdit({topTeams:['Texas','<script>']}).field,'topTeams');
assert.equal(p.parseProfileEdit({potw:'nfl:1'}).field,'potw');
assert.equal(p.parseProfileEdit({potw:''}).fields.potw,null);
// The big spot rides in the extras column, and only an earned trophy fits it.
const ex=b=>p.parseProfileEdit(b).fields.extras;
assert.equal(ex({}),undefined);
assert.equal(ex({aura:'fire',ink:'foil',spot:'rivalry'}),'fire|foil|rivalry');
assert.equal(ex({aura:'none',ink:'none',spot:'nonsense|x'}),'none|none');
assert.equal(p.unpackExtras('fire|foil').spot,'');
for(const a of p.AURAS)for(const i of p.INKS)for(const t of [...p.SPOTS,...p.BADGE_IDS])assert.ok(p.packExtras({aura:a,ink:i,spot:t}).length<=40);
assert.equal(p.keepSpot('fire|foil','none|none|teams',false),'fire|foil|teams');
assert.equal(p.keepSpot('fire|foil','none|none|teams',true),'fire|foil');
assert.equal(p.keepSpot(undefined,'none|none|teams',false),undefined);
assert.ok(p.spotLocked('none|none|toppled','none|none',['by-one']));
assert.equal(p.spotLocked('none|none|by-one','none|none',['by-one']),null);
assert.equal(p.spotLocked('none|none|teams','none|none',[]),null);
assert.equal(p.unlockKeys('none','terminal','fire|foil|welcome').length,4);
// Build 1216Z: every section can be on, and best pick / worst miss is
// judged against the crowd on graded games with three or more players.
assert.equal(p.parseShowcases(['record','form','badges','bracket','team','top5','potw','calls']).length,8);
const g=(pick,result,pickers,same,kickoff=1)=>({comp:'ncaaf',home:'Texas',away:'Georgia',pick,result,kickoff,pickers,same});
const calls=p.crowdCalls([g('h','h',10,8),g('a','a',10,2),g('h','a',10,3),g('a','h',10,1,2),g('a','a',2,1),g('h','h',10,1).result?g('h',null,10,1):null].filter(Boolean));
assert.equal(calls.best.share,20);assert.equal(calls.best.pickers,10);
assert.equal(calls.worst.share,10);assert.equal(calls.worst.kickoff,2);
assert.equal(p.crowdCalls([g('a','a',2,1)]),null);
assert.equal(p.crowdCalls([]),null);
// Build 1216X: hometown is a listed country and, in the US only, a state.
assert.equal(p.parseProfileEdit({}).fields.home_country,undefined);
const home=p.parseProfileEdit({homeCountry:'us',homeRegion:'tx'});
assert.equal(home.fields.home_country,'US');assert.equal(home.fields.home_region,'TX');
assert.equal(p.parseProfileEdit({homeCountry:'CA'}).fields.home_region,null);
assert.equal(p.parseProfileEdit({homeCountry:''}).fields.home_country,null);
assert.equal(p.parseProfileEdit({homeCountry:'CA',homeRegion:'TX'}).field,'home');
assert.equal(p.parseProfileEdit({homeCountry:'US',homeRegion:'Austin'}).field,'home');
assert.equal(p.parseProfileEdit({homeCountry:'Texas'}).field,'home');
const rows=[{home:'Texas A&M',away:'Texas',pick:'a',result:'a'},{home:'Texas A&M',away:'LSU',pick:'h',result:'a'},
  {home:'Texas A&M',away:'Auburn',pick:'h',result:null},{home:'Ohio State',away:'Michigan',pick:'h',result:'h'}];
assert.deepEqual(p.rivalRecord(rows,'texas a&m'),{graded:2,hits:1});
assert.equal(p.rivalRecord(rows,null),null);
// A profile stores the full name, a pick the short one (1223H).
assert.deepEqual(p.rivalRecord(rows,'Texas A&M Aggies'),{graded:2,hits:1});
assert.deepEqual(p.rivalRecord(rows,'Texas Longhorns'),{graded:1,hits:1});
assert.ok(p.isTeam('Michigan State Spartans','Michigan State'));assert.ok(!p.isTeam('Michigan State Spartans','Michigan'));
assert.ok(!p.isTeam('Purdue Fort Wayne Mastodons','Purdue'));assert.ok(!p.isTeam('Texas A&M-Corpus Christi Islanders','Texas'));assert.ok(!p.isTeam('Miami (OH) RedHawks','Miami'));assert.ok(!p.isTeam('',''));
assert.equal(p.fanDna(rows,'Ohio State Buckeyes').team.backed,1);
// A pinned pick shows its side only once the game has kicked off.
const row={comp:'ncaaf',pick:'h',result:null,kickoff:2000,home:'Texas',away:'Texas A&M'};
assert.deepEqual(p.pinnedPickView(row,1000),{comp:'ncaaf',home:'Texas',away:'Texas A&M',kickoff:2000,hidden:true});
assert.equal(p.pinnedPickView(row,3000).pick,'h');
assert.equal(p.pinnedPickView(null),null);
assert.ok(!('chance' in p.pinnedPickView({...row,pick_chance:45},1000)));
assert.equal(p.pinnedPickView({...row,pick_chance:45},3000).chance,45);
const bp=(pick,result,chance,kickoff)=>({comp:'ncaam',home:'Duke',away:'Iowa',pick,result,pick_chance:chance,kickoff});
assert.deepEqual(p.boldCalls([bp('h','h',80,1),bp('a','h',10,2),bp('a',null,5,3),bp('a','a',44,4),bp('h','h',null,5)]).map(x=>x.kickoff),[4,1,5]);
assert.equal(p.parseProfileEdit({name:'n1gg3r'}).field,'name');
assert.equal(p.parseProfileEdit({team:'Nazi U'}).field,'team');
const pub=p.publicProfile({owner_id:'mdx-secret123456',public_id:'AbCdEfGhIj',display_name:null,avatar:'team',frame:'none',backdrop:'team',tagline:'none',taglines:'chalk,homer',favorite_team:'Texas',rival_team:'Texas A&M',top_teams:'Texas|Oregon',potw:'ncaaf:1',showcases:'record,top5,potw',created_at:1,last_seen_at:2},'Bo Jackson #3');
assert.equal('taglines' in pub||'tagline' in pub,false);
assert.equal(pub.rival,'Texas A&M');
assert.deepEqual(pub.topTeams,['Texas','Oregon']);
assert.deepEqual(pub.showcases,['record','top5','potw']);
assert.ok(!JSON.stringify(pub).includes('mdx-secret'));
assert.equal(pub.name,'Bo Jackson #3');
// The fan card (Build 1217J).
assert.equal(p.parseProfileEdit({fanSince:'2003'}).fields.fan_since,2003);
assert.equal(p.parseProfileEdit({fanSince:''}).fields.fan_since,null);
assert.equal(p.parseProfileEdit({fanSince:1800}).field,'fanSince');
assert.equal(p.parseProfileEdit({fanSince:'20x3'}).field,'fanSince');
assert.equal(p.parseProfileEdit({fanSince:new Date().getUTCFullYear()+1}).field,'fanSince');
assert.equal(p.parseProfileEdit({}).fields.fan_since,undefined);
assert.equal(p.parseProfileEdit({memories:['ncaaf:1','ncaam:2','ncaaf:1','ncaaf:3','ncaaf:4']}).fields.memories,'ncaaf:1|ncaam:2|ncaaf:3');
assert.equal(p.parseProfileEdit({memories:['nfl:1']}).field,'memories');
assert.equal(p.parseProfileEdit({memories:[]}).fields.memories,'');
assert.ok(p.showcaseOpen('next',0));assert.ok(p.showcaseOpen('record',0));
assert.ok(p.showcaseOpen('dna',0));assert.ok(p.showcaseOpen('diary',0));
assert.ok(!p.showcaseOpen('rivalry',49));assert.ok(p.showcaseOpen('rivalry',50));
const low=p.publicProfile({owner_id:'x',public_id:'AbCdEfGhIj',avatar:'team',frame:'none',backdrop:'team',tagline:'none',showcases:'record,dna,next,rivalry,ring',fan_since:2003,memories:'ncaaf:1',created_at:1,last_seen_at:2},'Bo',{level:{level:40},badges:[]});
assert.deepEqual(low.showcases,['record','dna','next']);
assert.deepEqual(p.publicProfile({owner_id:'x',public_id:'AbCdEfGhIj',showcases:'rivalry',created_at:1,last_seen_at:2},'Bo',{level:{level:70},badges:[]}).showcases,['rivalry']);
assert.deepEqual(p.publicProfile({...low,owner_id:'x',public_id:'AbCdEfGhIj',showcases:'record,form,badges',created_at:1,last_seen_at:2},'Bo').showcases,['next','record','form','badges']);
assert.equal(low.fanSince,2003);assert.deepEqual(low.memories,['ncaaf:1']);
const fr=(home,away,pick,result,kickoff)=>({comp:'ncaaf',home,away,pick,result,kickoff});
const day=Date.parse('2026-10-03T19:00:00Z'),wk=7*86400000;
const games=[fr('Ohio State','Penn State','h','h',day),fr('Michigan','Ohio State','a','a',day+wk),fr('Ohio State','Oregon','a','h',day+2*wk),
  fr('Ohio State','Indiana','h','h',day+3*wk),fr('Texas','Georgia','a','a',day+3*wk),fr('Texas','LSU','h','a',day+4*wk),fr('Texas','Iowa','h','a',day+5*wk),fr('Texas','Utah','h','a',day+5*wk+3600000),fr('Texas','Utah','h',null,day+6*wk)];
const dna=p.fanDna(games,'ohio state',[{pick:'h',result:'h',pickers:10,same:3},{pick:'a',result:'h',pickers:10,same:2},{pick:'h',result:'h',pickers:10,same:9},{pick:'h',result:'h',pickers:2,same:1}]);
assert.deepEqual(dna.team,{games:4,backed:3,hits:3});
assert.deepEqual(dna.crowd,{games:3,against:2,hits:1});
assert.equal(dna.best.team,'Ohio State');assert.equal(dna.best.graded,4);
assert.deepEqual(dna.home,{sided:8,home:5});
assert.equal(p.fanDna([],null).team,null);
const sc=p.scoutingReport(games);
assert.equal(sc.best[0].team,'Ohio State');assert.equal(sc.worst.team,'Texas');
assert.equal(p.scoutingReport([]),null);
assert.deepEqual(p.careerSeasons(games),[{comp:'ncaaf',season:2026,graded:8,hits:4}]);
const diary=p.seasonDiary(games);
assert.equal(diary.comp,'ncaaf');assert.equal(diary.season,2026);
assert.deepEqual(diary.weeks.map(w=>[w.graded,w.hits]),[[1,1],[1,1],[1,0],[2,2],[1,0],[2,0]]);
assert.ok(diary.weeks.every((w,i,a)=>!i||w.start-a[i-1].start===wk));
assert.equal(p.seasonDiary([]),null);
assert.equal(p.rivalLastGame(games,'Michigan').pick,'a');
assert.equal(p.rivalLastGame(games,'Utah').kickoff,day+5*wk+3600000);
assert.equal(p.rivalLastGame(games,null),null);
"""
        path = ROOT / "tests" / "_profiles_check.mjs"
        path.write_text(script, encoding="utf-8")
        try:
            result = subprocess.run(["node", str(path)], cwd=ROOT, capture_output=True, text=True, timeout=60)
        finally:
            path.unlink(missing_ok=True)
        self.assertEqual(result.returncode, 0, result.stderr or result.stdout)



class PicturesAndDescriptionsTests(unittest.TestCase):
    """Build 1216J: uploaded pictures and written descriptions.

    The owner asked (2026-12-16) for players' own pictures with a filter and
    descriptions checked like names. Nobody else sees a picture until the
    founder approves it, and only the founder can approve, remove or block.
    """

    def test_only_approved_pictures_are_served_or_listed(self):
        serve = BOARD[BOARD.index("async function servePicture"):]
        serve = serve[:serve.index("\n}\n")]
        self.assertIn("status='approved'", serve)
        players = BOARD[BOARD.index("async function players(db)"):BOARD.index("export default async function handler")]
        self.assertIn("pp.status = 'approved'", players)
        public = PROFILES[PROFILES.index("export function publicProfile"):]
        self.assertIn('picture.status === "approved" || own', public)

    def test_moderation_is_founder_only_and_checked_on_the_server(self):
        moderate = BOARD[BOARD.index("async function moderate("):]
        self.assertIn("if (!await founderOwner(db, body))", moderate[:200])
        founder = BOARD[BOARD.index("async function founderOwner"):]
        self.assertIn('roleFor(profile.public_id) === "founder"', founder[:400])

    def test_uploads_are_rationed_and_only_the_upload_may_be_large(self):
        upload = BOARD[BOARD.index("async function uploadPicture"):BOARD.index("async function dropPicture")]
        self.assertIn("picture_blocked", upload)
        self.assertIn("`picture:${opaqueKey(owner.ownerId)}`", upload)
        self.assertIn("picture-ip:", upload)
        self.assertIn('{ "picture-upload": 90000, "photo-upload": 205000, "profile-save": 8192 }[String(req.query?.action || "")] || 4096', BOARD)

    def test_pictures_go_with_the_profile(self):
        self.assertIn("REFERENCES profiles(public_id) ON DELETE CASCADE", PROFILES)

    def test_the_page_draws_descriptions_escaped(self):
        self.assertIn("${esc(p.bio)}", CLIENT)
        self.assertIn("${esc(photo)}", CLIENT)
        self.assertRegex(CLIENT, r"PROFILE_BIO_MAX=" + re.search(r"export const BIO_MAX = (\d+);", NAMES).group(1) + r"\b")

    @unittest.skipUnless(shutil.which("node"), "Node.js is unavailable")
    def test_description_filter_and_picture_cleaning(self):
        script = r"""
import assert from 'node:assert/strict';
const base='file://'+process.cwd().replace(/\\/g,'/')+'/';
const n=await import(new URL('./api/_names.js', base).href);
const p=await import(new URL('./api/_profiles.js', base).href);
for (const s of ['Spartans til I die. Saturday is for football!','Big Ten homer, Hancock fan, class hit the books',
  'Love analytics and therapist jokes, St.Louis born','Go Blue! 2026 champs #1','']) assert.ok(n.checkBio(s).ok, s);
for (const s of ['f u c k michigan','sh1t team','what a d1ck','follow me at www.site.com','dm me @timur',
  'call 555 123 4567','add me on discord','n.i.g.g.e.r','fagggot','emoji \u{1F3C8}','x'.repeat(161)]) assert.ok(!n.checkBio(s).ok, s);
assert.match(n.checkBio('dm me @timur').reason, /@handles/);
// A JPEG's segments: start, a camera block (APP1), a 256x256 frame header,
// the scan and the end. Cleaning keeps the image and drops the camera block.
const seg=(m,body)=>Buffer.concat([Buffer.from([0xff,m,(body.length+2)>>8,(body.length+2)&255]),body]);
const frame=(w,h)=>seg(0xc0,Buffer.from([8,h>>8,h&255,w>>8,w&255,1,1,0x11,0]));
const jpeg=(w,h)=>Buffer.concat([Buffer.from([0xff,0xd8]),seg(0xe1,Buffer.from('Exif\0\0GPS secret place')),
  seg(0xfe,Buffer.from('a comment')),frame(w,h),seg(0xda,Buffer.from([1,1,0,0,63,0])),Buffer.alloc(300,7),Buffer.from([0xff,0xd9])]);
const clean=p.cleanJpeg(jpeg(256,256));
assert.ok(clean);
assert.ok(!clean.includes('secret place') && !clean.includes('a comment'));
assert.equal(p.cleanJpeg(jpeg(300,256)),null);
assert.equal(p.cleanJpeg(Buffer.alloc(400,1)),null);
const row={public_id:'AbCdEfGhIj',avatar:'photo',frame:'none',backdrop:'terminal',tagline:'none',showcases:'record',bio:'hi',created_at:1,last_seen_at:1};
const waiting={status:'pending',version:5};
// Uploads are off (1234C): nothing stored is shown, to its owner either, who
// is told only that it is there to delete.
assert.equal(p.FAN_UPLOADS.open,false);
for (const own of [false,true]) {
  const off=p.publicProfile({...row,extras:'none|none|photo',page:JSON.stringify({blocks:['fav','photo'],side:'calls',small:[],own:null,notes:{}})},'h',null,{status:'approved',version:7},own,{status:'approved',version:3,caption:'Hi'});
  assert.deepEqual([off.avatar,off.picture,off.spot,off.photo,off.page.blocks,off.stored],['mono-lime',null,'',undefined,['fav'],own?{picture:true,photo:true}:undefined]);
}
assert.deepEqual([p.privateProfile(row,'h',{status:'approved',version:7}).avatar,p.privateProfile(row,'h',{status:'approved',version:7}).picture],['mono-lime',null]);
assert.ok(!('stored' in p.publicProfile(row,'h',null,null,true)));
p.FAN_UPLOADS.open=true;
assert.equal(p.publicProfile(row,'h',null,waiting).picture,null);
assert.equal(p.publicProfile(row,'h',null,waiting).avatar,'mono-lime');
assert.equal(p.publicProfile(row,'h',null,waiting,true).picture,5);
assert.equal(p.publicProfile(row,'h',null,{status:'approved',version:7}).picture,7);
// The big spot's photo (1229Z): its own size, and unknown to others while it
// waits, or while something else fills the spot.
assert.ok(p.cleanPhoto(jpeg(1200,516)));
assert.ok(!p.cleanPhoto(jpeg(1200,516)).includes('secret place'));
assert.equal(p.cleanPhoto(jpeg(256,256)),null);
assert.equal(p.cleanJpeg(jpeg(1200,516)),null);
const spot={...row,extras:'none|none|photo'},ph=(status,own,r=spot)=>p.publicProfile(r,'h',null,null,own,{status,version:3,caption:'Hi'});
assert.deepEqual([ph('pending',false).spot,ph('pending',false).photo],['',undefined]);
assert.deepEqual([ph('pending',true).spot,ph('pending',true).photo],['photo',{version:3,caption:'Hi',status:'pending'}]);
assert.deepEqual([ph('approved',false).spot,ph('approved',false).photo],['photo',{version:3,caption:'Hi'}]);
assert.equal(ph('approved',false,{...row,extras:'none|none|teams'}).photo,undefined);
assert.equal(p.publicProfile(spot,'h',null).spot,'');
assert.equal(p.privateProfile(spot,'h').photo,undefined);
assert.equal(n.checkCaption(' Senior  night ').caption,'Senior night');
for (const s of ['visit spam.com','dm @me','sh1t team','x'.repeat(41)]) assert.ok(!n.checkCaption(s).ok, s);
assert.equal(p.parseProfileEdit({bio:'dm me @x'}).field,'bio');
assert.equal(p.parseProfileEdit({}).fields.bio,undefined);
// The card line (1223J) meets the same checks, and empty clears it.
assert.equal(p.parseProfileEdit({cardLine:' Go  Green '}).fields.card_line,'Go Green');
assert.equal(p.parseProfileEdit({cardLine:''}).fields.card_line,null);
assert.equal(p.parseProfileEdit({}).fields.card_line,undefined);
assert.equal(p.parseProfileEdit({cardLine:'visit spam.com'}).field,'cardLine');
assert.equal(p.parseProfileEdit({cardLine:'x'.repeat(31)}).field,'cardLine');
assert.equal(p.publicProfile({...row,card_line:'Go Green'},'Bo').cardLine,'Go Green');
"""
        path = ROOT / "tests" / "_pictures_check.mjs"
        path.write_text(script, encoding="utf-8")
        try:
            result = subprocess.run(["node", str(path)], cwd=ROOT, capture_output=True, text=True, timeout=60)
        finally:
            path.unlink(missing_ok=True)
        self.assertEqual(result.returncode, 0, result.stderr or result.stdout)


class SpotPhotoTests(unittest.TestCase):
    """Build 1229Z: the fan's own photo in the big spot (owner: "Build it")."""

    def body(self, name):
        part = BOARD[BOARD.index(f"async function {name}("):]
        return part[:part.index("\n}\n")]

    def test_only_an_approved_photo_in_use_on_a_public_profile_is_served(self):
        serve = self.body("servePhoto")
        for rule in ("ph.status='approved'", "NOT p.is_private", "LIKE '%|photo'"):
            self.assertIn(rule, serve)

    def test_uploads_are_checked_and_rationed_like_pictures(self):
        upload = self.body("uploadPhoto")
        for rule in ("profile.picture_blocked", "checkCaption(", "cleanPhoto(", "photo-ip:", '=== "founder" ? "approved" : "pending"'):
            self.assertIn(rule, upload)
        # Build 1230A: stored as waiting first, so a check that dies leaves it waiting.
        self.assertLess(upload.index("INSERT INTO profile_photos"), upload.index("photoLooksClean(jpeg)"))
        self.assertIn("AND version=$2 AND status='pending' AND reported_at IS NULL", upload)

    def test_a_report_hides_a_photo_nobody_has_looked_at(self):
        self.assertIn("status=CASE WHEN auto_ok THEN 'pending' ELSE status END", self.body("reportPhoto"))
        self.assertIn("status='approved', auto_ok=false", self.body("moderate"))

    def test_the_server_has_the_filter_it_runs(self):
        import json
        config = json.loads((ROOT / "vercel.json").read_text(encoding="utf-8"))["functions"]["api/leaderboard.js"]
        self.assertEqual(config["includeFiles"], "assets/nsfw/**")
        self.assertGreater(config["maxDuration"], 40)
        self.assertIn("!/assets/nsfw\n", (ROOT / ".vercelignore").read_text(encoding="utf-8"))
        # It stays on this server.
        self.assertNotRegex((ROOT / "api" / "_review.js").read_text(encoding="utf-8"), r"https?://|fetch\(")

    def test_approval_is_for_the_photo_that_was_looked_at(self):
        self.assertIn("WHERE public_id=$1 AND version=$3", self.body("moderate"))
        self.assertIn("pid,act,kind,version}", CLIENT)

    def test_client_and_server_agree_on_size_and_caption(self):
        self.assertIn("crop.wide?1200:256;c.height=crop.wide?516:256", CLIENT)
        self.assertIn("PHOTO_WIDTH = 1200;\nexport const PHOTO_HEIGHT = 516;", PROFILES)
        self.assertIn("PROFILE_CAPTION_MAX=40;", CLIENT)
        self.assertIn("CAPTION_MAX = 40;", NAMES)
        self.assertIn("esc(cap||'My photo')", CLIENT)

    def test_the_privacy_page_says_uploads_are_off(self):
        legal = (ROOT / "legal.html").read_text(encoding="utf-8")
        for words in ("Uploading your own pictures and photos is turned off for everyone", "no longer shown on the site",
                      "keep them privately in our database until they are removed", "deleted with your profile"):
            self.assertIn(words, legal)
        for promise in ("You can upload your own", "pictures can be uploaded a day", "with the Report link"):
            self.assertNotIn(promise, legal)


class UploadsOffTests(unittest.TestCase):
    """Fans' own pictures and photos are off (owner, 2026-12-30; Build 1234C)."""

    def test_the_server_refuses_before_it_reads_anything(self):
        for name in ("uploadPicture", "uploadPhoto"):
            start = BOARD.index(f"async function {name}(db, body, req) {{\n")
            self.assertTrue(BOARD[start:].split("\n")[1].startswith("  if (!FAN_UPLOADS.open) return { status: 403,"), name)
        for name in ("servePicture", "servePhoto"):
            start = BOARD.index(f"async function {name}(db, req, res) {{\n")
            self.assertTrue(BOARD[start:].split("\n")[1].startswith("  if (!FAN_UPLOADS.open) return res.status(404)"), name)

    @unittest.skipUnless(shutil.which("node"), "Node.js is unavailable")
    def test_every_upload_is_refused_with_plain_words(self):
        cut = lambda name: BOARD[BOARD.index(f"async function {name}("):].split("\n}\n")[0] + "\n}\n"
        script = ("const FAN_UPLOADS={open:false},UPLOADS_OFF=" + re.search(r'UPLOADS_OFF = (".*?");', PROFILES).group(1) + ";\n"
                  + "".join(map(cut, ("uploadPicture", "uploadPhoto", "servePicture", "servePhoto"))) + """
const assert=require('assert'),db={query(){throw Error('the database was asked')}};
const res={status(c){this.code=c;return this},json(v){this.body=v;return this}};
(async()=>{
  for(const [fn,body] of [[uploadPicture,{image:'x'}],[uploadPhoto,{image:'x'}],[uploadPhoto,{caption:'words only'}]]){
    const r=await fn(db,body,{});assert.equal(r.status,403);assert.equal(r.payload.error,'Picture and photo uploads are off right now.')}
  for(const fn of [servePicture,servePhoto]){await fn(db,{query:{id:'AbCdEfGhIj'}},res);assert.equal(res.code,404)}
})().catch(e=>{console.error(e);process.exit(1)});""")
        done = subprocess.run(["node", "-"], input=script, capture_output=True, text=True, encoding="utf-8")
        self.assertEqual(done.returncode, 0, done.stderr)

    def test_page_and_server_agree_and_nothing_offers_an_upload(self):
        server = re.search(r"export const FAN_UPLOADS = \{ open: (true|false) \};", PROFILES).group(1)
        self.assertIn(f"const PROFILE_UPLOADS_OPEN={server};", CLIENT)
        self.assertIn("if(!PROFILE_UPLOADS_OPEN)delete PROFILE_BLOCKS.photo;", CLIENT)
        self.assertIn("${PROFILE_UPLOADS_OPEN?profilePhotoField(base,fieldErr):''}", CLIENT)
        self.assertIn("PROFILE_UPLOADS_OPEN&&kind==='photo'?", CLIENT)
        for name in ("qa.html", "app-learn.js"):
            self.assertNotRegex((ROOT / name).read_text(encoding="utf-8"), r"(?i)upload|big photo", name)

    def test_every_list_draws_the_built_in_avatar_instead(self):
        lounge = (ROOT / "api" / "_lounge.js").read_text(encoding="utf-8")
        self.assertEqual(BOARD.count("shownAvatar(row.avatar, shownPicture("), 2)
        self.assertEqual(lounge.count("shownAvatar(row.avatar, shownPicture("), 1)
        for text in (BOARD, lounge):
            self.assertNotRegex(text, r"picture: (row\.picture_version|version) \?")

    def test_no_trophy_or_level_needs_a_picture(self):
        rules = (ROOT / "api" / "_trophies.js").read_text(encoding="utf-8")
        self.assertNotRegex(rules, r"profile_pictures|profile_photos|has_picture")
        level = PROFILES[PROFILES.index("export async function profileStats("):]
        self.assertNotRegex(level[:level.index("\n}\n")], r"(?i)picture|photo")


class PictureFilterTests(unittest.TestCase):
    """Build 1216P: the automatic picture check (NSFWJS, MIT) the owner
    approved downloading on 2026-12-16. It runs on the player's device, so it
    is a first pass only; the founder's approval stays the real gate."""

    NSFW = ROOT / "assets" / "nsfw"

    def test_files_are_complete_and_published(self):
        import json
        model = json.loads((self.NSFW / "model" / "model.json").read_text(encoding="utf-8"))
        sizes = {"float32": 4, "int32": 4, "uint8": 1, "uint16": 2}
        expected = 0
        for group in model["weightsManifest"]:
            self.assertEqual(group["paths"], ["group1-shard1of1.bin"])
            for w in group["weights"]:
                count = 1
                for d in w["shape"]:
                    count *= d
                dtype = (w.get("quantization") or {}).get("dtype") or w["dtype"]
                expected += count * sizes[dtype]
        self.assertEqual((self.NSFW / "model" / "group1-shard1of1.bin").stat().st_size, expected)
        self.assertIn("MIT License", (self.NSFW / "LICENSE.txt").read_text(encoding="utf-8"))
        # Both workflows assemble and publish the site; each must ship the files.
        for workflow in ("deploy.yml", "publish-snapshot.yml"):
            text = (ROOT / ".github" / "workflows" / workflow).read_text(encoding="utf-8")
            for name in ("assets/nsfw/nsfwjs.min.js", "assets/nsfw/LICENSE.txt",
                         "assets/nsfw/model/model.json", "assets/nsfw/model/group1-shard1of1.bin"):
                self.assertIn(name, text, workflow)

    def test_filter_loads_from_the_site_only_when_a_picture_is_picked(self):
        self.assertIn("s.src='assets/nsfw/nsfwjs.min.js'", CLIENT)
        self.assertIn("nsfwjs.load('assets/nsfw/model/model.json'", CLIENT)
        index = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertNotIn("nsfwjs", index)
        save = CLIENT[CLIENT.index("async function profileSaveAdjusted"):]
        save = save[:save.index("\n}\n")]
        self.assertLess(save.index("profilePictureFlagged(image)"), save.index("lbPost('picture-upload'"))


class CancelTests(unittest.TestCase):
    def test_a_locked_choice_comes_off_and_the_editor_can_be_cancelled(self):
        js = (ROOT / "app-profile.js").read_text(encoding="utf-8")
        css = (ROOT / "profile.css").read_text(encoding="utf-8")
        self.assertIn('onclick="profilePeekEnd()">Take off</button>', js)
        self.assertIn("ev.key==='Escape'&&PROFILE_EDIT&&PROFILE_PEEK)profilePeekEnd()", js)
        self.assertIn('<div class="profEditBar"><button type="button" class="profBtn ghost" onclick="cancelProfileEdit()">Cancel</button>', js)
        # The bar stays on screen: a hidden (not clipped) ancestor would stop it.
        self.assertIn(".profEditFoot{position:sticky;bottom:-40px;", css)
        # Minus the page's bottom padding at each width, or Save falls off screen.
        page = (ROOT / "styles.css").read_text(encoding="utf-8")
        self.assertIn("overflow-y:auto;padding:16px 18px 40px}", page)
        for width, padding, bottom in ((920, "12px", 12), (700, "12px 10px 28px", 28)):
            self.assertRegex(page, rf"@media\(max-width:{width}px\)\{{[^@]*\.content\{{padding:{padding}\}}")
            self.assertIn(f"@media (max-width:{width}px){{.profEditFoot{{bottom:-{bottom}px}}}}", css)

    def test_every_part_of_the_editor_is_on_a_tab(self):
        js = (ROOT / "app-profile.js").read_text(encoding="utf-8")
        editor = js[js.index("function profileLookHTML("):js.index("function profileAccountHTML(")]
        for part in ("profNameInput", "profBioInput", "profileEditHome(", "'team'", "'rival'", "'fanSince'", "'memories'",
                     "profPin", "profileFavForm(", "profilePhotoField(", "profileEditSmall", "'topTeams'", "profPrivateOn", "profileAccountHTML()", "profilePictureField(base)", "profileEditSection(",
                     "profileEditBadge(", "profBadgesOn"):
            self.assertIn(part, editor)
        slots = re.search(r"const PROFILE_SLOTS=\{([^}]*)\}", js).group(1)
        for key in ("avatar", "frame", "neonColor", "aura", "ink", "backdrop"):
            self.assertIn(f"{key}:", slots)

    def test_the_editor_clips_without_scrolling(self):
        css = (ROOT / "profile.css").read_text(encoding="utf-8")
        self.assertIn(".prof:has(.profEditor){overflow:clip}", css)


class PictureAdjusterTests(unittest.TestCase):
    """Build 1216R: players frame their picture (drag and zoom) before it is
    sent; nothing leaves the device until Save, and the framed square is what
    is cropped."""

    def test_picking_opens_the_adjuster_and_only_save_uploads(self):
        pick = CLIENT[CLIENT.index("async function profilePickPicture"):]
        pick = pick[:pick.index("\n}\n")]
        self.assertNotIn("lbPost(", pick)
        self.assertIn("PROFILE_PIC_ADJUST=a", pick)
        save = CLIENT[CLIENT.index("async function profileSaveAdjusted"):]
        save = save[:save.index("\n}\n")]
        self.assertIn("profilePictureJpeg(a.file,crop)", save)
        self.assertLess(save.index("profilePictureFlagged(image)"), save.index("lbPost('photo-upload'"))
        self.assertLess(save.index("profilePictureFlagged(image)"), save.index("lbPost('picture-upload'"))

    def test_the_adjuster_works_without_a_mouse(self):
        self.assertIn('onkeydown="profilePicKey(event)"', CLIENT)
        self.assertIn('id="profPicZoom" type="range"', CLIENT)
        self.assertIn("touch-action:none", (ROOT / "profile.css").read_text(encoding="utf-8"))

if __name__ == "__main__":
    unittest.main()
