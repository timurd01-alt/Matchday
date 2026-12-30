"""The Lounge's shared activities: high fives and Pop-a-shot challenges.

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

    def test_no_trivia_and_no_staff_box(self):
        lounge = (ROOT / "app-lounge.js").read_text(encoding="utf-8")
        self.assertNotRegex(CLIENT + CSS, "(?i)trivia")
        self.assertNotIn("Behind the bar", lounge)
        self.assertNotIn("Waiting tables'", lounge)

    def test_plain_words(self):
        shown = " ".join(re.findall(r"'([^'\n]*)'|\"([^\"\n]*)\"|`([^`\n]*)`", CLIENT) and [a or b or c for a, b, c in re.findall(r"'([^'\n]*)'|\"([^\"\n]*)\"|`([^`\n]*)`", CLIENT)]).lower()
        for word in ("wager", "odds", "spread", "price", "parlay", "coins", "daily", "streak", "platform26"):
            self.assertNotRegex(shown, rf"\b{word}\b")
        self.assertNotIn("\u2014", CLIENT + CSS)

    def test_motion_can_be_turned_off(self):
        self.assertIn("prefers-reduced-motion", CSS)
        self.assertIn("prefers-reduced-motion", CLIENT)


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

    def badge(self, fan):
        return self.sql("SELECT badge FROM profile_badges WHERE public_id=$1", fan["pid"])

    def test_beating_or_losing_to_two_fans_earns_the_badge(self):
        a, b, c = self.fan("CAA"), self.fan("CAA"), self.fan("CAA")
        for other in (b, b, c):
            self.assertEqual(self.badge(a), [])
            g = self.play(a, "shoot", to=other["pid"])
            self.finish(a, g)
            self.finish(other, self.play(other, "shoot", id=g["id"]))
        self.assertEqual(self.badge(a), [{"badge": "halftime-show"}])
        self.assertEqual(self.badge(b), [])

    def test_a_round_left_from_before_is_not_shown(self):
        a = self.fan("HORIZON")
        self.sql("INSERT INTO lounge_play(id, room, kind, owner_id, state, data, created_at, until_at) VALUES('oldround1','HORIZON','quiz',$1,'open','{}',1,99999999999999)", a["device"])
        self.assertEqual(self.items("HORIZON"), [])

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

    def test_a_bar_holds_twenty_fans(self):
        fans = [self.fan("BIG SKY") for _ in range(20)]
        full = lambda: self.page.evaluate("()=>apiCall('lounge',null,'')")["full"]
        late = self.fan("SEC")
        come = lambda who, room, **more: self.call("lounge-here", deviceId=who["device"], room=room, seat="", **more)
        self.assertTrue(come(late, "BIG SKY")["full"])
        self.assertEqual(self.sql("SELECT lounge_room FROM profiles WHERE owner_id=$1", late["device"]), [{"lounge_room": "SEC"}], "they stay where they were")
        self.assertEqual(full(), ["BIG SKY"])
        self.assertTrue(come(fans[3], "BIG SKY")["ok"], "whoever is inside keeps their place")
        self.hide(fans[0])
        self.assertTrue(come(late, "BIG SKY")["full"], "a hidden fan still takes a place")
        come(fans[1], "", left=True)
        self.assertEqual(full(), [])
        self.assertTrue(come(late, "BIG SKY")["ok"], "a place opened up")
        self.assertTrue(come(fans[1], "BIG SKY")["full"])
        self.sql("UPDATE profiles SET lounge_at=lounge_at-200000 WHERE owner_id=$1", fans[2]["device"])
        self.assertTrue(come(fans[1], "BIG SKY")["ok"], "someone who vanished gives up their place")
        self.assertTrue(come(fans[2], "BIG SKY")["full"])

    def test_a_watch_party_has_no_limit(self):
        for _ in range(23):
            self.assertTrue(self.fan("cfbd-77")["pid"])
        self.assertEqual(self.sql("SELECT COUNT(*) AS n FROM profiles WHERE lounge_room='cfbd-77'"), [{"n": 23}])

    def test_unknown_requests_are_refused(self):
        a = self.fan()
        self.assertFalse(self.play(a, "constructor")["ok"])
        self.assertEqual(self.play(a, "quiz")["error"], "Unknown action.", "trivia rounds are gone")
        self.assertFalse(self.play({**a, "room": "NFL"}, "shoot")["ok"])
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

    def wait_until(self, page, code, ms):
        """Ask again and again. The page's own security policy blocks wait_for_function's retries."""
        code = f"()=>!!({code[4:] if code.startswith('()=>') else code})"
        for _ in range(ms // 100):
            if page.evaluate(code):
                return
            page.wait_for_timeout(100)
        self.fail("never true: " + code)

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
        self.wait_until(b, "()=>!LoungePlay.waiting(%s)" % json.dumps(self.pids[0]), 15000)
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

    def test_3_the_leaders_board_keeps_the_servers_order(self):
        page = self.browser.new_context(viewport={"width": 1700, "height": 950}, reduced_motion="reduce").new_page()
        page.on("pageerror", lambda e: self.errors.append(str(e)))
        # The panel lists the leaders for a fan sitting at the bar: a way to sit down.
        lounge = (ROOT / "app-lounge.js").read_text(encoding="utf-8")
        page.route("**/app-lounge.js*", lambda route: route.fulfill(content_type="text/javascript", body=lounge.replace(
            "window.MatchdayLounge={", "window.MatchdayLounge={room:h=>enter(h,true),sit:()=>sitAt(me,SEATS.find(s=>s.z==='bar'&&!s.by)),", 1)))
        page.goto(self.url + "/")
        self.wait_until(page, "typeof setView==='function'&&typeof profileRecord==='function'", 30000)
        # Not in order of wins or of hit rate: the page must not rank anyone itself.
        page.evaluate("""()=>{const f=window.fetch,row=(name,hits,graded,qualified)=>({pid:null,handle:'H',name,hits,graded,qualified});
          const board=[row('Ann',13,15,true),row('A very long fan name',147,200,true),row('Cy',30,40,true),row('Dee',1,1,false)];
          window.fetch=(u,i)=>String(u?.url||u).includes('action=leaderboard')?Promise.resolve(new Response(JSON.stringify({ok:true,board}))):f(u,i);
          setView('lounge')}""")
        page.click("[data-lg=joinGo]", timeout=30000)
        page.click("[data-desk=room]")
        page.evaluate("MatchdayLounge.room('SUN BELT')")
        page.evaluate("MatchdayLounge.sit()")
        page.wait_for_selector(".lgLeaders li", state="attached", timeout=15000)
        self.assertEqual(page.eval_on_selector_all(".lgLeaders li", "l=>l.map(x=>[...x.children].map(c=>c.textContent))"),
                         [["Ann", "13\u20132"], ["A very long fan name", "147\u201353"], ["Cy", "30\u201310"]])
        page.context.close()

    def fill(self, room, n=20):
        self.sql("DELETE FROM profiles WHERE owner_id LIKE 'fill-%'")
        for i in range(n):
            self.sql("INSERT INTO profiles(owner_id, public_id, handle, created_at, updated_at, last_seen_at, lounge_room, lounge_at) VALUES($1,$2,$3,1,1,1,$4,$5)",
                     f"fill-{i}", f"f111{i:06x}", f"Fan {i}", room, 99999999999999)

    def test_3b_a_full_bar_sends_you_to_another(self):
        for width in (1700, 390):
            page = self.browser.new_context(viewport={"width": width, "height": 900}, reduced_motion="reduce").new_page()
            page.on("pageerror", lambda e: self.errors.append(str(e)))
            self.fill("")
            page.goto(self.url + "/?view=lounge")
            page.wait_for_selector("[data-lg=joinGo]:has-text('Pick a bar')", timeout=30000)
            # The conferences come with the site's standings, which the demo has none of.
            page.evaluate("()=>{DATA.standings=['SEC','ACC','Big Ten'].map(group=>({group,teams:[{name:group+' team'}]}));MatchdayLounge.live()}")
            page.wait_for_selector("[data-lg=joinGo]:has-text('Go to')", timeout=5000)
            self.assertEqual(page.inner_text("[data-lg=joinWho]"), "The Matchday bar is full right now.")
            page.click("[data-lg=joinGo]")
            page.wait_for_selector("[data-lg=join]", state="hidden", timeout=15000)
            self.assertNotIn("Matchday", page.inner_text("[data-lg=door]"))
            page.click("[data-lg=door]")
            tile = page.locator(".lgRoom").first
            self.assertIn("Full", tile.inner_text())
            tile.click(force=True)  # marked as not available, but it still says why
            self.assertEqual(page.inner_text("[data-lg=roomsNote]"), "The Matchday bar is full right now.")
            # A bar that fills up after the menu was drawn: the server has the last word.
            here, name = page.inner_text("[data-lg=door]"), page.locator(".lgRoom:not(.full):not([aria-pressed=true]) b").first.inner_text()
            self.sql("UPDATE profiles SET lounge_room=$1 WHERE owner_id LIKE 'fill-%'", name.upper())
            page.locator(".lgRoom", has=page.locator(f"b:text-is('{name}')")).click()
            page.wait_for_selector(f"[data-lg=roomsNote]:has-text('{name} bar is full')", timeout=15000)
            self.assertEqual(page.inner_text("[data-lg=door]"), here, "still in the bar they were in")
            self.fill("", 0)
            page.context.close()

    def test_4_nothing_broke(self):
        self.assertEqual(self.errors, [])


del Live  # a base, not a test


if __name__ == "__main__":
    unittest.main()
