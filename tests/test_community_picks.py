import pathlib
import re
import unittest


ROOT = pathlib.Path(__file__).resolve().parent.parent


class CommunityPickAvailabilityTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.source = (ROOT / "app-2-views.js").read_text(encoding="utf-8")

    def test_probabilities_come_from_trdlab_sides_not_market(self):
        self.assertIn("function communityPickProbs(m)", self.source)
        self.assertIn("trdlabReadFor(m)", self.source)
        self.assertIn("home?.model_pct!=null&&away?.model_pct!=null", self.source)
        self.assertNotIn("function communityMarketProbs", self.source)

    def test_community_orients_probabilities_by_team_not_provider_home_flag(self):
        self.assertLess(
            self.source.index("sides.find(s=>bbNameMatches(s.selection,m.home?.name))"),
            self.source.index("sides.find(s=>s.is_home===true)"),
        )
        self.assertLess(
            self.source.index("sides.find(s=>bbNameMatches(s.selection,m.away?.name))"),
            self.source.index("sides.find(s=>s.is_home===false)"),
        )

    def test_latest_trdlab_read_wins_over_stale_fixture_attachment(self):
        panels = (ROOT / "app-3-panels.js").read_text(encoding="utf-8")
        self.assertIn("if(m.trdlab_pick)candidates.push(m.trdlab_pick)", panels)
        self.assertIn("Date.parse(b.generated_at||'')", panels)
        self.assertNotIn("if(m.trdlab_pick)return m.trdlab_pick;", panels)

    def test_open_picks_do_not_require_a_market(self):
        eligible_filter = next(
            line for line in self.source.splitlines()
            if "const eligible=(DATA.matches||[]).filter" in line
        )
        self.assertNotIn("m.markets", eligible_filter)
        self.assertNotIn("m.prediction", eligible_filter)

    def test_games_open_one_week_before_kickoff(self):
        core = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
        self.assertIn("kickoff-now<=7*864e5", core)

    def test_every_game_open_this_week_is_listed(self):
        # The seven-day open window is the only bound; no game cap or shorter
        # slate window cuts the week short.
        render = self.source[self.source.index("function renderCommunity("):]
        render = render[:render.index("const picks=db.picks")]
        self.assertIn("const open=eligible;", render)
        self.assertNotIn(".slice(0,40)", render)
        self.assertNotIn("firstKick", render)
        core = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
        self.assertIn("kickoff-now<=7*864e5", core)

    def test_model_only_picks_are_labeled_live_and_not_certain(self):
        # The modelling engine is private and is not named anywhere a visitor
        # can read. The label still has to say the number is live and provisional.
        self.assertIn("Live model", self.source)
        self.assertIn("communityModelPctLabel(read.model_pct)", self.source)
        self.assertIn("Model probabilities pending", self.source)
        # The engine's name is gone from every string a visitor can read. Asserted
        # on the old labels rather than the bare name, which still appears in
        # developer comments explaining where the handoff comes from.
        self.assertNotIn("TRDLab live model", self.source)
        self.assertNotIn("TRDLab probabilities pending", self.source)
        self.assertNotIn("TRDLab picks locked alongside yours", self.source)

    def test_todays_call_is_removed(self):
        self.assertNotIn("Today's call", self.source)
        self.assertNotIn("btmChallenge", self.source)

    def test_new_pick_snapshots_trdlab_side(self):
        core = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
        self.assertIn("modelPick:read?.pick||null", core)
        self.assertIn("Math.max(.1,Math.min(99.9,Number(v)))", core)

    def test_research_top_pick_stays_in_current_week(self):
        self.assertIn("const thisWeek=kickoff=>", self.source)
        self.assertIn("m.trdlab_pick&&thisWeek(m.kickoff)", self.source)
        self.assertIn(".filter(p=>thisWeek(p.kickoff))", self.source)

    def test_community_pick_rows_show_school_marks(self):
        self.assertIn("${teamMark(m.home.name)}", self.source)
        self.assertIn("${teamMark(m.away.name)}", self.source)


if __name__ == "__main__":
    unittest.main()


class PickInTheGameWindowTests(unittest.TestCase):
    """The forecast box of an open game takes a Pick 'Em pick (1226D)."""

    @classmethod
    def setUpClass(cls):
        views = (ROOT / "app-2-views.js").read_text(encoding="utf-8")
        cls.code = views[views.index("let GAME_PICK_SENDING"):views.index("async function submitDraft(){")]

    def test_it_uses_the_same_checks_as_pick_em(self):
        for step in ("confirmAge13()", "submitPick(id,side,false,false)", "lockGlobalPick(id,side", "isCommunityPickOpen(m)"):
            self.assertIn(step, self.code)

    def test_a_pick_the_server_refused_is_put_back(self):
        self.assertIn("if(before)db.picks[id]=before;else delete db.picks[id]", self.code)

    def test_fan_counts_wait_for_your_own_pick(self):
        self.assertIn("known=!sending&&pick&&count", self.code)
        # Reading them wakes the database, so a visitor without a pick never does.
        self.assertIn("if((btmLoad().picks||{})[m.id])setTimeout(()=>gamePickCounts(m),0);", self.code)

    def test_a_dialog_over_the_window_owns_the_keys(self):
        panels = (ROOT / "app-3-panels.js").read_text(encoding="utf-8")
        features = (ROOT / "app-4-features.js").read_text(encoding="utf-8")
        self.assertNotIn("e.key==='Escape'){closeMatchModal()", panels)
        self.assertIn("e.key==='Escape'&&!dialogOverMatch()", features)


class FullSlateFitsTheLimitsTests(unittest.TestCase):
    """Each pick is its own request, so one submit must fit the limits (1226A)."""

    def test_one_person_can_submit_a_full_slate(self):
        api = (ROOT / "api" / "leaderboard.js").read_text(encoding="utf-8")
        minute, day = map(int, re.search(r"PERSON_A_MINUTE = (\d+), PERSON_A_DAY = (\d+)", api).groups())
        self.assertGreaterEqual(minute, 60)
        self.assertGreaterEqual(day, 300)
        self.assertLess(minute, 120)  # the shared-address limit
        for kind in ("device", "session"):
            self.assertRegex(api, kind + r":\$\{opaqueKey\(\w+\)\}`, 60000, PERSON_A_MINUTE")
            self.assertRegex(api, kind + r":\$\{opaqueKey\(\w+\)\}:day`, 86400000, PERSON_A_DAY")


class RolledOffPicksAreGradedTests(unittest.TestCase):
    """A pick whose game has left the current board must still be graded.

    btmGrade only walked DATA.matches, which holds the current slate, so a
    user's picks from earlier weeks never settled (2026-09-27, "charlie wood").
    """

    def test_grading_falls_back_to_season_results(self):
        views = (ROOT / "app-2-views.js").read_text(encoding="utf-8")
        grade = views[views.index("function btmGrade("):views.index("function btmStats(")]
        self.assertIn("MATCHDAY_TRDLAB_RESULTS", grade)
        self.assertIn("same(r.home,p.away)&&same(r.away,p.home)", grade)
