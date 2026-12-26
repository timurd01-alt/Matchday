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


class SharedListsTests(unittest.TestCase):
    def test_browser_and_server_offer_the_same_choices(self):
        pairs = {
            "AVATARS": "PROFILE_AVATARS", "FRAMES": "PROFILE_FRAMES",
            "BACKDROPS": "PROFILE_BACKDROPS", "TAGLINES": "PROFILE_TAGLINES",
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

    def test_every_badge_the_server_awards_has_a_name_in_the_page(self):
        awarded = re.findall(r'\["([a-z-]+)", ', PROFILES[PROFILES.index("export function badgesFor"):])
        self.assertGreaterEqual(len(awarded), 8)
        badges = CLIENT[CLIENT.index("const PROFILE_BADGES={"):CLIENT.index("const PROFILE_ICON_PATHS")]
        for badge in awarded:
            self.assertRegex(badges, rf"['\s{{]'?{re.escape(badge)}'?:\{{name:", badge)


class ExtrasTests(unittest.TestCase):
    """Build 1229V: shaped borders, glows and name styles.

    Owner, 2026-12-24: "make sure people need to work for those".
    """
    CSS = (ROOT / "profile.css").read_text(encoding="utf-8")

    def shaped(self):
        return re.findall(r"'(\w+)'", re.search(r"PROFILE_SHAPED=new Set\(\[(.*?)\]", CLIENT).group(1))

    def test_every_extra_and_shaped_border_must_be_earned(self):
        rules = PROFILES[PROFILES.index("export const UNLOCKS = {"):]
        rules = rules[:rules.index("\n};")]
        items = [f"frame:{f}" for f in self.shaped()]
        for kind, name in (("aura", "AURAS"), ("ink", "INKS")):
            items += [f"{kind}:{i}" for i in _server_list(name) if i != "none"]
        self.assertEqual(len(items), 22)
        for item in items:
            self.assertIn(f'"{item}": {{', rules)

    def test_the_server_refuses_an_extra_that_is_not_earned(self):
        api = (ROOT / "api" / "leaderboard.js").read_text(encoding="utf-8")
        self.assertIn("parsed.fields.extras !== undefined) {", api)
        self.assertIn("parsed.fields.extras ?? current.extras);", api)

    def test_every_choice_has_its_look_and_every_picture_ships(self):
        for frame in self.shaped():
            self.assertIn(f".sf-{frame}{{--cut:", self.CSS)
        for prefix, name in (("au", "AURAS"), ("ink", "INKS")):
            for i in _server_list(name):
                if i != "none":
                    self.assertRegex(self.CSS, rf"\.{prefix}-{i}\b")
        for file in set(re.findall(r"url\((assets/extras/[^)]+)\)", self.CSS)):
            self.assertTrue((ROOT / file).is_file(), file)
        deploy = (ROOT / ".github" / "workflows" / "deploy.yml").read_text(encoding="utf-8")
        self.assertIn("cp assets/extras/*.webp _site/assets/extras/", deploy)


class OwnReadLimitTests(unittest.TestCase):
    """2026-12-17: the owner's profile showed "daily limit reached".

    Loading your own profile is a POST (it carries the device id), so it spent
    the connection's 500-a-day write allowance. Own reads count as reads.
    """

    def test_own_reads_use_the_read_allowance(self):
        api = (ROOT / "api" / "leaderboard.js").read_text(encoding="utf-8")
        self.assertIn('export const OWN_READS = new Set(["profile-mine", "session", "bracket-mine", "debate-topic", "debate-queue", "debate-mine", "lounge-mine", "alerts-mine", "visits"]);', api)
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
        self.assertEqual([int(f) for _, f in years], [*range(0, 100, 10), *range(100, 400, 50), *range(400, 1001, 100)])
        # Every rank has its own insignia (Build 1230B).
        art = (ROOT / "profile-insignia.js").read_text(encoding="utf-8")
        for rank, _ in years:
            self.assertRegex(art, r"\n    " + rank + r":\(?n")
        self.assertIn("'profile-insignia.js','app-debates.js','app-profile.js'", (ROOT / "index.html").read_text(encoding="utf-8"))
        for flow in ("deploy.yml", "publish-snapshot.yml"):
            self.assertIn(" profile-insignia.js ", (ROOT / ".github" / "workflows" / flow).read_text(encoding="utf-8"))
        self.assertRegex(CLIENT, r"PROFILE_FOIL_LEVEL=" + re.search(r"export const FOIL_LEVEL = (\d+);", PROFILES).group(1) + r"\b")

    @unittest.skipUnless(shutil.which("node"), "node not installed")
    def test_every_insignia_draws_and_changes_color(self):
        code = (ROOT / "profile-insignia.js").read_text(encoding="utf-8")
        ranks = re.findall(r"\{id:'(\w+)',name:'[^']+',from:(\d+)", CLIENT)
        check = """
const ranks=%s.map(([id,from])=>({id,from:+from}));
const at=n=>ranks.filter(r=>n>=r.from).pop(),seen=new Map();
for(let n=0;n<=2100;n+=10){const r=at(n),s=PROFILE_INSIGNIA.svg(r,n,String(n));
  if(/NaN|undefined|SHADOW/.test(s)||!s.includes('>'+n+'<'))throw Error('level '+n);
  const look=PROFILE_INSIGNIA.image(r,n);if(!look.startsWith('data:image/svg+xml,'))throw Error('picture');
  const last=seen.get(look);if(last!==undefined&&n<1000)throw Error(n+' looks like '+last);seen.set(look,n)}
// 10 below 100, a color every 10 levels to 1,000, every 100 to the last at 2,000.
if(seen.size!==10+90+11)throw Error('looks '+seen.size);
""" % json.dumps(ranks)
        done = subprocess.run(["node", "-e", code + check], capture_output=True, text=True, timeout=60)
        self.assertEqual(done.returncode, 0, done.stderr[-800:])

    def test_locked_showcases_never_show(self):
        public = PROFILES[PROFILES.index("export function publicProfile"):]
        self.assertIn("showcaseOpen(id, stats.level?.level)", public)
        self.assertIn("profileShowcaseLock(k,lv)?''", CLIENT)
        self.assertIn("profileShowcaseLock(id,PROFILE_ME?.stats?.level?.level))return;", CLIENT)

    def test_memories_must_be_the_players_own_graded_picks(self):
        save = PROFILES[PROFILES.index("export async function saveProfile"):]
        save = save[:save.index("if (fields.name_key)")]
        self.assertIn("AND result IS NOT NULL", save)

    def test_another_players_pick_is_never_shown_before_kickoff(self):
        pin = CLIENT[CLIENT.index("function profilePinned("):CLIENT.index("// What kind of fan:")]
        self.assertIn("if(!side&&mine&&p.potw)", pin)
        self.assertIn("if (kickoff > now) return { ...out, hidden: true };", PROFILES)
        for name in ("fanDna", "scoutingReport", "careerSeasons", "seasonDiary", "rivalLastGame"):
            body = PROFILES[PROFILES.index(f"export function {name}("):]
            body = body[:body.index("\n}\n")]
            self.assertIn("result", body, name)

    def test_fan_card_text_is_escaped(self):
        for snippet in ("${esc(homeShort(p.team))} fan", "esc(String(p.fanSince))", "${esc(PROFILE_TAGLINES[id])}",
                        "${esc(x.away)} at ${esc(x.home)}"):
            self.assertIn(snippet, CLIENT)


class SectionsTests(unittest.TestCase):
    """Build 1216Z: section switches replace the five Showcase dropdowns."""

    def test_editor_uses_switches_and_filled_sections_turn_on(self):
        self.assertIn("function profileSectionsHTML(e)", CLIENT)
        self.assertNotIn("Showcase ${i+1}", CLIENT)
        self.assertIn("if(key==='topTeams'&&v)profileEditAutoShow('top5');", CLIENT)

    def test_switched_off_sections_are_not_added_back(self):
        # Every chosen section is drawn from the player's own list and nowhere else.
        page = CLIENT[CLIENT.index("function renderProfile("):]
        self.assertIn("on=k=>shown.includes(k)&&!profileShowcaseLock(k,lv)", page)
        for section in ("rivalry", "memories", "bracket"):
            self.assertIn(f"on('{section}')", page)

    def test_a_visitor_never_sees_an_empty_section(self):
        cases = CLIENT[CLIENT.index("function profilePanel("):CLIENT.index("// ---- Profile page ---")]
        for line in cases.splitlines():
            if "profEmpty" in line:
                self.assertRegex(line, r"mine\?", line[:80])

    def test_every_backdrop_has_a_palette(self):
        backdrops = re.search(r"const PROFILE_BACKDROPS=\{(.*?)\};", CLIENT, re.S).group(1)
        palettes = re.search(r"const PROFILE_PALETTES=\{(.*?)\};", CLIENT, re.S).group(1)
        self.assertEqual(set(re.findall(r"(\w+):'", backdrops)) - {"team"}, set(re.findall(r"(\w+):\[", palettes)))

    def test_the_big_spot_choices_match_the_server(self):
        client = re.search(r"const PROFILE_SPOTS=\{(.*?)\};", CLIENT).group(1)
        server = re.search(r"export const SPOTS = \[(.*?)\];", PROFILES).group(1)
        self.assertEqual(set(re.findall(r"(\w+):'", client)) - {"game", "trophy"}, set(re.findall(r'"(\w+)"', server)))

    def test_the_big_spot_is_not_repeated_below(self):
        page = CLIENT[CLIENT.index("function renderProfile("):]
        self.assertIn("spot.key!=='rival'?caseRivalry(", page)
        self.assertIn("spot.key==='trophy'?p.spot:''", page)
        self.assertIn("on('bracket')&&spot.key!=='bracket'?", page)
        self.assertIn("spot.key==='teams'&&(k==='team'||k==='top5')", page)

    def test_crowd_calls_reach_the_profile(self):
        self.assertIn("stats.calls = crowdCalls(crowd);", PROFILES)
        self.assertIn("const crowd = await crowdRows(db, owner);", PROFILES)
        self.assertIn("k==='calls'?caseCalls(st,mine)", CLIENT)


class TeamBannerTests(unittest.TestCase):
    """Build 1215G: the team-banner profile."""

    def test_change_opens_on_the_big_spot(self):
        # It opened at the Name box, with the picker off screen below (1223L).
        self.assertIn("startProfileEdit('.pkSpot [aria-pressed=true]')", CLIENT)
        self.assertEqual(CLIENT.count("startProfileEdit('"), 1)
        self.assertIn('<select id="profPin"', CLIENT)
        self.assertIn("if(served&&!(Number(x.ts)>(PROFILE_FETCHED.me||0)))continue;", CLIENT)

    def test_pinned_pick_must_be_the_players_own(self):
        save = PROFILES[PROFILES.index("export async function saveProfile"):]
        save = save[:save.index("if (fields.name_key)")]
        self.assertIn("FROM verified_picks WHERE device_id=$1 AND comp=$2 AND match_id=$3", save)
        self.assertIn("[ownerId,", save)

    def test_server_limits_match_the_page(self):
        for server, client in (("SHOWCASE_MAX", "PROFILE_SHOWCASE_MAX"), ("TAGLINE_MAX", "PROFILE_TAGLINE_MAX"),
                               ("TOP_TEAMS_MAX", "PROFILE_TOP_MAX")):
            value = re.search(rf"export const {server} = (\d+);", PROFILES).group(1)
            self.assertRegex(CLIENT, rf"{client}={value}\b", server)

    def test_team_lists_are_drawn_escaped(self):
        for snippet in ("${esc(profileShort(name))}", "${esc(homeShort(p.rival))}", "${esc(homeShort(p.team))}"):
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
        self.assertIn("is_private=COALESCE($31::boolean, is_private)", PROFILES)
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
        dna = CLIENT[CLIENT.index("function caseDna("):]
        dna = dna[:dna.index("const body=")]
        self.assertIn("right, ${exp} expected", dna)
        for label in ("Chalk eater", "Upset hunter", "Picks it straight"):
            self.assertIn(label, dna)

    @unittest.skipUnless(shutil.which("node"), "Node.js is unavailable")
    def test_chance_logic(self):
        script = r"""
import assert from 'node:assert/strict';
const base='file://'+process.cwd().replace(/\\/g,'/')+'/';
const p=await import(new URL('./api/_profiles.js', base).href);
const m={trdlab_pick:{sides:[{is_home:true,model_pct:100},{is_home:false,model_pct:0}]}};
assert.equal(p.pickChance(m,'h'),99); assert.equal(p.pickChance(m,'a'),1);
assert.equal(p.pickChance({pick_pct:{h:58.2,a:41.8}},'a'),41.8); assert.equal(p.pickChance({pick_pct:{h:null}},'h'),null);
assert.equal(p.pickChance({},'h'),null); assert.equal(p.pickChance(m,'d'),null);
const text='x\n  const MATCHDAY_TRDLAB_SCORECARD={"sports":{"ncaaf":{"recent":[{"event_name":"Army Black Knights at Navy Midshipmen","starts_at":"2026-12-12T20:00:00Z","selection":"Navy Midshipmen","probability_pct":56}]}}};\n';
const games=p.scorecardChances(text); assert.equal(games.length,1);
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


class RareBackdropTests(unittest.TestCase):
    """The approved six (owner, 2026-12-22): every condition counts, on the server too."""
    SIX = {"lotnine": "Rare", "pregame": "Rare", "runout": "Epic", "raincheck": "Epic", "flyover": "Legendary", "grudge": "Legendary"}
    # Volume 5 (owner, 2026-12-24).
    FIVE = {"quad": "Rare", "oldgym": "Rare", "snowbowl": "Epic", "roadtrip": "Epic", "aurora": "Legendary", "bracketnight": "Legendary"}

    def test_every_condition_must_be_met(self):
        script = """
import assert from 'node:assert/strict';
import * as p from './api/_profiles.js';
const day=86400000,st=(f,b,run,badges,days)=>({graded:f+b,hits:0,bySport:{ncaaf:{graded:f},ncaam:{graded:b}},bestRun:run,badges:Array(badges).fill('x'),createdAt:Date.now()-days*day-1000});
const cases={lotnine:[[100,0,0,0,90],[99,0,0,0,90],[100,0,0,0,89]],pregame:[[0,100,0,12,0],[0,99,0,12,0],[0,100,0,11,0]],
 runout:[[150,0,12,0,0],[149,999,12,0,0],[150,0,11,0,0]],raincheck:[[0,150,12,0,0],[999,149,12,0,0],[0,150,11,0,0]],
 flyover:[[250,0,0,14,0],[249,0,0,14,0],[250,0,0,13,0]],grudge:[[200,200,15,0,0],[199,200,15,0,0],[200,199,15,0,0],[200,200,14,0,0]],
 quad:[[75,0,0,0,60],[74,99,0,0,60],[75,0,0,0,59]],oldgym:[[0,75,0,0,60],[99,74,0,0,60],[0,75,0,0,59]],
 snowbowl:[[150,0,10,0,0],[149,999,10,0,0],[150,0,9,0,0]],bracketnight:[[0,250,15,0,0],[999,249,15,0,0],[0,250,14,0,0]],
 roadtrip:[[75,75,0,10,0],[74,75,0,10,0],[75,74,0,10,0],[75,75,0,9,0]]};
for(const [id,[ok,...short]] of Object.entries(cases)){
  assert.ok(p.BACKDROPS.includes(id),id);
  assert.equal(p.lockedReason('backdrop:'+id,st(...ok)),null,id);
  for(const s of short)assert.match(p.lockedReason('backdrop:'+id,st(...s))||'',/to unlock this/,id+' '+s);
}
const right=(graded,hits)=>p.lockedReason('backdrop:aurora',{graded,hits});
assert.equal(right(250,150),null);
for(const s of [[249,249],[250,149]])assert.match(right(...s)||'',/to unlock this/);
"""
        out = subprocess.run(["node", "--input-type=module", "-e", script], cwd=ROOT, capture_output=True, text=True)
        self.assertEqual(out.returncode, 0, out.stderr)

    def test_each_one_has_art_a_rarity_and_a_locked_preview(self):
        art = (ROOT / "profile-backdrops.js").read_text(encoding="utf-8")
        css = (ROOT / "profile.css").read_text(encoding="utf-8")
        rarity = dict(re.findall(r"(\w+):'(\w+)'", re.search(r"const PROFILE_RARITY=\{([^}]*)\}", CLIENT).group(1)))
        self.assertEqual(rarity, {**self.SIX, **self.FIVE})
        for key in self.SIX:
            self.assertEqual(art.count(f"['{key}','"), 1, key)
            self.assertIn(f".bd-{key}{{background:", css)
        ids = re.search(r"IDS\.push\('quad'([^)]*)\)", art).group(0)
        for key in self.FIVE:
            self.assertIn(f"'{key}'", ids)
            self.assertIn(f".bd-{key}{{background:", css)
        peek = CLIENT[CLIENT.index("function profilePeek("):CLIENT.index("function profilePeekEnd(")]
        # Trying one on never puts it in the draft that Save sends.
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
        self.assertIn("const PROFILE_ROLES={founder:'Founder'}", CLIENT)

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
assert.deepEqual([0,9,10,25,49,50,99,100,149,150,300,499,500,999,1000,2400].map(p.classYear),
  ['walkon','walkon','freshman','sophomore','senior','varsity','allamerican','ringseason','ringseason','captain','halloffame','legend','gridiron','banner','matchday','matchday']);
// Unlock levels kept the XP they asked for under the old curve.
assert.equal(p.UNLOCKS['glow:rainbow'].level*300>=21000,true);
assert.equal(p.lockedReason('frame:emerald',{level:{level:18}}),'Reach level 19 to unlock this.');
assert.equal(p.lockedReason('frame:emerald',{level:{level:19}}),null);
assert.equal(p.longestRun([true,true,false,true,true,true]),3);
const st={picks:30,graded:25,hits:16,bySport:{ncaaf:{graded:20,hits:13},ncaam:{graded:5,hits:3}},bestRun:6,bracket:null,verified:false,createdAt:Date.parse('2026-12-01')};
assert.deepEqual(p.badgesFor(st),['welcome','under-center','move-the-chains','pick-six','full-court','split-the-posts','number-one']);
const edit=p.parseProfileEdit({name:'  Big   Red ',avatar:'nope',frame:'neon',showcases:['form','form','x','team','record','badges'],team:'Texas A&M'});
assert.ok(edit.ok);
assert.equal(edit.fields.display_name,'Big Red');
assert.equal(edit.fields.avatar,'mono-lime');
assert.deepEqual(edit.fields.showcases,['form','team','record','badges']);
// Build 1215G: fields an older page leaves out are left as they are.
for (const k of ['taglines','rival_team','top_teams','potw']) assert.equal(edit.fields[k],undefined,k);
const more=p.parseProfileEdit({team:'Texas',taglines:['saturday','upsets','none','upsets','x','numbers','homer'],
  rival:'Texas A&M',topTeams:['Texas','Ohio State','texas','Oregon','Georgia','Notre Dame','Alabama'],potw:'ncaaf:401752812'});
assert.ok(more.ok);
assert.equal(more.fields.taglines,'saturday');
assert.equal(more.fields.tagline,'saturday');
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
assert.ok(p.spotLocked('none|none|championship','none|none',['welcome']));
assert.equal(p.spotLocked('none|none|welcome','none|none',['welcome']),null);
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
assert.deepEqual(p.profileTaglines({tagline:'chalk',taglines:null}),['chalk']);
assert.deepEqual(p.profileTaglines({tagline:'chalk',taglines:''}),[]);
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
assert.deepEqual(pub.taglines,['chalk']);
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
        self.assertIn('{ "picture-upload": 90000, "photo-upload": 205000 }[String(req.query?.action || "")] || 4096', BOARD)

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
        self.assertIn("esc(cap||'My favorite moment')", CLIENT)

    def test_the_privacy_page_covers_it(self):
        legal = (ROOT / "legal.html").read_text(encoding="utf-8")
        for words in ("1200 by 516 pixels", "report a photo with the Report link", "not sent to any other company", "hidden as soon as someone reports it", "caption of up to 40 characters"):
            self.assertIn(words, legal)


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
        for part in ("profNameInput", "profBioInput", "profileEditHome(", "'team'", "'rival'", "'fanSince'", "'taglines'", "'memories'",
                     "profPin", "profTrophyPick", "profileSpotPicker(", "'topTeams'", "profPrivateOn", "profileAccountHTML()", "profilePictureField(base)", "profileEditSection(",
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
