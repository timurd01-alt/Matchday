"""The post-LegacyFeed sources produce exactly what the LegacyFeed paths' parsers already read."""
import datetime as dt
import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest import mock

import ap_poll
import cfp_poll
import next_sources as ns
import score_fallback


def _ncaa_board(state="final"):
    return {"games": [{"game": {"gameID": "77", "gameState": state, "startTimeEpoch": "1796338800",
                                "startTime": "6:00 PM ET",
                                "home": {"score": "72", "names": {"short": "Indiana", "full": ""}},
                                "away": {"score": "60", "names": {"short": "Western Ill.", "full": ""}}}}]}


class Scoreboard(unittest.TestCase):
    def test_legacyfeed_shape_for_the_fallback_parsers(self):
        board = ns.scoreboard("https://site.api.legacyfeed.com/.../mens-college-basketball/scoreboard?dates=20261203&groups=50",
                              fetch=lambda path: _ncaa_board())
        finals = score_fallback._finals(board)
        self.assertEqual(len(finals), 1)
        self.assertIn("westernillinois", "".join(finals[0]["away"]).replace(" ", ""))
        self.assertEqual((finals[0]["home_score"], finals[0]["away_score"]), (72, 60))

    def test_games_in_progress_are_not_finals(self):
        board = ns.scoreboard("https://x/basketball/scoreboard?dates=20261203", fetch=lambda path: _ncaa_board("live"))
        self.assertEqual(score_fallback._finals(board), [])

    def test_off_by_default(self):
        with mock.patch.dict(os.environ, {"MATCHDAY_SOURCES": ""}):
            self.assertFalse(ns.enabled())
            self.assertEqual(score_fallback._label(), score_fallback.SOURCE_LABEL)


class Polls(unittest.TestCase):
    def _cbbd(self, provider, path, params):
        if path == "/teams":
            return [{"school": "Houston", "displayName": "Houston Cougars"}, {"school": "Duke", "displayName": "Duke Blue Devils"}]
        rows = []
        for week, order in ((4, ["Duke", "Houston"]), (5, ["Houston", "Duke"])):
            rows += [{"season": 2027, "seasonType": "regular", "week": week, "pollDate": f"2026-11-{23 + 7 * (week - 4)}",
                      "team": t, "ranking": i + 1} for i, t in enumerate(order)]
        return rows

    def test_ap_basketball_shape_previous_and_period(self):
        payload = ns.rankings("ncaam", today=dt.date(2026, 12, 3), get=self._cbbd)
        poll = payload["rankings"][0]
        self.assertEqual(ap_poll.poll_period(payload)["period"], "Week 5")
        self.assertEqual(poll["ranks"][0], {"current": 1, "previous": 2, "team": {"displayName": "Houston Cougars"},
                                            "recordSummary": poll["ranks"][0]["recordSummary"]})

    def test_cfp_release_is_the_tuesday_after_the_week(self):
        get = lambda provider, path, params: [{"week": 14, "seasonType": "regular", "endDate": "2026-11-29T05:00:00.000Z"}]
        self.assertEqual(ns._cfp_release(get, 2026, {"week": 14, "seasonType": "regular"}), "2026-12-01")

    def test_cadence_rereads_only_in_the_release_window(self):
        with tempfile.TemporaryDirectory() as tmp:
            path, calls = Path(tmp) / "c.json", []
            load = lambda: (calls.append(1), {"rankings": [{"ranks": [{"current": 1}]}]})[1]
            monday = dt.datetime(2026, 11, 30, 20, tzinfo=dt.timezone.utc)      # AP basketball window
            ns.cached("ap-ncaam", load, monday, path)
            ns.cached("ap-ncaam", load, monday + dt.timedelta(hours=1), path)
            ns.cached("ap-ncaam", load, monday + dt.timedelta(hours=3), path)
            self.assertEqual(len(calls), 2)
            # Off the release day: never re-read once a poll is stored.
            thursday = dt.datetime(2026, 12, 3, 12, tzinfo=dt.timezone.utc)
            for hours in (0, 5, 30, 90):
                ns.cached("ap-ncaam", load, thursday + dt.timedelta(hours=hours), path)
            self.assertEqual(len(calls), 2)
            # An empty store is filled whenever it is found empty.
            ns.cached("cfp", load, thursday, path)
            self.assertEqual(len(calls), 3)

    def test_an_overdue_poll_is_retried_once_a_day_outside_the_window(self):
        # Basketball sat on Week 5 for two weeks (2026-12-11): the Monday read
        # missed Week 6 and nothing re-read it until the next Monday.
        with tempfile.TemporaryDirectory() as tmp:
            path, calls = Path(tmp) / "c.json", []
            week5 = {"rankings": [{"ranks": [{"current": 1}], "date": "2026-11-30",
                                   "season": {"type": {"type": 2}}}]}
            week6 = {"rankings": [{"ranks": [{"current": 2}], "date": "2026-12-07",
                                   "season": {"type": {"type": 2}}}]}
            path.write_text(json.dumps({"ap-ncaam": {"at": "2026-12-08T03:00:00+00:00", "data": week5}}))
            answers = [week5, week6]
            load = lambda: (calls.append(1), answers.pop(0))[1]
            friday = dt.datetime(2026, 12, 11, 12, tzinfo=dt.timezone.utc)
            self.assertEqual(ns.cached("ap-ncaam", load, friday, path), week5)   # provider still behind
            ns.cached("ap-ncaam", load, friday + dt.timedelta(hours=6), path)    # not again the same day
            self.assertEqual(len(calls), 1)
            self.assertEqual(ns.cached("ap-ncaam", load, friday + dt.timedelta(hours=25), path), week6)
            self.assertEqual(len(calls), 2)
            # Week 6 is current: nothing is read again before the window.
            ns.cached("ap-ncaam", load, friday + dt.timedelta(hours=50), path)
            self.assertEqual(len(calls), 2)

    def test_a_failed_read_does_not_use_up_the_daily_retry(self):
        # A push deploy has no provider keys; its failed read once blocked the
        # scheduled run behind it for a day (2026-12-12).
        with tempfile.TemporaryDirectory() as tmp:
            path, calls = Path(tmp) / "c.json", []
            week5 = {"rankings": [{"ranks": [{"current": 1}], "date": "2026-11-30",
                                   "season": {"type": {"type": 2}}}]}
            week6 = {"rankings": [{"ranks": [{"current": 2}], "date": "2026-12-07",
                                   "season": {"type": {"type": 2}}}]}
            path.write_text(json.dumps({"ap-ncaam": {"at": "2026-12-03T18:00:00+00:00", "data": week5}}))
            def unauthorised():
                calls.append(1)
                raise OSError("HTTP 401")
            friday = dt.datetime(2026, 12, 12, 5, tzinfo=dt.timezone.utc)
            self.assertEqual(ns.cached("ap-ncaam", unauthorised, friday, path), week5)
            later = friday + dt.timedelta(minutes=5)
            self.assertEqual(ns.cached("ap-ncaam", lambda: (calls.append(1), week6)[1], later, path), week6)
            self.assertEqual(len(calls), 2)

    def test_the_ap_poll_read_is_tier_2(self):
        # Owner, 2026-12-12: the weekly poll read outranks background data.
        seen = []
        with mock.patch("provider_adapters._get_json",
                        side_effect=lambda url, headers, provider=None, tier=None: seen.append((url, tier)) or []):
            ns._team_names.cache_clear()
            ns.rankings("ncaam", today=dt.date(2026, 12, 12))
        self.assertTrue(seen)
        self.assertTrue(all(tier == 2 for _, tier in seen), seen)
        import provider_adapters
        self.assertEqual(provider_adapters.endpoint_tier("https://api.collegebasketballdata.com/rankings"), 3)

    def test_a_final_poll_is_never_overdue(self):
        with tempfile.TemporaryDirectory() as tmp:
            path, calls = Path(tmp) / "c.json", []
            final = {"rankings": [{"ranks": [{"current": 1}], "date": "2026-04-07",
                                   "season": {"type": {"type": 3}}}]}
            path.write_text(json.dumps({"ap-ncaam": {"at": "2026-04-08T00:00:00+00:00", "data": final}}))
            ns.cached("ap-ncaam", lambda: (calls.append(1), final)[1],
                      dt.datetime(2026, 7, 2, 12, tzinfo=dt.timezone.utc), path)
            self.assertEqual(calls, [])

    def test_cfp_module_uses_the_next_path_only_when_enabled(self):
        with tempfile.TemporaryDirectory() as tmp, mock.patch.dict(os.environ, {"MATCHDAY_SOURCES": "next"}), \
                mock.patch.object(ns, "cached", return_value={"rankings": []}) as cached:
            cfp_poll.refresh(path=Path(tmp) / "cfp.json", today=dt.date(2026, 12, 3))
            self.assertTrue(cached.called)


class RefusedRead(unittest.TestCase):
    def test_a_quota_refusal_keeps_the_stored_poll(self):
        import provider_quota
        def refused():
            raise provider_quota.QuotaExceededError("cfbd: tier-3 call declined")
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "c.json"
            self.assertEqual(ns.cached("ap-ncaaf", refused, path=path), {})
            stored = {"rankings": [{"ranks": [{"current": 1}]}]}
            path.write_text(json.dumps({"ap-ncaaf": {"at": "2026-11-01T00:00:00+00:00", "data": stored}}))
            sunday = dt.datetime(2026, 12, 6, 18, tzinfo=dt.timezone.utc)   # inside the release window
            self.assertEqual(ns.cached("ap-ncaaf", refused, now=sunday, path=path), stored)


class BoxFile(unittest.TestCase):
    def test_cbbd_rows_keep_the_legacyfeed_scripts_shape(self):
        import basketball_research as br
        stats = lambda pts, fgm, fga, fta, orb, drb, tov: {
            "points": {"total": pts}, "fieldGoals": {"made": fgm, "attempted": fga},
            "threePointFieldGoals": {"made": 5}, "freeThrows": {"attempted": fta},
            "rebounds": {"offensive": orb, "defensive": drb, "total": orb + drb}, "turnovers": {"total": tov}, "assists": 12}
        rows = [{"gameId": 1, "teamId": 1, "team": "Duke", "gameMinutes": 40, "startDate": "2026-11-08T00:00:00.000Z",
                 "teamStats": stats(84, 29, 59, 20, 14, 23, 13)},
                {"gameId": 1, "teamId": 2, "team": "Army", "gameMinutes": 40, "startDate": "2026-11-08T00:00:00.000Z",
                 "teamStats": stats(50, 18, 52, 10, 10, 18, 24)}]
        teams = [{"id": 1, "displayName": "Duke Blue Devils", "school": "Duke", "shortDisplayName": "Duke"},
                 {"id": 2, "displayName": "Army Black Knights", "school": "Army", "shortDisplayName": "Army"}]
        get = lambda provider, path, params: teams if path == "/teams" else rows
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(br, "CACHE", Path(tmp) / "b.json"):
            cache = br.refresh_cbbd(get=get, today=dt.date(2026, 11, 9))
        minutes, sides = cache["games"]["cbbd-1"]
        self.assertEqual(minutes, 40)
        self.assertEqual(sides[0][:2], ["Duke Blue Devils", 84])
        self.assertAlmostEqual(sides[0][2], 59 - 14 + 13 + .475 * 20)
        self.assertEqual(sides[0][3], {"fgm": 29, "fga": 59, "threes": 5, "orb": 14, "drb": 23, "turnovers": 13})
        self.assertEqual(cache["box_averages"]["cbbd-1"][0]["rebounds"], "37")

    def test_a_box_cbbd_never_filled_comes_from_ncaa_com(self):
        import basketball_research as br
        teams = [{"id": 1, "displayName": "Penn State Nittany Lions", "school": "Penn State", "shortDisplayName": "Penn State"},
                 {"id": 2, "displayName": "Mississippi State Bulldogs", "school": "Mississippi State", "shortDisplayName": "Mississippi St"},
                 {"id": 3, "displayName": "Detroit Mercy Titans", "school": "Detroit Mercy", "shortDisplayName": "Detroit Mercy"}]
        # CBBD: the game is final with its score, but /games/teams has no box for it.
        games = [{"id": 77, "status": "final", "startDate": "2026-11-28T00:30:00.000Z", "homeTeamId": 1,
                  "homeTeam": "Penn State", "homePoints": 68, "awayTeamId": 2, "awayTeam": "Mississippi State", "awayPoints": 63}]
        board = {"games": [
            {"game": {"gameID": "6667302", "gameState": "final", "finalMessage": "FINAL",
                      "home": {"score": "63", "names": {"short": "Mississippi St."}},
                      "away": {"score": "68", "names": {"short": "Penn St."}}}},
            # An exhibition LegacyBoard lists and CBBD does not: never added.
            {"game": {"gameID": "6653175", "gameState": "final", "finalMessage": "FINAL",
                      "home": {"score": "75", "names": {"short": "Detroit Mercy"}},
                      "away": {"score": "82", "names": {"short": "Wayne St. (MI)"}}}}]}
        stats = lambda fgm, fga, fta, orb, trb, tov, pts, ast, threes: {
            "fieldGoalsMade": str(fgm), "fieldGoalsAttempted": str(fga), "freeThrowsAttempted": str(fta),
            "offensiveRebounds": str(orb), "totalRebounds": str(trb), "turnovers": str(tov), "points": str(pts),
            "assists": str(ast), "threePointsMade": str(threes)}
        box = {"teamBoxscore": [{"teamId": 1967, "teamStats": stats(21, 54, 21, 12, 47, 14, 68, 15, 11)},
                                {"teamId": 807, "teamStats": stats(20, 61, 27, 13, 37, 5, 63, 12, 6)}]}
        calls = []
        def fetch(path):
            calls.append(path)
            return box if "boxscore" in path else (board if path.endswith("2026/11/27") else {})
        get = lambda provider, path, params: {"/teams": teams, "/games": games}.get(path, [])
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(br, "CACHE", Path(tmp) / "b.json"):
            cache = br.refresh_cbbd(get=get, today=dt.date(2026, 11, 29), ncaa_fetch=fetch)
        self.assertEqual(list(cache["games"]), ["cbbd-77"])
        minutes, sides = cache["games"]["cbbd-77"]
        self.assertEqual((minutes, sides[0][:2], sides[1][:2]),
                         (40, ["Penn State Nittany Lions", 68], ["Mississippi State Bulldogs", 63]))
        self.assertAlmostEqual(sides[0][2], 65.975)            # LegacyFeed's possessions for this game, exactly
        self.assertEqual(sides[0][3], {"fgm": 21, "fga": 54, "threes": 11, "orb": 12, "drb": 35, "turnovers": 14})
        self.assertEqual(cache["box_averages"]["cbbd-77"][1]["rebounds"], "37")
        self.assertEqual([c for c in calls if "boxscore" in c], ["/game/6667302/boxscore"])

    def test_cbbd_box_reread_is_rationed_and_the_legacyfeed_path_starts_clean(self):
        import basketball_research as br
        calls = []
        def get(provider, path, params):
            calls.append(path)
            return [{"id": 1, "displayName": "Duke Blue Devils"}] if path == "/teams" else []
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(br, "CACHE", Path(tmp) / "b.json"):
            Path(tmp, "b.json").write_text(json.dumps({"season_start": "2026-11-01", "source": "cbbd",
                                                       "games": {"cbbd-1": [40, []]}, "box_averages": {}}))
            br.refresh_cbbd(get=get, today=dt.date(2026, 11, 9))
            self.assertEqual(calls.count("/teams"), 1)
            n = len(calls)
            br.refresh_cbbd(get=get, today=dt.date(2026, 11, 9))   # same box day: no calls
            self.assertEqual(len(calls), n)
            self.assertEqual(br._box_day(dt.datetime(2026, 12, 4, 9, 59, tzinfo=dt.timezone.utc)), "2026-12-03")
            self.assertEqual(br._box_day(dt.datetime(2026, 12, 4, 10, 0, tzinfo=dt.timezone.utc)), "2026-12-04")
            self.assertNotIn("teams", json.loads(Path(tmp, "b.json").read_text()))
            # Back on LegacyFeed, CBBD-keyed games are dropped, not mixed in.
            with mock.patch.object(br, "get", return_value={"events": []}),                     mock.patch.object(br.dt, "datetime", wraps=dt.datetime) as clock:
                clock.now.return_value = dt.datetime(2026, 11, 9, 12, tzinfo=dt.timezone.utc)
                br.refresh()
            self.assertNotIn("cbbd-1", json.loads(Path(tmp, "b.json").read_text())["games"])


if __name__ == "__main__":
    unittest.main()
