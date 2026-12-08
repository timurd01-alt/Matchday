"""live_ids: which NCAA.com game each near-kickoff fixture is (live scores)."""

import datetime as dt
import unittest

import live_ids

NOW = dt.datetime(2026, 12, 6, 1, 0, tzinfo=dt.timezone.utc)


def board_game(gid, home, away, kickoff, seo_home="", seo_away=""):
    return {"game": {"gameID": gid, "startTimeEpoch": str(int(kickoff.timestamp())),
                     "home": {"names": {"short": home, "seo": seo_home}},
                     "away": {"names": {"short": away, "seo": seo_away}}}}


def fixture(home, away, kickoff, status="UPCOMING", home_group="X", away_group="Y"):
    return {"home": {"name": home, "group": home_group}, "away": {"name": away, "group": away_group},
            "kickoff": kickoff.strftime("%Y-%m-%dT%H:%M:%SZ"), "status": status}


class KeyTests(unittest.TestCase):
    def test_ncaa_abbreviations_fold_to_our_names(self):
        for ours, theirs in [("Oklahoma State", "Oklahoma St."), ("St. John's", "St. John's (NY)"),
                             ("North Carolina A&T", "N.C. A&T"), ("Florida Atlantic", "Fla. Atlantic"),
                             ("SE Louisiana", "Southeastern La."), ("San José State", "San Jose St.")]:
            ours_names = live_ids._our_names({"name": ours})
            theirs_names = live_ids._board_names({"names": {"short": theirs}})
            self.assertTrue(ours_names & theirs_names, (ours, theirs, ours_names, theirs_names))


class StampTests(unittest.TestCase):
    def run_stamp(self, matches, games, competition="NCAAM"):
        return live_ids.stamp(matches, competition, now=NOW, fetch=lambda path: {"games": games})

    def test_both_names_link_and_neutral_site_flips(self):
        k = NOW - dt.timedelta(hours=1)
        a = fixture("Oklahoma State", "Saint Mary's", k)
        b = fixture("BYU", "Northwestern", k)
        report = self.run_stamp([a, b], [board_game("1", "Oklahoma St.", "Saint Mary's (CA)", k),
                                         board_game("2", "Northwestern", "BYU", k)])
        self.assertEqual(report["linked"], 2)
        self.assertEqual((a["live_id"], a.get("live_flip")), ("1", None))
        self.assertEqual((b["live_id"], b.get("live_flip")), ("2", True))

    def test_acronym_links_through_the_certain_side(self):
        k = NOW - dt.timedelta(hours=1)
        m = fixture("Maryland Eastern Shore", "North Carolina A&T", k)
        self.run_stamp([m], [board_game("7", "UMES", "N.C. A&T", k)])
        self.assertEqual(m["live_id"], "7")

    def test_one_side_match_refused_when_opponent_plays_elsewhere_for_us(self):
        # Our schedule says Duke v Army, but the board's Duke game is against a
        # team we have on another fixture: that is not certain, so no link.
        k = NOW - dt.timedelta(hours=1)
        duke = fixture("Duke", "Army", k)
        other = fixture("Navy", "Kansas", k)
        self.run_stamp([duke, other], [board_game("9", "Duke", "Navy", k)])
        self.assertNotIn("live_id", duke)

    def test_miami_is_miami_florida_never_miami_ohio(self):
        k = NOW - dt.timedelta(hours=1)
        m = fixture("Miami", "Unknown School", k)
        self.run_stamp([m], [board_game("1", "Buffalo", "Miami (OH)", k),
                             board_game("2", "Miami (FL)", "Stetson", k)])
        self.assertEqual(m["live_id"], "2")
        ohio = fixture("Miami", "Unknown School", k)
        self.run_stamp([ohio], [board_game("1", "Buffalo", "Miami (OH)", k)])
        self.assertNotIn("live_id", ohio)

    def test_two_board_games_for_one_name_are_ambiguous(self):
        k = NOW - dt.timedelta(hours=1)
        m = fixture("Duke", "Unknown School", k)
        self.run_stamp([m], [board_game("1", "Duke", "Stetson", k),
                             board_game("2", "Buffalo", "Duke", k)])
        self.assertNotIn("live_id", m)

    def test_kickoff_must_agree(self):
        k = NOW - dt.timedelta(hours=1)
        m = fixture("Duke", "Army", k)
        self.run_stamp([m], [board_game("1", "Duke", "Army", k + dt.timedelta(hours=7))])
        self.assertNotIn("live_id", m)

    def test_only_near_kickoff_unfinished_fixtures_are_considered(self):
        k = NOW - dt.timedelta(hours=1)
        done = fixture("Duke", "Army", k, status="FINISHED")
        far = fixture("Duke", "Army", NOW + dt.timedelta(days=3))
        calls = []
        report = live_ids.stamp([done, far], "NCAAM", now=NOW, fetch=lambda p: calls.append(p) or {})
        self.assertEqual(report["candidates"], 0)
        self.assertEqual(calls, [])

    def test_a_failed_board_links_nothing_and_clears_stale_ids(self):
        k = NOW - dt.timedelta(hours=1)
        m = fixture("Duke", "Army", k)
        m["live_id"], m["live_flip"] = "old", True

        def boom(path):
            raise OSError("down")
        report = live_ids.stamp([m], "NCAAM", now=NOW, fetch=boom)
        self.assertEqual(report["linked"], 0)
        self.assertTrue(report["errors"])
        self.assertNotIn("live_id", m)
        self.assertNotIn("live_flip", m)

    def test_football_reads_one_weekly_board(self):
        paths = []
        k1, k2 = NOW - dt.timedelta(hours=2), NOW + dt.timedelta(hours=20)
        live_ids.stamp([fixture("Georgia", "Texas", k1), fixture("Indiana", "UCLA", k2)], "NCAAF",
                       now=NOW, fetch=lambda p: paths.append(p) or {"games": []})
        self.assertEqual(paths, ["/scoreboard/football/fbs"])



def final_game(gid, home, away, kickoff):
    item = board_game(gid, home, away, kickoff)
    item["game"]["gameState"] = "final"
    return item


def archived(num, home, away, kickoff):
    return {"id": f"ncaam-{num}", "kickoff": kickoff.strftime("%Y-%m-%dT%H:%M:%SZ"), "status": "FINISHED",
            "home": {"name": home}, "away": {"name": away}}


class SeasonTests(unittest.TestCase):
    """Finished games keep their NCAA.com id so an old result opens with its box score."""

    def test_one_game_under_every_id_scheme_is_one_cache_key(self):
        self.assertEqual({live_ids._num(x) for x in ("cbbd-373057", "ncaam-373057", 373057)}, {"373057"})
        self.assertIsNone(live_ids._num("tbd"))

    def test_cache_round_trips_and_a_missing_file_is_empty(self):
        import tempfile, pathlib
        with tempfile.TemporaryDirectory() as tmp:
            path = pathlib.Path(tmp) / "ids.json"
            cache = live_ids.load_cache(path)
            self.assertEqual(cache["ncaam"], {"ids": {}, "boards": {}})
            live_ids.remember(cache, "NCAAM", {"id": "cbbd-5", "live_id": "6651023", "live_flip": True})
            live_ids.save_cache(cache, path)
            self.assertEqual(live_ids.load_cache(path)["ncaam"]["ids"], {"5": ["6651023", True]})

    def test_cached_ids_fill_only_fixtures_without_one(self):
        cache = live_ids.load_cache("does-not-exist.json")
        cache["ncaam"]["ids"] = {"5": ["111", True], "6": ["222", False]}
        fresh = {"id": "cbbd-6", "live_id": "999"}
        old, unknown = {"id": "ncaam-5"}, {"id": "cbbd-7"}
        self.assertEqual(live_ids.apply_cached([fresh, old, unknown], "NCAAM", cache), 1)
        self.assertEqual((old["live_id"], old["live_flip"]), ("111", True))
        self.assertEqual(fresh["live_id"], "999")
        self.assertNotIn("live_id", unknown)

    def test_a_finished_board_is_read_once(self):
        k = NOW - dt.timedelta(days=3)
        rows = [archived(1, "Villanova", "Notre Dame", k)]
        cache = live_ids.load_cache("does-not-exist.json")
        paths = []
        def fetch(path):
            paths.append(path)
            return {"games": [final_game("6651023", "Notre Dame", "Villanova", k)]}
        report = live_ids.link_season("NCAAM", rows, cache, fetch=fetch, now=NOW, pause=0)
        self.assertEqual(report["linked"], 1)
        self.assertEqual(cache["ncaam"]["ids"]["1"], ["6651023", True])
        self.assertEqual(list(cache["ncaam"]["boards"].values()), ["done"])
        rows.append(archived(2, "Duke", "Army", k))
        live_ids.link_season("NCAAM", rows, cache, fetch=fetch, now=NOW, pause=0)
        self.assertEqual(len(paths), 1, "a done board is never fetched again")

    def test_a_board_still_in_play_is_read_again(self):
        k = NOW - dt.timedelta(days=1)
        cache = live_ids.load_cache("does-not-exist.json")
        live_ids.link_season("NCAAM", [archived(1, "Duke", "Army", k)], cache,
                             fetch=lambda p: {"games": [board_game("3", "Kansas", "Navy", k)]}, now=NOW, pause=0)
        self.assertEqual(cache["ncaam"]["boards"], {})

    def test_recent_and_unreadable_finals_stay_unlinked(self):
        cache = live_ids.load_cache("does-not-exist.json")
        def broken(path):
            raise OSError("relay down")
        report = live_ids.link_season("NCAAM", [archived(1, "Duke", "Army", NOW - dt.timedelta(days=2)),
                                               archived(2, "Kansas", "Navy", NOW - dt.timedelta(hours=1))],
                                      cache, fetch=broken, now=NOW, pause=0)
        self.assertEqual((report["unlinked"], report["linked"], len(report["errors"])), (1, 0, 1))
        self.assertEqual(cache["ncaam"], {"ids": {}, "boards": {}})

    def test_board_reads_are_capped_per_run(self):
        cache = live_ids.load_cache("does-not-exist.json")
        rows = [archived(i, "Duke", "Army", NOW - dt.timedelta(days=i)) for i in range(1, 9)]
        paths = []
        live_ids.link_season("NCAAM", rows, cache, fetch=lambda p: paths.append(p) or {"games": []},
                             now=NOW, max_boards=3, pause=0)
        self.assertEqual(len(paths), 3)

    def test_football_reads_the_seasons_weekly_boards(self):
        cache = live_ids.load_cache("does-not-exist.json")
        row = dict(archived(401856766, "TCU", "North Carolina", dt.datetime(2026, 8, 29, 23, 0, tzinfo=dt.timezone.utc)),
                   id="ncaaf-401856766")
        paths = []
        live_ids.link_season("NCAAF", [row], cache, fetch=lambda p: paths.append(p) or {"games": []}, now=NOW, pause=0)
        self.assertEqual(paths[0], "/scoreboard/football/fbs/2026/01/all-conf")
        self.assertEqual(paths[-1], "/scoreboard/football/fbs/2026/P/all-conf")
        self.assertEqual(len(paths), 17)

    def test_the_deploy_links_finals_and_the_site_build_stamps_them(self):
        import pathlib
        root = pathlib.Path(__file__).resolve().parents[1]
        workflow = (root / ".github/workflows/deploy.yml").read_text(encoding="utf-8")
        self.assertIn("run: python pipeline/live_ids.py season", workflow)
        self.assertLess(workflow.index("python pipeline/live_ids.py season"), workflow.index("python pipeline/build_team_form.py _site"))
        self.assertIn("ncaa_ids_cache.json", (root / "pipeline" / "build_team_form.py").read_text(encoding="utf-8"))


class RelayTests(unittest.TestCase):
    """api/live.js is a public endpoint: keep it a narrow relay, not a proxy."""

    def setUp(self):
        import pathlib
        self.src = (pathlib.Path(__file__).resolve().parents[1] / "api" / "live.js").read_text(encoding="utf-8")

    def test_game_ids_are_digits_only_before_they_reach_a_url(self):
        self.assertIn(r'if (!/^\d{4,12}$/.test(game))', self.src)
        self.assertIn("readBoard(`/game/${game}/boxscore`)", self.src)

    def test_players_are_trimmed_to_named_columns_never_passed_through(self):
        self.assertIn("players: trimPlayers(sport, box.playerStats)", self.src)
        self.assertNotIn("...box.playerStats", self.src)
        self.assertNotIn("json(payload", self.src)

    def test_responses_are_edge_cached(self):
        self.assertIn("s-maxage=30", self.src)

class FootballPlayersLayoutTests(unittest.TestCase):
    """2026-12-05: the owner disliked passing and rushing stacked left with
    receiving alone on the right -- a tall empty gap whenever a team ran more
    than it threw. The columns are now balanced by row count."""

    def setUp(self):
        import pathlib
        root = pathlib.Path(__file__).resolve().parents[1]
        self.core = (root / "app-1-core.js").read_text(encoding="utf-8", errors="replace")
        self.css = (root / "styles.css").read_text(encoding="utf-8", errors="replace")

    def test_columns_are_balanced_not_fixed(self):
        self.assertNotIn("<div>${pass}${rush}</div><div>${rec}</div>", self.core)
        self.assertIn("[[[0,1],[2]],[[0,2],[1]],[[0],[1,2]]]", self.core)
        self.assertIn("Math.abs(rows(s[0])-rows(s[1]))<Math.abs(rows(best[0])-rows(best[1]))", self.core)

    def test_a_lone_table_spans_the_width(self):
        self.assertIn('<div class="boxFootball one">', self.core)
        self.assertIn(".boxFootball.one{grid-template-columns:minmax(0,1fr)}", self.css)


class PageScrollTests(unittest.TestCase):
    """2026-12-05: "sometimes the up and down scroll doesn't work". The page
    scrolls inside <main>, so the wheel over the sidebar or top bar, and the
    keyboard after a sidebar click, went nowhere."""

    def setUp(self):
        import pathlib
        root = pathlib.Path(__file__).resolve().parents[1]
        self.core = (root / "app-1-core.js").read_text(encoding="utf-8", errors="replace")
        self.block = self.core[self.core.index("/* The page scrolls inside <main>"):]

    def test_wheel_outside_the_page_scrolls_the_page(self):
        self.assertIn("document.addEventListener('wheel'", self.block)
        self.assertIn("{passive:true}", self.block)
        self.assertIn("if(!dy||scrollsItself(t,dy))return;", self.block)

    def test_keyboard_after_a_sidebar_click_scrolls_the_page(self):
        self.assertIn("a.closest('.sidebar,.livestrip')", self.block)
        self.assertIn("PageDown:screen,PageUp:-screen,ArrowDown:48,ArrowUp:-48", self.block)
        # Space presses a focused button, so it only scrolls from the body.
        self.assertIn("e.key===' '&&onBody", self.block)

    def test_overlays_keep_their_own_scrolling(self):
        self.assertIn("['modalOpen','tourOpen','welcomeOpen','navSheetOpen']", self.block)


class PageTests(unittest.TestCase):
    """What the page does with the live feed and the box score."""

    def setUp(self):
        import pathlib
        root = pathlib.Path(__file__).resolve().parents[1]
        self.core = (root / "app-1-core.js").read_text(encoding="utf-8", errors="replace")
        self.root = root

    def test_a_live_final_leaves_games_for_results(self):
        # The hourly build can run hours late (GitHub delays its schedule), so
        # NCAA.com's final moves the game without waiting for it.
        self.assertIn("||isLiveFinal(m)}", self.core)
        self.assertIn("const settled=m=>m.status==='FINISHED'||isLiveFinal(m);", self.core)

    def test_switching_team_flips_visibility_and_redraws_nothing(self):
        start = self.core.index("function liveBoxSide(")
        body = self.core[start:self.core.index(chr(10) + "}" + chr(10), start)]
        self.assertNotIn("paintLiveBox", body)
        self.assertNotIn("innerHTML", body)
        self.assertIn('class="boxPlayersStack"', self.core)

    def test_contact_is_tiktok_not_an_email_address(self):
        for page in ("index.html", "legal.html", "roadmap.html"):
            html = (self.root / page).read_text(encoding="utf-8")
            self.assertNotIn("mailto:", html, page)
            self.assertIn("https://www.tiktok.com/@matchdayterminal", html, page)
            self.assertNotIn("linkedin.com", html, page)


if __name__ == "__main__":
    unittest.main()
