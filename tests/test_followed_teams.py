"""Teams a fan follows, saved with the profile (Build 1229F)."""
import json
import pathlib
import re
import shutil
import subprocess
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
CLIENT = (ROOT / "app-profile.js").read_text(encoding="utf-8")
PROFILES = (ROOT / "api" / "_profiles.js").read_text(encoding="utf-8")


def _node(script):
    return subprocess.run(["node", "--input-type=module", "-e", script], cwd=ROOT,
                          capture_output=True, text=True, encoding="utf-8")


class FollowedTeamsTests(unittest.TestCase):
    def test_every_section_fits_the_column(self):
        body = PROFILES[PROFILES.index("export const SHOWCASES = ["):]
        ids = re.findall(r'"([^"]+)"', body[:body.index("];")])
        self.assertIn("follows", ids)
        self.assertLessEqual(len(",".join(ids)), 200)
        self.assertIn("ALTER COLUMN showcases TYPE VARCHAR(200)", PROFILES)

    def test_the_row_escapes_names_and_leaves_the_favorite_out(self):
        row = CLIENT[CLIENT.index("function caseFollows"):CLIENT.index("function profileOpenTeam")]
        item = CLIENT[CLIENT.index("function profileTeamPlate"):CLIENT.index("const profileFactPlate")]
        self.assertIn("profileTeamPlate(n,'','','',teamLetters(n))", row)
        self.assertIn("${esc(end)}", (ROOT / "app-profile.js").read_text(encoding="utf-8"))
        self.assertIn('data-team="${esc(name)}"', item)
        self.assertIn("${esc(profileShort(name))}", item)
        self.assertIn("homeSame(name,p.team)", row)

    @unittest.skipUnless(shutil.which("node"), "node not installed")
    def test_server_rules(self):
        done = _node(r"""
import assert from 'node:assert/strict';
const p=await import('./api/_profiles.js');
assert.deepEqual(p.parseFollows(['Duke',' duke ','Texas A&M','San Jos\u00e9 State','<img>','Nazi U',null]),['Duke','Texas A&M','San Jos\u00e9 State']);
assert.equal(p.parseFollows(Array.from({length:99},(_,i)=>'Team '+i)).length,p.FOLLOWS_MAX);
assert.deepEqual(p.mergeFollows('Duke|Ohio State',['Gonzaga'],['ohio state']),['Duke','Gonzaga']);
assert.deepEqual(p.mergeFollows(null,undefined,undefined),[]);
const row={owner_id:'mdx-secret',public_id:'AbCdEfGhIj',showcases:'top5',follow_teams:'Duke',created_at:1,last_seen_at:1};
assert.ok(!('follows' in p.publicProfile(row,'Bo')));
assert.deepEqual(p.publicProfile({...row,showcases:'follows'},'Bo').follows,['Duke']);
assert.deepEqual(p.publicProfile(row,'Bo',null,null,true).follows,['Duke']);
assert.equal(p.publicProfile({...row,follow_teams:null},'Bo',null,null,true).follows,null);
assert.ok(!JSON.stringify(p.privateProfile({...row,showcases:'follows'},'Bo')).includes('Duke'));
""")
        self.assertEqual(done.returncode, 0, done.stderr)

    @unittest.skipUnless(shutil.which("node"), "node not installed")
    def test_two_devices_never_undo_each_other(self):
        code = CLIENT[CLIENT.index("const FOLLOWS_KEY="):CLIENT.index("function forgetProfileIdentity")]
        done = _node(r"""
import assert from 'node:assert/strict';
const store=new Map();globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
let server=null,refuse=null,during=null;const sent=[];
const code=""" + json.dumps(code) + r""";
const make=new Function('env',`with(env){${code};return {take:followsTake,save:followsSave}}`);
const env={SETTINGS:{favoriteTeams:[]},ALERT_BOARD:null,VIEW:'home',LEADERBOARD_URL:'x',
  teamKey:s=>String(s).toLowerCase(),followName:s=>s==='Tar Heels'?'North Carolina Tar Heels':s,favoriteTeams:()=>env.SETTINGS.favoriteTeams,
  saveSettings:()=>store.set('matchday.settings',JSON.stringify(env.SETTINGS)),
  renderAlerts(){},alertBoardLoad(){},renderCurrent(){},myProfileId:()=>'p',deviceId:()=>'d',guestHandle:()=>'g',setTimeout:()=>0,clearTimeout(){},
  lbPost:async(a,b)=>{sent.push(b);server=(server||[]).filter(n=>!b.remove.includes(n)).concat(b.add.filter(n=>n!==refuse));if(during){during();during=null}return {ok:true,pid:'p',follows:[...server]}}};
const f=make(env),set=l=>{env.SETTINGS.favoriteTeams=l;env.saveSettings()},now=()=>env.SETTINGS.favoriteTeams;
// First visit: both lists join, nothing is lost.
set(['Duke']);server=['Ohio State'];f.take('p',[...server]);assert.deepEqual(now(),['Ohio State','Duke']);
await f.save();assert.deepEqual(sent.at(-1),{deviceId:'d',handle:'g',add:['Duke'],remove:[]});
// Unchanged: nothing is sent.
const n=sent.length;f.take('p',[...server]);await f.save();assert.equal(sent.length,n);
// The other device follows one and drops one; both arrive here.
server=['Duke','UConn'];f.take('p',[...server]);assert.deepEqual(now(),['Duke','UConn']);
// Unfollowed here while offline: it stays unfollowed.
set(['UConn']);f.take('p',[...server]);assert.deepEqual(now(),['UConn']);await f.save();assert.deepEqual(server,['UConn']);
// Unfollowed while its own save is on the way.
set(['UConn','Iowa']);during=()=>set(['UConn']);await f.save();assert.deepEqual(now(),['UConn']);await f.save();assert.deepEqual(server,['UConn']);
// A name the server refuses stays followed in this browser.
refuse='Odd';set(['UConn','Odd']);await f.save();assert.deepEqual(now(),['UConn','Odd']);f.take('p',[...server]);assert.deepEqual(now(),['UConn','Odd']);
// A game-card name saved earlier becomes the full name, here and on the server.
refuse=null;set(['Tar Heels']);store.set('matchday.followsSaved',JSON.stringify({pid:'p',teams:['Tar Heels']}));server=['Tar Heels'];
await f.save();assert.deepEqual(now(),['North Carolina Tar Heels']);assert.deepEqual(server,['North Carolina Tar Heels']);set(['UConn','Odd']);
// A profile that never saved a list never empties this browser's.
f.take('p',null);assert.deepEqual(now(),['UConn','Odd']);
""")
        self.assertEqual(done.returncode, 0, done.stderr)


class TeamPageFollowTests(unittest.TestCase):
    """Follow and the fan count on a team's page (Build 1229J)."""
    TEAMS = (ROOT / "app-teams.js").read_text(encoding="utf-8")

    def test_the_count_has_a_minimum_and_no_names(self):
        fans = PROFILES[PROFILES.index("export const TEAM_FANS_MIN"):PROFILES.index("// Validates a save.")]
        self.assertIn("TEAM_FANS_MIN = 10;", fans)
        self.assertIn("HAVING COUNT(*) >= $1", fans)
        self.assertIn("NOT p.is_private", fans)
        self.assertNotRegex(fans, "display_name|public_id|handle")

    def test_the_button_escapes_the_name_and_says_its_state(self):
        row = self.TEAMS[self.TEAMS.index("function teamFollowHTML"):self.TEAMS.index("function teamFollowToggle")]
        self.assertIn('aria-pressed="${on}"', row)
        self.assertIn('data-team="${esc(name)}"', row)

    def test_a_short_name_and_the_full_one_are_one_team(self):
        core = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
        self.assertIn("teamKey(followName(fav))===key", core)
        self.assertIn("[...favoriteTeams(),full]", core)


if __name__ == "__main__":
    unittest.main()
