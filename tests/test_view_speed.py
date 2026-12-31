"""Rules that keep tab switches and scrolling quick (Build 1224ZV)."""
import pathlib
import re
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


class ViewSpeedTests(unittest.TestCase):
    def test_pick_em_and_talk_replies_expire_only_their_own_view(self):
        # Expiring every view here rebuilt each tab opened after a visit.
        self.assertIn("expireViews('community')", read("app-2-views.js"))
        talk = re.search(r"function talkStamp\(\)\{.*", read("app-debates.js")).group(0)
        self.assertIn("expireViews('talk')", talk)
        self.assertNotIn("invalidateViewStamps", talk)

    def test_the_teams_button_always_opens_the_list(self):
        # It used to reopen the last team after a visit and a press of back.
        self.assertIn("if(sec==='teams'&&typeof setTeamSlug==='function')setTeamSlug('');", read("app-1-core.js"))

    def test_storing_the_same_value_keeps_the_built_views(self):
        # The browser's own id, which no view shows, is the one other exception.
        self.assertIn("if(!same&&!(method==='setItem'&&args[0]==='matchday.device'))invalidateViewStamps()",
                      read("app-3-panels.js"))

    def test_an_unchanged_refresh_does_not_rebuild_the_tabs(self):
        self.assertIn("if(unchanged){refreshUnchanged();return}", read("app-3-panels.js"))

    def test_standings_placeholder_height_follows_the_number_of_teams(self):
        self.assertIn("setProperty('--rows'", read("app-3-panels.js"))
        self.assertEqual(read("styles.css").count("px*var(--rows,12)"), 2)

    def test_standings_search_hangs_on_something_the_page_has(self):
        # It hung on the old hint line, and vanished when that line went (1223D).
        page = read("app-3-panels.js")
        head = re.search(r"standingsHost\.innerHTML='(.*)';", page).group(1)
        self.assertIn('class="scMethod"', head)
        self.assertIn("standingsHost.querySelector('.scMethod').insertAdjacentHTML('afterend',`<div class=\"teamsTools fBar standingsTools\">", page)


if __name__ == "__main__":
    unittest.main()
