"""Small wrong details a visitor notices (Build 1225K)."""
import json
import pathlib
import shutil
import subprocess
import unittest

import provider_adapters

CORE = pathlib.Path("app-1-core.js").read_text(encoding="utf-8")


def between(start, end):
    return CORE[CORE.index(start):CORE.index(end)]


class CancelledGames(unittest.TestCase):
    def test_a_cancelled_game_is_not_waited_for(self):
        def row(gid, status):
            return {"id": gid, "status": status, "homeTeam": "East Carolina", "awayTeam": "Virginia-Lynchburg",
                    "homePoints": 0, "awayPoints": 0, "startDate": "2026-12-21T21:00:00Z"}
        adapter = provider_adapters.CollegeBasketballDataAdapter(
            "k", getter=lambda *a, **k: [row(1, "cancelled"), row(2, "scheduled")])
        adapter._d1_teams = {"East Carolina"}
        self.assertEqual({r["id"] for r in adapter._season_rows(2027)}, {2})


@unittest.skipUnless(shutil.which("node"), "requires Node")
class TeamLetters(unittest.TestCase):
    def letters(self, *names):
        script = ("const window={};" + pathlib.Path("team-colors.js").read_text(encoding="utf-8")
                  + "const _TEAM_KEY_CACHE=new Map();" + between("function teamKey(", "function teamInitials(")
                  + between("const _TEAM_COLOR_CACHE", "function teamColorStyle(")
                  + f"console.log(JSON.stringify({json.dumps(names)}.map(teamLetters)))")
        path = pathlib.Path(self.id() + ".tmp.js")
        try:
            path.write_text(script, encoding="utf-8")
            done = subprocess.run(["node", str(path)], check=True, timeout=20, capture_output=True, text=True)
        finally:
            path.unlink(missing_ok=True)
        return json.loads(done.stdout)

    def test_a_small_school_never_borrows_a_big_ones_letters(self):
        self.assertEqual(self.letters("Virginia-Lynchburg", "Virginia Lynchburg Dragons", "Bethel (TN)",
                                      "Truett-McConnell", "Notre Dame (Md)"),
                         ["VL", "VLD", "BETH", "TM", "NDMD"])

    def test_listed_schools_keep_theirs(self):
        self.assertEqual(self.letters("Virginia", "Virginia Cavaliers", "Florida St Seminoles", "Florida State",
                                      "Miami (OH) RedHawks", "Johns Hopkins University"),
                         ["UVA", "UVA", "FSU", "FSU", "MOH", "JHU"])


if __name__ == "__main__":
    unittest.main()
