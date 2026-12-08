"""The stream overlays (overlays/) and their data builder.

The overlays are a product in development: they run on a streamer's machine
from overlays/serve.py and are not published on the site. These tests pin what
must hold for them to be trusted on air: a game's live score lands on the right
side even when the feeds name the sides the other way round, the market never
reaches an overlay, and the local server serves only the overlay files and
takes orders only from its own studio page.
"""
import http.client
import json
import pathlib
import re
import threading
import unittest
from datetime import datetime, timedelta, timezone
from http.server import ThreadingHTTPServer
from unittest import mock

import build_overlay_data as overlay_data
from build_embed_data import Logos

ROOT = pathlib.Path(__file__).resolve().parent.parent
NOW = datetime(2026, 12, 8, 18, 0, tzinfo=timezone.utc)


def _stamp(dt):
    return dt.strftime("%Y-%m-%dT%H:%M:%SZ")


def _pick(eid, away, home, home_pct, when):
    return {"sport": "ncaam", "event_id": f"ncaam:{eid}", "away": away, "home": home, "kickoff": _stamp(when),
            "basis": "live_shadow_forecast",
            "sides": [{"is_home": True, "model_pct": home_pct, "market_pct": 66.6},
                      {"is_home": False, "model_pct": 100 - home_pct, "market_pct": 33.4}],
            "projected_score": {"away": 70, "home": 75}}


def _document():
    teams = ["Duke Blue Devils", "Houston Cougars", "Illinois Fighting Illini", "Texas Longhorns"]
    ranking = [{"rank": i + 1, "team_name": n, "rating": 30.0 - i, "wins": 8, "losses": i, "season_games": 8 + i}
               for i, n in enumerate(teams)]
    tonight = NOW + timedelta(hours=5)
    return {"generated_at": _stamp(NOW),
            "rankings": {"ncaam": {"available": True, "published_on": "2026-12-07", "season_in_progress": True,
                                   "rankings": ranking}},
            "picks": [
                _pick("1", "Houston Cougars", "Duke Blue Devils", 60.0, tonight),
                _pick("2", "Texas Longhorns", "Illinois Fighting Illini", 70.0, tonight),
                _pick("3", "Duke Blue Devils", "Texas Longhorns", 55.0, NOW - timedelta(hours=20)),
                _pick("4", "Duke Blue Devils", "Houston Cougars", 50.0, NOW + timedelta(days=20)),
            ]}


def _fixtures():
    tonight = _stamp(NOW + timedelta(hours=5))
    return [
        # Same orientation as the pick.
        {"home": {"name": "Duke"}, "away": {"name": "Houston"}, "kickoff": tonight, "status": "UPCOMING",
         "live_id": "111", "live_flip": False, "market_pct": 66.6},
        # A neutral-site fixture naming the sides the other way round.
        {"home": {"name": "Texas"}, "away": {"name": "Illinois"}, "kickoff": tonight, "status": "UPCOMING",
         "live_id": "222", "live_flip": False},
        # Finished yesterday, reversed as well: the final must land on the pick's sides.
        {"home": {"name": "Duke"}, "away": {"name": "Texas"}, "kickoff": _stamp(NOW - timedelta(hours=20)),
         "status": "FINISHED", "live_id": "333", "live_flip": False, "score": {"home": 80, "away": 70}},
    ]


class BuilderTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = overlay_data.build_sport(_document(), _fixtures(), "ncaam", Logos(), NOW)
        cls.games = {g["id"]: g for g in cls.data["games"]}

    def test_games_inside_the_window_only(self):
        self.assertEqual(sorted(self.games), ["1", "2", "3"])  # game 4 is twenty days out

    def test_each_game_carries_its_live_id(self):
        self.assertEqual([self.games[i]["live_id"] for i in ("1", "2", "3")], ["111", "222", "333"])

    def test_reversed_fixture_flips_the_live_score_onto_the_pick_sides(self):
        self.assertFalse(self.games["1"]["flip"])
        self.assertTrue(self.games["2"]["flip"])

    def test_a_final_is_oriented_to_the_pick(self):
        # The pick is Duke (away) at Texas (home); the fixture had Duke at home with 80.
        self.assertEqual(self.games["3"]["final"], {"a": 80, "h": 70})

    def test_ranks_short_names_and_logos(self):
        home = self.games["1"]["home"]
        self.assertEqual((home["short"], home["logo"], home["rank"], home["record"]), ("Duke", "duke.png", 1, "8-0"))

    def test_the_market_never_reaches_an_overlay(self):
        raw = json.dumps(self.data)
        self.assertNotIn("market", raw)
        self.assertNotIn("66.6", raw)

    def test_featured_is_an_upcoming_game(self):
        self.assertIn(self.data["featured"], ("1", "2"))

    def test_build_writes_whole_files(self):
        import tempfile
        with tempfile.TemporaryDirectory() as tmp:
            paths = overlay_data.build(pathlib.Path(tmp), document=_document(),
                                       fixtures={"ncaam": _fixtures(), "ncaaf": []}, now=NOW)
            self.assertEqual(sorted(p.name for p in paths), ["ncaaf.json", "ncaam.json"])
            self.assertFalse(list(pathlib.Path(tmp).glob("*.tmp")))


class ServerTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        import sys
        sys.path.insert(0, str(ROOT / "overlays"))
        import serve
        cls.serve = serve
        cls.server = ThreadingHTTPServer(("127.0.0.1", 0), serve.Handler)
        cls.port = cls.server.server_address[1]
        cls.patch = mock.patch.object(serve, "PORT", cls.port)
        cls.patch.start()
        cls.state_file = mock.patch.object(serve, "STATE_FILE", pathlib.Path(ROOT / "overlays" / "data" / "_test_state.json"))
        cls.state_file.start()
        serve.Handler.state = json.loads(json.dumps(serve.DEFAULT_STATE))
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.patch.stop()
        cls.state_file.stop()
        (ROOT / "overlays" / "data" / "_test_state.json").unlink(missing_ok=True)

    def _req(self, method, path, body=None, headers=None):
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=5)
        h = {"Host": f"127.0.0.1:{self.port}"}
        h.update(headers or {})
        conn.request(method, path, body=body, headers=h)
        r = conn.getresponse()
        data = r.read()
        conn.close()
        return r.status, data

    def test_serves_overlays_and_logos_only(self):
        self.assertEqual(self._req("GET", "/overlays/bug.html")[0], 200)
        self.assertEqual(self._req("GET", "/team-logos/duke.png")[0], 200)
        for path in ("/overlays/serve.py", "/AGENTS.md", "/overlays/../build_overlay_data.py",
                     "/team-logos/../../AGENTS.md", "/overlays/%2e%2e/AGENTS.md", "/config_keys.py"):
            with self.subTest(path=path):
                self.assertEqual(self._req("GET", path)[0], 404)

    def test_another_host_name_is_refused(self):
        self.assertEqual(self._req("GET", "/overlays/state", headers={"Host": f"evil.example:{self.port}"})[0], 403)

    def test_only_the_studio_can_change_what_is_on_air(self):
        good = {"Origin": f"http://127.0.0.1:{self.port}", "Content-Type": "application/json"}
        self.assertEqual(self._req("POST", "/overlays/state", '{"game":"x1"}',
                                   {**good, "Origin": "https://evil.example"})[0], 403)
        self.assertEqual(self._req("POST", "/overlays/state", '{"game":"x1"}',
                                   {**good, "Content-Type": "text/plain"})[0], 403)
        self.assertEqual(self._req("POST", "/overlays/state", "x" * 5000, good)[0], 413)
        status, body = self._req("POST", "/overlays/state",
                                 json.dumps({"game": "401906764", "sport": "nfl", "show": {"matchup": True, "x": 1}}), good)
        self.assertEqual(status, 200)
        state = json.loads(body)
        self.assertEqual((state["game"], state["sport"], state["show"]["matchup"]), ("401906764", "ncaam", True))
        self.assertNotIn("x", state["show"])

    def test_bad_values_keep_the_current_state(self):
        current = json.loads(json.dumps(self.serve.DEFAULT_STATE))
        cleaned = self.serve.clean_state({"game": "<script>", "sport": "nba", "show": {"bug": "yes"}}, current)
        self.assertEqual(cleaned, current)

    def test_bug_and_ticker_start_on_air_and_the_big_cards_off(self):
        self.assertEqual(self.serve.DEFAULT_STATE["show"], {"bug": True, "ticker": True, "matchup": False, "final": False})


class PageTests(unittest.TestCase):
    def _read(self, name):
        return (ROOT / "overlays" / name).read_text(encoding="utf-8")

    def test_not_published_on_the_site(self):
        workflow = (ROOT / ".github" / "workflows" / "deploy.yml").read_text(encoding="utf-8")
        self.assertNotIn("overlays/", workflow)
        self.assertNotIn("build_overlay_data", workflow)

    def test_overlay_data_is_never_committed(self):
        self.assertIn("overlays/data/", (ROOT / ".gitignore").read_text(encoding="utf-8"))

    def test_every_layout_page_exists_and_loads_the_shared_files(self):
        for name in ("bug", "ticker", "matchup", "final"):
            markup = self._read(f"{name}.html")
            with self.subTest(layout=name):
                self.assertIn(f'data-layout="{name}"', markup)
                self.assertIn('src="overlay.js"', markup)
                self.assertIn("script-src 'self'", markup)

    def test_a_test_feed_may_only_be_local(self):
        script = self._read("overlay.js")
        self.assertIn(r"/^http:\/\/(127\.0\.0\.1|localhost):\d+\//", script)

    def test_portrait_keeps_every_overlay_in_tiktoks_clear_area(self):
        # TikTok LIVE covers the top 240px, the bottom 660px and 120px at each side of
        # a 1080x1920 canvas; every portrait panel must sit in the 840x1020 between.
        css = self._read("overlay.css")
        self.assertIn("body.portrait{width:1080px;height:1920px}", css)

        def rule(panel):
            found = re.search(r"body\.portrait #" + panel + r"\{([^}]*)\}", css)
            self.assertIsNotNone(found, panel)
            return dict(re.findall(r"(left|top|bottom|width):(\d+)px", found.group(1)))

        for panel in ("bug", "tk", "mu", "fin"):
            box = rule(panel)
            with self.subTest(panel=panel):
                self.assertLessEqual(int(box["width"]), 840)
                if panel == "fin":  # centred on the clear area: 240 + 1020 / 2
                    self.assertEqual(int(box["top"]), 750)
                    continue
                self.assertGreaterEqual(int(box["left"]), 120)
                self.assertLessEqual(int(box["left"]) + int(box["width"]), 960)
                if "top" in box:
                    self.assertGreaterEqual(int(box["top"]), 240)
                if "bottom" in box:
                    self.assertGreaterEqual(int(box["bottom"]), 660)

    def test_stream_name_is_capped_and_always_escaped(self):
        script = self._read("overlay.js")
        self.assertRegex(script, r"name: String\(q\.get\('name'\) \|\| ''\).*\.slice\(0, 32\)")
        drawn = [m.start() for m in re.finditer(r"opt\.name", script)]
        self.assertTrue(drawn)
        for at in drawn:
            before = script[max(0, at - 4):at]
            # Either a condition (opt.name ? ...) or wrapped in esc(); never raw markup.
            with self.subTest(at=at):
                self.assertTrue(before.endswith("esc(") or script[at:at + 12].startswith("opt.name ?"), script[at - 40:at + 20])

    def test_studio_offers_the_portrait_canvas_and_a_stream_name(self):
        markup, script = self._read("studio.html"), self._read("studio.js")
        self.assertIn('data-v="portrait"', markup)
        self.assertIn('id="name" type="text" maxlength="32"', markup)
        self.assertIn("p.set('canvas', 'portrait')", script)
        self.assertIn("p.set('name', name)", script)

    def test_copy_avoids_betting_words(self):
        for name in ("overlay.js", "studio.js", "studio.html"):
            text = self._read(name).lower()
            for word in ("odds", "spread", "moneyline", " bet", "price", "lock of"):
                with self.subTest(file=name, word=word):
                    self.assertNotIn(word, text)


if __name__ == "__main__":
    unittest.main()
