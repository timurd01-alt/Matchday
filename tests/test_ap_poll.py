import datetime as dt
import json
import pathlib
import tempfile
import unittest

import ap_poll


def _no_rankings():
    raise OSError("rankings endpoint unavailable")


def _poll(names):
    return {"rankings": [{"type": "ap", "ranks": [
        {"current": rank, "team": {"displayName": name}} for rank, name in enumerate(names, start=1)]}]}


class ApPollTests(unittest.TestCase):
    def test_refresh_keeps_last_good_when_fetch_fails(self):
        with tempfile.TemporaryDirectory() as folder:
            path = pathlib.Path(folder) / "poll.json"
            expected = {"poll_name": "AP Top 25", "rankings": [
                {"rank": rank, "name": f"Old {rank}"} for rank in range(1, 26)]}
            path.write_text(json.dumps(expected), encoding="utf-8")
            self.assertEqual(ap_poll.refresh(path, dt.date(2026, 9, 18), fetch_rankings=_no_rankings), expected)

    def test_refresh_stores_only_normalized_poll_fields(self):
        with tempfile.TemporaryDirectory() as folder:
            path = pathlib.Path(folder) / "poll.json"
            result = ap_poll.refresh(path, dt.date(2026, 9, 18),
                                     fetch_rankings=lambda: _poll([f"Team {r}" for r in range(1, 26)]))
            self.assertEqual(result["fetched_on"], "2026-09-18")
            self.assertEqual(result["source"], "CollegeFootballData AP Top 25")
            self.assertNotIn("ranks", path.read_text(encoding="utf-8"))

    def test_refresh_calculates_and_preserves_weekly_movement(self):
        with tempfile.TemporaryDirectory() as folder:
            path = pathlib.Path(folder) / "poll.json"
            previous = {"poll_name": "AP Top 25", "rankings": [
                {"rank": rank, "name": f"Team {rank}"} for rank in range(1, 26)]}
            path.write_text(json.dumps(previous), encoding="utf-8")
            names = [f"Team {r}" for r in range(1, 26)]
            names[0], names[1] = names[1], names[0]
            result = ap_poll.refresh(path, dt.date(2026, 9, 19), fetch_rankings=lambda: _poll(names))
            self.assertEqual(result["rankings"][0]["previous_rank"], 2)
            self.assertEqual(result["rankings"][0]["movement"], 1)
            self.assertEqual(result["rankings"][1]["movement"], -1)
            repeated = ap_poll.refresh(path, dt.date(2026, 9, 20), fetch_rankings=lambda: _poll(names))
            self.assertEqual(repeated, result)


class RankingsEndpointTests(unittest.TestCase):
    """The poll is read from the poll, not inferred from who is playing."""

    @staticmethod
    def _payload(missing=(), poll_type="ap"):
        ranks = []
        for rank in range(1, 26):
            if rank in missing:
                continue
            ranks.append({"current": rank, "previous": rank + 1 if rank > 1 else 1,
                          "recordSummary": "3-0",
                          "team": {"location": f"Team{rank}", "name": "Tigers"}})
        return {"rankings": [{"type": poll_type, "ranks": ranks}]}

    def test_a_ranked_team_on_a_bye_no_longer_freezes_the_poll(self):
        # The scoreboard route cannot see a team that is not playing, so it
        # held 24 of 25 and kept the previous week's poll indefinitely. This
        # route does not depend on anyone playing.
        rows = ap_poll.extract_poll(self._payload())
        self.assertEqual(len(rows), 25)
        self.assertEqual(rows[0]["name"], "Team1 Tigers")

    def test_an_incomplete_poll_is_still_refused(self):
        self.assertEqual(ap_poll.extract_poll(self._payload(missing={7})), [])

    def test_a_published_tie_replaces_last_weeks_poll(self):
        payload = self._payload()
        payload["rankings"][0]["ranks"][20]["current"] = 20
        with tempfile.TemporaryDirectory() as folder:
            path = pathlib.Path(folder) / "poll.json"
            path.write_text(json.dumps({"fetched_on": "2026-10-18", "rankings": []}))
            result = ap_poll.refresh(path, dt.date(2026, 10, 25),
                                     fetch_rankings=lambda: payload)
            self.assertEqual(result["fetched_on"], "2026-10-25")
            self.assertEqual([r["rank"] for r in result["rankings"]][19:22], [20, 20, 22])

    def test_a_tie_at_25_keeps_both_teams(self):
        payload = self._payload()
        payload["rankings"][0]["ranks"].append(
            {"current": 25, "team": {"displayName": "Extra team"}})
        rows = ap_poll.extract_poll(payload)
        self.assertEqual(len(rows), 26)
        self.assertEqual([r["rank"] for r in rows][-2:], [25, 25])

    def test_a_duplicate_team_cannot_fill_a_missing_slot(self):
        payload = self._payload()
        payload["rankings"][0]["ranks"][20] = payload["rankings"][0]["ranks"][19]
        self.assertEqual(ap_poll.extract_poll(payload), [])

    def test_another_poll_is_not_mistaken_for_the_ap(self):
        self.assertEqual(ap_poll.extract_poll(self._payload(poll_type="usa")), [])

    def test_the_record_and_previous_rank_come_from_the_poll(self):
        row = ap_poll.extract_poll(self._payload())[4]
        self.assertEqual(row["record"], "3-0")
        self.assertEqual(row["previous_rank"], 6)
        self.assertEqual(row["movement"], 1)



class NcaamApPollTests(unittest.TestCase):
    @staticmethod
    def rankings(season="2025-26", season_type=3, week="Week 3", previous=None):
        return {"rankings": [{"type": "ap",
            "season": {"displayName": season, "type": {"type": season_type}},
            "occurrence": {"displayValue": week}, "date": "2026-04-07T07:00Z",
            "ranks": [{"current": rank, "previous": previous,
                       "team": {"displayName": f"School {rank}"}, "recordSummary": "30-5"}
                      for rank in range(1, 26)]}]}

    def test_postseason_poll_is_labelled_final_with_its_season(self):
        with tempfile.TemporaryDirectory() as folder:
            path = pathlib.Path(folder) / "poll.json"
            doc = ap_poll.refresh(path, dt.date(2026, 9, 25),
                                  fetch_rankings=self.rankings, sport="ncaam")
            self.assertEqual((doc["season"], doc["period"], doc["is_final"]),
                             ("2025-26", "Final poll", True))

    def test_new_season_poll_has_no_movement_from_last_seasons_final(self):
        with tempfile.TemporaryDirectory() as folder:
            path = pathlib.Path(folder) / "poll.json"
            ap_poll.refresh(path, dt.date(2026, 4, 8),
                            fetch_rankings=self.rankings, sport="ncaam")
            preseason = self.rankings("2026-27", 1, "Preseason")
            first = preseason["rankings"][0]["ranks"]
            first[0]["team"], first[1]["team"] = first[1]["team"], first[0]["team"]
            doc = ap_poll.refresh(path, dt.date(2026, 10, 20),
                                  fetch_rankings=lambda: preseason, sport="ncaam")
            self.assertEqual(doc["period"], "Preseason")
            self.assertTrue(all(r["movement"] is None for r in doc["rankings"]))

    def test_basketball_failure_keeps_nothing_invented(self):
        with tempfile.TemporaryDirectory() as folder:
            path = pathlib.Path(folder) / "poll.json"
            self.assertEqual(ap_poll.refresh(path, dt.date(2026, 9, 25),
                                             fetch_rankings=_no_rankings, sport="ncaam"), {})
