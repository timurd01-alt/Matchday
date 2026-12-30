"""Talk (Build 1217Q): community debates answered in one tap.

The owner's direction of 2026-12-17 (docs/research/2026-12-17-matchday-debates.md):
topics, not game calls; a fan can take part without typing; every answer
produces something (the split, the split by fanbase); no DMs. These tests pin
the rules a refactor could quietly break: an answer is only ever shown inside a
count, a fanbase group needs ten fans, every typed word is checked, and a
fan's rows leave with them.
"""
import json
import pathlib
import re
import shutil
import subprocess
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
DEBATES = (ROOT / "api" / "_debates.js").read_text(encoding="utf-8")
BOARD = (ROOT / "api" / "leaderboard.js").read_text(encoding="utf-8")
ACCOUNTS = (ROOT / "api" / "_accounts.js").read_text(encoding="utf-8")
PROFILES = (ROOT / "api" / "_profiles.js").read_text(encoding="utf-8")
CLIENT = (ROOT / "app-debates.js").read_text(encoding="utf-8")
INDEX = (ROOT / "index.html").read_text(encoding="utf-8")
NAMES = (ROOT / "api" / "_names.js").read_text(encoding="utf-8")


def section(text, start, end):
    return text[text.index(start):text.index(end, text.index(start))]


def js_object(name, text):
    """The string-array object literal `name` as a Python dict."""
    body = section(text, name, "};")
    return {key: re.findall(r'"([^"]*)"|\'([^\']*)\'', value)
            for key, value in re.findall(r"(\w+):\s*\[([^\]]*)\]", body)}


class FormatTests(unittest.TestCase):
    def test_preset_answers_read_the_same_on_server_and_page(self):
        formats = section(DEBATES, "export const FORMATS", "};")
        server = {k: re.findall(r'"([^"]+)"', v) for k, v in re.findall(r"(\w+): \{ kind: \"sides\", sides: \[([^\]]*)\]", formats)}
        client = {k: [a or b for a, b in v] for k, v in js_object("const TALK_PRESETS", CLIENT).items()}
        self.assertTrue(client)
        self.assertEqual(server, client)

    def test_every_format_has_a_label_on_the_page(self):
        formats = set(re.findall(r"^  (\w+): \{ kind:", DEBATES, re.M))
        labels = set(re.findall(r"(\w+):'", section(CLIENT, "const TALK_FORMATS", "};")))
        self.assertEqual(formats, labels)

    def test_categories_match_the_page(self):
        boards = set(re.findall(r'"(\w+)"', section(DEBATES, "export const BOARDS", ";")))
        labels = set(re.findall(r"(\w+):'", section(CLIENT, "const TALK_BOARD_LABELS", "};")))
        self.assertEqual(boards, labels)

    def test_seeds_use_known_formats_categories_and_tags(self):
        formats = set(re.findall(r"^  (\w+): \{ kind:", DEBATES, re.M))
        boards = set(re.findall(r'"(\w+)"', section(DEBATES, "export const BOARDS", ";")))
        common = js_object("const COMMON_TAGS", DEBATES)
        sport = js_object("const SPORT_TAGS", DEBATES)
        seeds = section(DEBATES, "const SEEDS = [", "\n];")
        rows = re.findall(r'\["(ncaa[fm])", "(\w+)", "(\w+)", "([^"]+)", (null|\[[^\]]*\]), \[([^\]]*)\]\]', seeds)
        self.assertGreaterEqual(len(rows), 30)
        questions = set()
        for comp, board, fmt, question, sides, tags in rows:
            with self.subTest(question=question):
                self.assertIn(board, boards)
                self.assertIn(fmt, formats)
                self.assertNotIn((comp, question), questions)
                questions.add((comp, question))
                allowed = [a or b for a, b in (sport[comp] if board == "sport" else common[board])]
                for tag in json.loads(f"[{tags}]"):
                    self.assertIn(tag, allowed)
                if fmt == "poll":
                    self.assertTrue(2 <= len(json.loads(sides)) <= 4)
                self.assertLessEqual(len(question), 120)

    def test_a_discussion_takes_no_vote(self):
        self.assertIn('if (topic.kind === "open") return null;', DEBATES)
        self.assertIn('if (topic.kind === "open") return { status: 409, payload: { ok: false, error: "A discussion has no vote." } };', BOARD)


class PrivacyTests(unittest.TestCase):
    def test_the_split_stays_hidden_until_you_answer(self):
        view = section(BOARD, "async function topicView", "async function startTopic")
        self.assertIn("split: mine || founder ? split : (split ? { n: split.n } : null),", view)

    def test_the_topic_list_carries_counts_only(self):
        topics = section(BOARD, "async function debateTopics", "async function debateMine")
        self.assertNotIn("SELECT s.side", topics)
        self.assertIn("COUNT(*) FROM debate_stances", topics)

    def test_the_feed_never_lists_answers(self):
        feed = section(BOARD, "async function debateFeed", "\n}\n")
        self.assertNotIn("debate_stances", feed)

    def test_a_fanbase_shows_only_with_ten_fans(self):
        self.assertIn("export const FANBASE_MIN = 10;", DEBATES)
        self.assertIn(".filter(g => g.n >= FANBASE_MIN)", DEBATES)
        self.assertIn("TALK_FANBASE_MIN=10", CLIENT)

    def test_fanbases_come_after_an_answer(self):
        counts = section(BOARD, "async function topicCounts", "\n}\n")
        self.assertIn('const fanbases = mine && topic.kind === "sides" ?', counts)

    def test_no_owner_id_reaches_the_page(self):
        for name in ("debateTopics", "debateMine", "topicView", "debateFeed", "debateQueue"):
            body = section(BOARD, f"async function {name}", "\n}\n")
            self.assertNotRegex(body, r"\bowner_id:\s", name)
            self.assertNotIn("ownerId:", body.replace("ownerId: owner", ""), name)


class TypedTextTests(unittest.TestCase):
    def test_every_typed_field_is_checked(self):
        parse = section(DEBATES, "export function parseTopic", "\n}\n")
        self.assertIn("checkText(body?.question", parse)
        self.assertIn("checkText(side, { min: 1, max: SIDE_MAX", parse)
        take = section(BOARD, "async function postTake", "\n}\n")
        self.assertIn("checkText(body?.body", take)

    def test_teams_and_tags_come_from_lists(self):
        self.assertIn("allowed.includes(tag)", DEBATES)
        self.assertIn("isOffensive(team)", DEBATES)

    def test_writing_can_be_switched_off_per_profile(self):
        self.assertIn("ADD COLUMN IF NOT EXISTS debate_blocked", DEBATES)
        self.assertEqual(BOARD.count("profile?.debate_blocked"), 3)  # topics, takes, Workshop ideas

    def test_reports_hide_a_take(self):
        self.assertIn("export const TRUSTED_AFTER = 3, REPORTS_TO_HIDE = 3;", DEBATES)
        self.assertIn("if (reports >= REPORTS_TO_HIDE || await isFounder(db, owner))", BOARD)

    def test_popular_ranks_by_the_last_seven_days(self):
        topics = section(BOARD, "async function debateTopics", "\n}\n")
        self.assertIn("AS week", topics)
        self.assertIn("Date.now() - 7 * 86400000", topics)
        self.assertIn("tab('popular','Popular')", CLIENT)
        self.assertIn("(b.week||0)-(a.week||0)", CLIENT)

    def test_any_fan_can_start_a_topic(self):
        # Fans start most topics (owner, 2026-12-17): no Pick 'Em requirement.
        start = section(BOARD, "async function startTopic", "\n}\n")
        self.assertNotIn("verified_picks", start)
        self.assertIn("86400000, 3)", start)

    def test_new_starters_are_reviewed(self):
        self.assertIn('const status = founder || approved >= TRUSTED_AFTER ? "live" : "pending";', BOARD)

    def test_text_checks_refuse_links_and_phones(self):
        names = (ROOT / "api" / "_names.js").read_text(encoding="utf-8")
        check = section(names, "export function checkText", "\n}\n")
        self.assertIn('text.includes("@") || LINK_RE.test(text)', check)
        self.assertIn("TEXT_PHONE_RE.test(text)", check)


class OwnershipTests(unittest.TestCase):
    def test_debates_leave_with_a_deleted_account(self):
        self.assertIn("await eraseDebateOwner(db, ownerKey);", ACCOUNTS)
        erase = section(DEBATES, "export async function eraseDebateOwner", "\n}\n")
        for table in ("debate_marks", "debate_takes", "debate_stances", "debate_saves"):
            self.assertIn(f"DELETE FROM {table}", erase)
        # A topic that stays keeps nothing of its starter, keys included.
        self.assertIn("UPDATE debate_topics SET owner_id=NULL, ip_key=NULL, fp_key=NULL WHERE owner_id=$1", erase)

    @unittest.skipUnless(shutil.which("node"), "Node.js is unavailable")
    def test_the_feed_never_says_who_changed_their_mind(self):
        """legal.html: reactions are never shown with who gave them."""
        script = r"""
const assert=require('assert');
const ALLOWED_COMPS=new Set(['ncaaf']),someone={name:'A former player',pid:null},parseList=x=>x,censored=(k,v)=>({[k]:v});
let asked=[];
const debatePeople=async(db,ids)=>{asked=ids;return new Map([['marker',{name:'The marker',pid:'m1'}],['writer',{name:'The writer',pid:'w1'}]])};
const db={query:async sql=>({rows:sql.includes("m.kind='changed'")?[{owner_id:'marker',author_id:'writer',created_at:'5',topic_id:'t1',question:'Q?'}]:[]})};
SERVER
const esc=x=>String(x??''),$=()=>null,talkComp=()=>'ncaaf',talkAgo=()=>'now',TALK_FEED={};let TALK_ALL;
CLIENT
(async()=>{
  const feed=await debateFeed(db,'ncaaf');
  assert.deepEqual(feed.items,[{kind:'changed',topicId:'t1',question:'Q?',by:{name:'The writer',pid:'w1'},at:5}]);
  assert.deepEqual(asked,['writer']);
  // A copy of the old answer still in a cache shows no name either.
  TALK_FEED.ncaaf=[{...feed.items[0],name:'The marker',pid:'m1'}];
  const html=talkNowHTML();
  assert.ok(html.includes('A fan changed their mind on')&&html.includes('The writer')&&!html.includes('The marker'),html);
})().catch(e=>{console.error(e);process.exit(1)});
"""
        script = script.replace("SERVER", section(BOARD, "async function debateFeed", "\n}\n") + "\n}")
        script = script.replace("CLIENT", section(CLIENT, "function talkWho(p)", "function talkAgo(") + section(CLIENT, "function talkNowHTML()", "\n}\n") + "\n}")
        done = subprocess.run(["node", "-"], input=script, capture_output=True, text=True, encoding="utf-8")
        self.assertEqual(done.returncode, 0, done.stderr)

    def test_a_dormant_guests_debates_go_too(self):
        self.assertIn("UNION SELECT owner_id FROM debate_marks UNION SELECT owner_id FROM debate_saves) d", ACCOUNTS)

    def test_debates_follow_a_sign_in_or_a_restore(self):
        self.assertIn("await moveDebateOwner(db, ownerKey, deviceId);", ACCOUNTS)

    def test_the_schema_is_created_with_the_rest(self):
        self.assertIn("await ensureDebateSchema(db);", ACCOUNTS)

    def test_reading_your_own_answers_spends_no_write_allowance(self):
        own = BOARD[BOARD.index("export const OWN_READS"):][:200]
        for action in ("debate-mine", "debate-topic", "debate-queue"):
            self.assertIn(f'"{action}"', own)


class PageTests(unittest.TestCase):
    def test_the_bundle_is_loaded_and_published(self):
        self.assertIn("'app-debates.js'", INDEX)
        for workflow in ("deploy.yml", "publish-snapshot.yml"):
            text = (ROOT / ".github" / "workflows" / workflow).read_text(encoding="utf-8")
            self.assertIn("app-debates.js", text, workflow)

    def test_talk_is_one_page_with_a_renderer(self):
        self.assertIn('<div class="view" id="view-talk"></div>', INDEX)
        self.assertNotIn('id="view-feed"', INDEX)
        self.assertNotIn('id="view-debates"', INDEX)
        panels = (ROOT / "app-3-panels.js").read_text(encoding="utf-8", errors="replace")
        self.assertIn("talk:()=>window.renderTalk?.(),", panels)

    def test_the_profile_offers_talk(self):
        self.assertRegex(PROFILES, r'export const SHOWCASES = \[[^\]]*"debates"')
        self.assertIn("stats.debate = await debateRecordFor(db, owner);", PROFILES)
        profile = (ROOT / "app-profile.js").read_text(encoding="utf-8")
        self.assertIn("case 'debates':return caseDebates(st,mine)", profile)

    def test_no_betting_words(self):
        for word in ("wager", "stake", "odds", "spread", "bet ", "price", "parlay"):
            self.assertNotIn(word, CLIENT.lower(), word)


class GameDebateTests(unittest.TestCase):
    """One debate per game, answered from the game window (Build 1227Y)."""
    VIEWS = (ROOT / "app-2-views.js").read_text(encoding="utf-8")

    def test_the_answers_read_the_same_on_server_and_page(self):
        def sides(text, start, quote):
            body = section(text, start, "};")
            return {k: re.findall(quote + r"([^" + quote + r"]+)" + quote, v)
                    for k, v in re.findall(r"(ncaaf|ncaam): ?\[([^\]]*)\]", body)}
        server = sides(DEBATES, "export const GAME_SIDES", '"')
        self.assertEqual(set(server), {"ncaaf", "ncaam"})
        self.assertEqual(server, sides(self.VIEWS + "};", "const GAME_ASK_SIDES", "'"))

    def test_the_window_asks_the_server_only_after_a_tap(self):
        drawn = section(self.VIEWS, "function gameLinksHTML(", "async function gameAskToggle(")
        self.assertNotIn("lbPost(", drawn)
        self.assertNotIn("commFetch(", drawn)

    @unittest.skipUnless(shutil.which("node"), "Node.js is unavailable")
    def test_a_game_gets_one_topic_and_only_before_it_starts(self):
        script = r"""
import assert from 'node:assert/strict';
const d=await import(new URL('./api/_debates.js', process.argv[1]).href);
const now=1e12, game={id:'cbbd-1',status:'UPCOMING',kickoff:new Date(now+36e5).toISOString(),home:{name:'Virginia Tech'},away:{name:'Louisville'}};
const t=d.gameTopicFor('ncaam',game,now);
assert.equal(t.question,'What decides Louisville at Virginia Tech?');
assert.equal(t.id,d.gameTopicId('ncaam','cbbd-1'));assert.ok(d.isTopicId(t.id));
assert.notEqual(d.gameTopicId('ncaaf','cbbd-1'),t.id);
assert.equal(d.parseStance(t,{side:'3'}),'3');assert.equal(d.parseStance(t,{side:'4'}),null);
assert.match(d.gameTopicFor('ncaam',{...game,neutral:true},now).question,/Louisville vs Virginia Tech/);
for(const bad of [{status:'FINISHED'},{status:'LIVE'},{kickoff:new Date(now-1).toISOString()},{home:{name:'TBD'}},{away:null}])
  assert.equal(d.gameTopicFor('ncaam',{...game,...bad},now),null,JSON.stringify(bad));
assert.equal(d.gameTopicFor('ncaam',null,now),null);assert.equal(d.gameTopicFor('nfl',game,now),null);
const calls=[];await d.saveGameTopic({query:async(q,v)=>{calls.push([q,v]);return {rows:[]}}},t);
assert.equal(calls.length,1);assert.match(calls[0][0],/ON CONFLICT DO NOTHING/);
const cols=calls[0][0].match(/debate_topics\(([^)]*)\)/)[1].split(',').length;
assert.equal(cols,13);assert.equal(calls[0][1].length,10);assert.equal(calls[0][1][9],'cbbd-1');
"""
        result = subprocess.run(["node", "--input-type=module", "-e", script, ROOT.as_uri() + "/"],
                                capture_output=True, text=True, encoding="utf-8", cwd=ROOT)
        self.assertEqual(result.returncode, 0, result.stderr[-1500:])

    def test_a_bad_answer_never_creates_a_topic(self):
        stance = section(BOARD, "async function setStance(", "async function postTake(")
        self.assertLess(stance.index("parseStance("), stance.index("saveGameTopic("))
        self.assertLess(stance.index("consumeLimit("), stance.index("saveGameTopic("))


class ServerSyntaxTests(unittest.TestCase):
    @unittest.skipUnless(shutil.which("node"), "Node.js is unavailable")
    def test_api_modules_parse(self):
        for path in sorted((ROOT / "api").glob("*.js")):
            with self.subTest(module=path.name):
                result = subprocess.run(["node", "--check", str(path)], capture_output=True, text=True)
                self.assertEqual(result.returncode, 0, result.stderr)

    @unittest.skipUnless(shutil.which("node"), "Node.js is unavailable")
    def test_the_page_script_parses(self):
        result = subprocess.run(["node", "--check", str(ROOT / "app-debates.js")], capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stderr)


if __name__ == "__main__":
    unittest.main()


class StrikeTests(unittest.TestCase):
    """Three strikes for crude words, one for a severe violation (owner, 2026-12-17)."""

    def test_three_minor_strikes_or_one_severe_stop_a_writer(self):
        self.assertIn("export const STRIKES_TO_STOP = 3;", DEBATES)
        record = section(DEBATES, "export async function recordStrike", "\n}\n")
        self.assertIn('severity === "severe" || n >= STRIKES_TO_STOP', record)
        self.assertIn("stopWriter(db, ownerId, ipKey, fpKey)", record)

    def test_refused_writing_is_a_strike_except_for_the_founder(self):
        start = section(BOARD, "async function startTopic", "\n}\n")
        take = section(BOARD, "async function postTake", "\n}\n")
        for body in (start, take):
            self.assertIn("founder ? null : await recordStrike(", body)
            self.assertIn("connectionStopped(db, ipKey, fpKey)", body)

    def test_a_removed_take_is_a_strike_and_lifting_clears_them(self):
        mod = section(BOARD, "async function moderateDebate", "\n}\n")
        self.assertIn('act === "remove-take"', mod)
        self.assertIn('recordStrike(db, was.owner_id, "minor", "removed")', mod)
        self.assertIn("liftStop(db, who.owner_id)", mod)
        lift = section(DEBATES, "export async function liftStop", "\n}\n")
        self.assertIn("DELETE FROM debate_strikes", lift)
        self.assertIn("DELETE FROM debate_stops", lift)

    def test_a_stop_survives_a_new_device_or_a_deleted_account(self):
        stop = section(DEBATES, "export async function stopWriter", "\n}\n")
        self.assertIn("STOP_DAYS", stop)
        self.assertIn("ip_key", stop)
        erase = section(DEBATES, "export async function eraseDebateOwner", "\n}\n")
        self.assertIn("UPDATE debate_stops SET owner_id=NULL", erase)
        self.assertIn("DELETE FROM debate_strikes", erase)
        move = section(DEBATES, "export async function moveDebateOwner", "\n}\n")
        self.assertIn("UPDATE debate_strikes SET owner_id=$1", move)

    def test_severity_lists_and_evasion_checks(self):
        self.assertIn("export function textSeverity", NAMES)
        self.assertIn("function splitHit", NAMES)
        self.assertIn("function reversedHit", NAMES)
        # Words with honest sports uses are refused but cost nothing.
        self.assertIn('"kill"', NAMES[NAMES.index("const NO_STRIKE_WORD"):])
        # Every severe term is also refused outright.
        strict = NAMES[NAMES.index("const STRICT = ["):NAMES.index("const WORD = [")]
        severe = NAMES[NAMES.index("const SEVERE_STRICT = ["):NAMES.index("const SEVERE_WORD")]
        import re
        for term in re.findall(r'"([^"]+)"', severe):
            self.assertIn(f'"{term}"', strict, term)

    @unittest.skipUnless(shutil.which("node"), "Node.js is unavailable")
    def test_the_censor_covers_swearing_and_nothing_worse(self):
        script = r"""
import assert from 'node:assert/strict';
const n=await import(new URL('./api/_names.js', process.argv[1]).href);
const say=t=>n.checkText(t,{min:2,swearing:true});
for(const [t,out] of [['That was a shitty call','That was a s***** call'],['Fuuuck this defense, what bullshit!','F****** this defense, what b*******!'.replace('F******','F*****')],
  ['Pissed off. Damn refs.','P***** off. D*** refs.'],['sh1t show','s*** show'],['Dick Vitale called it','Dick Vitale called it'],['Assistant coaches pass the class','Assistant coaches pass the class'],['Hell of a drive','Hell of a drive']]){
  assert.equal(say(t).ok,true,t);assert.equal(n.maskSwears(t),out);assert.equal(n.maskSwears(t).length,t.length)}
// Always blocked, and the writer is stopped at once.
for(const t of ['fucking faggot','you n1gger','fuck off and kill yourself','Hitler was right','hitler did nothing wrong lol','gas all the jews','Death to Muslims','sieg heil','white power','blood and soil','fu ck you nig ger','go join ISIS'])
  assert.deepEqual([say(t).ok,say(t).severity],[false,'severe'],t);
// Crude and sexual words are still refused, one strike each.
for(const t of ['what a slut','he is a cunt','watch some porn','fucking whore'])assert.deepEqual([say(t).ok,say(t).severity],[false,'minor'],t);
// Honest talk is never a strike.
for(const t of ['The Nazis played no part in it','kill the clock','That arms race warmed up','They gassed the defense','f u c k that','fu ck that'])assert.notEqual(say(t).severity,'severe',t),assert.notEqual(say(t).severity,'minor',t);
assert.equal(say('That arms race warmed up').ok,true);
// Topics, names and descriptions stay clean, at no strike for everyday swearing.
const q=n.checkText('Is this a shit schedule?',{what:'The question'});
assert.deepEqual([q.ok,q.severity],[false,'none']);assert.match(q.reason,/swearing/);
assert.equal(n.checkName('ShitTalker').ok,false);assert.equal(n.checkBio('damn good fan').ok,false);assert.equal(n.checkBio('hitler was right').ok,false);
"""
        result = subprocess.run(["node", "--input-type=module", "-e", script, ROOT.as_uri() + "/"],
                                capture_output=True, text=True, encoding="utf-8", cwd=ROOT)
        self.assertEqual(result.returncode, 0, result.stderr[-1500:])

    def test_the_censor_is_a_setting_and_on_by_default(self):
        core = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
        self.assertIn("censor:true}", core)
        self.assertIn('onchange="setCensor(this.checked)"', core)
        self.assertIn("SETTINGS.censor===false&&t[k+'Raw']||t[k]", CLIENT)
        # No page shows a take without going through the setting.
        self.assertNotIn("talkBody(t.body)", CLIENT)
        self.assertIn('censored("body", row.body)', BOARD)
        self.assertIn('censored("excerpt", ', BOARD)

    def test_a_stop_also_covers_the_device(self):
        stop = section(DEBATES, "export async function stopWriter", "\n}\n")
        self.assertIn('["ip", "fp"]', stop)
        check = section(DEBATES, "export async function connectionStopped", "\n}\n")
        self.assertIn("shared <= FP_SHARED_MAX", check)
        self.assertIn("kind='fp'", check)
        # Only a 32-character hash is accepted, and only its keyed hash is kept.
        self.assertIn("/^[0-9a-f]{32}$/.test(fp) ? opaqueKey(`fp:${fp}`) : null", BOARD)
        # The fingerprint is sent only when writing, never on reads or votes.
        self.assertEqual(CLIENT.count("await talkWriter()"), 3)
        self.assertIn("crypto.subtle.digest('SHA-256'", CLIENT)

    def test_the_rules_are_written_down(self):
        legal = (ROOT / "legal.html").read_text(encoding="utf-8")
        self.assertIn("three stop you writing in Talk", legal)
        self.assertIn("one-way key", legal)
        self.assertIn("stored with every topic, take and reply, not only for stopped writers", legal)
        self.assertIn("it shows the answer you had given when you wrote it", legal)
        self.assertIn("without your name or those two keys", legal)
        self.assertIn("three strikes and you can no longer write in Talk", CLIENT)
