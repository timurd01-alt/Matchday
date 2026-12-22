import datetime
import io
import json
from pathlib import Path
import tempfile
import unittest

import keep_published_results as kpr

NOW = datetime.datetime(2026, 12, 22, 19, 30, tzinfo=datetime.timezone.utc)


def game(gid="cbbd-1", status="UPCOMING", score=(None, None), kickoff="2026-12-22T01:00:00Z", home="Illinois"):
    return {"id": gid, "status": status, "kickoff": kickoff,
            "score": {"home": score[0], "away": score[1]},
            "home": {"name": home}, "away": {"name": "Missouri"}}


def payload(updated, *games, **extra):
    return {"updated": updated, "comp_key": "NCAAM", "matches": list(games), **extra}


OLD, NEW = "2026-12-22T10:00:00+00:00", "2026-12-22T16:00:00+00:00"


class KeepPublishedResultsTests(unittest.TestCase):
    def run_keep(self, local, live):
        with tempfile.TemporaryDirectory() as root:
            path = Path(root) / "data_ncaam.json"
            path.write_text(json.dumps(local), encoding="utf-8")

            def opener(_request, timeout):
                if isinstance(live, Exception):
                    raise live
                return io.BytesIO(json.dumps(live).encode())

            kpr.keep(root, ("ncaam",), opener, NOW)
            return json.loads(path.read_text(encoding="utf-8"))

    def test_push_from_the_same_fetch_keeps_the_published_copy(self):
        live = payload(NEW, game(status="FINISHED", score=(80, 71)), game("cbbd-9", kickoff="2026-12-28T01:00:00Z"),
                       results_updated="2026-12-22T19:22:00+00:00")
        self.assertEqual(self.run_keep(payload(NEW, game()), live), live)

    def test_newer_fetch_keeps_its_own_data_and_takes_only_the_final(self):
        local = payload(NEW, game(), game("cbbd-2", home="Duke"))
        out = self.run_keep(local, payload(OLD, game(status="FINISHED", score=(80, 71)), game("cbbd-2", home="Duke")))
        self.assertEqual(out["updated"], NEW)
        self.assertEqual([m["status"] for m in out["matches"]], ["FINISHED", "UPCOMING"])
        self.assertEqual(out["matches"][0]["score"], {"home": 80, "away": 71})

    def test_other_teams_rescheduled_games_and_bad_scores_are_not_filled(self):
        for local, live in (
            (game(home="Duke"), game(status="FINISHED", score=(80, 71))),
            (game(kickoff="2026-12-25T01:00:00Z"), game(status="FINISHED", score=(80, 71))),
            (game(), game(status="FINISHED")),
            (game(), game(status="FINISHED", score=(70, 70))),
        ):
            self.assertEqual(self.run_keep(payload(NEW, local), payload(OLD, live)), payload(NEW, local))

    def test_a_final_we_already_have_is_never_rewritten(self):
        local = payload(NEW, game(status="FINISHED", score=(82, 71)))
        self.assertEqual(self.run_keep(local, payload(OLD, game(status="FINISHED", score=(80, 71)))), local)

    def test_unreadable_or_empty_site_leaves_the_local_copy(self):
        local = payload(OLD, game())
        for live in (OSError("down"), payload(NEW), {"nope": 1}):
            self.assertEqual(self.run_keep(local, live), local)

    def test_deploy_runs_it_after_the_fetch_on_every_event(self):
        text = Path(".github/workflows/deploy.yml").read_text(encoding="utf-8")
        step = text.index("python pipeline/keep_published_results.py")
        self.assertLess(text.index("Apply the licensed-sources gate to the fetched data"), step)
        self.assertLess(step, text.index("python pipeline/build_cfb_snapshot.py"))
        name = text.rindex("- name:", 0, step)
        self.assertNotIn("if:", text[name:step])


if __name__ == "__main__":
    unittest.main()
