"""last_good.py: the NCAAF schedule survives a CollegeFootballData outage from Matchday's own payload."""

import json
import os
import tempfile
import unittest

import last_good


def fixture(home, away, kickoff, status="UPCOMING"):
    return {"id": f"cfbd-{home}", "kickoff": kickoff, "status": status,
            "home": {"name": home, "code": home[:3].upper()},
            "away": {"name": away, "code": away[:3].upper()},
            "prediction": {"pick": "h"}, "watchability": 9}



class LastGoodBundleTests(unittest.TestCase):
    def write(self, name, payload):
        handle = tempfile.NamedTemporaryFile("w", suffix=name, delete=False, encoding="utf-8")
        json.dump(payload, handle)
        handle.close()
        self.addCleanup(os.unlink, handle.name)
        return handle.name

    def test_the_last_payload_becomes_a_bundle_of_raw_fixtures(self):
        data = self.write(".json", {"matches": [fixture("Rutgers", "Howard", "2026-09-25T23:00:00Z")],
                                    "standings": [{"group": "Big Ten", "teams": []}]})
        bundle = last_good.last_good_bundle("NCAAF", data, handoff_path="missing.json")
        self.assertEqual(len(bundle["matches"]), 1)
        # Derived fields are recomputed by the build, never carried over.
        self.assertNotIn("prediction", bundle["matches"][0])
        self.assertNotIn("watchability", bundle["matches"][0])
        self.assertEqual(bundle["tables"][0]["group"], "Big Ten")

    def test_no_payload_means_no_bundle(self):
        self.assertIsNone(last_good.last_good_bundle("NCAAF", "missing.json"))

    def test_engine_results_use_the_schedule_spelling(self):
        known = last_good._known_names([fixture("Rutgers", "Howard", "2026-09-25T23:00:00Z"),
                                                fixture("Indiana", "Iowa", "2026-10-03T16:00:00Z")])
        document = {"results": [
            {"sport": "ncaaf", "event_id": "1", "kickoff": "2026-09-12T16:00Z",
             "home": "Indiana Hoosiers", "away": "Howard Bison", "home_score": 55, "away_score": 0},
            # Not on the schedule: dropped rather than guessed.
            {"sport": "ncaaf", "event_id": "2", "kickoff": "2026-09-12T16:00Z",
             "home": "Oregon Ducks", "away": "Howard Bison", "home_score": 40, "away_score": 7},
        ]}
        rows = last_good.history_from_handoff(document, "NCAAF", known)
        self.assertEqual(len(rows), 1)
        self.assertEqual((rows[0]["home"]["name"], rows[0]["away"]["name"]), ("Indiana", "Howard"))
        self.assertEqual(rows[0]["status"], "FINISHED")


if __name__ == "__main__":
    unittest.main()
