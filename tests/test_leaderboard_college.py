"""Prevent removed sports and legacy handles from resurfacing publicly."""
import pathlib
import re
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent


class CollegeLeaderboardTests(unittest.TestCase):
    def test_only_college_competitions_accept_new_picks(self):
        source = (ROOT / "api" / "leaderboard.js").read_text(encoding="utf-8")
        self.assertIn('const ALLOWED_COMPS = new Set(["ncaaf", "ncaam"]);', source)
        self.assertIn("v.comp IN ('ncaaf','ncaam')", source)

    def test_legacy_handles_are_public_aliases_not_erased_rows(self):
        source = (ROOT / "api" / "leaderboard.js").read_text(encoding="utf-8")
        accounts = (ROOT / "api" / "_accounts.js").read_text(encoding="utf-8")
        self.assertIn("handle: collegeHandle(row.handle)", source)
        self.assertIn("export function collegeHandle(handle)", accounts)


def _js_list(source, start):
    body = source[source.index(start):]
    body = body[body.index("[") + 1:body.index("]")]
    return re.findall(r"[\"']([^\"']+)[\"']", body)


class PickEmRepairTests(unittest.TestCase):
    """2026-12-05: the owner found Pick 'Em broken -- a six-name pool, a guest
    name the board never used, picks graded only when their player returned,
    Recent activity showing 1 of 23 picks, and teams labelled by initials."""

    accounts = (ROOT / "api" / "_accounts.js").read_text(encoding="utf-8")
    board = (ROOT / "api" / "leaderboard.js").read_text(encoding="utf-8")
    core = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
    views = (ROOT / "app-2-views.js").read_text(encoding="utf-8")

    def test_name_pools_are_long_and_match_the_server(self):
        server = {"ncaaf": _js_list(self.accounts, "export const FOOTBALL_HANDLES"),
                  "ncaam": _js_list(self.accounts, "export const BASKETBALL_HANDLES")}
        for sport, names in server.items():
            pool = self.core[self.core.index("const US_SPORT_NAME_POOL"):]
            client = _js_list(pool, f"  {sport}:[")
            self.assertEqual(client, names, sport)
            self.assertGreaterEqual(len(names), 30, sport)
            self.assertEqual(len(names), len(set(names)), sport)

    def test_existing_names_never_change(self):
        legacy = _js_list(self.accounts, "export const LEGACY_HANDLE_POOL")
        # 2026-12-16: made-up names replaced real athletes' names, on purpose.
        self.assertEqual(legacy[:4], ["Blitz Hound", "Red Zone Rover", "Hail Mary", "Fourth and Long"])
        self.assertEqual(len(legacy), 12)
        self.assertIn("LEGACY_HANDLE_POOL[digest[0] % LEGACY_HANDLE_POOL.length]", self.accounts)
        self.assertIn("LEGACY_HANDLE_POOL[digest[0] % LEGACY_HANDLE_POOL.length]", self.board)

    def test_the_board_uses_the_name_the_guest_sees(self):
        self.assertIn("let handle = poolHandle(body?.handle);", self.board)
        self.assertIn("if (!match || !HANDLE_POOL.includes(match[1])) return \"\";", self.accounts)
        # Picks, sync and the CFP bracket save each carry the guest's current name.
        self.assertEqual(self.board.count("await renameGuestRows(db, owner);"), 3)
        self.assertIn("handle:guestHandle(),matchId", self.core)
        self.assertIn("lbPost('sync',{deviceId:deviceId(),handle:guestHandle()})", self.core)

    def test_everyone_is_graded_not_only_returning_players(self):
        self.assertIn("try { await gradeEveryone(db); }", self.board)
        self.assertIn('consumeLimit(db, "grade:everyone", 300000, 1)', self.board)
        self.assertIn("ORDER BY kickoff DESC LIMIT 500", self.board)

    def test_recent_activity_is_gone_from_the_page(self):
        # 1229M: it mostly repeated one fan. The server still answers pages
        # that were open before the change.
        self.assertNotIn("commActTitle", self.views)
        self.assertNotIn("commFetch('activity'", self.views)

    def test_teams_are_named_not_initialled(self):
        self.assertIn("function commShort(m,side){return side==='h'?m.home.name:side==='a'?m.away.name:t('Draw')}", self.views)


if __name__ == "__main__":
    unittest.main()


class NoRealPeopleTests(unittest.TestCase):
    """2026-12-16: assigned names are made-up terms, never real athletes."""

    def test_no_athlete_names_in_either_pool(self):
        accounts = (ROOT / "api" / "_accounts.js").read_text(encoding="utf-8")
        core = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
        for retired in ("Roger Staubach", "Herschel Walker", "Tim Tebow", "Larry Bird", "Peyton Manning", "Grant Hill"):
            self.assertNotIn(f'"{retired}"', accounts)
            self.assertNotIn(f"'{retired}'", core)
