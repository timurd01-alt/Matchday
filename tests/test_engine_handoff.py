"""What the engine's handoff is allowed to put on a match card.

The engine's picks are live forecasts, not frozen cards. These tests pin the
boundary that keeps them from drifting into the published, graded record:
they attach to their own key, they never claim an official receipt, and they
never reach a fixture whose result is already known.
"""

import json
import os
import tempfile
import pathlib
import unittest

import engine_handoff


def pick(**overrides):
    record = {
        "event_id": "abc123",
        "sport": "ncaaf",
        "competition": "NCAAF",
        "home": "Rutgers Scarlet Knights",
        "away": "UMass Minutemen",
        "kickoff": "2026-09-03T22:00:00Z",
        "pick_name": "Rutgers Scarlet Knights",
        "pick": "h",
        "model_pct": 98.8,
        "market_pct": 94.5,
        "edge_points": 4.4,
        "best_price": 1.01,
        "best_american": -10000,
        "book_count": 7,
        "model_name": "NCAAF statistical baseline",
        "model_version": "spplus-normal-v1",
        "generated_at": "2026-08-30T20:22:56Z",
        "official_pick": False,
        "basis": "live_shadow_forecast",
        "moves_until_kickoff": True,
        "integrity_note": "Live model read, not a frozen card.",
        "sides": [],
    }
    record.update(overrides)
    return record


def document(**overrides):
    doc = {
        "handoff_version": 1,
        "source": "matchday-engine",
        "generated_at": "2026-08-30T23:35:50Z",
        "sports": ["ncaaf", "ncaam"],
        "picks": [pick()],
        "edge_warning": "Do not stake on edge_points.",
    }
    doc.update(overrides)
    return doc


def match(**overrides):
    record = {
        "home": "Rutgers Scarlet Knights",
        "away": "UMass Minutemen",
        "kickoff": "2026-09-03T22:00:00Z",
        "status": "UPCOMING",
    }
    record.update(overrides)
    return record


class LoadTests(unittest.TestCase):
    def write(self, payload):
        handle, path = tempfile.mkstemp(suffix=".json")
        with os.fdopen(handle, "w", encoding="utf-8") as file:
            json.dump(payload, file)
        self.addCleanup(os.unlink, path)
        return path

    def test_a_missing_file_is_not_an_error(self):
        # The engine may simply not have run. That is different from broken.
        self.assertIsNone(engine_handoff.load("no_such_handoff.json"))

    def test_the_renamed_engine_source_loads(self):
        # The PC still exports under the engine's old name.
        self.assertIsNotNone(engine_handoff.load(self.write(document(source="matchday_engine"))))

    def test_an_unknown_source_is_refused(self):
        with self.assertRaises(engine_handoff.HandoffError):
            engine_handoff.load(self.write(document(source="someone_else")))

    def test_a_known_version_loads(self):
        loaded = engine_handoff.load(self.write(document()))
        self.assertEqual(len(loaded["picks"]), 1)

    def test_prediction_only_version_loads(self):
        loaded = engine_handoff.load(self.write(document(handoff_version=10)))
        self.assertEqual(len(loaded["picks"]), 1)

    def test_market_comparison_version_loads(self):
        loaded = engine_handoff.load(self.write(document(handoff_version=11)))
        self.assertEqual(len(loaded["picks"]), 1)

    def test_an_unknown_version_is_refused_whole(self):
        with self.assertRaises(engine_handoff.HandoffError):
            engine_handoff.load(self.write(document(handoff_version=99)))

    def test_a_document_from_somewhere_else_is_refused(self):
        with self.assertRaises(engine_handoff.HandoffError):
            engine_handoff.load(self.write(document(source="somebody_else")))

    def test_a_pick_claiming_an_official_receipt_is_refused(self):
        # Not trimmed — refused. A handoff that tries to mint an official pick
        # means something upstream is wrong about what it may say.
        with self.assertRaises(engine_handoff.HandoffError) as raised:
            engine_handoff.load(
                self.write(document(picks=[pick(official_pick=True)])))
        self.assertIn("official_pick", str(raised.exception))

    def test_an_unexpected_basis_is_refused(self):
        with self.assertRaises(engine_handoff.HandoffError):
            engine_handoff.load(
                self.write(document(picks=[pick(basis="locked_card")])))

    def test_malformed_json_is_reported_rather_than_treated_as_empty(self):
        handle, path = tempfile.mkstemp(suffix=".json")
        with os.fdopen(handle, "w", encoding="utf-8") as file:
            file.write("{not json")
        self.addCleanup(os.unlink, path)
        with self.assertRaises(engine_handoff.HandoffError):
            engine_handoff.load(path)


class AttachTests(unittest.TestCase):
    def test_a_pick_lands_on_its_own_key(self):
        matches = [match()]
        self.assertEqual(engine_handoff.attach(matches, document()), 1)
        self.assertIn("engine_pick", matches[0])

    def test_an_ungraded_pick_says_so_on_the_card(self):
        # FBS vs FCS: the engine prices it for reference and never grades it.
        matches = [match()]
        doc = document(picks=[pick(graded=False, grading_note="FBS vs FCS: not graded")])
        engine_handoff.attach(matches, doc)
        self.assertIs(matches[0]["engine_pick"]["graded"], False)
        plain = [match()]
        engine_handoff.attach(plain, document())
        self.assertIs(plain[0]["engine_pick"]["graded"], True)

    def test_a_team_is_an_object_on_the_matchday_side(self):
        # Matchday carries {"name": ..., "code": ...}; reading str() of that
        # matched nothing at all, which is how this was found.
        matches = [match(home={"name": "Rutgers", "code": "RUT"},
                         away={"name": "UMass", "code": "MASS"})]
        self.assertEqual(engine_handoff.attach(matches, document()), 1)

    def test_short_names_match_the_engine_full_names(self):
        # Matchday says "TCU"; the engine says "TCU Horned Frogs".
        matches = [match(home={"name": "TCU"}, away={"name": "North Carolina"})]
        doc = document(picks=[pick(home="TCU Horned Frogs",
                                   away="North Carolina Tar Heels")])
        self.assertEqual(engine_handoff.attach(matches, doc), 1)

    def test_accents_and_punctuation_are_not_a_difference(self):
        matches = [match(home={"name": "San José State"}, away={"name": "U-Mass"})]
        doc = document(picks=[pick(home="San Jose State Spartans",
                                   away="UMass Minutemen")])
        self.assertEqual(engine_handoff.attach(matches, doc), 1)

    def test_a_prefix_shared_by_two_schools_yields_no_pick(self):
        # "Miami" prefixes both. Showing the wrong team's number is worse than
        # showing none, so an ambiguous day resolves to nothing.
        matches = [match(home={"name": "Miami"}, away={"name": "Florida State"})]
        doc = document(picks=[
            pick(home="Miami Hurricanes", away="Florida State Seminoles"),
            pick(home="Miami OH RedHawks", away="Florida State Seminoles"),
        ])
        self.assertEqual(engine_handoff.attach(matches, doc), 0)
        self.assertNotIn("engine_pick", matches[0])

    def test_a_two_letter_stub_does_not_match_everything(self):
        matches = [match(home={"name": "NC"}, away={"name": "UMass Minutemen"})]
        doc = document(picks=[pick(home="NC State Wolfpack",
                                   away="UMass Minutemen")])
        self.assertEqual(engine_handoff.attach(matches, doc), 0)

    def test_provider_home_and_away_disagreement_still_matches(self):
        # Providers sometimes reverse the venue designation for the same pair
        # and kickoff. The team pair and date still identify one fixture.
        matches = [match(home={"name": "UMass Minutemen"},
                         away={"name": "Rutgers Scarlet Knights"})]
        self.assertEqual(engine_handoff.attach(matches, document()), 1)

    def test_kickoff_minutes_may_differ_between_feeds(self):
        matches = [match(kickoff="2026-09-03T21:30:00Z")]
        self.assertEqual(engine_handoff.attach(matches, document()), 1)

    def test_a_played_game_never_receives_a_live_pick(self):
        # Attaching a live number to a finished game would read as a call made
        # in advance. Every non-UPCOMING status is refused.
        for status in ("FINISHED", "IN_PLAY", "PAUSED", ""):
            matches = [match(status=status)]
            self.assertEqual(engine_handoff.attach(matches, document()), 0,
                             f"status {status!r} should not receive a pick")
            self.assertNotIn("engine_pick", matches[0])

    def test_an_unrelated_fixture_is_left_alone(self):
        matches = [match(home="Ohio State Buckeyes", away="Michigan Wolverines")]
        self.assertEqual(engine_handoff.attach(matches, document()), 0)

    def test_the_attached_block_refuses_publication_on_its_face(self):
        matches = [match()]
        engine_handoff.attach(matches, document())
        block = matches[0]["engine_pick"]
        self.assertIs(block["official_pick"], False)
        self.assertIs(block["official_publication_eligible"], False)
        self.assertEqual(block["basis"], "live_shadow_forecast")
        self.assertEqual(block["engine"], "matchday")
        self.assertEqual(block["market_pct"], 94.5)
        self.assertEqual(block["edge_points"], 4.4)
        private = {"best_price", "best_american", "book_count", "edge_warning"}
        self.assertFalse(private & set(block))

class FileLevelTests(unittest.TestCase):
    def test_a_broken_handoff_does_not_stop_a_fetch(self):
        handle, path = tempfile.mkstemp(suffix=".json")
        with os.fdopen(handle, "w", encoding="utf-8") as file:
            file.write("{not json")
        self.addCleanup(os.unlink, path)
        report = engine_handoff.attach_from_file([match()], path)
        self.assertEqual(report["attached"], 0)
        self.assertFalse(report["available"])
        self.assertTrue(report["reason"])

    def test_a_missing_handoff_reports_rather_than_raises(self):
        report = engine_handoff.attach_from_file([match()], "nope.json")
        self.assertEqual(report["attached"], 0)
        self.assertFalse(report["available"])


class PublicationTests(unittest.TestCase):
    def test_an_attached_pick_is_never_an_official_publication(self):
        matches = [match()]
        engine_handoff.attach(matches, document())
        self.assertIs(
            matches[0]["engine_pick"]["official_publication_eligible"], False)


class MovedKickoffs(unittest.TestCase):
    """2027-01-02: the Rose Bowl moved a day, and its pick still locked on Friday evening."""

    def moved(self, *fixtures, sport="ncaaf"):
        pick = {"sport": sport, "event_id": "x", "home": "Wake Forest Demon Deacons", "away": "Texas Longhorns",
                "kickoff": "2027-01-02T01:00:00Z"}
        other = dict(pick, event_id="y", home="Texas Tech Red Raiders", away="Iowa Hawkeyes")
        document = {"picks": [pick, other], "game_of_the_week": {"game": {"event_id": "x", "kickoff": pick["kickoff"]}}}
        count = engine_handoff.follow_schedule(document, [
            {"home": {"name": home}, "away": {"name": away}, "kickoff": kickoff, "status": status}
            for home, away, kickoff, status in fixtures])
        return count, pick["kickoff"], document["game_of_the_week"]["game"]["kickoff"], other["kickoff"]

    def test_a_pick_and_the_featured_game_follow_the_schedule(self):
        new, old = "2027-01-02T21:00:00Z", "2027-01-02T01:00:00Z"
        self.assertEqual(self.moved(("Wake Forest", "Texas", new, "UPCOMING")), (1, new, new, old))
        self.assertEqual(self.moved(("Texas", "Wake Forest", new, "UPCOMING"))[0], 1)

    def test_a_doubtful_fixture_moves_nothing(self):
        new = "2027-01-02T21:00:00Z"
        for fixtures in ([("Wake Forest", "Boise State", new, "UPCOMING")], [("Wake Forest", "Texas", new, "FINISHED")],
                         [("Wake Forest", "Texas", "2027-01-09T21:00:00Z", "UPCOMING")], [],
                         [("Wake Forest", "Texas", new, "UPCOMING"), ("Wake Forest", "Texas", "2027-01-03T21:00:00Z", "UPCOMING")]):
            self.assertEqual(self.moved(*fixtures)[0], 0, fixtures)
        self.assertEqual(self.moved(("Wake Forest", "Texas", new, "UPCOMING"), sport="ncaam")[0], 0)

    def test_the_snapshot_build_follows_the_schedule(self):
        source = (pathlib.Path(__file__).resolve().parent.parent / "pipeline" / "build_cfb_snapshot.py").read_text(encoding="utf-8")
        self.assertIn("engine_handoff.follow_schedule(document, football)", source)


if __name__ == "__main__":
    unittest.main()


class WithheldReadsTest(unittest.TestCase):
    """A withheld read is removed whole, never edited, and the list is strict."""

    def _write(self, directory, name, payload):
        path = os.path.join(directory, name)
        with open(path, "w", encoding="utf-8") as handle:
            json.dump(payload, handle)
        return path

    def _entry(self, **overrides):
        entry = {"sport": "ncaaf", "home": "Rutgers", "away": "UMass",
                 "kickoff_day": "2026-09-03", "reason": "reviewed and withheld"}
        entry.update(overrides)
        return entry

    def test_withheld_pick_is_removed_and_others_kept(self):
        other = pick(event_id="x2", home="Ohio Bobcats", away="Kent State Golden Flashes")
        with tempfile.TemporaryDirectory() as directory:
            handoff = self._write(directory, "picks.json", document(picks=[pick(), other]))
            withheld = self._write(directory, "withheld.json", {"withheld": [self._entry()]})
            loaded = engine_handoff.load(handoff, withheld)
        self.assertEqual([p["event_id"] for p in loaded["picks"]], ["x2"])
        self.assertEqual(loaded["withheld_count"], 1)

    def test_orientation_does_not_matter(self):
        with tempfile.TemporaryDirectory() as directory:
            handoff = self._write(directory, "picks.json", document())
            withheld = self._write(directory, "withheld.json", {"withheld": [
                self._entry(home="UMass", away="Rutgers")]})
            self.assertEqual(engine_handoff.load(handoff, withheld)["picks"], [])

    def test_other_day_is_not_withheld(self):
        with tempfile.TemporaryDirectory() as directory:
            handoff = self._write(directory, "picks.json", document())
            withheld = self._write(directory, "withheld.json", {"withheld": [
                self._entry(kickoff_day="2026-09-04")]})
            self.assertEqual(len(engine_handoff.load(handoff, withheld)["picks"]), 1)

    def test_missing_file_withholds_nothing(self):
        with tempfile.TemporaryDirectory() as directory:
            handoff = self._write(directory, "picks.json", document())
            loaded = engine_handoff.load(handoff, os.path.join(directory, "none.json"))
        self.assertEqual(len(loaded["picks"]), 1)
        self.assertNotIn("withheld_count", loaded)

    def test_entry_without_reason_is_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            handoff = self._write(directory, "picks.json", document())
            withheld = self._write(directory, "withheld.json", {"withheld": [
                self._entry(reason="")]})
            with self.assertRaises(engine_handoff.HandoffError):
                engine_handoff.load(handoff, withheld)

    def test_committed_list_is_valid(self):
        # The repository's own list must always load; a typo would otherwise
        # fail the deploy's snapshot build instead of this test.
        entries = engine_handoff.load_withheld()
        self.assertTrue(all(entry["reason"] for entry in entries))
