"""The PC still ships platform26_picks.json (Build 1234B). No ship may be ignored.

Each case leaves the files as a commit from the PC would, then asks which one the
site reads. Delete with the changeover section of engine_handoff.py.
"""
import json
import re
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from datetime import datetime, timezone
from pathlib import Path
from unittest import mock

import build_cfb_snapshot
import build_public_payload
import check_handoff_integrity
import engine_handoff
import picks_check
import refresh_engine_scorecard
import sealed_results
import uptime_check

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "automation"))
import merge_sport  # noqa: E402

NEW, OLD = engine_handoff.DEFAULT_HANDOFF_PATH, engine_handoff.OLD_HANDOFF_PATH


def doc(note, made="2026-12-28T10:00:00+00:00", **more):
    return {"handoff_version": 11, "source": "platform26", "generated_at": made, "picks": [],
            "results": [], "note": note, **more}


class Changeover(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.dir = Path(folder.name)

    def put(self, name, document):
        (self.dir / name).write_text(json.dumps(document, indent=2), encoding="utf-8")

    def read(self):
        return engine_handoff.load(str(self.dir / NEW))["note"]

    def test_an_old_named_ship_is_read_at_once_and_then_taken_in(self):
        self.put(OLD, doc("first"))
        self.assertEqual(self.read(), "first")  # the new file does not exist yet
        self.assertTrue(engine_handoff.take_in_old(str(self.dir)))
        self.assertFalse(engine_handoff.take_in_old(str(self.dir)))
        # A second ship of one export has the same date, a re-ship an earlier one.
        for note, made in (("same export", "2026-12-28T10:00:00+00:00"), ("earlier", "2026-12-27T10:00:00+00:00")):
            self.put(OLD, doc(note, made))
            self.assertEqual(self.read(), note)
            self.assertTrue(engine_handoff.take_in_old(str(self.dir)))
            self.assertEqual(engine_handoff.current_path(self.dir / NEW), self.dir / NEW)
            self.assertEqual(self.read(), note)
        taken = json.loads((self.dir / NEW).read_text(encoding="utf-8"))
        self.assertEqual(taken["source"], engine_handoff.ENGINE_SOURCE)

    def test_line_endings_do_not_make_a_new_ship(self):
        self.put(OLD, doc("one"))
        engine_handoff.take_in_old(str(self.dir))
        data = (self.dir / OLD).read_bytes().replace(b"\r\n", b"\n")
        for ending in (b"\n", b"\r\n"):
            (self.dir / OLD).write_bytes(data.replace(b"\n", ending))
            self.assertFalse(engine_handoff.take_in_old(str(self.dir)))

    def test_a_ship_under_the_new_name_wins_over_the_old_file_left_behind(self):
        self.put(OLD, doc("old"))
        engine_handoff.take_in_old(str(self.dir))
        self.put(NEW, doc("new", "2027-01-04T10:00:00+00:00", source="matchday-engine"))
        self.assertEqual(self.read(), "new")
        self.put(OLD, doc("older script again", "2027-01-05T10:00:00+00:00"))
        self.assertEqual(self.read(), "older script again")

    def test_scorecard_ship_counts_whichever_file_the_script_commits(self):
        self.put(OLD, doc("before"))
        engine_handoff.take_in_old(str(self.dir))
        before = {name: (self.dir / name).read_bytes() for name in (NEW, OLD)}
        engine_handoff.save(doc("graded"), str(self.dir / NEW))
        self.assertEqual(self.read(), "graded")
        for not_committed in (NEW, OLD):
            after = (self.dir / not_committed).read_bytes()
            (self.dir / not_committed).write_bytes(before[not_committed])
            self.assertEqual(self.read(), "graded", f"{not_committed} was not committed")
            (self.dir / not_committed).write_bytes(after)
        (self.dir / OLD).unlink()
        engine_handoff.save(doc("later"), str(self.dir / NEW))
        self.assertFalse((self.dir / OLD).exists())

    def test_the_scorecard_command_starts_from_the_newer_file(self):
        self.put(NEW, doc("stale", old_name_copy="0"))
        self.put(OLD, doc("shipped"))
        exported = {"sports": {"ncaam": {}}}
        with mock.patch.object(refresh_engine_scorecard, "read_engine", return_value=exported), \
                mock.patch.object(refresh_engine_scorecard, "merge_scorecard",
                                  side_effect=lambda d, *_: {**d, "scorecard": {"sports": {"ncaam": {"record": 1}}}}), \
                mock.patch("sys.argv", ["x", "--engine", ".", "--handoff", str(self.dir / NEW)]):
            refresh_engine_scorecard.main()
        for name in (NEW, OLD):
            written = json.loads((self.dir / name).read_text(encoding="utf-8"))
            self.assertEqual((written["note"], written["scorecard"]["sports"]["ncaam"]["record"]), ("shipped", 1))

    def test_one_sport_ship_merges_and_is_sealed(self):
        def both(tag, made):
            rows = [{"sport": s, "tag": tag} for s in ("ncaaf", "ncaam")]
            per = {s: tag for s in ("ncaaf", "ncaam")}
            return doc(tag, made, sports=["ncaaf", "ncaam"], picks=[], fixtures=rows, results=rows, coverage={},
                       rankings=dict(per), ballots=dict(per), team_profiles=dict(per), upsets=dict(per),
                       scorecard={"sports": {s: {"tag": tag} for s in per}})
        live, fresh = both("live", "2026-12-28T10:00:00+00:00"), both("fresh", "2026-12-28T10:00:00+00:00")
        self.put(OLD, live)
        merged = merge_sport.merge("ncaam", fresh, live)
        self.put(OLD, merged)
        try:
            with mock.patch.dict("os.environ", {"CFBD_KEY": "one"}):
                self.assertTrue(engine_handoff.take_in_old(str(self.dir)))
                read = engine_handoff.load(str(self.dir / NEW))
        except sealed_results.SealError:
            self.skipTest("openssl is unavailable")
        self.assertEqual(read["rankings"], {"ncaaf": "live", "ncaam": "fresh"})
        self.assertEqual(json.loads((self.dir / NEW).read_text(encoding="utf-8"))["results"], [])
        self.assertEqual({r["sport"]: r["tag"] for r in read["results"]}, {"ncaaf": "live", "ncaam": "fresh"})

    def test_a_game_withheld_under_the_old_name_stays_withheld(self):
        entry = {"sport": "ncaaf", "home": "A", "away": "B", "kickoff_day": "2026-12-30", "reason": "x"}
        self.put(engine_handoff.OLD_WITHHELD_PATH, {"withheld": [entry]})
        self.assertEqual(engine_handoff.load_withheld(str(self.dir / engine_handoff.DEFAULT_WITHHELD_PATH)), [entry])


class TheShipScript(unittest.TestCase):
    """What automation/sunday_ship.ps1 asks of this checkout by name."""

    def test_the_names_it_uses_exist(self):
        script = (ROOT / "automation" / "sunday_ship.ps1").read_text(encoding="utf-8")
        if OLD not in script:
            self.skipTest("the ship script uses the new name; the changeover code can go")
        import platform26_handoff
        self.assertEqual(platform26_handoff.SUPPORTED_VERSIONS, engine_handoff.SUPPORTED_VERSIONS)
        self.assertTrue((ROOT / OLD).exists(), "git add and the one-sport merge need the file")

    def test_its_own_check_of_the_handoff_passes(self):
        # The script's exact inline command, run where the script runs it: the
        # publication checkout, which is this branch whatever the PC has.
        script = (ROOT / "automation" / "sunday_ship.ps1").read_text(encoding="utf-8")
        command = re.search(r"'-c', \"(import sys; .+)\"\)", script)[1]
        self.assertIn("import platform26_handoff as h", command)
        done = subprocess.run([sys.executable, "-c", command], cwd=ROOT, capture_output=True, text=True)
        self.assertEqual(done.returncode, 0, done.stderr)

    def test_every_site_file_the_pc_scripts_name_exists(self):
        named = set()
        for folder in ("automation", "scripts"):
            for path in (ROOT / folder).iterdir():
                if path.suffix in (".ps1", ".py"):
                    named |= set(re.findall(r"pipeline/\w+\.py", path.read_text(encoding="utf-8")))
        self.assertIn("pipeline/refresh_engine_scorecard.py", named)
        self.assertEqual([name for name in sorted(named) if not (ROOT / name).exists()], [])

    def test_the_engine_package_is_found_under_the_pcs_name(self):
        with tempfile.TemporaryDirectory() as folder:
            package = Path(folder) / "platform26"
            package.mkdir()
            (package / "__init__.py").write_text("")
            (package / "config.py").write_text(
                "import pathlib, types\ndef load_dotenv(path): pass\n"
                "def settings(): return types.SimpleNamespace(db_path=pathlib.Path('db.sqlite3'))\n")
            (package / "matchday.py").write_text("def _scorecard(database, sports): return {'read': sports}\n")
            database = sqlite3.connect(Path(folder) / "db.sqlite3")
            database.execute("CREATE TABLE events(sport, updated_at)")
            database.execute("INSERT INTO events VALUES('ncaam', ?)", (datetime.now(timezone.utc).isoformat(),))
            database.commit()
            database.close()
            code = ("import sys, pathlib; sys.path.insert(0, 'pipeline'); import refresh_engine_scorecard as r; "
                    "print(r.read_engine(pathlib.Path(sys.argv[1]), 'ncaam'))")
            done = subprocess.run([sys.executable, "-B", "-c", code, folder], cwd=ROOT, capture_output=True, text=True)
        self.assertEqual(done.stdout.strip(), "{'read': ['ncaam']}", done.stderr)

    def test_the_sport_it_names_is_read(self):
        for name in ("PLATFORM26_SPORTS", "MATCHDAY_ENGINE_SPORTS"):
            with mock.patch.dict("os.environ", {name: "ncaam"}), \
                    mock.patch.object(check_handoff_integrity, "check", return_value=(True, [])) as check:
                check_handoff_integrity.main()
            self.assertEqual(check.call_args.args[2], {"ncaam"}, name)

    def test_the_hourly_job_takes_it_in_and_commits_it(self):
        text = (ROOT / ".github" / "workflows" / "deploy.yml").read_text(encoding="utf-8")
        self.assertLess(text.index("run: python pipeline/engine_handoff.py"), text.index("git add -- engine_picks.json"))


class WhatTheSiteServes(unittest.TestCase):
    def test_checks_read_the_site_before_and_after_its_next_deploy(self):
        for name in ("ENGINE", "PLATFORM26"):
            served = f'  const MATCHDAY_{name}_SCORECARD={{"sports":{{}}}};\n'
            self.assertEqual(picks_check._const(served, "MATCHDAY_ENGINE_SCORECARD"), {"sports": {}})
            self.assertTrue(uptime_check.CHECKS[1][2](served))
        self.assertFalse(uptime_check.CHECKS[1][2]("<html>"))

    def test_a_payload_kept_from_an_older_run_uses_the_new_key(self):
        out = build_public_payload.public_payload({"platform26_handoff": {}, "matches": [
            {"platform26_pick": {"pick": "h", "engine": "platform26"}}]}, "ncaam")
        self.assertEqual(out, {"matches": [{"engine_pick": {"pick": "h", "engine": "matchday"}}]})

    def test_cached_scripts_find_every_constant_under_the_old_name(self):
        snapshot = (ROOT / "matchday-cfb-snapshot.js").read_text(encoding="utf-8")
        names = set(re.findall(r"(?m)^  const MATCHDAY_ENGINE_(\w+)=", snapshot))
        self.assertEqual(set(re.findall(r"MATCHDAY_PLATFORM26_(\w+):MATCHDAY_ENGINE_\1\b", snapshot)), names)
        self.assertIn(build_cfb_snapshot.OLD_NAMES, snapshot)

    def test_files_loaded_later_bridge_what_they_use(self):
        for name in ("app-watch.js", "app-lounge.js"):
            source = (ROOT / name).read_text(encoding="utf-8")
            bridge, code = source.split("(()=>{", 1)
            for used in set(re.findall(r"\bMATCHDAY_ENGINE_\w+|\bengine[A-Z]\w+(?=\()", code)):
                self.assertIn(f"{used}:", bridge, f"{name}: {used}")

    def test_the_site_does_not_print_the_engines_command(self):
        self.assertEqual(build_cfb_snapshot.plain_words('"note": "fitted by `platform26 hoops rate`."'),
                         '"note": "fitted by the Matchday model."')
        snapshot = (ROOT / "matchday-cfb-snapshot.js").read_text(encoding="utf-8")
        self.assertNotIn("hoops rate", snapshot)


if __name__ == "__main__":
    unittest.main()
