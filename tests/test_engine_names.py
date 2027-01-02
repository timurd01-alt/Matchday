"""One engine, one name: its earlier names stay out of the site, its data and its paths."""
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
import engine_handoff
import sealed_results

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "automation"))
import merge_sport  # noqa: E402

EARLIER = re.compile(r"platform[ _-]?26|trdlab|sigma ?lab|bet ?better|\bengine one\b", re.IGNORECASE)
# These name them on purpose: reserved fan names, and words the pages must never show.
KEEPS_THEM_OUT = {"api/_names.js", "tests/test_engine_names.py", "tests/test_community_picks.py",
                  "tests/test_lounge_play.py", "tests/test_static_pages.py", "tests/test_watch_party.py",
                  # Real names inside saved backups and old commits.
                  "docs/EXACT-RECOVERY.md", "docs/BACKUP-RECOVERY.md", "docs/BACKUP-PLAN-NOTES.md",
                  "docs/research/2026-11-12-archive-integrity.md", "scripts/backup_engine.py"}


def doc(note, made, **more):
    return {"handoff_version": 11, "source": "matchday_engine", "generated_at": made, "picks": [],
            "results": [], "note": note, **more}


class EngineNames(unittest.TestCase):
    def test_no_file_uses_an_earlier_name(self):
        listed = subprocess.run(["git", "ls-files", "-z"], cwd=ROOT, capture_output=True)
        if listed.returncode:
            self.skipTest("not a git checkout")
        found = []
        for name in listed.stdout.decode("utf-8").split("\0"):
            path = ROOT / name
            if not name or name in KEEPS_THEM_OUT or not path.is_file():
                continue
            if EARLIER.search(name) or EARLIER.search(path.read_bytes().decode("utf-8", "ignore")):
                found.append(name)
        self.assertEqual(found, [])

    def test_one_sport_ship_merges_and_is_sealed(self):
        def both(tag, made):
            rows = [{"sport": s, "tag": tag} for s in ("ncaaf", "ncaam")]
            per = {s: tag for s in ("ncaaf", "ncaam")}
            return doc(tag, made, sports=["ncaaf", "ncaam"], picks=[], fixtures=rows, results=rows, coverage={},
                       rankings=dict(per), ballots=dict(per), team_profiles=dict(per), upsets=dict(per),
                       scorecard={"sports": {s: {"tag": tag} for s in per}})
        live, fresh = both("live", "2026-12-28T10:00:00+00:00"), both("fresh", "2026-12-28T10:00:00+00:00")
        merged = merge_sport.merge("ncaam", fresh, live)
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "engine_picks.json"
            path.write_text(json.dumps(merged), encoding="utf-8")
            try:
                with mock.patch.dict("os.environ", {"CFBD_KEY": "one"}):
                    self.assertTrue(sealed_results.seal_file(path))
                    read = engine_handoff.load(str(path))
            except sealed_results.SealError:
                self.skipTest("openssl is unavailable")
            self.assertEqual(json.loads(path.read_text(encoding="utf-8"))["results"], [])
        self.assertEqual(read["rankings"], {"ncaaf": "live", "ncaam": "fresh"})
        self.assertEqual({r["sport"]: r["tag"] for r in read["results"]}, {"ncaaf": "live", "ncaam": "fresh"})

    def test_every_site_file_the_pc_scripts_name_exists(self):
        named = set()
        for folder in ("automation", "scripts"):
            for path in (ROOT / folder).iterdir():
                if path.suffix in (".ps1", ".py"):
                    named |= set(re.findall(r"pipeline/\w+\.py", path.read_text(encoding="utf-8")))
        self.assertIn("pipeline/refresh_engine_scorecard.py", named)
        self.assertEqual([name for name in sorted(named) if not (ROOT / name).exists()], [])

    def test_the_engine_package_is_found_by_its_contents(self):
        with tempfile.TemporaryDirectory() as folder:
            package = Path(folder) / "matchday_engine"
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

    def test_the_site_does_not_print_the_engines_command(self):
        self.assertEqual(build_cfb_snapshot.plain_words('"note": "fitted by `matchday_engine hoops rate`."'),
                         '"note": "fitted by the Matchday model."')
        snapshot = (ROOT / "matchday-cfb-snapshot.js").read_text(encoding="utf-8")
        self.assertNotIn("hoops rate", snapshot)


if __name__ == "__main__":
    unittest.main()
