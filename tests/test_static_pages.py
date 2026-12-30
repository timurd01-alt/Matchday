"""The crawlable pages build_static_pages.py writes for teams, games and Learn.

Nothing here names a team or a score: the snapshot is regenerated every week,
so the tests check that the pages agree with whatever it holds.
"""

import pathlib
import re
import shutil
import tempfile
import unittest

import build_static_pages as bsp
import season_pages

ROOT = pathlib.Path(__file__).resolve().parent.parent


class Helpers(unittest.TestCase):
    def test_slug_is_plain_ascii_and_keeps_qualifiers_apart(self):
        self.assertEqual(bsp.slug("Miami (OH) RedHawks"), "miami-oh-redhawks")
        self.assertEqual(bsp.slug("Texas A&M Aggies"), "texas-am-aggies")
        self.assertEqual(bsp.slug("Hawai'i Rainbow Warriors"), "hawaii-rainbow-warriors")
        self.assertEqual(bsp.slug("San José State Spartans"), "san-jose-state-spartans")

    def test_eastern_time_follows_daylight_saving(self):
        # 23:00 UTC is 19:00 in October (daylight) and 18:00 in late November.
        self.assertEqual(bsp.eastern("2026-10-17T23:00:00Z").hour, 19)
        self.assertEqual(bsp.eastern("2026-11-21T23:00Z").hour, 18)
        # The change itself: 06:00 UTC on the first Sunday of November.
        self.assertEqual(bsp.eastern("2026-11-01T05:59Z").hour, 1)
        self.assertEqual(bsp.eastern("2026-11-01T06:00Z").hour, 1)
        self.assertEqual(bsp.eastern("2026-03-08T07:00Z").hour, 3)

    def test_a_late_game_belongs_to_the_evening_it_started(self):
        # 00:00 UTC is the previous evening in the US, which is the date a fan
        # looks the game up by and the date its address must carry.
        self.assertEqual(f"{bsp.eastern('2026-11-17T00:00:00Z'):%Y-%m-%d}", "2026-11-16")

    def test_an_unreadable_time_is_none_not_an_exception(self):
        self.assertIsNone(bsp.eastern(None))
        self.assertIsNone(bsp.eastern("TBD"))


class LearnSource(unittest.TestCase):
    def test_every_lesson_and_term_is_read_from_the_app(self):
        lessons, glossary = bsp.load_learn(ROOT / "app-learn.js")
        self.assertGreaterEqual(len(lessons), 8)
        for lesson in lessons:
            self.assertTrue(lesson["title"] and lesson["hook"], lesson["id"])
            self.assertTrue(lesson["sections"], f"{lesson['id']} has no prose to publish")
        self.assertGreaterEqual(len(glossary), 30)
        self.assertEqual(len({bsp.slug(t) for t, _ in glossary}), len(glossary), "two terms share an anchor")


class SeasonPages(unittest.TestCase):
    """The bowl and bracketology pages, against made-up games on real rated teams."""

    def setUp(self):
        snap = bsp.load_snapshot(ROOT / "matchday-cfb-snapshot.js")
        self.sport = bsp.Sport("ncaaf", snap)
        self.year = int(self.sport.table["season"])
        self.a, self.b, self.c, self.d = [t["name"] for t in self.sport.teams[:4]]
        self.sport.games = {
            "one": {"slug": "one", "away": self.a, "home": self.b, "when": bsp.eastern("2026-12-20T20:00Z"),
                    "locked": {"selection": self.a, "probability_pct": 60.0, "result": "pending"}},
            "two": {"slug": "two", "away": self.c, "home": "Example State Eagles", "when": bsp.eastern("2026-12-21T20:00Z"),
                    "pick": {"pick_name": "Example State Eagles", "model_pct": 55.0, "market_pct": None}}}
        # The slate lists the first game's sides the other way round, as neutral sites do.
        self.slate = {"season": self.year, "games": [
            {"kickoff": "2026-12-20T20:00Z", "home": self.a, "away": self.b, "playoff_round": None, "bowl": "Test Bowl",
             "state": "final", "home_score": 30, "away_score": 10},
            {"kickoff": "2026-12-21T20:00Z", "home": "Example State", "away": self.c, "bowl": "Other Bowl", "state": "pre",
             "playoff_round": None, "home_score": None, "away_score": None},
            {"kickoff": "2026-12-22T20:00Z", "home": self.d, "away": self.b, "state": "pre", "home_score": None,
             "playoff_round": "College Football Playoff Quarterfinal at the Sample Bowl", "away_score": None}]}

    def page(self, slate, field=None):
        with tempfile.TemporaryDirectory() as tmp:
            site = bsp.Site(pathlib.Path(tmp), "test", keep=True)
            season_pages.bowls_page(site, self.sport, "2026-12-20T00:00:00Z", slate, field)
            return site.pages["/college-football/bowls/"]

    def test_a_bowl_is_joined_to_its_own_pick(self):
        first, second, third = season_pages._rows(self.sport, self.slate["games"])
        self.assertEqual((first["page"]["slug"], first["winner"], season_pages._mark(first)),
                         ("one", self.a, '<span class="win">Won</span>'))
        self.assertEqual((second["page"]["slug"], second["home"], second["pct"]), ("two", "Example State Eagles", 55.0))
        self.assertIsNone(third["page"])
        self.assertEqual(third["name"], "Quarterfinal, Sample Bowl")

    def test_a_forecast_that_missed_the_lock_is_never_counted(self):
        row = {"pick": self.a, "winner": self.a, "locked": False}
        self.assertEqual(season_pages._mark(row), "Not graded")

    def test_the_record_carries_what_was_expected(self):
        html = self.page(self.slate)
        self.assertIn("60.0% expected", html)
        self.assertIn("1–0", html)

    def test_out_of_season_the_page_stays_and_claims_nothing(self):
        for slate in (None, {"season": self.year - 1, "games": self.slate["games"]}):
            html = self.page(slate, {"season": self.year - 1, "seeds": {"1": self.a}})
            self.assertIn("announced in early December", html)
            self.assertNotIn("Test Bowl", html)
            self.assertNotIn("playoff field", html)

    def test_bracketology_lists_the_whole_field_and_no_field_is_not_an_error(self):
        import json
        data = json.loads((ROOT / "bracketology_ncaam.json").read_text(encoding="utf-8"))
        sport = bsp.Sport("ncaam", bsp.load_snapshot(ROOT / "matchday-cfb-snapshot.js"), bracketology=data)
        with tempfile.TemporaryDirectory() as tmp:
            site = bsp.Site(pathlib.Path(tmp), "test", keep=True)
            season_pages.bracketology_page(site, sport, "2026-12-20T00:00:00Z", data)
            html = site.pages["/college-basketball/bracketology/"]
            for team in data["field"]:
                self.assertIn(f"/teams/{sport.slugs[team['team_name']]}/", html)
            season_pages.bracketology_page(site, sport, "2026-12-20T00:00:00Z", {})
            self.assertIn("opens once", site.pages["/college-basketball/bracketology/"])


class Findings(unittest.TestCase):
    """The public Findings articles: one JSON file read by the app and the page builder."""

    def setUp(self):
        self.findings = bsp.load_findings(ROOT / "learn-findings.json")

    def test_every_article_is_complete_and_has_a_unique_address(self):
        self.assertGreaterEqual(len(self.findings), 6)
        ids = [f["id"] for f in self.findings]
        self.assertEqual(len(set(ids)), len(ids))
        for f in self.findings:
            self.assertRegex(f["id"], r"^[a-z0-9-]+$")
            self.assertTrue(f["hook"] and f["summary"] and f["sport"] and f["date"], f["id"])
            for title, blocks in f["sections"]:
                self.assertTrue(title and blocks, f["id"])
                for b in blocks:
                    self.assertTrue({"p", "code", "table", "list"} & set(b), f"{f['id']}: {b}")

    def test_no_article_names_the_engine_or_cites_legacyfeed(self):
        # The engine is never named on the site, and LegacyFeed-sourced statistics
        # are not published (its terms bar using them to test models).
        text = (ROOT / "learn-findings.json").read_text(encoding="utf-8").lower()
        for word in ("platform26", "platform 26", "terminal engine", "engine one", "sigma lab", "legacyfeed"):
            self.assertNotIn(word, text)

    def test_blocks_are_escaped(self):
        self.assertEqual(bsp._finding_block({"p": "a<b", "note": True}), '<p class="pgNote">a&lt;b</p>')
        self.assertIn("&lt;script&gt;", bsp._finding_block({"code": "<script>"}))

    def test_each_article_gets_a_page_listing_all_of_them(self):
        tmp = pathlib.Path(tempfile.mkdtemp())
        try:
            site = bsp.Site(tmp, "test")
            bsp._findings_pages(site, self.findings, "2026-12-04T00:00:00")
            self.assertTrue((tmp / "learn" / "findings" / "index.html").is_file())
            for f in self.findings:
                html = (tmp / "learn" / "findings" / f["id"] / "index.html").read_text(encoding="utf-8")
                self.assertEqual(html.count('aria-current="page"'), 1)
                self.assertIn('id="view-learn"><div class="pgIn">', html)
                self.assertIn('"@type": "Article"', html)
            self.assertEqual(len(site.urls), len(self.findings) + 1)
        finally:
            shutil.rmtree(tmp, ignore_errors=True)

    def test_a_missing_file_publishes_nothing(self):
        self.assertEqual(bsp.load_findings(ROOT / "no-such-file.json"), [])

    def test_the_deploy_ships_the_file_the_app_fetches(self):
        workflow = (ROOT / ".github" / "workflows" / "deploy.yml").read_text(encoding="utf-8")
        self.assertIn("learn-findings.json", workflow)
        self.assertIn("fetch('learn-findings.json')", (ROOT / "app-learn.js").read_text(encoding="utf-8"))


TALK_SAMPLE = {
    "ncaaf": [
        {"id": "a824w88hfr", "comp": "ncaaf", "board": "history", "kind": "pick", "format": "pick",
         "question": "Best college football team of the 2000s?", "sides": None, "tags": ["Historic teams"],
         "createdAt": 1797554969344, "activityAt": 1797554969344, "starter": None, "fans": 0, "takes": 2},
        {"id": "bad id!", "question": "Never built: the id is not one the API issues"},
    ],
    "ncaam": [
        {"id": "k3k3k3k3k3", "comp": "ncaam", "board": "sport", "kind": "sides", "format": "poll",
         "question": "Who wins the Big Ten?", "sides": ["Purdue", "Michigan State"], "tags": [],
         "createdAt": 1797554948344, "activityAt": 1797554948344, "starter": {"name": "Hoops Fan"},
         "fans": 3, "takes": 1},
    ],
}


class BuiltSite(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = pathlib.Path(tempfile.mkdtemp())
        shutil.copy2(ROOT / "sitemap.xml", cls.tmp / "sitemap.xml")
        cls.snap = bsp.load_snapshot(ROOT / "matchday-cfb-snapshot.js")
        site = bsp.render(cls.tmp, "test", keep=True, talk=TALK_SAMPLE)
        cls.pages, cls.count = site.pages, len(site.urls)

    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(cls.tmp, ignore_errors=True)

    def test_every_rated_team_has_a_page(self):
        for key, cfg in bsp.SPORTS.items():
            teams = (self.snap.get(cfg["rankings"]) or {}).get("rankings") or []
            self.assertTrue(teams, f"{key} has no rankings in the snapshot")
            slugs = {bsp.slug(t["name"]) for t in teams}
            self.assertEqual(len(slugs), len(teams), f"two {key} teams share an address")
            for s in slugs:
                self.assertIn(f"/{cfg['path']}/teams/{s}/", self.pages)

    def test_each_sport_publishes_its_ratings_and_record_as_csv(self):
        import csv
        for key, cfg in bsp.SPORTS.items():
            self.assertIn(f"/{cfg['path']}/data/", self.pages)
            folder = self.tmp / cfg["path"] / "data"
            with open(folder / "ratings.csv", encoding="utf-8", newline="") as handle:
                ratings = list(csv.reader(handle))
            teams = (self.snap.get(cfg["rankings"]) or {}).get("rankings") or []
            self.assertEqual(ratings[0], bsp.RATING_COLUMNS)
            self.assertEqual(len(ratings) - 1, len(teams))
            with open(folder / "record.csv", encoding="utf-8", newline="") as handle:
                record = list(csv.reader(handle))
            self.assertEqual(record[0], bsp.RECORD_COLUMNS)
            self.assertTrue(all(r[5] in ("win", "loss") for r in record[1:]), key)

    def test_market_and_scores_never_reach_a_download(self):
        # The providers' terms allow both on a page, not in a data file.
        for cfg in bsp.SPORTS.values():
            for name in ("ratings.csv", "record.csv"):
                header = (self.tmp / cfg["path"] / "data" / name).read_text(encoding="utf-8").splitlines()[0]
                self.assertNotIn("market", header)
                self.assertNotIn("score", header)

    def test_the_app_links_a_team_to_the_page_this_build_writes(self):
        # app-3-panels.js mirrors slug(); the two must agree or the link 404s.
        source = (ROOT / "app-3-panels.js").read_text(encoding="utf-8")
        self.assertIn("function teamPageSlug(name)", source)
        self.assertIn(".replace(/['.&]/g,'')", source)
        self.assertIn("ncaaf:'college-football',ncaam:'college-basketball'", source)
        self.assertEqual({k: c["path"] for k, c in bsp.SPORTS.items()},
                         {"ncaaf": "college-football", "ncaam": "college-basketball"})

    def test_the_app_team_view_gets_its_extras_from_this_build(self):
        # app-teams.js reads team_extras_<sport>.json; the numbers in it come
        # from the same functions as the static team pages.
        import json
        self.assertEqual(bsp._current_label("ncaam", 2027), "2026-27")
        self.assertEqual(bsp._current_label("ncaaf", 2026), "2026-27")
        for key, cfg in bsp.SPORTS.items():
            extras = json.loads((self.tmp / f"team_extras_{key}.json").read_text(encoding="utf-8"))
            self.assertEqual(extras["sport"], key)
            rated = {t["name"] for t in (self.snap.get(cfg["rankings"]) or {}).get("rankings") or []}
            self.assertTrue(set(extras["teams"]) <= rated, key)
            # The Odds API allows a derived price on a page, not in a data file. The
            # chances in `lines` are CollegeBasketballData's
            # (market_lines.py), whose terms allow showing derived values.
            self.assertNotIn("market", json.dumps(extras).lower(), key)
            sport = bsp.Sport(key, self.snap, history=bsp._load_json(bsp.HISTORY))
            for name, row in list(extras["teams"].items())[:20]:
                points, preseason = bsp._history_points(name, sport)
                if points:
                    self.assertEqual([p[2] for p in row["history"]["points"]], [p[2] for p in points])
                    self.assertEqual(row["history"]["preseason"], preseason)
            # A public file of every final is the dataset the terms forbid.
            self.assertNotIn("season_games", extras, key)
        source = (ROOT / "app-teams.js").read_text(encoding="utf-8")
        self.assertIn("fetch(`team_extras_${key}.json`", source)
        workflow = (ROOT / ".github" / "workflows" / "deploy.yml").read_text(encoding="utf-8")
        self.assertIn("app-teams.js", workflow)

    def test_last_season_comes_from_the_archive_and_never_double_files_a_game(self):
        self.assertEqual(bsp._previous_label("ncaam", 2027), "2025-26")
        self.assertEqual(bsp._previous_label("ncaaf", 2026), "2025-26")
        teams = (self.snap.get("MATCHDAY_NCAAM_RANKINGS") or {}).get("rankings") or []
        past = bsp.load_past_season("ncaam", 2027, teams, ROOT / "archive" / "games")
        if not past:
            self.skipTest("no 2025-26 basketball archive in this checkout")
        # Nearly every rated team is placed; a name the matcher cannot place is
        # left out rather than guessed.
        self.assertGreaterEqual(len(past["games"]), len(teams) - 5)
        # A game lands on at most two teams' pages, one per side, with the
        # score mirrored.
        seen = {}
        for name, games in past["games"].items():
            for g in games:
                key = (g["date"], frozenset((name, g["opponent"])), frozenset((g["for"], g["against"])))
                seen[key] = seen.get(key, 0) + 1
        self.assertLessEqual(max(seen.values()), 2)
        page = next(html for path, html in self.pages.items() if path.startswith("/college-basketball/teams/")
                    and "Last season, 2025-26" in html)
        self.assertIn("Longest win streak", page)

    def test_four_factor_ranks_run_in_the_helpful_direction(self):
        sport = bsp.Sport("ncaam", self.snap)
        if not sport.factor_rank.get("efg"):
            self.skipTest("no basketball profiles in this snapshot")
        best = lambda k: min(sport.factor_rank[k], key=sport.factor_rank[k].get)
        prof = sport.profiles
        values = [p["tov_rate"] for n, p in prof.items() if n in sport.factor_rank["tov_rate"]]
        self.assertEqual(prof[best("tov_rate")]["tov_rate"], min(values))
        values = [p["def_tov_rate"] for n, p in prof.items() if n in sport.factor_rank["def_tov_rate"]]
        self.assertEqual(prof[best("def_tov_rate")]["def_tov_rate"], max(values))

    def test_every_talk_topic_has_a_page_with_its_question_and_an_app_link(self):
        self.assertIn("/talk/", self.pages)
        football = self.pages["/talk/best-college-football-team-of-the-2000s-a824w88hfr/"]
        self.assertIn("<h1>Best college football team of the 2000s?</h1>", football)
        self.assertIn("History &amp; Culture", football)  # board label read from app-debates.js
        self.assertIn("Name your pick", football)          # format label read from app-debates.js
        self.assertIn('"@type": "DiscussionForumPosting"', football)
        self.assertIn("/?view=talk&amp;sport=ncaaf&amp;topic=a824w88hfr", football)
        basketball = self.pages["/talk/who-wins-the-big-ten-k3k3k3k3k3/"]
        self.assertIn("College basketball", basketball)
        self.assertIn("<li>Michigan State</li>", basketball)
        self.assertIn("Started by Hoops Fan", basketball)
        self.assertFalse(any("bad" in path for path in self.pages if path.startswith("/talk/")))

    def test_a_games_page_stays_short_and_every_pick_is_on_its_months_page(self):
        for sport in ("college-football", "college-basketball"):
            page = self.pages[f"/{sport}/games/"]
            self.assertLess(page.count("<tr>"), bsp.NEWEST_GRADED + bsp.NEXT_UPCOMING + 10)
            months = "".join(h for p, h in self.pages.items() if re.fullmatch(rf"/{sport}/games/\d{{4}}-\d\d/", p))
            for link in re.findall(rf'href="(/{sport}/games/\d{{4}}-\d\d-[^"]+)"', page.split("Graded picks</h2>")[-1]):
                self.assertIn(f'href="{link}"', months)

    def test_a_game_page_describes_the_game_as_a_sports_event_only_with_its_venue(self):
        games = [html for path, html in self.pages.items() if "/games/" in path and path.count("/") > 3]
        self.assertTrue(games)
        for html in games:
            if '"@type": "SportsEvent"' in html:
                self.assertIn('"homeTeam"', html)
                self.assertIn('"location"', html)  # Google rejects an event without one

    def test_the_venue_comes_from_the_fixture_with_the_same_start_and_teams(self):
        when = bsp.eastern("2026-11-28T20:00:00Z")
        venues = [(when, "Clemson", "South Carolina", "Memorial Stadium (Clemson, SC)"),
                  (when, "Texas Southern", "Prairie View A&M", "Health and PE Arena")]
        game = {"home": "Clemson Tigers", "away": "South Carolina Gamecocks", "when": when}
        self.assertEqual(bsp._venue_for(game, venues), "Memorial Stadium (Clemson, SC)")
        self.assertEqual(bsp._venue_for({**game, "home": "Texas Longhorns"}, venues), "")
        self.assertEqual(bsp._venue_for({**game, "when": bsp.eastern("2026-11-30T20:00:00Z")}, venues), "")
        sport = bsp.Sport("ncaaf", self.snap)
        self.assertIsNone(bsp._event_schema(sport, {**game, "venue": ""}, "/x/"))
        event = bsp._event_schema(sport, {**game, "venue": "Memorial Stadium (Clemson, SC)"}, "/x/")
        self.assertEqual(event["location"], {"@type": "Place", "name": "Memorial Stadium", "address": "Clemson, SC"})
        self.assertEqual(len(event["performer"]), 2)
        self.assertEqual(event["startDate"], "2026-11-28T15:00:00-05:00")
        self.assertEqual(bsp._iso_eastern(bsp.eastern("2026-09-05T16:00:00Z")), "2026-09-05T12:00:00-04:00")

    def test_no_internal_link_is_broken(self):
        broken = set()
        for html in self.pages.values():
            for href in re.findall(r'href="(/[^"#?]*)', html):
                if href.endswith("/") and href != "/" and href not in self.pages:
                    broken.add(href)
        self.assertFalse(broken, sorted(broken)[:10])

    def test_each_page_names_itself_once(self):
        canonicals = set()
        for path, html in self.pages.items():
            self.assertEqual(html.count("<h1>"), 1, path)
            self.assertRegex(html, r"<title>[^<]{10,}</title>", path)
            self.assertRegex(html, r'<meta name="description" content="[^"]{40,}"', path)
            canonical = re.search(r'<link rel="canonical" href="([^"]+)"', html).group(1)
            self.assertEqual(canonical, bsp.BASE_URL + path.lstrip("/"))
            canonicals.add(canonical)
        self.assertEqual(len(canonicals), len(self.pages))

    def test_game_and_team_pages_say_the_markets_chance_not_a_price(self):
        # Owner rule: no betting words. The "not as betting advice" line is a disclaimer and stays.
        pages = {p: h for p, h in self.pages.items() if re.search(r"/(games|teams)/.", p)}
        self.assertTrue(pages)
        for path, html in pages.items():
            self.assertNotRegex(html, r"(?i)no-vig|sportsbook|bookmaker|\bprice\b", path)

    def test_team_titles_are_short_and_name_the_sport(self):
        titles = [re.search(r"<title>([^<]+)</title>", h).group(1) for p, h in self.pages.items()
                  if re.search(r"/teams/.", p)]
        self.assertTrue(titles)
        self.assertEqual(len(titles), len(set(titles)))
        for title in titles:
            self.assertRegex(title, r" (Football|Basketball) Rating, Schedule and Predictions \| Matchday$")

    def test_a_live_forecast_is_never_presented_as_a_locked_pick(self):
        forecasts = [h for h in self.pages.values()
                     if "live forecast</span>" in h or "forecast, awaiting result</span>" in h]
        self.assertTrue(forecasts, "no upcoming game produced a forecast page")
        for html in forecasts:
            self.assertIn("is the one graded", html)
            self.assertNotIn("Locked pick", html)

    def test_a_hit_rate_is_always_shown_with_what_was_expected(self):
        # The scorecard's own caveat: the cards are mostly favourites, so the
        # hit rate alone overstates the model.
        for path, html in self.pages.items():
            for tile in re.findall(r'<div class="pgTile"><span>Hit rate</span>.*?</div>', html):
                self.assertIn("expected", tile, path)

    def test_the_sitemap_keeps_what_was_there_and_adds_every_page(self):
        sitemap = (self.tmp / "sitemap.xml").read_text(encoding="utf-8")
        before = re.findall(r"<loc>([^<]+)</loc>", (ROOT / "sitemap.xml").read_text(encoding="utf-8"))
        locs = re.findall(r"<loc>([^<]+)</loc>", sitemap)
        for url in before:
            self.assertIn(url, locs)
        self.assertEqual(len(locs), len(before) + self.count)
        self.assertEqual(len(set(locs)), len(locs))
        self.assertEqual(self.count, len(self.pages))

    def test_writing_the_sitemap_twice_does_not_duplicate_entries(self):
        site = bsp.Site(self.tmp, "test")
        site.urls = [(bsp.BASE_URL + path.lstrip("/"), "", "daily", "0.5") for path in self.pages]
        bsp._write_sitemap(site)
        locs = re.findall(r"<loc>([^<]+)</loc>", (self.tmp / "sitemap.xml").read_text(encoding="utf-8"))
        self.assertEqual(len(set(locs)), len(locs))


class StartedGames(unittest.TestCase):
    def test_a_game_that_has_started_leaves_the_upcoming_lists_but_keeps_its_page(self):
        pick = {"sport": "ncaaf", "home": "Home State Owls", "away": "Away Tech Bears",
                "kickoff": "2026-11-21T20:30:00Z", "model_pct": 60.0, "pick_name": "Home State Owls"}
        snap = {"MATCHDAY_ENGINE_PICKS": [pick]}
        before = bsp.Sport("ncaaf", snap, now=bsp.eastern("2026-11-21T20:00:00Z"))
        after = bsp.Sport("ncaaf", snap, now=bsp.eastern("2026-11-21T21:00:00Z"))
        self.assertEqual(len(before.upcoming()), 1)
        self.assertEqual(len(after.upcoming()), 0)
        self.assertEqual(list(after.games), ["2026-11-21-away-tech-bears-at-home-state-owls"])


class EmptySnapshot(unittest.TestCase):
    def test_a_snapshot_with_no_ratings_still_builds_the_field_guide(self):
        tmp = pathlib.Path(tempfile.mkdtemp())
        try:
            empty = tmp / "snapshot.js"
            empty.write_text("  const MATCHDAY_CFB_RANKINGS={};\n", encoding="utf-8")
            out = tmp / "site"
            snap = bsp.load_snapshot(empty)
            self.assertEqual(snap, {"MATCHDAY_CFB_RANKINGS": {}})
            site = bsp.Site(out, "test")
            sports = {key: bsp.Sport(key, snap) for key in bsp.SPORTS}
            bsp._learn_pages(site, sports, "2026-01-01T00:00:00")
            self.assertTrue((out / "learn" / "index.html").is_file())
            self.assertTrue((out / "learn" / "glossary" / "index.html").is_file())
            self.assertFalse(any(s.teams or s.games for s in sports.values()))
            # Every lesson lists every lesson beside it, marking the one open,
            # so a lesson page uses its width instead of leaving half empty.
            lessons, _ = bsp.load_learn()
            for i, lesson in enumerate(lessons):
                html = (out / "learn" / bsp.slug(lesson["title"]) / "index.html").read_text(encoding="utf-8")
                self.assertIn('<aside class="pgRail"', html)
                self.assertEqual(html.count("<li><a "), len(lessons))
                self.assertEqual(html.count('aria-current="page"'), 1)
                self.assertIn(f'<li><a href="/learn/{bsp.slug(lesson["title"])}/" aria-current="page">', html)
        finally:
            shutil.rmtree(tmp, ignore_errors=True)


class TalkSource(unittest.TestCase):
    def test_an_unreachable_api_builds_no_talk_pages_and_raises_nothing(self):
        self.assertEqual(bsp.load_talk("http://127.0.0.1:9/none", timeout=1), {})

    def test_the_labels_are_read_from_the_app(self):
        formats, boards = bsp.load_talk_labels(ROOT / "app-debates.js")
        self.assertEqual(formats.get("poll"), "Pick your side")
        self.assertEqual(boards.get("history"), "History & Culture")


class TheAppItself(unittest.TestCase):
    """A visitor from a search lands in Matchday, not on a copy of it."""

    def page(self, **kw):
        tmp = pathlib.Path(tempfile.mkdtemp())
        try:
            site = bsp.Site(tmp, "abcdef12")
            site.write("x/y/", **{**dict(title="Tom & <b>", description='Say "hi"', crumbs=[("X", "x/")], heading="Heading",
                                        tag="tag", body="<p>Body text</p>", lastmod="2026-12-23"), **kw})
            return (tmp / "x" / "y" / "index.html").read_text(encoding="utf-8")
        finally:
            shutil.rmtree(tmp, ignore_errors=True)

    def test_an_address_with_a_tab_carries_its_text_inside_that_tab(self):
        html = self.page(app="/?view=teams&sport=ncaaf&team=houston-cougars")
        self.assertIn('<div class="view" id="view-teams"><div class="pgIn">', html)
        self.assertNotIn('id="view-page"', html)
        self.assertIn('"search": "view=teams&sport=ncaaf&team=houston-cougars"', html)
        self.assertIn('<div class="view" id="view-home"></div>', html)

    def test_an_address_without_a_tab_gets_a_page_inside_the_app(self):
        html = self.page(app="/?view=score&sport=ncaaf", own=True)
        self.assertIn('<div class="view" id="view-page"><div class="pgIn">', html)
        self.assertIn('"search": "view=page"', html)

    def test_it_is_the_app_with_this_pages_own_head(self):
        html = self.page(app="/?view=learn")
        index = (ROOT / "index.html").read_text(encoding="utf-8")
        for part in ("app-1-core.js", "google-site-verification", 'id="subnav"'):
            self.assertIn(part, index)
            self.assertIn(part, html)
        self.assertEqual(html.count("<h1"), 1)
        self.assertEqual(html.count("<title>"), 1)
        self.assertIn("<title>Tom &amp; &lt;b&gt; | Matchday Terminal</title>", html)
        self.assertIn('<link rel="canonical" href="https://matchdayterminal.com/x/y/">', html)
        self.assertIn('<base href="/">', html)
        self.assertNotIn("__BUILD__", html)
        self.assertNotIn("@@LD@@", html)
        # A title can never close the script that carries it.
        self.assertNotIn("</b>", html.split("MATCHDAY_ENTRY=")[1].split("</script>")[0])

    def test_the_app_reads_the_address_through_one_function(self):
        self.assertIn("startupParams=pageParams()", (ROOT / "app-4-features.js").read_text(encoding="utf-8"))
        self.assertIn("url.pathname='/'", (ROOT / "app-3-panels.js").read_text(encoding="utf-8"))

    def test_a_visitor_never_sees_the_search_text(self):
        # The owner, 2026-12-28: a visitor from Google saw a plain version of
        # the page for a moment before the real one replaced it.
        css = (ROOT / "pages.css").read_text(encoding="utf-8")
        self.assertIn(".view:has(>.pgIn){display:block}", css)
        self.assertIn(".appOpens .view:not(#view-page)>.pgIn{display:none}", css)
        html = self.page(app="/?view=learn&lesson=rating")
        self.assertIn("classList.add('appOpens')", html[:html.index("<body")])
        self.assertIn('"search": "view=learn&lesson=rating"', html)
        self.assertNotIn('id="view-page"', html)

    def test_only_the_downloads_page_shows_its_own_text(self):
        source = (ROOT / "pipeline" / "build_static_pages.py").read_text(encoding="utf-8")
        self.assertEqual(source.count("own=True"), 1)

    def test_a_game_address_names_its_game(self):
        import datetime as dt
        sport = type("S", (), {"key": "ncaam"})()
        game = {"away": "Texas A&M Aggies", "home": "Duke Blue Devils", "when": dt.datetime(2026, 12, 28, 19, 0)}
        self.assertEqual(bsp._game_app(sport, game, "games"),
                         "/?view=games&sport=ncaam&away=Texas+A%26M+Aggies&home=Duke+Blue+Devils"
                         "&on=2026-12-28T19%3A00%3A00-05%3A00")


class Wiring(unittest.TestCase):
    def test_the_deploy_builds_the_pages_after_the_sitemap_is_copied(self):
        workflow = (ROOT / ".github" / "workflows" / "deploy.yml").read_text(encoding="utf-8")
        self.assertIn("python pipeline/build_static_pages.py _site", workflow)
        self.assertLess(workflow.index("cp robots.txt sitemap.xml _site/"),
                        workflow.index("python pipeline/build_static_pages.py _site"))

    def test_the_site_links_live_in_the_top_bar_and_under_profile_on_a_phone(self):
        # 1211G: the owner removed the footer. How it works, Legal and
        # Contact sit in the top bar's utility row and, since 1226F, under your
        # profile on a phone. The hub pages stay discoverable through the
        # sitemap, which build_static_pages.py extends at deploy.
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertNotIn('<footer class="siteFoot">', html)
        want = ["qa.html", "legal.html", "https://x.com/MatchdayTRM"]
        for start in ('<nav class="utilLinks"', '<nav class="phoneSite"'):
            block = html[html.index(start):]
            block = block[:block.index("</nav>")]
            self.assertEqual(re.findall(r'<a href="([^"]+)"', block), want)

class StylesheetParses(unittest.TestCase):
    def test_every_selector_closes_its_brackets(self):
        # 1211L's cleanup cut ":is(...)" mid-list and left a bracket open; the
        # browser then ignored the remaining third of styles.css, phones
        # included. An unbalanced selector anywhere is therefore a failure.
        css = (ROOT / "styles.css").read_text(encoding="utf-8")
        css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
        bad = [m.group(1).strip()[:80] for m in re.finditer(r"([^{};]*)\{", css)
               if m.group(1).count("(") != m.group(1).count(")")]
        self.assertEqual(bad, [])


class GameTitleTests(unittest.TestCase):
    """Search titles are "Away vs Home Prediction, Mon D" in the app's short names (Build 1223I)."""

    def test_short_names_follow_the_app_rule(self):
        rule = bsp.load_name_rule()
        self.assertIsNotNone(rule, "rsShortName's patterns moved; load_name_rule must follow them")
        cases = {"Texas A&M Aggies": "Texas A&M", "Texas A&M": "Texas A&M", "Illinois Fighting Illini": "Illinois",
                 "North Carolina Tar Heels": "North Carolina", "Miami (OH) RedHawks": "Miami (OH)",
                 "Miami Hurricanes": "Miami", "Nevada Wolf Pack": "Nevada", "Maine Black Bears": "Maine",
                 "Evansville Purple Aces": "Evansville", "Louisiana Ragin' Cajuns": "Louisiana",
                 "Louisiana Ragin Cajuns": "Louisiana", "St. Bonaventure Bonnies": "St. Bonaventure"}
        self.assertEqual(bsp.short_names(cases, rule), cases)

    def test_two_schools_never_share_a_short_name(self):
        names = ["Loyola Ramblers", "Loyola Greyhounds"]
        self.assertEqual(bsp.short_names(names, bsp.load_name_rule()), {n: n for n in names})

    def test_a_missing_rule_keeps_full_names(self):
        self.assertIsNone(bsp.load_name_rule(ROOT / "no-such-file.js"))
        self.assertEqual(bsp.short_names(["Duke Blue Devils"], None), {"Duke Blue Devils": "Duke Blue Devils"})



class BadLinkPageTests(unittest.TestCase):
    """A mistyped or old address gets Matchday's own page, not GitHub's (1226C)."""

    def test_both_publishers_ship_it(self):
        root = pathlib.Path(__file__).resolve().parents[1]
        for name in ("deploy.yml", "publish-snapshot.yml"):
            self.assertIn("cp 404.html _site/", (root / ".github" / "workflows" / name).read_text(encoding="utf-8"))

    def test_its_links_work_from_any_address(self):
        import re
        page = (pathlib.Path(__file__).resolve().parents[1] / "404.html").read_text(encoding="utf-8")
        for link in re.findall(r'(?:href|src)="([^"]+)"', page):
            self.assertRegex(link, r"^(/|https://)")
        self.assertIn('content="noindex"', page)


if __name__ == "__main__":
    unittest.main()
