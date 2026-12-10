"""Where to watch: channel names from ESPN's public scoreboard, nothing else."""
import datetime as dt
import unittest

import schedule_fallback as sf

NOW = dt.datetime(2026, 12, 13, 12, 0, tzinfo=dt.timezone.utc)


def _event(home, away, when, broadcasts):
    side = lambda name, ha: {"homeAway": ha, "team": {"location": name, "displayName": name,
                                                      "shortDisplayName": name}}
    return {"id": "1", "date": when, "competitions": [{
        "date": when, "competitors": [side(home, "home"), side(away, "away")],
        "broadcasts": broadcasts,
        "geoBroadcasts": [{"media": {"shortName": "CW", "logo": "https://example/logo.png"}}]}]}


def _match(home, away, when, status="UPCOMING"):
    return {"home": {"name": home}, "away": {"name": away}, "kickoff": when, "status": status}


class WhereToWatch(unittest.TestCase):
    def run_with(self, matches, events):
        board = {"events": events}
        return sf.refresh_broadcasts(matches, "NCAAM", now=NOW, fetch=lambda url: board)

    def test_stamps_names_national_first_and_nothing_else(self):
        m = _match("Virginia", "Western Carolina", "2026-12-13T19:00:00Z")
        report = self.run_with([m], [_event("Virginia", "Western Carolina", "2026-12-13T19:00Z", [
            {"market": "home", "names": ["ACCNX"]},
            {"market": "national", "names": ["CW", "CW"]}])])
        self.assertEqual(report["stamped"], 1)
        self.assertEqual(m["watch"], ["CW", "ACCNX"])
        self.assertEqual(m["watch_source"], sf.WATCH_SOURCE_LABEL)
        self.assertNotIn("logo", repr(m))

    def test_reversed_home_away_still_matches(self):
        m = _match("Western Carolina", "Virginia", "2026-12-13T19:00:00Z")
        self.run_with([m], [_event("Virginia", "Western Carolina", "2026-12-13T19:00Z",
                                   [{"market": "national", "names": ["ESPN+"]}])])
        self.assertEqual(m["watch"], ["ESPN+"])

    def test_finished_far_or_ambiguous_games_are_left_alone(self):
        done = _match("Virginia", "Duke", "2026-12-13T19:00:00Z", status="FINISHED")
        far = _match("Virginia", "Duke", "2026-12-30T19:00:00Z")
        twice = _match("Kansas", "Duke", "2026-12-13T19:00:00Z")
        ev = [{"market": "national", "names": ["ESPN"]}]
        report = self.run_with([done, far, twice], [
            _event("Virginia", "Duke", "2026-12-13T19:00Z", ev),
            _event("Kansas", "Duke", "2026-12-13T19:00Z", ev),
            _event("Kansas", "Duke", "2026-12-13T21:00Z", ev)])
        self.assertEqual(report["candidates"], 1)
        self.assertEqual(report["stamped"], 0)
        for m in (done, far, twice):
            self.assertNotIn("watch", m)

    def test_no_listing_or_fetch_failure_stamps_nothing(self):
        m = _match("Virginia", "Duke", "2026-12-13T19:00:00Z")
        self.run_with([m], [_event("Virginia", "Duke", "2026-12-13T19:00Z", [])])
        self.assertNotIn("watch", m)

        def boom(url):
            raise OSError("down")
        report = sf.refresh_broadcasts([m], "NCAAM", now=NOW, fetch=boom)
        self.assertEqual(len(report["errors"]), 1)
        self.assertNotIn("watch", m)

    def test_live_game_keeps_its_channel(self):
        m = _match("Virginia", "Duke", "2026-12-13T10:30:00Z", status="LIVE")
        self.run_with([m], [_event("Virginia", "Duke", "2026-12-13T10:30Z",
                                   [{"market": "national", "names": ["ESPN2"]}])])
        self.assertEqual(m["watch"], ["ESPN2"])


if __name__ == "__main__":
    unittest.main()
