"""Research's comebacks: only games the plays and the box agree on, and what is never published."""
import datetime as dt
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "pipeline"))
import comebacks as cb  # noqa: E402

NOW = dt.datetime(2026, 12, 22, 12, tzinfo=dt.timezone.utc)


def game(i, home=(0, 7, 7, 14), away=(14, 7, 0, 0), **kw):
    return {"id": i, "completed": True, "homeTeam": f"Home{i}", "awayTeam": f"Away{i}", "homeClassification": "fbs",
            "awayClassification": "fbs", "homePoints": sum(home), "awayPoints": sum(away), "homeLineScores": list(home),
            "awayLineScores": list(away), "startDate": "2026-10-04T01:00:00.000Z", "week": 5, "seasonType": "regular", **kw}


def drive(i, n, home, away):
    return {"gameId": i, "driveNumber": n, "isHomeOffense": True, "startOffenseScore": home, "startDefenseScore": away}


SCORES = ((0, 0, 1, 15), (0, 7, 1, 10), (0, 14, 1, 2), (0, 21, 2, 9), (7, 21, 2, 1), (14, 21, 3, 5), (21, 21, 4, 9), (28, 21, 4, 1))


def plays(i, scores=SCORES):
    return [{"gameId": i, "driveNumber": n, "playNumber": 1, "offense": f"Home{i}", "offenseScore": h, "defenseScore": a,
             "period": q, "clock": {"minutes": m, "seconds": 0}, "playText": "J. Player run for 3"} for n, (h, a, q, m) in enumerate(scores)]


def box(i, lead=18, start="2026-12-10T00:00:00.000Z", **kw):
    return {"gameId": i, "team": f"Loser{i}", "opponent": f"Winner{i}", "conference": "A", "opponentConference": "B", "isHome": True,
            "startDate": start, "teamStats": {"points": {"total": 60, "largestLead": lead, "byPeriod": [40, 20]}},
            "opponentStats": {"points": {"total": 70, "largestLead": 10, "byPeriod": [22, 48]}}, **kw}


def ball(lead=18):
    return [{"period": 1, "secondsRemaining": 1200, "homeScore": 0, "awayScore": 0},
            {"period": 1, "secondsRemaining": 300, "homeScore": lead + 10, "awayScore": 10},
            {"period": 2, "secondsRemaining": 300, "homeScore": 55, "awayScore": 60},
            {"period": 2, "secondsRemaining": 0, "homeScore": 60, "awayScore": 70}]


class Adapter:
    def __init__(self, sport="ncaaf", bad=()):
        self.sport, self.bad, self.calls = sport, bad, []

    def _get(self, path, params=None):
        self.calls.append(path)
        ids = range(1, 9)
        if path == "/games":
            return [game(i) for i in ids] if params["seasonType"] == "regular" else []
        if path == "/drives":
            return [drive(i, n, h, a) for i in ids for n, (h, a, *_) in enumerate(SCORES)] if params["seasonType"] == "regular" else []
        if path == "/plays":
            i = int(params["team"][4:])
            return plays(i, SCORES[:2] + SCORES[3:] if i in self.bad else SCORES)
        if path == "/games/teams":
            return [box(i) for i in ids]
        return ball(17 if int(path.rsplit("/", 1)[1]) in self.bad else 18)


class Comebacks(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.tmp = Path(tmp.name)
        patch = mock.patch.object(cb, "STORE", self.tmp / "store")
        patch.start()
        self.addCleanup(patch.stop)

    def test_football_deficit_clock_and_local_day(self):
        found = cb.football_candidates([game(1)], [drive(1, n, h, a) for n, (h, a, *_) in enumerate(SCORES)])
        self.assertEqual(found[0][0], 21)
        r = cb.football_record(found[0][1], plays(1))
        self.assertEqual((r["win"], r["down"], r["at"], r["period"], r["left"], r["ws"], r["ls"]), ("Home1", 21, [0, 21], 2, 540, 28, 21))
        self.assertEqual(r["date"], "2026-10-03")
        self.assertIn([1260, -21], r["path"])
        self.assertEqual((r["path"][0], r["path"][-1]), ([0, 0], [3600, 7]))

    def test_an_impossible_score_is_dropped_not_shown_as_a_deficit(self):
        rows = [(0, 0, 0, 1), (100, 0, 25, 1), (200, 0, 7, 1), (300, 7, 7, 2), (400, 14, 7, 2), (500, 20, 7, 3), (600, 20, 7, 4)]
        self.assertNotIn(25, [r[2] for r in cb.clean(rows, 20, 14)])
        rows[1] = (100, 0, 14, 1)  # possible, but every later play says 7
        self.assertNotIn(14, [r[2] for r in cb.clean(rows, 20, 14)])

    def test_a_game_the_box_disagrees_with_is_left_out(self):
        candidate = cb.football_candidates([game(1)], [drive(1, 1, 0, 21)])[0][1]
        self.assertIsNone(cb.football_record(candidate, plays(1, SCORES[:2] + SCORES[3:])))
        for sport in ("ncaaf", "ncaam"):
            cb.refresh(sport, NOW, Adapter(sport, bad=(1, 2)))
            names = {r["win"][-1] for r in cb.shown(cb.load(sport, 2026))}
            self.assertEqual(len(names), 6)
            self.assertFalse(names & {"1", "2"})

    def test_basketball_never_reads_a_game_in_progress_or_a_lower_division(self):
        rows = [box(1), box(2, start="2026-12-22T10:00:00.000Z"), box(3, conference=None)]
        self.assertEqual([g["id"] for _, g in cb.basketball_candidates(rows, NOW)], [1])

    def test_one_read_a_day_each_game_checked_once_and_none_out_of_season(self):
        for sport, daily in (("ncaaf", 4), ("ncaam", 1)):
            a = Adapter(sport)
            self.assertEqual(cb.refresh(sport, NOW, a), 6)
            first = len(a.calls)
            cb.refresh(sport, NOW + dt.timedelta(hours=3), a)
            self.assertEqual(len(a.calls), first)
            cb.refresh(sport, NOW + dt.timedelta(days=1), a)
            self.assertEqual(len(a.calls), first + daily)
            cb.refresh(sport, dt.datetime(2027, 6, 1, tzinfo=dt.timezone.utc), a)
            self.assertEqual(len(a.calls), first + daily)

    def test_publishes_six_games_a_sport_and_no_plays_or_players(self):
        for sport in ("ncaaf", "ncaam"):
            cb.refresh(sport, NOW, Adapter(sport))
        self.assertTrue(cb.build(self.tmp, NOW.date()))
        text = (self.tmp / "research_comebacks.json").read_text(encoding="utf-8")
        data = json.loads(text)
        self.assertEqual([len(data[s]) for s in ("ncaaf", "ncaam")], [6, 6])
        self.assertNotIn("Player", text)
        self.assertEqual(set(data["ncaaf"][0]), {"win", "lose", "ws", "ls", "date", "down", "at", "left", "sec", "period", "ot", "path"})
        self.assertTrue(all(len(g["path"]) < 40 for s in ("ncaaf", "ncaam") for g in data[s]))

    def test_nothing_on_file_writes_nothing_and_never_fails(self):
        self.assertFalse(cb.build(self.tmp, NOW.date()))
        with mock.patch.object(cb, "refresh", side_effect=RuntimeError("down")):
            self.assertEqual(cb.main(["comebacks.py", "refresh"]), 0)
        self.assertFalse((self.tmp / "research_comebacks.json").exists())

    def test_both_publishers_build_it_and_the_private_file_is_ignored(self):
        for name in ("deploy", "publish-snapshot"):
            text = (ROOT / f".github/workflows/{name}.yml").read_text(encoding="utf-8")
            self.assertIn("python pipeline/comebacks.py _site", text)
        self.assertIn("research_comebacks.json", (ROOT / ".gitignore").read_text(encoding="utf-8"))


if __name__ == "__main__":
    unittest.main()
