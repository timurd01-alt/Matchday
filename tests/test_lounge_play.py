"""The Lounge's shared activities: high fives, Pop-a-shot challenges and trivia.

The rules run for real: the API's own code in a browser page, against an
in-memory database (docs/lounge-play/demo.py). Those tests need Playwright and
Edge or Chrome and are skipped without them. The same rules run against a real
Postgres in tests/db/lounge_play.mjs, which needs Node.
"""
import importlib.util
import json
import re
import threading
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SERVER = (ROOT / "api" / "_lounge_play.js").read_text(encoding="utf-8")
BOARD = (ROOT / "api" / "leaderboard.js").read_text(encoding="utf-8")
ACCOUNTS = (ROOT / "api" / "_accounts.js").read_text(encoding="utf-8")
CLIENT = (ROOT / "lounge-play.js").read_text(encoding="utf-8")
CSS = (ROOT / "lounge-play.css").read_text(encoding="utf-8")
BACKUP = (ROOT / "scripts" / "backup_accounts_db.py").read_text(encoding="utf-8")

_spec = importlib.util.spec_from_file_location("lounge_play_demo", ROOT / "docs" / "lounge-play" / "demo.py")
demo = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(demo)


def rules(text):
    return text[text.index("/* shot rules start */"):text.index("/* shot rules end */")]


class FileTests(unittest.TestCase):
    def test_page_and_server_count_a_game_the_same_way(self):
        flat = lambda text: re.sub(r"\s+", "", rules(text)).replace("'", '"')
        self.assertEqual(flat(CLIENT), flat(SERVER))

    def test_the_lounge_calls_still_fit_the_lounge(self):
        lounge = (ROOT / "app-lounge.js").read_text(encoding="utf-8")
        for call in ("LoungePlay.start({", "LoungePlay.enter(HALL)", "LoungePlay.enter(null)", "LoungePlay.hear(d.play)", "LoungePlay.paint(g,", "LoungePlay.card()"):
            self.assertIn(call, lounge)
        loader = (ROOT / "app-3-panels.js").read_text(encoding="utf-8", errors="replace")
        self.assertIn("ready(js2)]).then(()=>ready(js))", loader)
        for flow in ("deploy.yml", "publish-snapshot.yml"):
            text = (ROOT / ".github" / "workflows" / flow).read_text(encoding="utf-8")
            self.assertIn("lounge-play.js", text)
            self.assertIn("lounge-play.css", text)

    def test_every_call_names_a_function_the_page_has(self):
        used = set(re.findall(r"LoungePlay\.(\w+)\(", (ROOT / "app-lounge.js").read_text(encoding="utf-8")))
        self.assertGreater(len(used), 8)
        api = CLIENT[CLIENT.index("window.LoungePlay={"):]
        for name in used:
            self.assertRegex(api, rf"\b{name}[(:,]")

    def test_owner_ids_never_leave_the_server(self):
        shown = SERVER[SERVER.index("function shown("):SERVER.index("export async function readPlay")]
        self.assertNotRegex(shown, r"owner_id:")

    def test_a_page_never_sends_a_score(self):
        self.assertIn("send({do:'shot',id:w.id,log:s.log})", CLIENT)
        self.assertNotRegex(SERVER, r"body\.score")

    def test_tables_are_made_erased_moved_and_swept(self):
        for call in ("await ensurePlaySchema(db)", "await erasePlayOwner(db, ownerKey)", "await movePlayOwner(db, ownerKey, deviceId)", "await sweepPlay(db)"):
            self.assertIn(call, ACCOUNTS)
        kept = BACKUP[BACKUP.index("NOT_KEPT ="):].splitlines()[0]
        self.assertIn('"lounge_play"', kept)
        self.assertNotIn("lounge_records", kept)

    def test_playing_never_costs_a_pick(self):
        self.assertIn('action === "lounge-play" && req.method === "POST"', BOARD)
        self.assertEqual(BOARD.count("&& !playing && !await consumeLimit"), 2)

    def test_plain_words(self):
        shown = " ".join(re.findall(r"'([^'\n]*)'|\"([^\"\n]*)\"|`([^`\n]*)`", CLIENT) and [a or b or c for a, b, c in re.findall(r"'([^'\n]*)'|\"([^\"\n]*)\"|`([^`\n]*)`", CLIENT)]).lower()
        for word in ("wager", "odds", "spread", "price", "parlay", "coins", "daily", "streak", "trdlab"):
            self.assertNotRegex(shown, rf"\b{word}\b")
        self.assertNotIn("\u2014", CLIENT + CSS)

    def test_motion_can_be_turned_off(self):
        self.assertIn("prefers-reduced-motion", CSS)
        self.assertIn("prefers-reduced-motion", CLIENT)


HISTORY = {k: json.loads((ROOT / f"team_history_{k}.json").read_text(encoding="utf-8"))["teams"] for k in ("ncaaf", "ncaam")}


def true_answers(q):
    """Which of a question's four answers are right, read again from the files."""
    foot, hoops, text, got = HISTORY["ncaaf"], HISTORY["ncaam"], q["q"], []
    year = int(m[0]) if (m := re.search(r"\b(?:19|20)\d\d\b", text)) else None
    for a in q["a"]:
        if text.startswith("Who won the Heisman"):
            good = any(h["name"] == a and h["year"] == year for t in foot.values() for h in t.get("heisman") or [])
        elif "Heisman season" in text:
            good = any(h["year"] == year for h in foot[a].get("heisman") or [])
        elif text.endswith("basketball national title?"):
            good = year in (hoops[a].get("title_years") or [])
        elif text.startswith("Who did the"):
            won = re.match(r"Who did the (.+) beat", text)[1]
            good = any(g["won"] and g["year"] == year and g["opponent"] == a for g in hoops[won]["title_games"])
        elif text.startswith("When did the"):
            good = hoops[re.match(r"When did the (.+) first", text)[1]]["tourney"]["first_bid"] == int(a)
        elif "most bowl games" in text:
            good = foot[a]["bowls"]["wins"] == max(foot[t]["bowls"]["wins"] for t in q["a"])
        elif "national titles" in text:
            good = hoops[a]["tourney"]["titles"] == max(hoops[t]["tourney"]["titles"] for t in q["a"])
        else:
            sport, venue = re.match(r"Which (football|basketball) team plays at (.+)\?", text).groups()
            good = venue in (foot if sport == "football" else hoops)[a]["story"]
        if good:
            got.append(a)
    return got


def browser(playwright):
    for channel in ("msedge", "chrome", None):
        try:
            return playwright.chromium.launch(channel=channel) if channel else playwright.chromium.launch()
        except Exception:  # noqa: BLE001 - that browser is not on this machine
            continue
    raise unittest.SkipTest("no browser here")


@unittest.skipUnless(importlib.util.find_spec("playwright"), "Playwright is not installed")
class Live(unittest.TestCase):
    """The API's code, for real, one fresh database for the class."""

    @classmethod
    def setUpClass(cls):
        from playwright.sync_api import sync_playwright
        cls.pw = sync_playwright().start()
        cls.addClassCleanup(cls.pw.stop)
        cls.browser = browser(cls.pw)
        cls.addClassCleanup(cls.browser.close)
        demo.DB = demo.Database()
        cls.server = demo.serve(0)
        cls.addClassCleanup(cls.server.server_close)
        cls.addClassCleanup(cls.server.shutdown)
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.url = f"http://localhost:{cls.server.server_address[1]}"
        cls.n = 0

    def sql(self, text, *params):
        return demo.DB.run(text, list(params))


class ServerTests(Live):
    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.page = cls.browser.new_page()
        cls.page.goto(cls.url + "/api-only")

    def call(self, action, **body):
        return self.page.evaluate("([a,b])=>apiCall(a,b)", [action, body])

    def read(self, room="SEC"):
        return self.page.evaluate("r=>apiCall('lounge-chat',null,'&room='+encodeURIComponent(r))", room)["play"]

    def items(self, room="SEC", kind=None):
        return [x for x in self.read(room)["items"] if not kind or x["kind"] == kind]

    def fan(self, room="SEC"):
        type(self).n += 1
        device = f"mdx-{self.n:024x}"
        self.call("lounge-mine", deviceId=device)
        joined = self.call("lounge-here", deviceId=device, room=room, seat="")
        return {"device": device, "pid": joined["pid"], "room": room}

    def play(self, fan, do, **more):
        return self.call("lounge-play", deviceId=fan["device"], room=fan["room"], do=do, **{"rules": 2, **more})

    def hide(self, fan, hidden=True):
        self.call("lounge-save", deviceId=fan["device"], hidden=hidden)

    # A log that makes one basket, found by playing the rules.
    def basket(self, seed, points=1):
        return self.page.evaluate("""async ([seed,points])=>{const{countShots}=await import('/api/_lounge_play.js');
          for(let up=30;up<90;up++)for(let x=60;x<=180;x+=4){const g=countShots(seed,[[0,up,x]]);if(g&&g.score>=points)return[[0,up,x]]}}""", [seed, points])

    def finish(self, fan, game, points=1):
        self.sql("UPDATE lounge_play_fans SET started_at=started_at-45000 WHERE play_id=$1 AND owner_id=$2", game["id"], fan["device"])
        return self.play(fan, "shot", id=game["id"], log=self.basket(game["seed"], points) if points else [])

    def test_a_high_five_is_seen_and_returned(self):
        a, b = self.fan("ACC"), self.fan("ACC")
        up = self.play(a, "five", to=b["pid"])
        self.assertTrue(up["ok"], up)
        seen = self.items("ACC", "five")[0]
        self.assertEqual((seen["by"]["pid"], seen["to"]["pid"], seen["back"]), (a["pid"], b["pid"], None))
        self.assertIn("already up", self.play(a, "five", to=b["pid"])["error"])
        self.assertTrue(self.play(b, "five", to=a["pid"])["item"]["back"])
        self.assertEqual(len(self.items("ACC", "five")), 1, "a return is the same high five")
        self.assertEqual(self.items("SEC", "five"), [], "another room does not see it")
        self.assertNotIn("mdx-", json.dumps(self.read("ACC")))

    def test_high_fives_stop_when_they_are_not_returned(self):
        a, b = self.fan(), self.fan()
        for _ in range(3):
            self.assertTrue(self.play(a, "five", to=b["pid"])["ok"])
            self.sql("UPDATE lounge_play SET created_at=created_at-70000, until_at=until_at-70000 WHERE owner_id=$1", a["device"])
        self.assertIn("have not returned", self.play(a, "five", to=b["pid"])["error"])

    def test_only_fans_shown_in_the_room_can_be_reached(self):
        a, b, away = self.fan(), self.fan(), self.fan("ACC")
        self.assertFalse(self.play(a, "five", to=away["pid"])["ok"])
        self.assertFalse(self.play(a, "five", to=a["pid"])["ok"])
        self.hide(b)
        self.assertFalse(self.play(a, "five", to=b["pid"])["ok"])
        self.assertIn("Show me", self.play(b, "shoot", to=a["pid"])["error"])
        # A hidden fan can still play, and the room is told nothing.
        before = len(self.items())
        alone = self.play(b, "shoot")
        self.assertTrue(alone["ok"])
        self.assertTrue(self.finish(b, alone)["ok"])
        self.assertTrue(self.play(b, "quiz")["ok"])
        read = self.read()
        self.assertEqual(len(read["items"]), before)
        self.assertNotIn(b["pid"], json.dumps(read))
        self.sql("UPDATE profiles SET debate_blocked=TRUE WHERE owner_id=$1", a["device"])
        self.assertTrue(self.play(a, "five", to=b["pid"])["stopped"])

    def test_a_fan_who_hides_disappears_from_what_is_on(self):
        a, b = self.fan("MOUNTAIN WEST"), self.fan("MOUNTAIN WEST")
        self.play(a, "five", to=b["pid"])
        self.assertEqual(len(self.items("MOUNTAIN WEST")), 1)
        self.hide(a)
        self.assertEqual(self.items("MOUNTAIN WEST"), [])

    def test_a_challenge_from_start_to_final(self):
        a, b, c = self.fan("BIG TEN"), self.fan("BIG TEN"), self.fan("BIG TEN")
        ga = self.play(a, "shoot", to=b["pid"])
        x = self.items("BIG TEN", "shot")[0]
        self.assertEqual((x["by"]["run"], x["to"]["run"]), ("playing", "ready"))
        self.assertNotIn("seed", x)
        self.assertFalse(self.play(c, "shoot", id=ga["id"])["ok"], "only the fan who was asked can answer")
        self.assertIn("already have a game", self.play(b, "shoot", to=a["pid"])["error"])
        self.assertTrue(self.finish(a, ga)["ok"])
        self.assertNotIn("score", self.items("BIG TEN", "shot")[0]["by"], "no score shows before both have played")
        gb = self.play(b, "shoot", id=ga["id"])
        self.assertEqual(gb["seed"], ga["seed"], "both get the same hoop")
        done = self.finish(b, gb, 0)
        self.assertEqual(done["score"], 0)
        x = self.items("BIG TEN", "shot")[0]
        self.assertEqual(x["state"], "done")
        self.assertGreater(x["by"]["score"], x["to"]["score"])
        self.assertTrue(x["by"]["log"])
        self.assertFalse(self.play(a, "shoot", id=ga["id"])["ok"])
        self.assertFalse(self.play(a, "shot", id=ga["id"], log=[])["ok"], "one score each")

    def test_not_now_closes_a_challenge_and_is_respected(self):
        a, b, c = self.fan("BIG 12"), self.fan("BIG 12"), self.fan("BIG 12")
        g = self.play(a, "shoot", to=b["pid"])
        self.play(c, "no", id=g["id"])
        self.assertEqual(len(self.items("BIG 12", "shot")), 1, "nobody else can close it")
        self.play(b, "no", id=g["id"])
        self.assertEqual(self.items("BIG 12", "shot"), [])
        self.assertIn("can't play right now", self.play(a, "shoot", to=b["pid"])["error"])
        self.assertTrue(self.play(b, "shoot", to=a["pid"])["ok"], "they can still ask you")

    def test_a_made_up_game_is_not_counted(self):
        a = self.fan()
        g = self.play(a, "shoot")
        log = self.basket(g["seed"])
        self.assertFalse(self.play(a, "shot", id=g["id"], log=log)["ok"], "sent before it could have been played")
        self.sql("UPDATE lounge_play_fans SET started_at=started_at-45000 WHERE play_id=$1", g["id"])
        for bad in ("99", [[0, 40]], [[0, 40, 500]], [[0, 5, 220]], [[10, 5, 120]], [[0, 40, 120], [41, 60, 120]], [[0, 99999, 120]], [[0.5, 40, 120]], [[0, 40, 120]] * 200):
            self.assertFalse(self.play(a, "shot", id=g["id"], log=bad)["ok"], str(bad)[:60])
        self.assertFalse(self.play(self.fan(), "shot", id=g["id"], log=log)["ok"], "someone else's game")
        self.sql("UPDATE lounge_play_fans SET started_at=started_at-300000 WHERE play_id=$1", g["id"])
        self.assertFalse(self.play(a, "shot", id=g["id"], log=log)["ok"], "left open too long")

    def test_the_week_has_a_best_and_starts_over(self):
        a, b = self.fan("UAC"), self.fan("UAC")
        first = self.finish(a, self.play(a, "shoot"), 1)
        self.assertTrue(first["record"])
        second = self.finish(b, self.play(b, "shoot"), 3)
        self.assertEqual(second["record"], second["score"] > first["score"])
        top = self.read("UAC")["board"]["top"]
        self.assertEqual([r["score"] for r in top], sorted([first["score"], second["score"]], reverse=True))
        self.assertFalse(self.finish(a, self.play(a, "shoot"), 0)["better"])
        self.assertEqual(len(self.read("UAC")["board"]["top"]), 2, "one line for each fan")
        self.hide(b)
        self.assertEqual([r["pid"] for r in self.read("UAC")["board"]["top"]], [a["pid"]])
        weeks = self.page.evaluate("async()=>{const m=await import('/api/_lounge_play.js');return ['2026-12-20T23:00:00Z','2026-12-21T04:00:00Z','2026-12-21T06:00:00Z','2026-12-27T20:00:00Z'].map(d=>m.weekOf(Date.parse(d)))}")
        self.assertEqual(weeks, ["2026-12-14", "2026-12-14", "2026-12-21", "2026-12-21"])
        self.sql("UPDATE lounge_records SET week='2020-01-06' WHERE owner_id=$1", a["device"])
        self.assertEqual(self.read("UAC")["board"]["top"], [])

    def test_the_harder_game_starts_a_new_board(self):
        a = self.fan("SOCON")
        old = self.play(a, "shoot", rules=None)
        self.assertIn("Reload the page", old["error"], "a page on the old rules is told, not miscounted")
        now = self.page.evaluate("async()=>{const m=await import('/api/_lounge_play.js');return m.weekOf(Date.now())}")
        self.sql("INSERT INTO lounge_records(week, room, owner_id, score, set_at) VALUES($1,'SOCON',$2,400,1)", now, a["device"])
        self.assertEqual(self.read("SOCON")["board"]["top"], [], "a best from the easier rules is not shown")
        done = self.finish(a, self.play(a, "shoot"))
        self.assertTrue(done["record"] and done["better"], done)
        self.assertEqual([r["score"] for r in self.read("SOCON")["board"]["top"]], [done["score"]])

    def test_the_hoop_rolls_away_and_the_last_ten_seconds_count_more(self):
        got = self.page.evaluate("""async()=>{const m=await import('/api/_lounge_play.js'),far=[],hx=[];let late=0,early=0;
          for(const made of [0,12]){const s=m.shotStart(77);s.made=made;let most=0,jump=0,was=s.hx;for(let i=0;i<1400;i++){m.shotStep(s);most=Math.max(most,Math.abs(s.far));if(i)jump=Math.max(jump,Math.abs(s.hx-was));was=s.hx}far.push(most);hx.push(jump)}
          for(const t of [600,1600]){const s=m.shotStart(5);while(s.t<t)m.shotStep(s);s.balls.push({x:s.hx,k:1,off:0,gold:false});m.shotStep(s);if(t===600)early=s.score;else late=s.score}
          return{far,hx,early,late}}""")
        self.assertEqual(got["far"][0], 0)
        self.assertGreater(got["far"][1], .4)
        self.assertLess(max(got["hx"]), 3, "the hoop never jumps")
        self.assertEqual(got["late"], got["early"] + 1)

    def test_a_stopped_fan_never_makes_the_board(self):
        a = self.fan("CUSA")
        self.sql("UPDATE profiles SET debate_blocked=TRUE WHERE owner_id=$1", a["device"])
        self.assertTrue(self.finish(a, self.play(a, "shoot"))["ok"])
        self.assertEqual(self.sql("SELECT * FROM lounge_records WHERE owner_id=$1", a["device"]), [])

    def back(self, quiz, ms):
        row = self.sql("SELECT data FROM lounge_play WHERE id=$1", quiz)[0]
        data = json.loads(row["data"])
        data["open"] = [t - ms for t in data["open"]]
        self.sql("UPDATE lounge_play SET data=$2 WHERE id=$1", quiz, json.dumps(data))
        return data

    def test_trivia_alone(self):
        a = self.fan("SUN BELT")
        q = self.play(a, "quiz", sport="ncaam")
        self.assertEqual(len(q["qs"]), 5)
        self.assertEqual({x["sport"] for x in q["qs"]}, {"ncaam"})
        self.assertNotIn("right", json.dumps(q["qs"]))
        self.assertLess(q["open"][0] - q["now"], 3500)
        self.assertEqual(len(q["item"]["players"]), 1, "nobody is made up")
        self.assertIn("not up yet", self.play(a, "answer", id=q["id"], q=0, pick=1)["error"])
        qs = self.back(q["id"], 4000)["qs"]
        self.assertFalse(self.play(a, "answer", id=q["id"], q=0, pick=-1)["ok"], "no peeking before the time is up")
        r = self.play(a, "answer", id=q["id"], q=0, pick=qs[0]["right"])
        self.assertEqual((r["got"], r["score"], r["marks"]), (True, 1, "o...."))
        self.assertLess(r["open"][1] - r["now"], 4600, "alone, the next one comes at once")
        again = self.play(a, "answer", id=q["id"], q=0, pick=qs[0]["right"])
        self.assertEqual(again["score"], 1, "an answer counts once")
        for i in range(1, 5):
            self.back(q["id"], 5000)
            self.assertTrue(self.play(a, "answer", id=q["id"], q=i, pick=0)["ok"])
        self.assertNotEqual(self.play(a, "quiz")["id"], q["id"], "another round is a new one")

    def test_trivia_together(self):
        a, b, late = self.fan("AMERICAN"), self.fan("AMERICAN"), self.fan("AMERICAN")
        q = self.play(a, "quiz")
        self.assertGreater(q["open"][0] - q["now"], 11000)
        self.assertEqual(self.play(b, "quiz")["id"], q["id"], "the same round")
        self.assertEqual({p["pid"] for p in self.items("AMERICAN", "quiz")[0]["players"]}, {a["pid"], b["pid"]})
        qs = self.back(q["id"], 13000)["qs"]
        right = qs[0]["right"]
        ra = self.play(a, "answer", id=q["id"], q=0, pick=right)
        rb = self.play(b, "answer", id=q["id"], q=0, pick=(right + 1) % 4)
        self.assertEqual((ra["got"], rb["got"], rb["right"]), (True, False, right))
        self.assertGreater(ra["open"][1] - ra["now"], 15000, "b is still thinking")
        self.assertAlmostEqual(rb["open"][1] - rb["now"], 7000, delta=50, msg="everyone is in, so the next one comes")
        self.assertEqual(self.items("AMERICAN", "quiz")[0]["open"], rb["open"], "and every page hears of it")
        self.assertEqual({p["pid"]: p["marks"] for p in self.items("AMERICAN", "quiz")[0]["players"]}, {a["pid"]: "o....", b["pid"]: "x...."})
        self.back(q["id"], 15500)
        self.assertEqual(self.play(late, "quiz")["marks"][0], "-", "a question that closed first is not held against you")
        self.back(q["id"], 20000)
        self.assertFalse(self.play(a, "answer", id=q["id"], q=1, pick=qs[1]["right"])["got"], "too late to count")

    def test_two_fans_who_start_at_once_share_a_round(self):
        a, b = self.fan("PATRIOT"), self.fan("PATRIOT")
        got = self.page.evaluate("l=>Promise.all(l.map(d=>apiCall('lounge-play',{deviceId:d,room:'PATRIOT',do:'quiz'})))", [a["device"], b["device"]])
        self.assertEqual(got[0]["id"], got[1]["id"])
        self.back(got[0]["id"], 200000)
        self.assertNotEqual(self.play(a, "quiz")["id"], got[0]["id"], "a finished round makes way for the next")

    def test_every_answer_comes_from_the_history_files(self):
        got = self.page.evaluate("""async()=>{const m=await import('/api/_lounge_play.js');
          const[f,h]=await Promise.all(['ncaaf','ncaam'].map(k=>realFetch('/team_history_'+k+'.json').then(r=>r.json())));
          const facts=m.triviaFacts({ncaaf:f,ncaam:h}),out=[];for(let i=1;i<=400;i++)out.push(m.questionsFor(facts,i*7919,['','ncaaf','ncaam'][i%3]));return out}""")
        kinds = set()
        for round_ in got:
            self.assertEqual(len({q["q"] for q in round_}), 5)
            for q in round_:
                kinds.add(re.sub(r"[A-Z][\w'&.-]*|\d+", "", q["q"]))
                self.assertEqual(true_answers(q), [q["a"][q["right"]]], q)
        self.assertGreater(len(kinds), 8)

    def test_leaving_takes_everything_and_signing_in_keeps_the_record(self):
        a, b, c = self.fan("MAC"), self.fan("MAC"), self.fan("MAC")
        self.finish(a, self.play(a, "shoot"))
        self.play(a, "five", to=b["pid"])
        self.sql("INSERT INTO lounge_records SELECT week, room, $2, 1, set_at FROM lounge_records WHERE owner_id=$1", a["device"], c["device"])
        best = self.sql("SELECT score FROM lounge_records WHERE owner_id=$1", a["device"])[0]["score"]
        run = "async([f,...a])=>{const m=await import('/api/_lounge_play.js');const pg=await import('/docs/lounge-play/stub.js');const db=new(pg.default?.Client||pg.Client)();await db.connect?.();await m[f](db,...a)}"
        self.page.evaluate(run, ["movePlayOwner", c["device"], a["device"]])
        self.assertEqual(self.sql("SELECT score FROM lounge_records WHERE owner_id=$1", c["device"])[0]["score"], best)
        self.assertEqual(self.items("MAC"), [])
        self.play(b, "five", to=c["pid"])
        self.page.evaluate(run, ["erasePlayOwner", c["device"]])
        for table, key in (("lounge_records", "owner_id"), ("lounge_play_fans", "owner_id"), ("lounge_play", "to_id")):
            self.assertEqual(self.sql(f"SELECT * FROM {table} WHERE {key}=$1", c["device"]), [], table)
        self.play(b, "shoot")
        self.sql("UPDATE lounge_play SET created_at=1")
        self.page.evaluate(run, ["sweepPlay"])
        self.assertEqual(self.sql("SELECT * FROM lounge_play"), [])

    def test_unknown_requests_are_refused(self):
        a = self.fan()
        self.assertFalse(self.play(a, "constructor")["ok"])
        self.assertFalse(self.play({**a, "room": "NFL"}, "quiz")["ok"])
        self.assertFalse(self.play(a, "five", to="' OR 1=1")["ok"])


class PageTests(Live):
    """Two fans in the real Lounge, one on a desktop and one on a phone."""

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.errors, cls.fans = [], []
        for size in ((1700, 950), (390, 844)):
            page = cls.browser.new_context(viewport={"width": size[0], "height": size[1]}, reduced_motion="reduce").new_page()
            page.on("pageerror", lambda e: cls.errors.append(str(e)))
            page.goto(cls.url + "/?view=lounge")
            cls.fans.append(page)
        cls.pids = []
        for page in cls.fans:
            page.click("[data-lg=joinGo]", timeout=30000)
            page.wait_for_timeout(700)
            cls.pids.append(page.evaluate("apiCall('profile-mine',{deviceId:deviceId()}).then(d=>d.profile?.pid||d.pid)"))

    def test_1_high_five_both_ways(self):
        a, b = self.fans
        a.evaluate("p=>LoungePlay.five(p)", self.pids[1])
        b.wait_for_selector(".lgpAsk", timeout=15000)
        self.assertIn("wants a high five", b.inner_text(".lgpAsk"))
        b.wait_for_selector(".lgpAsk canvas", timeout=40000)  # their face, once they are drawn
        # The server's answers wait here, so what the tap does alone can be seen.
        b.evaluate("""()=>{const f=window.fetch;window.HELD=[];window.fetch=(u,i)=>String(u?.url||u).includes('lounge-play')&&window.HELD
          ?new Promise((ok,no)=>HELD.push(lost=>lost?no(new TypeError('offline')):f(u,i).then(ok,no))):f(u,i)}""")
        b.click(".lgpAsk .main")
        self.assertNotIn("wants", b.inner_text(".lgpAsks"), "gone on the tap, before the server answers")
        self.assertEqual(self.sql("SELECT state FROM lounge_play WHERE kind='five'"), [{"state": "open"}])
        b.evaluate("HELD.shift()(true)")
        b.wait_for_selector(".lgpAsk:has-text('wants a high five')", timeout=5000)  # not saved, so it is back
        b.click(".lgpAsk:has-text('wants a high five') .main")
        self.assertNotIn("wants", b.inner_text(".lgpAsks"))
        b.evaluate("()=>{const go=HELD.shift();HELD=null;go()}")
        for _ in range(50):
            b.wait_for_timeout(100)
            if self.sql("SELECT state FROM lounge_play WHERE kind='five'") == [{"state": "back"}]:
                break
        else:
            self.fail("the return was never saved")
        b.wait_for_function("()=>!LoungePlay.waiting(%s)" % json.dumps(self.pids[0]), timeout=15000)
        self.assertNotIn("wants", b.inner_text(".lgpAsks"))

    def test_2_windows_fit_and_close(self):
        for page, width in zip(self.fans, (1700, 390)):
            page.evaluate("LoungePlay.shoot()")
            page.wait_for_selector(".lgpCourt")
            box = page.query_selector(".lgpWin").bounding_box()
            self.assertGreaterEqual(box["x"], 0)
            self.assertLessEqual(box["x"] + box["width"], width)
            for button in page.query_selector_all(".lgpWin button"):
                self.assertGreaterEqual(button.bounding_box()["height"], 40)
            page.keyboard.press("Escape")
            self.assertFalse(page.evaluate("LoungePlay.isOpen()"))

    def test_3_a_round_of_trivia_on_two_pages(self):
        a, b = self.fans
        a.evaluate("LoungePlay.trivia()")
        b.click(".lgpAsk .main:has-text('Join')", timeout=15000)
        for page in (a, b):
            page.wait_for_selector(".lgpAnswer", timeout=20000)
        self.assertEqual(a.inner_text(".lgpQ h4"), b.inner_text(".lgpQ h4"))
        right = json.loads(self.sql("SELECT data FROM lounge_play WHERE kind='quiz'")[0]["data"])["qs"][0]["right"]
        a.click(f".lgpAnswer:nth-child({right + 1})")
        a.wait_for_selector(".lgpAnswer.right")
        self.assertEqual(a.inner_text(".lgpSay"), "Correct.")
        b.click(f".lgpAnswer:nth-child({(right + 1) % 4 + 1})")
        b.wait_for_selector(".lgpAnswer.wrong")
        self.assertTrue(b.inner_text(".lgpSay").startswith("It was "))
        self.assertEqual(len(b.query_selector_all(".lgpPlayers li")), 2)
        for page in (a, b):
            page.evaluate("LoungePlay.close()")

    def test_4_a_round_ends_on_the_stand(self):
        a = self.fans[0]
        self.sql("UPDATE lounge_play SET state='over', until_at=1")
        a.evaluate("LoungePlay.trivia()")
        for i in range(5):
            a.wait_for_selector(f".lgpKicker:has-text('question {i + 1} of') ~ .lgpAnswers .lgpAnswer:enabled", timeout=20000)
            qs = json.loads(self.sql("SELECT data FROM lounge_play WHERE kind='quiz' AND state='open'")[0]["data"])["qs"]
            a.click(f".lgpAnswer:nth-child({(qs[i]['right'] + (i == 2)) % 4 + 1})")
        a.wait_for_selector(".lgpWon.in", timeout=9000)
        self.assertEqual(a.inner_text(".lgpWon"), "Good round")
        self.assertEqual(a.eval_on_selector_all(".lgpRecap li", "l=>l.map(x=>x.className)"), ["yes", "yes", "no", "yes", "yes"])
        self.assertEqual(a.eval_on_selector_all(".lgpRecap b", "l=>l.map(x=>x.firstChild.textContent)"), [q["a"][q["right"]] for q in qs])
        self.assertEqual(a.get_attribute(".lgpTV", "aria-label"), "You got 4 of 5")
        a.evaluate("LoungePlay.close()")

    def test_5_the_leaders_board_keeps_the_servers_order(self):
        page = self.browser.new_context(viewport={"width": 1700, "height": 950}, reduced_motion="reduce").new_page()
        page.on("pageerror", lambda e: self.errors.append(str(e)))
        # The panel lists the leaders for a fan sitting at the bar: a way to sit down.
        lounge = (ROOT / "app-lounge.js").read_text(encoding="utf-8")
        page.route("**/app-lounge.js*", lambda route: route.fulfill(content_type="text/javascript", body=lounge.replace(
            "window.MatchdayLounge={", "window.MatchdayLounge={room:h=>enter(h,true),sit:()=>sitAt(me,SEATS.find(s=>s.z==='bar'&&!s.by)),", 1)))
        page.goto(self.url + "/")
        page.wait_for_function("typeof setView==='function'&&typeof profileRecord==='function'", timeout=30000)
        # Not in order of wins or of hit rate: the page must not rank anyone itself.
        page.evaluate("""()=>{const f=window.fetch,row=(name,hits,graded,qualified)=>({pid:null,handle:'H',name,hits,graded,qualified});
          const board=[row('Ann',13,15,true),row('A very long fan name',147,200,true),row('Cy',30,40,true),row('Dee',1,1,false)];
          window.fetch=(u,i)=>String(u?.url||u).includes('action=leaderboard')?Promise.resolve(new Response(JSON.stringify({ok:true,board}))):f(u,i);
          window.DRAWN=[];const t=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(s,...a){DRAWN.push(String(s));return t.call(this,s,...a)};
          setView('lounge')}""")
        page.click("[data-lg=joinGo]", timeout=30000)
        page.click("[data-desk=room]")
        page.evaluate("MatchdayLounge.room('SUN BELT')")  # a room with the board on its wall
        page.evaluate("MatchdayLounge.sit()")
        page.wait_for_selector(".lgLeaders li", state="attached", timeout=15000)
        self.assertEqual(page.eval_on_selector_all(".lgLeaders li", "l=>l.map(x=>[...x.children].map(c=>c.textContent))"),
                         [["Ann", "13\u20132"], ["A very long fan name", "147\u201353"], ["Cy", "30\u201310"]])
        page.wait_for_function("DRAWN.includes('30\u201310')", timeout=15000)
        drawn = page.evaluate("DRAWN")
        last = len(drawn) - drawn[::-1].index("PICK 'EM LEADERS")
        self.assertEqual([drawn[last], *drawn[last + 1:last + 6:2]], ["Ann", "13\u20132", "147\u201353", "30\u201310"])
        self.assertNotIn("Dee", drawn)
        page.context.close()

    def test_6_nothing_broke(self):
        self.assertEqual(self.errors, [])


del Live  # a base, not a test


if __name__ == "__main__":
    unittest.main()
