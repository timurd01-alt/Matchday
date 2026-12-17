"""Player profiles, chosen names and the Community tab (Build 1211Q).

The owner asked (2026-12-11) for Steam-style profiles where people pick their
own names, with a safeguard against offensive ones. These tests hold the
parts that must not drift: the name filter, the option lists the browser and
server share, and the rule that a profile never exposes its owner id (a device
id is a credential: anyone holding one can pick as that guest).
"""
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


class SectionsTests(unittest.TestCase):
    """Build 1216Z: section switches replace the five Showcase dropdowns."""

    def test_editor_uses_switches_and_filled_sections_turn_on(self):
        self.assertIn("function profileSectionsHTML(e)", CLIENT)
        self.assertNotIn("Showcase ${i+1}", CLIENT)
        self.assertIn("if(key==='topTeams'&&v)profileEditAutoShow('top5');", CLIENT)
        self.assertIn("if(key==='potw'&&value)profileEditAutoShow('potw');", CLIENT)

    def test_switched_off_sections_are_not_added_back(self):
        balance = CLIENT[CLIENT.index("function balanceProfileColumns"):]
        balance = balance[:balance.index("\n}\n")]
        self.assertNotIn("insertBefore(el", balance)

    def test_crowd_calls_reach_the_profile(self):
        self.assertIn("calls: crowdCalls(await crowdRows(db, owner)),", PROFILES)
        self.assertIn("k==='calls'?caseCalls(st,mine)", CLIENT)


class TeamBannerTests(unittest.TestCase):
    """Build 1215G: the team-banner profile."""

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
        for snippet in ("${esc(n)}", "${esc(p.rival)}", "${esc(p.team)}"):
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
        self.assertIn("Players${ACCOUNTS_BETA_TAG}", CLIENT)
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
assert.deepEqual([0,99,100,299,300,600,2960].map(x=>p.levelFor(x).level),[0,0,1,1,2,3,7]);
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
assert.equal(more.fields.taglines,'saturday,upsets,numbers');
assert.equal(more.fields.tagline,'saturday');
assert.equal(more.fields.rival_team,'Texas A&M');
assert.equal(more.fields.top_teams,'Texas|Ohio State|Oregon|Georgia|Notre Dame');
assert.equal(more.fields.potw,'ncaaf:401752812');
assert.equal(p.parseProfileEdit({team:'Texas',rival:'texas'}).field,'rival');
assert.equal(p.parseProfileEdit({rival:'Nazi U'}).field,'rival');
assert.equal(p.parseProfileEdit({topTeams:['Texas','<script>']}).field,'topTeams');
assert.equal(p.parseProfileEdit({potw:'nfl:1'}).field,'potw');
assert.equal(p.parseProfileEdit({potw:''}).fields.potw,null);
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
// A pinned pick shows its side only once the game has kicked off.
const row={comp:'ncaaf',pick:'h',result:null,kickoff:2000,home:'Texas',away:'Texas A&M'};
assert.deepEqual(p.pinnedPickView(row,1000),{comp:'ncaaf',home:'Texas',away:'Texas A&M',kickoff:2000,hidden:true});
assert.equal(p.pinnedPickView(row,3000).pick,'h');
assert.equal(p.pinnedPickView(null),null);
assert.equal(p.parseProfileEdit({name:'n1gg3r'}).field,'name');
assert.equal(p.parseProfileEdit({team:'Nazi U'}).field,'team');
const pub=p.publicProfile({owner_id:'mdx-secret123456',public_id:'AbCdEfGhIj',display_name:null,avatar:'team',frame:'none',backdrop:'team',tagline:'none',taglines:'chalk,homer',favorite_team:'Texas',rival_team:'Texas A&M',top_teams:'Texas|Oregon',potw:'ncaaf:1',showcases:'record,top5,potw',created_at:1,last_seen_at:2},'Bo Jackson #3');
assert.deepEqual(pub.taglines,['chalk','homer']);
assert.equal(pub.rival,'Texas A&M');
assert.deepEqual(pub.topTeams,['Texas','Oregon']);
assert.deepEqual(pub.showcases,['record','top5','potw']);
assert.ok(!JSON.stringify(pub).includes('mdx-secret'));
assert.equal(pub.name,'Bo Jackson #3');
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
        self.assertIn('=== "picture-upload" ? 90000 : 4096', BOARD)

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
assert.equal(p.parseProfileEdit({bio:'dm me @x'}).field,'bio');
assert.equal(p.parseProfileEdit({}).fields.bio,undefined);
"""
        path = ROOT / "tests" / "_pictures_check.mjs"
        path.write_text(script, encoding="utf-8")
        try:
            result = subprocess.run(["node", str(path)], cwd=ROOT, capture_output=True, text=True, timeout=60)
        finally:
            path.unlink(missing_ok=True)
        self.assertEqual(result.returncode, 0, result.stderr or result.stdout)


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
        self.assertLess(save.index("profilePictureFlagged(image)"), save.index("lbPost('picture-upload'"))

    def test_the_adjuster_works_without_a_mouse(self):
        self.assertIn('onkeydown="profilePicKey(event)"', CLIENT)
        self.assertIn('id="profPicZoom" type="range"', CLIENT)
        self.assertIn("touch-action:none", (ROOT / "profile.css").read_text(encoding="utf-8"))

if __name__ == "__main__":
    unittest.main()
