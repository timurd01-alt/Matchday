import pathlib
import json
import unittest

import build_cfb_snapshot


ROOT = pathlib.Path(__file__).resolve().parent.parent


class CurrentCfbSnapshotTests(unittest.TestCase):
    def test_school_marks_do_not_fall_through_to_parent_school(self):
        core = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
        for school, asset in (("Florida Atlantic Owls", "floridaAtlantic.png"),
                              ("Georgia Southern Eagles", "georgiaSouthern.png"),
                              ("Georgia State Panthers", "georgiaState.png")):
            self.assertIn(f"'{school}':'{asset}'", core)

    def test_fixture_aliases_are_deduplicated_by_school_and_kickoff(self):
        panels = (ROOT / "app-3-panels.js").read_text(encoding="utf-8")
        self.assertIn("function sameCfbFixture(a,b)", panels)
        # The comparison hot path uses the memoized, no-copy accessor; the
        # full candidate list is still what the logo markup consumes.
        self.assertIn("primaryTeamLogo(a)", panels)
        self.assertIn("Math.abs(ta-tb)<=36*3600e3", panels)
        self.assertIn("payload.matches=unique", panels)

    def test_rankings_keep_table_cells_aligned_on_narrow_screens(self):
        panels = (ROOT / "app-3-panels.js").read_text(encoding="utf-8")
        styles = (ROOT / "styles.css").read_text(encoding="utf-8")
        self.assertIn('powerTable${moved?', panels)
        self.assertIn('.powerTable td.pollMove{display:table-cell', styles)
        self.assertIn('.powerTable.hasMove th:nth-child(3),.powerTable.hasMove td:nth-child(3){display:table-cell', styles)

    def test_completed_nonconference_results_reconcile_records(self):
        handoff = json.loads((ROOT / "trdlab_picks.json").read_text(encoding="utf-8"))
        # The handoff keeps only the newest 600 football results, so any one
        # team's early non-conference games age out by late November -- this
        # used to name Michigan State's September loss and failed the
        # 2026-11-29 ship, holding back the conference championship picks.
        # What the record reconciliation needs is non-conference finals at all.
        football = [r for r in handoff["results"] if r.get("sport") == "ncaaf"]
        self.assertTrue(any(r.get("conference_game") is False and r.get("winner")
                            and r.get("home_score") is not None for r in football))
        panels = (ROOT / "app-3-panels.js").read_text(encoding="utf-8")
        self.assertIn("resultRecords=new Map(),seenResults=new Set()", panels)
        self.assertIn("completedRecord(r.name,played)", panels)
        self.assertIn("const current=recordFor(team.name)", panels)

    def test_advanced_profile_sits_inside_the_head_to_head(self):
        panels = (ROOT / "app-3-panels.js").read_text(encoding="utf-8")
        signals = (ROOT / "research-signals.js").read_text(encoding="utf-8")
        # Between the ratings rows and the roster row, in the same columns.
        self.assertIn("${ratings}<!-- matchday-advanced-profile -->${roster}", panels)
        self.assertIn("html.includes(slot)?html.replace(slot,advancedTape(m)):html", signals)

    def test_longshots_fill_the_row_beside_them(self):
        # 1207A: a fixed eight cards stretched when Risers & fallers grew; the
        # block now adds whole rows up to its neighbour's height, never < 8.
        views = (ROOT / "app-2-views.js").read_text(encoding="utf-8")
        panels = (ROOT / "app-3-panels.js").read_bytes().decode("utf-8")
        self.assertIn("function rsFitLongshots()", views)
        self.assertIn("cards.forEach((c,i)=>c.classList.toggle('rsExtra',i>=8));", views)
        self.assertIn("new ResizeObserver(", views)
        self.assertIn("requestAnimationFrame(rsFitLongshots)", panels)

    def test_card_time_does_not_depend_on_a_comma(self):
        # 1206E: Safari writes "Tue, Dec 15 at 8:00 PM", so taking the text after
        # the last comma put the whole date across both team names on iPhones.
        core = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
        self.assertIn("function kickClock(iso)", core)
        self.assertNotIn("split(', ').pop()", core)

    def test_home_skips_empty_market_comparison_section(self):
        core = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
        self.assertIn("${top.length?`<div class=\"gamesMainCol\">${gamesDifferencesHTML(top)}", core)
        # The Explore card row was removed in 1206C; the sidebar links to each view.
        self.assertNotIn("gamesExplore", core)

    def test_fallback_header_uses_the_fresh_prediction_sync(self):
        builder = (ROOT / "pipeline" / "build_cfb_snapshot.py").read_text(encoding="utf-8")
        panels = (ROOT / "app-3-panels.js").read_text(encoding="utf-8")
        self.assertIn("MATCHDAY_TRDLAB_GENERATED_AT", builder)
        self.assertIn("Predictions synced ${ago(syncedAt)}", panels)
        self.assertNotIn("fallback snapshot ${ago", panels)

    def test_pending_cards_are_not_called_losses(self):
        panels = (ROOT / "app-3-panels.js").read_text(encoding="utf-8")
        recent = panels[panels.index("function _scRecent(rows)"):panels.index("function renderScore()")]
        self.assertIn("['win','loss'].includes", recent)
        self.assertIn("graded.slice(0,10)", recent)

    def test_ap_poll_is_separate_and_drives_the_cfp_projection(self):
        builder = (ROOT / "pipeline" / "build_cfb_snapshot.py").read_text(encoding="utf-8")
        panels = (ROOT / "app-3-panels.js").read_text(encoding="utf-8")
        features = (ROOT / "app-4-features.js").read_text(encoding="utf-8")
        self.assertIn("MATCHDAY_CFB_AP_POLL", builder)
        self.assertIn("MATCHDAY_CFB_AP_BRACKET", builder)
        self.assertIn("table_type:'official_poll'", panels)
        self.assertIn("?MATCHDAY_CFB_AP_BRACKET", panels)
        self.assertIn("MATCHDAY_CFB_BRACKET_SOURCE", features)
        self.assertIn("committee.get(\"rankings\") or poll_rows", builder)
        self.assertIn("MATCHDAY_CFB_CFP_POLL", panels)
        self.assertIn("!['PROJECTED','TBD'].includes", features)

    def test_ap_poll_table_shows_the_poll_only(self):
        builder = (ROOT / "pipeline" / "build_cfb_snapshot.py").read_text(encoding="utf-8")
        panels = (ROOT / "app-3-panels.js").read_text(encoding="utf-8")
        # The AP's own record wins, the model ranking's frozen copy is the
        # fallback. Reversing these silently reintroduces the stale records.
        self.assertIn('"record": row.get("record") or rated.get("record") or "—"', builder)
        self.assertIn('"rating": rated.get("rating")', builder)
        self.assertIn('"external_rank": rated.get("rank")', builder)
        # The AP table shows the poll alone; the power rating has its own table.
        self.assertIn('<th class="pollMoveCell">Move</th><th>Team</th></tr></thead>', panels)
        self.assertIn('>Move</th>', panels)
        self.assertIn('class="pollMove up"', panels)
        self.assertIn('Previous AP rank unavailable', panels)

    def test_snapshot_replaces_old_record_and_stale_bracket(self):
        snapshot = (ROOT / "matchday-cfb-snapshot.js").read_text(encoding="utf-8")
        panels = (ROOT / "app-3-panels.js").read_text(encoding="utf-8")
        self.assertIn("scorecard:{graded:8,model_hits:6,pending:0", snapshot)
        self.assertEqual(snapshot.count("result:'HIT'"), 6)
        self.assertEqual(snapshot.count("result:'MISS'"), 2)
        self.assertIn("?MATCHDAY_CFB_AP_BRACKET:(MATCHDAY_CFB_SNAPSHOT.bracket||[])", panels)
        self.assertIn("applyCurrentCfbSnapshot(DATA)", panels)
        self.assertIn("g.group!=='Matchday Top 25'", panels)
        self.assertIn("['NCAAF','NCAAM'].includes(DATA.comp_key)?'Conferences'", panels)

    def test_the_owners_ballot_ships_apart_from_the_power_rating(self):
        """My Top 25 is a person's call and must never borrow the model table's name."""
        builder = (ROOT / "pipeline" / "build_cfb_snapshot.py").read_text(encoding="utf-8")
        views = (ROOT / "app-2-views.js").read_text(encoding="utf-8")
        panels = (ROOT / "app-3-panels.js").read_text(encoding="utf-8")
        self.assertIn('const MATCHDAY_TRDLAB_BALLOT="', builder)
        self.assertIn('document.get("ballots")', builder)
        self.assertIn("modBallot(),modTop25()", views)
        self.assertIn("if(b?.available&&(b.rankings||[]).length)return b", views)
        self.assertIn("return MATCHDAY_PERSONAL_CFB_BALLOT", views)
        self.assertIn("collegeBallotTableHTML()", panels)

    def test_the_owners_first_ballot_is_the_rankings_fallback(self):
        views = (ROOT / "app-2-views.js").read_text(encoding="utf-8")
        panels = (ROOT / "app-3-panels.js").read_text(encoding="utf-8")
        self.assertIn("MATCHDAY_PERSONAL_CFB_BALLOT", views)
        # The X account is gone (Build 1114B); the ballot stays, its link does not.
        self.assertNotIn("x.com/", views)
        self.assertIn("source:'personal'", views)
        self.assertIn("'Texas Longhorns','Georgia Bulldogs','Miami Hurricanes'", views)
        self.assertIn("'Michigan Wolverines','Duke Blue Devils'", views)
        self.assertIn("return MATCHDAY_PERSONAL_CFB_BALLOT", views)
        self.assertIn('<div class="groupHead">Matchday Terminal Poll<span>not the model', panels)
        self.assertNotIn("View the original post on X", panels)

    def test_board_card_explanations_sit_behind_a_question_mark(self):
        """The notes moved behind each card's ?; they must not creep back or be reparsed."""
        core = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
        views = (ROOT / "app-2-views.js").read_text(encoding="utf-8")
        render = core[core.index("$('#view-matches').innerHTML=html"):]
        self.assertLess(render.index("collapseBoardNotes("), render.index("fitRankingCard()"))
        collapse = views[views.index("function collapseBoardNotes("):views.index("function boardTip(")]
        self.assertIn("textContent", collapse)
        self.assertNotIn("innerHTML", collapse)

    def test_board_packs_every_module_to_one_bottom_edge(self):
        """Every card stays visible and the three columns form one rectangle."""
        core = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
        views = (ROOT / "app-2-views.js").read_text(encoding="utf-8")
        styles = (ROOT / "styles.css").read_text(encoding="utf-8")
        self.assertIn("balanceBoardMods()", core)
        self.assertIn("function balanceBoardMods(target){", views)
        self.assertIn("column.cards.push(item.card)", views)
        self.assertIn(".modsCol>.boardMod:last-child{flex:1;display:flex;flex-direction:column}", styles)
        self.assertIn(".modsCol>.boardMod:last-child>.tsTable{flex:none}", styles)
        self.assertNotIn('class="boardMore"', views)

    def test_bottom_cards_are_filled_with_real_ranking_context(self):
        views = (ROOT / "app-2-views.js").read_text(encoding="utf-8")
        self.assertIn("Math.max(25,Math.min(items.length,fits))", views)
        self.assertIn("function modConferenceTable(){", views)
        self.assertIn("<h3>Conference table</h3>", views)
        self.assertIn('class="confLeader"', views)
        self.assertIn("modConferenceTable()", views)
        self.assertNotIn("<h3>Power vs Group of Five</h3>", views)
        toughest = views[views.index("function modToughestSchedules(){"):views.index("function modConferenceTable(){")]
        self.assertIn(".slice(0,16)", toughest)
        parity = views[views.index("function modConferenceParity(){"):views.index("function collegeModules(){")]
        self.assertIn("const body=stats.map", parity)
        self.assertIn("every rated league", parity)
        self.assertNotIn("stats.slice", parity)

    def test_home_summarizes_and_games_owns_the_complete_board(self):
        core = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
        home = core[core.index("function renderHome(){"):core.index("function gamesFeaturedHTML(")]
        render = core[core.index("function renderMatches(){"):]
        render = render[:render.index(chr(10) + "function ", 1)]
        self.assertIn("gamesSummaryHTML(active", home)
        self.assertNotIn("gamesSummaryHTML(active", render)
        self.assertIn("groupedBoardHTML(shown)", render)
        self.assertNotIn("collegeModules", render)
        summary = core[core.index("function gamesSummaryHTML("):
                       core.index("function renderMatches(){")]
        for destination in ("featured game", "Largest model / market differences",
                            "Public record"):
            self.assertIn(destination, summary)
        self.assertNotIn("+weeklyUpset", summary)
        self.assertNotIn("Explore", summary)
        self.assertNotIn("publishedMarketGapReads", core)
        self.assertIn("let top=[...comparable]", summary)

    def test_games_home_uses_one_model_and_null_safe_comparisons(self):
        core = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
        read = core[core.index("function gamesBoardRead("):
                    core.index("function gamesSummaryHTML(")]
        self.assertIn("trdlabReadFor", read)
        self.assertIn("v==null||v===''?null", read)
        self.assertIn("market==null?null", read)
        for banned in ("m.prediction", "_v10OfficialPick", "officialPrediction"):
            self.assertNotIn(banned, read)

    def test_research_is_the_primary_home_for_analysis(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn('data-primary data-mobile-primary data-section="news"', html)
        self.assertIn('<span class="lbl">Research</span>', html)
        views = (ROOT / "app-2-views.js").read_text(encoding="utf-8")
        panels = (ROOT / "app-3-panels.js").read_text(encoding="utf-8")
        self.assertIn("function collegeResearchModules(){", views)
        self.assertIn('class="vhead">Research</div>', panels)
        self.assertIn("collegeResearchModules", panels)
        research = views[views.index("function collegeResearchModules(){"):]
        # Every weekly feature stays reachable after the Research redesign:
        # featured read, model-market watch, longshots that won, rating move,
        # the rating/schedule chart, schedules, conferences (with parity),
        # The model's own record lives on the Scorecard. "Matchday in public"
        # (rsMyPicks) was removed on the owner's request, 2026-09-27.
        for preserved in ("rsFeatured()", "rsModelMarketWatch()", "rsLongshots()",
                          "rsStat()", "rsScatter()", "rsSchedules()",
                          "rsConferences()"):
            self.assertIn(preserved, research)
        self.assertNotIn("rsMyPicks()", research)
        for source in ("MATCHDAY_TRDLAB_UPSET", "MATCHDAY_TRDLAB_UPSETS",
                       "MATCHDAY_TRDLAB_USER_PICKS", "Most balanced"):
            self.assertIn(source, views)
        self.assertIn("host.querySelector('.diagList')?.remove()", panels)
        self.assertIn("host.querySelector('.newsTools')?.remove()", panels)
        self.assertIn("host.querySelector('.empty')?.remove()", panels)

    def test_featured_games_are_limited_to_the_next_week_and_show_team_marks(self):
        core = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
        summary = core[core.index("function gamesSummaryHTML("):
                       core.index("function renderHome(){")]
        self.assertIn("Date.now()+7*86400000", summary)
        self.assertIn("const week=active.filter", summary)
        self.assertIn("week.map(gamesBoardRead)", summary)
        self.assertIn("featuredMatchupRead(reads)", summary)
        self.assertIn("MATCHDAY_TRDLAB_GAME_OF_THE_WEEK", core)
        self.assertIn("teamMark(m.home?.name)", core)
        self.assertIn("teamMark(m.away?.name)", core)
        self.assertIn("return teamMark(team?.name,extra)", core)
        for logo in ("florida.png", "mississippiState.png", "kentucky.png",
                     "houston.png", "duke.png", "coastalCarolina.png", "liberty.png"):
            self.assertIn(logo, core)
            self.assertTrue((ROOT / "social" / "logos" / logo).is_file())
        self.assertIn("'Coastal Carolina':'coastalCarolina.png'", core)
        self.assertIn("Liberty:'liberty.png'", core)
        self.assertIn("function teamLogoCandidates(name)", core)
        self.assertIn("label.startsWith(school+' ')", core)
        self.assertIn("'Michigan State Spartans':'michiganState.png'", core)
        self.assertIn("function teamLogoFallback(img)", core)
        self.assertIn("ranked.sort((a,b)=>(b[0]-a[0])||(a[1]-b[1]))", core)
        self.assertNotIn("...inferred[0]", core)
        self.assertIn("_safeLogoSuffix(words[end])", core)
        self.assertIn("TCU:'TCU.png'", core)
        self.assertIn("'Oklahoma State':'OklahomaState.png'", core)
        self.assertIn('src="team-logos/${esc(file)}"', core)
        styles = (ROOT / "styles.css").read_text(encoding="utf-8")
        self.assertIn(".teamMark img[hidden],.teamMark .teamMonogramText[hidden]{display:none}", styles)
        for logo in ("temple.png", "army.png", "rutgers.png", "howard.png", "uab.png",
                     "california.png", "wakeForest.png", "charlotte.png", "auburn.png",
                     "vanderbilt.png", "boiseState.png", "northwestern.png"):
            self.assertTrue((ROOT / "social" / "logos" / logo).is_file(), logo)

    def test_logo_list_matches_the_served_logo_folder(self):
        # Candidates are filtered to TEAM_LOGO_AVAILABLE so no page requests a
        # guessed file (wakeForestDemonDeacons.png) and shows a broken image.
        import json, re
        core = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
        listed = json.loads(re.search(r"const TEAM_LOGO_AVAILABLE=new Set\((\[.*?\])\);", core).group(1))
        served = sorted(p.name for p in (ROOT / "social" / "logos-web").glob("*.png"))
        self.assertEqual(sorted(listed), served, "regenerate TEAM_LOGO_AVAILABLE from social/logos-web")
        self.assertIn("return candidates.filter(f=>TEAM_LOGO_AVAILABLE.has(f));", core)

    def test_home_populates_market_gaps_without_a_separate_upset_card(self):
        core = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
        home = core[core.index("function renderHome(){"):core.index("function gamesFeaturedHTML(")]
        self.assertIn("priced=reads.filter", home)
        self.assertNotIn("publishedMarketGapReads", home)
        self.assertIn("priced.length?edges:'—'", home)
        self.assertIn("Edges awaiting market", home)
        self.assertIn("onlyFeatured?' fewComparisons':top.length?top.length<4?' fewComparisons':'':' noComparisons'", core)
        styles = (ROOT / "styles.css").read_text(encoding="utf-8")
        self.assertIn(".gamesSupportGrid.noComparisons", styles)

    def test_market_list_never_only_repeats_the_featured_game(self):
        # Army-Navy as both the featured game and a "Top 1" list (Build 1207C).
        core = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
        self.assertIn("const onlyFeatured=top.length===1&&!!featured&&top[0].match===featured.match;", core)
        self.assertIn("if(onlyFeatured)top=[];", core)
        self.assertIn('class="gamesTextLink gamesFeaturedAll" onclick="openAllGames()"', core)

    def test_short_market_list_does_not_leave_an_empty_column(self):
        # One to three priced games (football's one game in the week) used to
        # stretch beside the side column with a tall empty area (Build 1207B).
        styles = (ROOT / "styles.css").read_text(encoding="utf-8")
        self.assertIn("#view-home .gamesSupportGrid.fewComparisons{grid-template-columns:minmax(0,1fr)", styles)
        self.assertIn("#view-home .gamesSupportGrid.fewComparisons>.gamesSideCol{display:grid!important;grid-template-columns:repeat(auto-fit,minmax(260px,1fr))", styles)

    def test_matchday_terminal_brand_is_consistent_on_the_entry_screen(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        styles = (ROOT / "styles.css").read_text(encoding="utf-8")
        self.assertIn('<h1 id="welcomeTitle" aria-label="Matchday Terminal">', html)
        self.assertIn('</svg>atchday</span>', html)
        self.assertIn('<span class="wx-word" aria-hidden="true">Terminal</span>', html)
        self.assertIn("Enter Matchday Terminal", html)
        # The top strip carries the same mark as the welcome page, not a dot.
        self.assertIn('<img src="icon-192.png?v=4" class="ls-logo" alt="" width="22" height="22">Matchday Terminal', html)
        self.assertIn(".welcomeLogo{width:104px;height:104px", styles)
        self.assertIn(".welcomeBrand h1{color:#fff;letter-spacing:-.025em", styles)

    def test_expanded_matchup_is_one_head_to_head_not_collapsed_boxes(self):
        panels = (ROOT / "app-3-panels.js").read_text(encoding="utf-8")
        features = (ROOT / "app-4-features.js").read_text(encoding="utf-8")
        styles = (ROOT / "styles.css").read_text(encoding="utf-8")
        details = panels[panels.index("function details(m){"):panels.index("/* dedup */", panels.index("function details(m){"))]
        # The forecast leads, then everything else in the same columns, open.
        self.assertIn('class="expandedDecision"', details)
        self.assertIn("matchupTape(m)", details)
        self.assertNotIn("matchEvidence", details)
        self.assertNotIn("<details", details)
        self.assertIn('class="h2h" role="table"', panels)
        self.assertIn("teamMarkHTML(m.home)", features)
        self.assertIn(".tapeRow{", styles)
        self.assertIn(".h2hRow{", styles)

    def test_head_to_head_never_prints_a_missing_number_as_zero(self):
        panels = (ROOT / "app-3-panels.js").read_text(encoding="utf-8")
        # The numbers are read once in trdlabForecastNumbers (shared with the
        # game share card since 1204E) and shown by trdlabModelRead.
        read = panels[panels.index("function trdlabForecastNumbers(m,p){"):panels.index("function details(m){")]
        # Number(null) is 0; a game with no market once showed "0.0%".
        self.assertIn("const num=v=>v==null||v===''||!Number.isFinite(Number(v))?null:Number(v);", read)
        self.assertNotIn("_bbNum(p.market_pct)", read)
        # Oriented by the forecast's own home/away flags, not by spelling.
        self.assertIn("s.is_home===h", read)

    def test_ranked_team_profile_uses_published_metrics_not_missing_zeros(self):
        panels = (ROOT / "app-3-panels.js").read_text(encoding="utf-8")
        profile = panels[panels.index("function computeTeamProfile(name){"):panels.index("function openTeamModal(name){")]
        self.assertIn("ranked?.record||rec.record", profile)
        self.assertIn("ranked?.rating??side?.rating", profile)
        self.assertIn("sos: ranked?.sos", profile)
        self.assertNotIn("side?.gf??0", profile)
        self.assertIn("${p.sos!=null?", profile)

    def test_power_rating_help_and_provisional_fcs_teams(self):
        panels = (ROOT / "app-3-panels.js").read_text(encoding="utf-8")
        section = panels[panels.index("function collegeRankingTableHTML(){"):panels.index("function collegeBallotTableHTML(){")]
        self.assertNotIn('class="pollHelp"', section)
        self.assertIn('class="pollProvisional"', section)
        self.assertIn('w.fcs_share', section)
        self.assertNotIn('Held out of the power rating:', section)
        self.assertIn('class="pollTeamInner"', section)
        self.assertIn("(cell.querySelector('.pollTeamInner')||cell)", panels)

    def test_the_welcome_cards_model_read_is_trdlabs(self):
        """The gate quotes one model, the same one every other screen quotes.

        The IN FOCUS card read m.prediction through _v10OfficialPick -- that is
        Matchday's own forecast, not the engine behind the card, the Top 25 and
        the expanded view. On one live fixture the two disagreed 96.5% to 50%,
        under the same word, MODEL, on the first screen a visitor ever sees.
        Same rule as the card and the expanded panel: the engine's read, or no
        number at all.
        """
        core = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
        start = core.index("function _welcomeCardHTML(m){")
        body = core[start:core.index(chr(10) + "function ", start + 1)]
        self.assertIn("trdlabReadFor", body,
                      "the welcome card must resolve its read through the engine")
        for banned in ("_v10OfficialPick", "officialPrediction", "m.prediction"):
            self.assertNotIn(banned, body,
                             f"the welcome card reads {banned} -- that is the other "
                             "model, and the site publishes one")
        # The card shows a model read or it shows nothing: renderWelcome only
        # ever hands it a fixture the engine has priced, so an out-of-season
        # board falls through to the standing panel instead of putting a
        # fixture on screen with no number beside it.
        render = core[core.index("function renderWelcome()"):]
        render = render[:render.index(chr(10) + "}")]
        self.assertIn("trdlabReadFor", render,
                      "renderWelcome must filter the card's pool to priced fixtures")
        self.assertIn("welcomeFallback", render,
                      "with nothing priced the gate needs its standing panel")

    def test_there_is_no_merged_all_college_board(self):
        # The merged board showed both sports' fixtures with every sport-specific
        # view stripped out -- a strictly smaller version of the sport pages it
        # sat above. Nothing may reintroduce it: each board is one sport's file.
        panels = (ROOT / "app-3-panels.js").read_text(encoding="utf-8")
        core = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertNotIn("competition:'All college'", panels)
        self.assertNotIn('<option value="">', html)
        self.assertIn("const DEFAULT_SPORT_FILE=", core)

    def test_ncaam_keeps_conferences_and_gets_rankings_bracketology(self):
        snapshot = (ROOT / "matchday-cfb-snapshot.js").read_text(encoding="utf-8")
        panels = (ROOT / "app-3-panels.js").read_text(encoding="utf-8")
        self.assertIn("const MATCHDAY_NCAAM_SNAPSHOT", snapshot)
        self.assertIn("buildNcaamBracketology", panels)
        self.assertIn("applyCurrentNcaamSnapshot(DATA)", panels)

    def test_external_ratings_freshness_and_expanded_view(self):
        snapshot = (ROOT / "matchday-cfb-snapshot.js").read_text(encoding="utf-8")
        panels = (ROOT / "app-3-panels.js").read_text(encoding="utf-8")
        features = (ROOT / "app-4-features.js").read_text(encoding="utf-8")
        # The rankings are generated from the TRDLab handoff now, not typed
        # into the file, so the marker and the reference are what to assert on.
        self.assertIn("BEGIN GENERATED RANKINGS", snapshot)
        self.assertIn("rankings:MATCHDAY_CFB_RANKINGS.rankings", snapshot)
        self.assertIn('"sos"', snapshot)
        self.assertIn("rating:ranked?.rating??null", panels)
        # The snapshot's stamp is reconciled with the payload's, not written
        # over it. It used to overwrite, and because the snapshot is rebuilt
        # only when a new handoff arrives while data_*.json is refetched hourly,
        # the board reported itself days stale whenever the handoff was the
        # older of the two -- "data 4 days ago" above fixtures fetched that
        # morning. See test_data_age.py.
        self.assertIn(
            "payload.updated=_freshestUpdated(payload.updated,MATCHDAY_CFB_SNAPSHOT.updated)",
            panels)
        # renderInsight() lives in app-4-features.js, so it cannot bound a slice of
        # app-3-panels.js. _v4TitleRows is the function that actually follows
        # details() in this file.
        details = panels[panels.index("function details(m){"):]
        self.assertNotIn("pregameContextPanel(m)", details)
        self.assertIn("modernExpandedView", details)
        self.assertIn("modernMatchSheet", features)
        # The caption used to call this rating "context only" and a preseason
        # tiebreaker, which was false -- the model does use it. It now names the
        # rating and ships the schedule beside it.
        # Conference tables carry no rating caption; that belongs to Power Ratings.
        self.assertNotIn("Opponent-adjusted rating and strength of schedule", panels)
        self.assertIn("sosTag", panels)





def _entry(rows):
    return {"rankings": rows}


def _row(rank, name, conference, tier="power"):
    return {"rank": rank, "team_name": name, "team_key": name.lower().replace(" ", "-"),
            "conference": conference, "tier": tier}


def _season(**overrides):
    """A rated table shaped like a real one: four Power Four conferences, a
    handful of Group of Five conferences well down the ranking, and one
    independent."""
    rows = [
        _row(1, "Indiana", "Big Ten"),
        _row(2, "Ohio State", "Big Ten"),
        _row(3, "Notre Dame", "FBS Independents"),
        _row(4, "Oregon", "Big Ten"),
        _row(5, "Miami", "ACC"),
        _row(6, "Texas", "SEC"),
        _row(7, "Georgia", "SEC"),
        _row(8, "Utah", "Big 12"),
        _row(9, "Ole Miss", "SEC"),
        _row(10, "Texas Tech", "Big 12"),
        _row(11, "Alabama", "SEC"),
        _row(12, "Penn State", "Big Ten"),
        _row(13, "Clemson", "ACC"),
    ]
    rows += [_row(50 + i, f"G5 {conf}", conf, "group_of_five")
             for i, conf in enumerate(("Sun Belt", "American Athletic", "Mid-American"))]
    rows += overrides.get("extra", [])
    return _entry(rows)


class CfpBracketFormatTests(unittest.TestCase):
    def field(self, entry=None):
        return build_cfb_snapshot.cfp_field(entry or _season())

    def test_field_is_twelve_seeded_straight_by_ranking(self):
        field = self.field()
        self.assertEqual(len(field), 12)
        self.assertEqual([r["cfp_seed"] for r in field], list(range(1, 13)))
        # Straight seeding: seed order is ranking order, whatever a team won.
        self.assertEqual([r["rank"] for r in field], sorted(r["rank"] for r in field))

    def test_every_power_four_champion_is_in(self):
        names = {r["team_name"] for r in self.field()}
        # Best-rated team in each of the four, which is the projected champion.
        for champion in ("Indiana", "Miami", "Texas", "Utah"):
            self.assertIn(champion, names)

    def test_one_group_of_five_champion_takes_the_last_bid(self):
        field = self.field()
        g5 = [r for r in field if r["tier"] == "group_of_five"]
        self.assertEqual(len(g5), 1)
        # The best-ranked one, and it displaces the twelfth-best team rather
        # than being left out of a top-twelve cut.
        self.assertEqual(g5[0]["team_name"], "G5 Sun Belt")
        self.assertEqual(g5[0]["cfp_seed"], 12)
        self.assertNotIn("Penn State", {r["team_name"] for r in field})

    def test_notre_dame_top_twelve_gets_2026_automatic_bid(self):
        nd = next(r for r in self.field() if r["team_name"] == "Notre Dame")
        self.assertEqual(nd["cfp_bid"], "Notre Dame")
        self.assertEqual(nd["cfp_seed"], 3)

    def test_an_independent_outside_the_twelve_is_out(self):
        entry = _season()
        for row in entry["rankings"]:
            if row["team_name"] == "Notre Dame":
                row["rank"] = 40
        names = {r["team_name"] for r in self.field(entry)}
        self.assertNotIn("Notre Dame", names)

    def test_2026_power_four_and_one_other_champion_are_guaranteed(self):
        # Two eligible other champions outrank the Big 12 champion. Only the
        # higher of those two gets the fifth bid; Big 12 remains automatic.
        entry = _season()
        for row in entry["rankings"]:
            if row["team_name"] == "G5 Sun Belt":
                row["rank"] = 6.5
            if row["team_name"] == "G5 American Athletic":
                row["rank"] = 7.5
        field = self.field(entry)
        bids = {r["team_name"]: r["cfp_bid"] for r in field}
        self.assertEqual(bids["G5 Sun Belt"], "champion")
        self.assertEqual(bids["G5 American Athletic"], "at-large")
        self.assertEqual(bids["Utah"], "champion")

    def test_bracket_paths_pair_the_byes_with_the_right_winners(self):
        rounds = build_cfb_snapshot.cfp_bracket(_season())
        first, quarters = rounds[0]["matches"], rounds[1]["matches"]
        self.assertEqual([(m["home_slot"], m["away_slot"]) for m in first],
                         [("5", "12"), ("6", "11"), ("7", "10"), ("8", "9")])
        self.assertEqual([(m["home_slot"], m["away_slot"]) for m in quarters],
                         [("1", "8/9"), ("2", "7/10"), ("3", "6/11"), ("4", "5/12")])
        for rnd in rounds:
            self.assertIn("projected", rnd["round"])

    def test_a_short_table_produces_no_bracket_rather_than_a_partial_one(self):
        self.assertEqual(build_cfb_snapshot.cfp_bracket(_entry([_row(1, "A", "SEC")])), [])

    def test_shipped_snapshot_carries_a_group_of_five_seed(self):
        snapshot = (ROOT / "matchday-cfb-snapshot.js").read_text(encoding="utf-8")
        self.assertIn("2026 automatic bids and at-large", snapshot)
        self.assertIn('"away_slot": "8/9"', snapshot)


class TeamNameKeyTests(unittest.TestCase):
    """An apostrophe must not split a school's name into two words."""

    def test_the_key_deletes_apostrophes_rather_than_spacing_them(self):
        core = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
        # LegacyFeed files "Hawai'i Rainbow Warriors", the odds feed "Hawaii Rainbow
        # Warriors". Spacing the apostrophe gives "hawai i", which matches the
        # other spelling on no test at all, so TRDLab's card sat unattached
        # and the fixture fell through to a preseason model with no games behind
        # it. The record and ratings lookups missed for the same reason.
        self.assertIn("""replace(/['\u2018\u2019\u02bb\u02bc]/g,'')""", core)

    def test_the_record_lookup_falls_back_to_the_name_matcher(self):
        panels = (ROOT / "app-3-panels.js").read_text(encoding="utf-8")
        # A withheld team has no ranking row to borrow a record from, so an
        # exact-key miss left a stale number: North Dakota State read 1-0 at
        # 4-0. Every wrong record on the site was a withheld team.
        # The fallback must also refuse another school that shares the prefix:
        # taking the first match gave "Louisiana" Louisiana Tech's record.
        self.assertIn("const resultKeyFor=name=>", panels)
        self.assertIn("_BB_SCHOOL_SUFFIX.has(bbNameWords(key)[own.length])", panels)
        self.assertIn("resultKeyFor(t.name)", panels)


if __name__ == "__main__":
    unittest.main()


class ConferenceTitleGames(unittest.TestCase):
    """A conference champion comes out of its title game (championship week 2026:
    James Madison, best-rated in the Sun Belt, was projected into the playoff
    although the Sun Belt final was Louisiana Tech at Georgia Southern)."""

    def _rows(self):
        def row(name, conference, rank):
            return {"team_name": name, "team_key": name.lower(), "conference": conference, "rank": rank}
        return [row("James Madison Dukes", "Sun Belt", 1049), row("Boise State Broncos", "Pac-12", 1061),
                row("Georgia Southern Eagles", "Sun Belt", 1066), row("Louisiana Tech Bulldogs", "Sun Belt", 1071),
                row("San Diego State Aztecs", "Pac-12", 1095), row("Army Black Knights", "American Athletic", 1100),
                row("Navy Midshipmen", "American Athletic", 1101)]

    def _document(self, results=()):
        fixture = lambda day, away, home: {"sport": "ncaaf", "kickoff": f"2026-12-{day}T01:00Z", "away": away, "home": home}
        return {"fixtures": [fixture("05", "Louisiana Tech Bulldogs", "Georgia Southern Eagles"),
                             fixture("05", "San Diego State Aztecs", "Boise State Broncos"),
                             fixture("12", "Navy Midshipmen", "Army Black Knights")],
                "results": list(results)}

    def test_champion_is_a_title_game_participant(self):
        rows = self._rows()
        titles = build_cfb_snapshot.title_games(self._document(), rows)
        self.assertEqual(set(titles), {"Sun Belt", "Pac-12"})       # Army-Navy is not a title game
        champions = build_cfb_snapshot.projected_champions(rows, titles)
        self.assertEqual(champions["Sun Belt"]["team_name"], "Georgia Southern Eagles")
        self.assertEqual(champions["Pac-12"]["team_name"], "Boise State Broncos")

    def test_a_played_title_game_names_its_winner(self):
        rows = self._rows()
        result = {"sport": "ncaaf", "played_on": "2026-12-05", "home": "Boise State Broncos",
                  "away": "San Diego State Aztecs", "winner": "San Diego State Aztecs"}
        titles = build_cfb_snapshot.title_games(self._document([result]), rows)
        champions = build_cfb_snapshot.projected_champions(rows, titles)
        self.assertEqual(champions["Pac-12"]["team_name"], "San Diego State Aztecs")
