"""The embeddable widgets (/embed/) and the data file they read.

The widgets are pages other sites put in an iframe, so what they publish leaves
Matchday's control the moment it is embedded. These tests pin what must hold
for that to be safe: the data carries only what the site already publishes (no
market figures), team names resolve to the same logos the site shows, and own
data is never credited to Matchday. The widgets are not on the live site yet
(a future product); a test keeps them out of the deploy until that changes.
"""
import json
import pathlib
import re
import tempfile
import unittest
from datetime import datetime, timedelta, timezone

import build_embed_data as embed

ROOT = pathlib.Path(__file__).resolve().parent.parent
NOW = datetime(2026, 12, 7, 12, 0, tzinfo=timezone.utc)


def _stamp(dt):
    return dt.strftime("%Y-%m-%dT%H:%M:%SZ")


def _document():
    teams = ["Duke Blue Devils", "Houston Cougars", "Illinois Fighting Illini", "Texas Tech Red Raiders",
             "St. John's Red Storm", "Texas Southern Tigers"]
    ranking = [{"rank": i + 1, "team_name": name, "rating": 30.0 - i, "wins": 7, "losses": i,
                "season_games": 7 + i, "movement": 1 - i} for i, name in enumerate(teams)]

    def pick(eid, away, home, home_pct, days, **extra):
        p = {"sport": "ncaam", "event_id": f"ncaam:{eid}", "away": away, "home": home,
             "kickoff": _stamp(NOW + timedelta(days=days)), "basis": "live_shadow_forecast",
             "sides": [{"is_home": True, "model_pct": home_pct, "market_pct": 61.0},
                       {"is_home": False, "model_pct": 100 - home_pct, "market_pct": 39.0}],
             "projected_score": {"away": 70, "home": 74}}
        p.update(extra)
        return p

    return {
        "generated_at": _stamp(NOW),
        "rankings": {"ncaam": {"available": True, "published_on": "2026-12-07", "season_in_progress": True,
                               "rankings": ranking}},
        "picks": [
            pick("1", "Houston Cougars", "Duke Blue Devils", 55.0, 2),
            pick("2", "Texas Southern Tigers", "Illinois Fighting Illini", 97.0, 1),
            pick("3", "Texas Tech Red Raiders", "St. John's Red Storm", 50.0, 20),  # past the horizon
            pick("4", "Houston Cougars", "Illinois Fighting Illini", 60.0, -1),  # already played
            pick("5", "Duke Blue Devils", "Houston Cougars", 52.0, 1, official_pick=True),  # a locked pick
        ],
    }


class LogoTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.logos = embed.Logos()

    def test_school_names_resolve_to_the_sites_logo_files(self):
        cases = {
            "Illinois Fighting Illini": ("illinois.png", "Illinois"),
            "Texas Tech Red Raiders": ("texasTech.png", "Texas Tech"),
            "Duke Blue Devils": ("duke.png", "Duke"),
            "Ole Miss Rebels": ("oleMiss.png", "Ole Miss"),
        }
        for name, (logo, short) in cases.items():
            with self.subTest(name=name):
                self.assertEqual(self.logos.file(name), logo)
                self.assertEqual(self.logos.short(name), short)

    def test_a_longer_school_is_never_given_a_shorter_schools_logo(self):
        # "Texas Southern" must not become Texas, nor "Texas Tech" Texas.
        self.assertNotEqual(self.logos.file("Texas Southern Tigers"), "texas.png")
        self.assertNotEqual(self.logos.file("Texas Tech Red Raiders"), "texas.png")

    def test_an_unknown_team_keeps_its_full_name_and_no_logo(self):
        self.assertEqual(self.logos.file("Some Club FC"), "")
        self.assertEqual(self.logos.short("Some Club FC"), "Some Club FC")

    def test_every_logo_named_is_a_file_the_site_serves(self):
        served = {p.name for p in (ROOT / "social" / "logos-web").glob("*.png")}
        for name in ("Illinois Fighting Illini", "Houston Cougars", "St. John's Red Storm"):
            logo = self.logos.file(name)
            if logo:
                self.assertIn(logo, served)


class PayloadTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.out = pathlib.Path(cls.tmp.name)
        embed.build(cls.out, document=_document(), now=NOW)
        cls.ncaam = json.loads((cls.out / "ncaam.json").read_text(encoding="utf-8"))
        cls.raw = (cls.out / "ncaam.json").read_text(encoding="utf-8")

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def test_writes_one_file_per_sport_and_the_logo_table(self):
        self.assertEqual(sorted(p.name for p in self.out.iterdir()), ["logos.json", "ncaaf.json", "ncaam.json"])
        logos = json.loads((self.out / "logos.json").read_text(encoding="utf-8"))
        self.assertIn("illinois.png", logos["files"])
        self.assertIn("Texas Longhorns", logos["table"])

    def test_the_market_never_reaches_an_embed(self):
        # The Odds API's terms bar republishing its prices as a data file.
        self.assertNotIn("market", self.raw.lower())
        self.assertNotIn("61.0", self.raw)

    def test_ratings_are_the_published_table_in_rank_order(self):
        ranks = [r["rank"] for r in self.ncaam["rankings"]]
        self.assertEqual(ranks, sorted(ranks))
        self.assertLessEqual(len(ranks), embed.TOP)
        top = self.ncaam["rankings"][0]
        self.assertEqual((top["name"], top["short"], top["logo"]), ("Duke Blue Devils", "Duke", "duke.png"))
        self.assertEqual(self.ncaam["published_on"], "2026-12-07")

    def test_games_are_live_forecasts_inside_the_horizon_only(self):
        ids = [g["id"] for g in self.ncaam["games"]]
        self.assertEqual(sorted(ids), ["1", "2"])  # not past the horizon, not played, not a locked pick
        for g in self.ncaam["games"]:
            self.assertAlmostEqual(g["pct_away"] + g["pct_home"], 100.0, places=6)

    def test_featured_game_is_a_contest_not_a_lock(self):
        # Game 2 is 97%: never the featured game however strong the teams.
        self.assertEqual(self.ncaam["featured"], "1")

    def test_a_sport_without_a_ranking_is_marked_unavailable(self):
        ncaaf = json.loads((self.out / "ncaaf.json").read_text(encoding="utf-8"))
        self.assertFalse(ncaaf["available"])
        self.assertEqual(ncaaf["rankings"], [])


class PageTests(unittest.TestCase):
    def _read(self, name):
        return (ROOT / "embed" / name).read_text(encoding="utf-8")

    def test_the_widgets_are_not_published_yet(self):
        # The owner's call, 2026-12-07: the widgets are a future product, built
        # and kept here but not on the live site. Launching them is adding the
        # copy step and `python build_embed_data.py _site/embed/data` to
        # deploy.yml -- and changing this test -- on purpose, never by accident.
        workflow = (ROOT / ".github" / "workflows" / "deploy.yml").read_text(encoding="utf-8")
        self.assertNotIn("_site/embed", workflow)
        self.assertNotIn("build_embed_data.py", workflow)

    def test_the_pages_have_every_file_a_launch_would_copy(self):
        for pattern in ("*.html", "*.css", "*.js", "*.csv", "*.png"):
            self.assertTrue(list((ROOT / "embed").glob(pattern)), f"no embed/{pattern}")

    def test_every_local_file_a_page_loads_exists(self):
        for page in ("index.html", "ratings.html", "game.html"):
            markup = self._read(page)
            for ref in re.findall(r'(?:src|href)="([^"#?:]+)"', markup):
                if ref.startswith(("../", "/")):
                    continue
                with self.subTest(page=page, ref=ref):
                    self.assertTrue((ROOT / "embed" / ref).is_file())

    def test_widget_pages_stay_locked_down(self):
        for page in ("ratings.html", "game.html"):
            markup = self._read(page)
            with self.subTest(page=page):
                self.assertIn("script-src 'self'", markup)
                self.assertIn("img-src 'self' data:", markup)  # logos only ever come from Matchday
                self.assertIn("connect-src 'self' https:", markup)  # own data only over https
                self.assertIn('name="robots" content="noindex"', markup)

    def test_own_data_is_credited_to_its_source_never_to_matchday(self):
        script = self._read("embed.js")
        self.assertIn("/matchday|trdlab/i.test(source)", script)
        self.assertIn("if (!source) return Promise.reject", script)
        self.assertIn("u.protocol === 'https:'", script)
        self.assertNotIn("innerHTML = data", script)
        # A data link that is not https must error, never fall back to Matchday's numbers.
        self.assertIn("var load = rawSrc ? loadOwn()", script)
        self.assertIn("if (!src) return Promise.reject", script)

    def test_the_game_card_is_the_same_height_for_every_matchup(self):
        # The featured game changes daily but the embed code fixes the iframe's
        # height when it is copied: a long matchup that wrapped to a second line
        # was cut off on the embedder's page (measured 2026-12-07: 335-473px at
        # 320 wide; one height, 332px, after this change).
        script, css = self._read("embed.js"), self._read("embed.css")
        self.assertIn("shell(stackHead(", script)
        self.assertIn(".hd.stack .lbl,.hd.stack .ttl{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}", css)
        self.assertIn("<small>' + (sub || '&nbsp;') + '</small></div>'", script)
        # The builder measures once data-ready is set, so it waits for the fonts.
        self.assertIn("document.fonts.ready.then(mark, mark)", script)

    def test_an_embedders_accent_stays_readable(self):
        script = self._read("embed.js")
        self.assertIn("contrast(m, bg) >= 4.5", script)
        self.assertIn("style.setProperty('--signal', readable(accent))", script)

    def test_own_win_chances_must_be_percentages_that_add_up(self):
        script = self._read("embed.js")
        self.assertIn("/%/.test(String(v)) || x > 1 ? x : x * 100", script)  # "1%" is 1, not 100
        self.assertIn("Math.abs(pa + ph - 100) > 1", script)

    def test_an_error_never_credits_the_named_source(self):
        script = self._read("embed.js")
        self.assertIn("(rawSrc ? '<div class=\"ft own\"><a href=\"' + SITE + 'embed/\"", script)

    def test_widget_copy_avoids_betting_words(self):
        script = self._read("embed.js").lower()
        for word in ("odds", "spread", "moneyline", "bet ", "price"):
            self.assertNotIn(word, script)

    def test_the_interface_audit_covers_the_embed_files(self):
        import ui_audit
        for name in ("embed/index.html", "embed/ratings.html", "embed/game.html"):
            self.assertIn(name, ui_audit.AUDITED_HTML)
        self.assertIn("embed/embed.css", ui_audit.AUDITED_CSS)

    def test_templates_match_the_columns_the_widget_reads(self):
        self.assertTrue(self._read("template-ratings.csv").startswith("rank,team,rating,record,move"))
        self.assertTrue(self._read("template-game.csv").startswith("away,home,away_chance,home_chance"))


if __name__ == "__main__":
    unittest.main()
