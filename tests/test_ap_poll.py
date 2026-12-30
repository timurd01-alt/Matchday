import datetime as dt
import json
import os
import pathlib
import shutil
import subprocess
import tempfile
import unittest
from unittest import mock

import ap_poll
import build_cfb_snapshot

ROOT = pathlib.Path(__file__).resolve().parents[1]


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

    def test_same_order_in_a_new_week_takes_the_new_date(self):
        def week(label, date):
            payload = self.rankings("2026-27", 2, label)
            payload["rankings"][0]["date"] = date
            return lambda: payload
        with tempfile.TemporaryDirectory() as folder:
            path = pathlib.Path(folder) / "poll.json"
            ap_poll.refresh(path, dt.date(2026, 12, 22), week("Week 8", "2026-12-21"), "ncaam")
            same = ap_poll.refresh(path, dt.date(2026, 12, 23), week("Week 8", "2026-12-21"), "ncaam")
            self.assertEqual(same["fetched_on"], "2026-12-22")
            new = ap_poll.refresh(path, dt.date(2026, 12, 29), week("Week 9", "2026-12-28"), "ncaam")
            self.assertEqual((new["period"], new["published_on"]), ("Week 9", "2026-12-28"))


def _stored(ranks, **extra):
    return {"poll_name": "AP Top 25", **extra, "rankings": [
        {"rank": rank, "name": f"School {i}"} for i, rank in enumerate(ranks, start=1)]}


TIED = [*range(1, 9), 8, *range(10, 26)]  # the 2026-12-21 basketball poll


class StoredPollTests(unittest.TestCase):
    def _load(self, document):
        with tempfile.TemporaryDirectory() as folder:
            path = pathlib.Path(folder) / "poll.json"
            path.write_text(json.dumps(document), encoding="utf-8")
            return ap_poll.load(path)

    def test_a_stored_poll_with_a_tie_loads(self):
        # load() refused the tie that extract_poll had accepted and stored, so
        # every publish from 2026-12-21 to 12-28 wrote an empty poll.
        for ranks in (TIED, [*range(1, 26), 25]):
            self.assertEqual(self._load(_stored(ranks)), _stored(ranks))

    def test_an_incomplete_stored_poll_is_refused(self):
        for ranks in ([], range(1, 25), [*range(1, 7), *range(8, 27)], [1, 1, 1, *range(3, 25)]):
            self.assertEqual(self._load(_stored(ranks)), {})

    def test_a_failed_read_keeps_a_tied_poll(self):
        with tempfile.TemporaryDirectory() as folder:
            path = pathlib.Path(folder) / "poll.json"
            path.write_text(json.dumps(_stored(TIED)), encoding="utf-8")
            before = path.read_bytes()
            for read in (_no_rankings, lambda: {"rankings": []}, lambda: {}):
                self.assertEqual(ap_poll.refresh(path, fetch_rankings=read, sport="ncaam"), _stored(TIED))
            self.assertEqual(path.read_bytes(), before)

    def test_the_committed_polls_load(self):
        for path in (ap_poll.SNAPSHOT, ap_poll.NCAAM_SNAPSHOT):
            self.assertTrue(ap_poll.load(ROOT / path), path)


class PublishedPollTests(unittest.TestCase):
    """What build_cfb_snapshot.py writes for the browser."""

    def _build(self, text, reads="0"):
        """Rebuild `text` with no stored poll files and no provider answering."""
        with tempfile.TemporaryDirectory() as folder:
            folder = pathlib.Path(folder)
            path = folder / "snapshot.js"
            path.write_text(text, encoding="utf-8")
            with mock.patch.dict(os.environ, {"MATCHDAY_POLL_READS": reads}), \
                    mock.patch.object(ap_poll, "NCAAM_SNAPSHOT", folder / "missing.json"), \
                    mock.patch.object(ap_poll, "_download_ncaam_rankings", _no_rankings), \
                    mock.patch.object(ap_poll, "refresh", lambda path=folder / "none.json", **kw:
                                      REFRESH(path, **{"fetch_rankings": _no_rankings, **kw})), \
                    mock.patch.object(build_cfb_snapshot.cfp_poll, "refresh", return_value={}):
                build_cfb_snapshot.build(path)
            return path.read_text(encoding="utf-8")

    @staticmethod
    def _poll(text, const="MATCHDAY_NCAAM_AP_POLL"):
        line = next(l for l in text.splitlines() if l.startswith(f"  const {const}="))
        return json.loads(line.split("=", 1)[1].rstrip(";"))

    def test_a_missing_file_or_failed_read_keeps_the_published_poll(self):
        text = (ROOT / "matchday-cfb-snapshot.js").read_text(encoding="utf-8")
        before = self._poll(text)
        self.assertGreaterEqual(len(before["rankings"]), 25)
        for reads in ("0", "1"):
            after = self._poll(self._build(text, reads))
            self.assertEqual((after["published_on"], [r["name"] for r in after["rankings"]]),
                             (before["published_on"], [r["name"] for r in before["rankings"]]))

    def test_an_empty_published_poll_is_not_a_poll(self):
        text = '  const MATCHDAY_NCAAM_AP_POLL={"rankings": []};\n'
        self.assertEqual(build_cfb_snapshot.last_published_poll(text, "MATCHDAY_NCAAM_AP_POLL"), {})


REFRESH = ap_poll.refresh


@unittest.skipUnless(shutil.which("node"), "requires Node")
class ApPollPageTests(unittest.TestCase):
    """The page's own code: which poll stands under the AP name, and its date."""

    def _run(self, body):
        panels = (ROOT / "app-3-panels.js").read_text(encoding="utf-8")
        code = panels[panels.index("const POLL_TABLE_TYPES"):panels.index("function pollTableNote")]
        apply_code = panels[panels.index("function buildNcaamBracketology"):]
        apply_code = apply_code[:apply_code.index("/* The scorecard is the engine's")]
        script = """const assert=require('node:assert/strict');
const teams=n=>Array.from({length:n},(_,i)=>({name:'T'+i,rank:i+1}));
var teamKey=n=>String(n).toLowerCase(),conferenceOrder=t=>t,_freshestUpdated=a=>a,MATCHDAY_NCAAM_SNAPSHOT={rankings:[]};
const coaches={group:'Coaches Poll',table_type:'official_poll',teams:teams(25)},league={group:'Big 12',teams:[]};
const show=()=>applyCurrentNcaamSnapshot({comp_key:'NCAAM',standings:[coaches,league]}).standings;
""" + code + apply_code + body
        with tempfile.TemporaryDirectory() as folder:
            path = pathlib.Path(folder) / "t.cjs"
            path.write_text(script, encoding="utf-8")
            result = subprocess.run(["node", str(path)], capture_output=True, text=True, encoding="utf-8", timeout=60)
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_the_coaches_poll_never_stands_in_for_the_ap(self):
        self._run("""
var MATCHDAY_NCAAM_AP_POLL={rankings:[]};
assert.deepEqual(show().map(g=>g.group),['Big 12']);
assert.equal(apPollReleased('ncaam'),'');
for(const n of [25,26]){
  MATCHDAY_NCAAM_AP_POLL={poll_name:'AP Top 25',is_final:false,rankings:teams(n)};
  assert.deepEqual(show().map(g=>g.group),['AP Top 25','Big 12']);
  assert.equal(show()[0].teams.length,n);
}
assert.ok(isApPollName('AP Top 25')&&isApPollName('AP Poll'));
for(const other of ['Coaches Poll','CFP committee rankings','Matchday Top 25'])assert.ok(!isApPollName(other));
""")

    def test_each_sport_shows_its_own_release_date(self):
        self._run("""
var MATCHDAY_CFB_AP_POLL={fetched_on:'2026-12-06',rankings:teams(25)};
var MATCHDAY_NCAAM_AP_POLL={fetched_on:'2026-12-29',published_on:'2026-12-21',is_final:false,rankings:teams(25)};
assert.equal(apPollReleased('NCAAF'),'2026-12-06');
assert.equal(apPollReleased('NCAAM'),'2026-12-21');
MATCHDAY_NCAAM_AP_POLL={rankings:[]};
assert.equal(apPollReleased('NCAAM'),'');
""")

    def test_the_heading_uses_those_checks(self):
        panels = (ROOT / "app-3-panels.js").read_text(encoding="utf-8")
        self.assertIn("const _apPollDate=()=>{const d=apPollReleased(DATA.comp_key);", panels)
        self.assertIn("isApPollName(el.querySelector('.groupHead')?.childNodes[0]?.textContent)", panels)
